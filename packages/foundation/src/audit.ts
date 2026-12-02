import type { FoundationDatabase } from "./db/database.js";
import { ValidationError } from "./errors.js";
import { newId } from "./ids.js";
import { redactRecord } from "./logging/redaction.js";
import { nowIso } from "./time.js";

export type AuditActorType =
  "user" | "owner" | "guardian" | "staff" | "customer" | "agent" | "system";

export interface AuditEventInput {
  eventType: string;
  actorType: AuditActorType;
  actorId: string;
  action: string;
  subjectType: string;
  subjectId: string;
  beforeHash?: string;
  afterHash?: string;
  policyVersionId?: string;
  requestId: string;
  ipAddress?: string;
  userAgent?: string;
  details?: Record<string, unknown>;
}

export interface AuditEventRecord {
  id: string;
  eventType: string;
  actorType: AuditActorType;
  actorId: string;
  action: string;
  subjectType: string;
  subjectId: string;
  requestId: string;
  createdAt: string;
}

function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new ValidationError(`${field} is required`, { field });
  }
  return trimmed;
}

export function writeAuditEvent(db: FoundationDatabase, input: AuditEventInput): AuditEventRecord {
  const id = newId("aud");
  const createdAt = nowIso();

  db.prepare(
    `INSERT INTO audit_events (
       id, event_type, actor_type, actor_id, action, subject_type, subject_id,
       before_hash, after_hash, policy_version_id, request_id, ip_address,
       user_agent, details_json
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    requireText(input.eventType, "eventType"),
    input.actorType,
    requireText(input.actorId, "actorId"),
    requireText(input.action, "action"),
    requireText(input.subjectType, "subjectType"),
    requireText(input.subjectId, "subjectId"),
    input.beforeHash ?? null,
    input.afterHash ?? null,
    input.policyVersionId ?? null,
    requireText(input.requestId, "requestId"),
    input.ipAddress ?? null,
    input.userAgent ?? null,
    JSON.stringify(redactRecord(input.details ?? {})),
  );

  return {
    id,
    eventType: input.eventType,
    actorType: input.actorType,
    actorId: input.actorId,
    action: input.action,
    subjectType: input.subjectType,
    subjectId: input.subjectId,
    requestId: input.requestId,
    createdAt,
  };
}

export function getAuditEventsByRequestId(
  db: FoundationDatabase,
  requestId: string,
): AuditEventRecord[] {
  const rows = db
    .prepare(
      `SELECT id, event_type, actor_type, actor_id, action, subject_type,
              subject_id, request_id, created_at
       FROM audit_events
       WHERE request_id = ?
       ORDER BY created_at ASC`,
    )
    .all(requestId) as unknown as Array<{
    id: string;
    event_type: string;
    actor_type: AuditActorType;
    actor_id: string;
    action: string;
    subject_type: string;
    subject_id: string;
    request_id: string;
    created_at: string;
  }>;

  return rows.map((row) => ({
    id: row.id,
    eventType: row.event_type,
    actorType: row.actor_type,
    actorId: row.actor_id,
    action: row.action,
    subjectType: row.subject_type,
    subjectId: row.subject_id,
    requestId: row.request_id,
    createdAt: row.created_at,
  }));
}
