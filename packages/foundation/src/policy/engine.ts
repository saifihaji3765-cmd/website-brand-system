import type { FoundationDatabase } from "../db/database.js";
import { withTransaction } from "../db/transaction.js";
import {
  AuthorizationError,
  ConflictError,
  PolicyBlockedError,
  ValidationError,
} from "../errors.js";
import { isSha256, newId, sha256 } from "../ids.js";
import { addMinutesIso, isExpired, nowIso } from "../time.js";
import {
  evaluateAuthority,
  isDeniedAgentTool,
  type AuthorityClass,
} from "../security/authority.js";

export type AgentStatus = "active" | "paused" | "disabled";
export type PolicyVersionStatus = "draft" | "active" | "retired";
export type AgentDecision = "allowed" | "blocked" | "escalated";
export type AuthorizationActionType =
  "charge" | "refund" | "payout" | "terms_change" | "bank_account_change" | "other_restricted";
export type AuthorizationStatus =
  "requested" | "authorized" | "used" | "expired" | "invalidated" | "denied";
export type ActorType = "owner" | "guardian" | "staff" | "agent" | "system";

export interface PolicyInput {
  key: string;
  name: string;
  description?: string;
}

export interface PolicyVersionInput {
  policyId: string;
  version: number;
  content: Record<string, unknown>;
  authoredBy: string;
  approvedBy?: string;
  status?: PolicyVersionStatus;
  effectiveFrom?: string;
}

export interface AgentInput {
  key: string;
  name: string;
  purpose: string;
  currentPolicyVersionId: string;
  toolAllowlist: string[];
  dataScopes: string[];
  maxRetries?: number;
  timeoutSeconds?: number;
  dailyBudgetMinor?: number | null;
}

export interface AgentActionInput {
  taskId?: string;
  agentId: string;
  actionType: string;
  authorityClass: AuthorityClass;
  policyVersionId?: string;
  subjectType: string;
  subjectId: string;
  subjectHash?: string;
  requestId: string;
  toolName?: string;
  requestedDataScopes?: string[];
  authorizationRequestId?: string;
  details?: Record<string, unknown>;
}

export interface AgentActionRecord {
  id: string;
  agentId: string;
  policyVersionId: string;
  actionType: string;
  authorityClass: AuthorityClass;
  decision: AgentDecision;
  reason: string;
  requestId: string;
  createdAt: string;
}

export interface AuthorizationRequestInput {
  actionType: AuthorizationActionType;
  amountMinor: number;
  currency: string;
  counterparty: string;
  purpose: string;
  subjectType: string;
  subjectId: string;
  subjectHash: string;
  invoiceRef?: string;
  requestedByType: ActorType;
  requestedById: string;
  requestId: string;
  expiresInMinutes?: number;
}

export interface AuthorizationRecord {
  id: string;
  status: AuthorizationStatus;
  actionType: AuthorizationActionType;
  amountMinor: number;
  currency: string;
  counterparty: string;
  subjectHash: string;
  requestedById: string;
  authorizedById: string | null;
  expiresAt: string;
  version: number;
}

export interface AuthorizeInput {
  authorizationId: string;
  authorizedByType: "owner" | "guardian";
  authorizedById: string;
  requestId: string;
}

export interface ConsumeAuthorizationInput {
  authorizationId: string;
  subjectHash: string;
  amountMinor: number;
  currency: string;
  counterparty: string;
  requestId: string;
  providerReference?: string;
}

interface AgentRow {
  id: string;
  status: AgentStatus;
  current_policy_version_id: string | null;
  tool_allowlist_json: string;
  data_scope_json: string;
}

interface PolicyVersionRow {
  id: string;
  status: PolicyVersionStatus;
}

function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${field} is required`, { field });
  }
  return trimmed;
}

function parseJson<T>(value: string, fallback: T): T {
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

export function createPolicy(
  db: FoundationDatabase,
  input: PolicyInput,
): { id: string; key: string } {
  const id = newId("pol");
  db.prepare(
    `INSERT INTO policies (id, key, name, description)
     VALUES (?, ?, ?, ?)`,
  ).run(
    id,
    requireText(input.key, "key"),
    requireText(input.name, "name"),
    input.description ?? "",
  );
  return { id, key: input.key };
}

export function createPolicyVersion(
  db: FoundationDatabase,
  input: PolicyVersionInput,
): { id: string; contentHash: string } {
  const contentJson = JSON.stringify(input.content);
  const contentHash = sha256(contentJson);
  const id = newId("pv");
  const status = input.status ?? "draft";

  if (status === "active" && (!input.approvedBy || input.approvedBy === input.authoredBy)) {
    throw new ValidationError("An active policy version requires independent approval");
  }

  db.prepare(
    `INSERT INTO policy_versions (
       id, policy_id, version, status, content_json, content_hash,
       authored_by, approved_by, effective_from
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.policyId,
    input.version,
    status,
    contentJson,
    contentHash,
    requireText(input.authoredBy, "authoredBy"),
    input.approvedBy ?? null,
    input.effectiveFrom ?? nowIso(),
  );

  return { id, contentHash };
}

export function getPolicyVersion(
  db: FoundationDatabase,
  policyVersionId: string,
): PolicyVersionRow | undefined {
  return db
    .prepare(
      `SELECT id, status FROM policy_versions
       WHERE id = ?`,
    )
    .get(policyVersionId) as PolicyVersionRow | undefined;
}

export function getActivePolicyVersion(
  db: FoundationDatabase,
  policyId: string,
): PolicyVersionRow | undefined {
  return db
    .prepare(
      `SELECT id, status FROM policy_versions
       WHERE policy_id = ? AND status = 'active'`,
    )
    .get(policyId) as PolicyVersionRow | undefined;
}

export function registerAgent(
  db: FoundationDatabase,
  input: AgentInput,
): { id: string; key: string } {
  const policy = getPolicyVersion(db, input.currentPolicyVersionId);
  if (!policy || policy.status !== "active") {
    throw new PolicyBlockedError("Agent requires an active policy version");
  }

  if (input.toolAllowlist.some(isDeniedAgentTool)) {
    throw new PolicyBlockedError("Agent tool allowlist contains a prohibited tool");
  }

  const maxRetries = input.maxRetries ?? 2;
  if (!Number.isInteger(maxRetries) || maxRetries < 0 || maxRetries > 2) {
    throw new ValidationError("maxRetries must be between 0 and 2");
  }

  const id = newId("agt");
  db.prepare(
    `INSERT INTO agents (
       id, key, name, purpose, current_policy_version_id,
       tool_allowlist_json, data_scope_json, max_retries, timeout_seconds, daily_budget_minor
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    requireText(input.key, "key"),
    requireText(input.name, "name"),
    requireText(input.purpose, "purpose"),
    input.currentPolicyVersionId,
    JSON.stringify(input.toolAllowlist),
    JSON.stringify({ scopes: input.dataScopes }),
    maxRetries,
    input.timeoutSeconds ?? 300,
    input.dailyBudgetMinor ?? null,
  );

  return { id, key: input.key };
}

export function getAgent(db: FoundationDatabase, agentId: string): AgentRow | undefined {
  return db
    .prepare(
      `SELECT id, status, current_policy_version_id, tool_allowlist_json, data_scope_json
       FROM agents WHERE id = ?`,
    )
    .get(agentId) as AgentRow | undefined;
}

function validAuthorizationForAction(
  db: FoundationDatabase,
  authorizationRequestId: string | undefined,
  input: AgentActionInput,
): boolean {
  if (!authorizationRequestId) {
    return false;
  }
  const row = db
    .prepare(
      `SELECT subject_hash, status, expires_at
       FROM authorization_requests WHERE id = ?`,
    )
    .get(authorizationRequestId) as
    { subject_hash: string; status: string; expires_at: string } | undefined;
  return Boolean(
    row &&
    row.status === "authorized" &&
    !isExpired(row.expires_at) &&
    input.subjectHash &&
    row.subject_hash === input.subjectHash,
  );
}

export function recordAgentAction(
  db: FoundationDatabase,
  input: AgentActionInput,
): AgentActionRecord {
  const requestId = requireText(input.requestId, "requestId");
  const subjectId = requireText(input.subjectId, "subjectId");
  const agent = getAgent(db, input.agentId);
  if (!agent) {
    throw new AuthorizationError("Unknown agent");
  }
  if (agent.status !== "active") {
    throw new PolicyBlockedError("Agent is not active");
  }

  const policyVersionId = input.policyVersionId ?? agent.current_policy_version_id;
  if (!policyVersionId) {
    throw new PolicyBlockedError("Agent has no active policy version");
  }
  if (agent.current_policy_version_id && agent.current_policy_version_id !== policyVersionId) {
    throw new PolicyBlockedError("Action does not use the agent's active policy version");
  }

  const policy = db
    .prepare(`SELECT id, status FROM policy_versions WHERE id = ?`)
    .get(policyVersionId) as PolicyVersionRow | undefined;
  if (!policy || policy.status !== "active") {
    throw new PolicyBlockedError("Policy version is not active");
  }

  const allowedTools = parseJson<string[]>(agent.tool_allowlist_json, []);
  const dataScope = parseJson<{ scopes?: string[] }>(agent.data_scope_json, {});
  const toolAllowed = !input.toolName || allowedTools.includes(input.toolName);
  const scopesAllowed =
    !input.requestedDataScopes ||
    input.requestedDataScopes.every((scope) => (dataScope.scopes ?? []).includes(scope));

  const hasValidAuthorization = validAuthorizationForAction(
    db,
    input.authorizationRequestId,
    input,
  );
  const authority = evaluateAuthority({
    authorityClass: input.authorityClass,
    actionType: input.actionType,
    toolName: input.toolName,
    hasValidAuthorization,
  });

  let decision: AgentDecision;
  let reason = authority.reason;
  if (!toolAllowed) {
    decision = "blocked";
    reason = `Tool ${input.toolName ?? "unknown"} is not in the agent allowlist`;
  } else if (!scopesAllowed) {
    decision = "blocked";
    reason = "Requested data scope exceeds the agent boundary";
  } else if (authority.authorityClass === "D") {
    decision = "escalated";
  } else if (authority.allowed) {
    decision = "allowed";
  } else {
    decision = "blocked";
  }

  const id = newId("act");
  const createdAt = nowIso();

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO agent_actions (
         id, task_id, agent_id, action_type, authority_class, policy_version_id,
         subject_type, subject_id, subject_hash, decision, reason, request_id,
         authorization_request_id, details_json
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.taskId ?? null,
      input.agentId,
      requireText(input.actionType, "actionType"),
      input.authorityClass,
      policyVersionId,
      requireText(input.subjectType, "subjectType"),
      subjectId,
      input.subjectHash ?? null,
      decision,
      reason,
      requestId,
      input.authorizationRequestId ?? null,
      JSON.stringify({
        ...input.details,
        toolName: input.toolName,
        requestedDataScopes: input.requestedDataScopes,
      }),
    );

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         after_hash, policy_version_id, request_id, details_json
       ) VALUES (?, 'agent_action', 'agent', ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      newId("aud"),
      input.agentId,
      input.actionType,
      input.subjectType,
      subjectId,
      input.subjectHash ?? null,
      policyVersionId,
      requestId,
      JSON.stringify({ decision, reason }),
    );
  });

  return {
    id,
    agentId: input.agentId,
    policyVersionId,
    actionType: input.actionType,
    authorityClass: input.authorityClass,
    decision,
    reason,
    requestId,
    createdAt,
  };
}

export function createAuthorizationRequest(
  db: FoundationDatabase,
  input: AuthorizationRequestInput,
): AuthorizationRecord {
  const requestId = requireText(input.requestId, "requestId");
  const subjectHash = requireText(input.subjectHash, "subjectHash");
  if (!isSha256(subjectHash)) {
    throw new ValidationError("subjectHash must be a SHA-256 hexadecimal digest");
  }
  if (!Number.isInteger(input.amountMinor) || input.amountMinor < 0) {
    throw new ValidationError("amountMinor must be a non-negative integer");
  }
  if (!/^[A-Z]{3}$/.test(input.currency)) {
    throw new ValidationError("currency must be a three-letter uppercase code");
  }
  if (input.actionType === "charge" && input.amountMinor <= 0) {
    throw new ValidationError("charge authorization requires a positive amount");
  }

  const id = newId("authz");
  const expiresAt = addMinutesIso(input.expiresInMinutes ?? 60);

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO authorization_requests (
         id, action_type, amount_minor, currency, counterparty, purpose,
         subject_type, subject_id, subject_hash, invoice_ref,
         requested_by_type, requested_by_id, expires_at
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      input.actionType,
      input.amountMinor,
      input.currency,
      requireText(input.counterparty, "counterparty"),
      requireText(input.purpose, "purpose"),
      requireText(input.subjectType, "subjectType"),
      requireText(input.subjectId, "subjectId"),
      subjectHash,
      input.invoiceRef ?? null,
      input.requestedByType,
      requireText(input.requestedById, "requestedById"),
      expiresAt,
    );

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         after_hash, request_id, details_json
       ) VALUES (?, 'authorization_requested', ?, ?, 'authorization.request', ?, ?, ?, ?, ?)`,
    ).run(
      newId("aud"),
      input.requestedByType,
      input.requestedById,
      input.subjectType,
      input.subjectId,
      subjectHash,
      requestId,
      JSON.stringify({ authorizationId: id, actionType: input.actionType }),
    );
  });

  return {
    id,
    status: "requested",
    actionType: input.actionType,
    amountMinor: input.amountMinor,
    currency: input.currency,
    counterparty: input.counterparty,
    subjectHash,
    requestedById: input.requestedById,
    authorizedById: null,
    expiresAt,
    version: 1,
  };
}

export function getAuthorization(
  db: FoundationDatabase,
  authorizationId: string,
): AuthorizationRecord | undefined {
  const row = db
    .prepare(
      `SELECT id, status, action_type, amount_minor, currency, counterparty,
              subject_hash, requested_by_id, authorized_by_id, expires_at, version
       FROM authorization_requests WHERE id = ?`,
    )
    .get(authorizationId) as
    | {
        id: string;
        status: AuthorizationStatus;
        action_type: AuthorizationActionType;
        amount_minor: number;
        currency: string;
        counterparty: string;
        subject_hash: string;
        requested_by_id: string;
        authorized_by_id: string | null;
        expires_at: string;
        version: number;
      }
    | undefined;
  if (!row) {
    return undefined;
  }
  return {
    id: row.id,
    status: row.status,
    actionType: row.action_type,
    amountMinor: row.amount_minor,
    currency: row.currency,
    counterparty: row.counterparty,
    subjectHash: row.subject_hash,
    requestedById: row.requested_by_id,
    authorizedById: row.authorized_by_id,
    expiresAt: row.expires_at,
    version: row.version,
  };
}

export function authorizeAuthorizationRequest(
  db: FoundationDatabase,
  input: AuthorizeInput,
): AuthorizationRecord {
  const requestId = requireText(input.requestId, "requestId");
  const authorizedById = requireText(input.authorizedById, "authorizedById");
  const row = db
    .prepare(
      `SELECT id, status, requested_by_type, requested_by_id, expires_at
       FROM authorization_requests WHERE id = ?`,
    )
    .get(input.authorizationId) as
    | {
        id: string;
        status: AuthorizationStatus;
        requested_by_type: ActorType;
        requested_by_id: string;
        expires_at: string;
      }
    | undefined;

  if (!row) {
    throw new AuthorizationError("Unknown authorization request");
  }
  if (row.status !== "requested") {
    throw new ConflictError("Only a requested authorization can be authorized");
  }
  if (isExpired(row.expires_at)) {
    db.prepare(
      `UPDATE authorization_requests
       SET status = 'expired', updated_at = ?, version = version + 1
       WHERE id = ? AND status = 'requested'`,
    ).run(nowIso(), input.authorizationId);
    throw new ConflictError("Authorization request has expired");
  }
  if (row.requested_by_type === "agent" && row.requested_by_id === authorizedById) {
    throw new AuthorizationError("An agent cannot authorize its own request");
  }

  const at = nowIso();
  withTransaction(db, () => {
    db.prepare(
      `UPDATE authorization_requests
       SET status = 'authorized', authorized_by_type = ?, authorized_by_id = ?,
           authorized_at = ?, updated_at = ?, version = version + 1
       WHERE id = ? AND status = 'requested'`,
    ).run(input.authorizedByType, authorizedById, at, at, input.authorizationId);

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'authorization_authorized', ?, ?, 'authorization.authorize', 'authorization_request', ?, ?, ?)`,
    ).run(
      newId("aud"),
      input.authorizedByType,
      authorizedById,
      input.authorizationId,
      requestId,
      JSON.stringify({ authorizationId: input.authorizationId }),
    );
  });

  return getAuthorization(db, input.authorizationId) as AuthorizationRecord;
}

export function invalidateAuthorizationRequest(
  db: FoundationDatabase,
  authorizationId: string,
  reason: string,
  requestId: string,
): void {
  const at = nowIso();
  withTransaction(db, () => {
    const result = db
      .prepare(
        `UPDATE authorization_requests
         SET status = 'invalidated', invalidated_at = ?, invalidated_reason = ?,
             updated_at = ?, version = version + 1
         WHERE id = ? AND status IN ('requested', 'authorized')`,
      )
      .run(at, requireText(reason, "reason"), at, authorizationId);
    if (result.changes !== 1) {
      throw new ConflictError("Authorization cannot be invalidated from its current state");
    }
    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'authorization_invalidated', 'system', 'foundation', 'authorization.invalidate', 'authorization_request', ?, ?, ?)`,
    ).run(newId("aud"), authorizationId, requestId, JSON.stringify({ authorizationId, reason }));
  });
}

export function consumeAuthorizationRequest(
  db: FoundationDatabase,
  input: ConsumeAuthorizationInput,
): AuthorizationRecord {
  const requestId = requireText(input.requestId, "requestId");
  const row = db
    .prepare(
      `SELECT id, status, amount_minor, currency, counterparty, subject_hash,
              expires_at, version
       FROM authorization_requests WHERE id = ?`,
    )
    .get(input.authorizationId) as
    | {
        id: string;
        status: AuthorizationStatus;
        amount_minor: number;
        currency: string;
        counterparty: string;
        subject_hash: string;
        expires_at: string;
        version: number;
      }
    | undefined;

  if (!row) {
    throw new AuthorizationError("Unknown authorization request");
  }
  if (row.status !== "authorized") {
    throw new ConflictError("Authorization is not in an authorized state");
  }
  if (isExpired(row.expires_at)) {
    db.prepare(
      `UPDATE authorization_requests
       SET status = 'expired', updated_at = ?, version = version + 1
       WHERE id = ? AND status = 'authorized'`,
    ).run(nowIso(), input.authorizationId);
    throw new ConflictError("Authorization has expired");
  }

  const bindingChanged =
    row.subject_hash !== input.subjectHash ||
    row.amount_minor !== input.amountMinor ||
    row.currency !== input.currency ||
    row.counterparty !== input.counterparty;
  if (bindingChanged) {
    invalidateAuthorizationRequest(
      db,
      input.authorizationId,
      "Authorization binding changed",
      requestId,
    );
    throw new ConflictError("Authorization does not match the bound action");
  }

  const at = nowIso();
  withTransaction(db, () => {
    const result = db
      .prepare(
        `UPDATE authorization_requests
         SET status = 'used', used_at = ?, provider_reference = ?,
             updated_at = ?, version = version + 1
         WHERE id = ? AND status = 'authorized'`,
      )
      .run(at, input.providerReference ?? null, at, input.authorizationId);
    if (result.changes !== 1) {
      throw new ConflictError("Authorization was already consumed");
    }
    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'authorization_used', 'system', 'foundation', 'authorization.consume', 'authorization_request', ?, ?, ?)`,
    ).run(
      newId("aud"),
      input.authorizationId,
      requestId,
      JSON.stringify({ authorizationId: input.authorizationId }),
    );
  });

  return getAuthorization(db, input.authorizationId) as AuthorizationRecord;
}
