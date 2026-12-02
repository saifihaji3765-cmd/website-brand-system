import type { FoundationDatabase } from "./db/database.js";
import { withTransaction } from "./db/transaction.js";
import { ConflictError, ValidationError } from "./errors.js";
import { newId } from "./ids.js";
import { redactText } from "./logging/redaction.js";
import { nowIso } from "./time.js";

export type IncidentSeverity = "S1" | "S2" | "S3";
export type IncidentStatus =
  | "detected"
  | "assigned"
  | "investigating"
  | "mitigating"
  | "verifying"
  | "resolved"
  | "closed"
  | "escalated"
  | "reopened";
export type VerificationStatus = "pending" | "pass" | "fail" | "inconclusive";

export interface IncidentInput {
  title: string;
  severity: IncidentSeverity;
  scope: string;
  customerImpact: string;
  customerSafeSummary?: string;
  assignedAgentId?: string;
  ownerId?: string;
  fixAuthor?: string;
  requestId: string;
}

export interface IncidentRecord {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  verificationStatus: VerificationStatus;
  fixAuthor: string | null;
  verifiedBy: string | null;
  resolvedAt: string | null;
  closedAt: string | null;
  version: number;
}

export interface TransitionIncidentInput {
  incidentId: string;
  to: IncidentStatus;
  actorType: "owner" | "guardian" | "staff" | "agent" | "system";
  actorId: string;
  requestId: string;
  reason: string;
}

export interface VerifyIncidentInput {
  incidentId: string;
  verifiedBy: string;
  passed: boolean;
  evidence: Record<string, unknown>;
  requestId: string;
  summary?: string;
}

interface IncidentRow {
  id: string;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  verification_status: VerificationStatus;
  fix_author: string | null;
  verified_by: string | null;
  verified_at: string | null;
  resolved_at: string | null;
  closed_at: string | null;
  version: number;
}

const ALLOWED_TRANSITIONS: Record<IncidentStatus, IncidentStatus[]> = {
  detected: ["assigned", "escalated"],
  assigned: ["investigating", "escalated"],
  investigating: ["mitigating", "escalated"],
  mitigating: ["verifying", "escalated"],
  verifying: ["resolved", "investigating", "escalated"],
  resolved: ["closed", "reopened"],
  closed: ["reopened"],
  escalated: ["investigating"],
  reopened: ["assigned", "investigating"],
};

function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${field} is required`, { field });
  }
  return trimmed;
}

function getIncidentRow(db: FoundationDatabase, incidentId: string): IncidentRow | undefined {
  return db
    .prepare(
      `SELECT id, title, severity, status, verification_status, fix_author,
              verified_by, verified_at, resolved_at, closed_at, version
       FROM incidents WHERE id = ?`,
    )
    .get(incidentId) as IncidentRow | undefined;
}

export function createIncident(db: FoundationDatabase, input: IncidentInput): IncidentRecord {
  if (!["S1", "S2", "S3"].includes(input.severity)) {
    throw new ValidationError("severity must be S1, S2 or S3");
  }
  const id = newId("inc");
  const requestId = requireText(input.requestId, "requestId");

  withTransaction(db, () => {
    db.prepare(
      `INSERT INTO incidents (
         id, title, severity, scope, customer_impact, customer_safe_summary,
         assigned_agent_id, owner_id, fix_author
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      requireText(input.title, "title"),
      input.severity,
      requireText(input.scope, "scope"),
      requireText(input.customerImpact, "customerImpact"),
      redactText(input.customerSafeSummary ?? ""),
      input.assignedAgentId ?? null,
      input.ownerId ?? null,
      input.fixAuthor ?? null,
    );

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'incident_created', 'system', 'foundation', 'incident.create', 'incident', ?, ?, ?)`,
    ).run(newId("aud"), id, requestId, JSON.stringify({ severity: input.severity }));
  });

  return getIncident(db, id) as IncidentRecord;
}

export function getIncident(
  db: FoundationDatabase,
  incidentId: string,
): IncidentRecord | undefined {
  const row = getIncidentRow(db, incidentId);
  if (!row) {
    return undefined;
  }
  return {
    id: row.id,
    title: row.title,
    severity: row.severity,
    status: row.status,
    verificationStatus: row.verification_status,
    fixAuthor: row.fix_author,
    verifiedBy: row.verified_by,
    resolvedAt: row.resolved_at,
    closedAt: row.closed_at,
    version: row.version,
  };
}

export function transitionIncident(
  db: FoundationDatabase,
  input: TransitionIncidentInput,
): IncidentRecord {
  const row = getIncidentRow(db, input.incidentId);
  if (!row) {
    throw new ValidationError("Unknown incident", { incidentId: input.incidentId });
  }
  if (!ALLOWED_TRANSITIONS[row.status].includes(input.to)) {
    throw new ConflictError(`Incident cannot transition from ${row.status} to ${input.to}`);
  }
  if (input.to === "resolved") {
    const verified =
      row.verification_status === "pass" && row.verified_by !== null && row.verified_at !== null;
    if (!verified) {
      throw new ConflictError("Incident resolution requires successful verification");
    }
  }
  if (input.to === "closed" && row.status !== "resolved") {
    throw new ConflictError("Only a resolved incident can be closed");
  }

  const at = nowIso();
  const startedAt = input.to === "assigned" || input.to === "investigating" ? at : null;
  const resolvedAt = input.to === "resolved" ? at : null;
  const closedAt = input.to === "closed" ? at : null;

  withTransaction(db, () => {
    db.prepare(
      `UPDATE incidents SET
         status = ?,
         started_at = COALESCE(started_at, ?),
         resolved_at = COALESCE(?, resolved_at),
         closed_at = COALESCE(?, closed_at),
         updated_at = ?,
         version = version + 1
       WHERE id = ? AND status = ?`,
    ).run(input.to, startedAt, resolvedAt, closedAt, at, input.incidentId, row.status);

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'incident_status_changed', ?, ?, 'incident.transition', 'incident', ?, ?, ?)`,
    ).run(
      newId("aud"),
      input.actorType,
      input.actorId,
      input.incidentId,
      requireText(input.requestId, "requestId"),
      JSON.stringify({ from: row.status, to: input.to, reason: input.reason }),
    );
  });

  return getIncident(db, input.incidentId) as IncidentRecord;
}

export function verifyIncident(db: FoundationDatabase, input: VerifyIncidentInput): IncidentRecord {
  const row = getIncidentRow(db, input.incidentId);
  if (!row) {
    throw new ValidationError("Unknown incident", { incidentId: input.incidentId });
  }
  if (row.status !== "verifying") {
    throw new ConflictError("Only an incident in verification can be verified");
  }
  const verifiedBy = requireText(input.verifiedBy, "verifiedBy");
  if (row.fix_author && row.fix_author === verifiedBy) {
    throw new ConflictError("The person who fixed the incident cannot verify it");
  }
  if (Object.keys(input.evidence).length === 0) {
    throw new ValidationError("Verification evidence is required");
  }

  const at = nowIso();
  const verificationStatus: VerificationStatus = input.passed ? "pass" : "fail";
  const nextStatus: IncidentStatus = input.passed ? "resolved" : "investigating";

  withTransaction(db, () => {
    db.prepare(
      `UPDATE incidents SET
         status = ?,
         verification_status = ?,
         verified_by = ?,
         verified_at = ?,
         resolution_evidence_json = ?,
         resolution_summary = ?,
         resolved_at = COALESCE(?, resolved_at),
         updated_at = ?,
         version = version + 1
       WHERE id = ?`,
    ).run(
      nextStatus,
      verificationStatus,
      verifiedBy,
      at,
      JSON.stringify(input.evidence),
      input.summary ? redactText(input.summary) : null,
      input.passed ? at : null,
      at,
      input.incidentId,
    );

    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id,
         request_id, details_json
       ) VALUES (?, 'incident_verified', 'staff', ?, 'incident.verify', 'incident', ?, ?, ?)`,
    ).run(
      newId("aud"),
      verifiedBy,
      input.incidentId,
      requireText(input.requestId, "requestId"),
      JSON.stringify({ passed: input.passed }),
    );
  });

  return getIncident(db, input.incidentId) as IncidentRecord;
}
