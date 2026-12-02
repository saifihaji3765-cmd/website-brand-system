import type { FoundationDatabase } from "./db/database.js";
import { redactText } from "./logging/redaction.js";
import { newId } from "./ids.js";
import { nowIso } from "./time.js";

export type HealthStatus = "healthy" | "degraded" | "unhealthy";

export interface HealthCheckInput {
  component: string;
  checkType: string;
  requestId: string;
  details?: Record<string, unknown>;
}

export interface HealthEventRecord {
  id: string;
  component: string;
  checkType: string;
  status: HealthStatus;
  message: string;
  latencyMs: number | null;
  observedAt: string;
}

export function recordHealthEvent(
  db: FoundationDatabase,
  input: HealthCheckInput & {
    status: HealthStatus;
    message?: string;
    latencyMs?: number | null;
  },
): HealthEventRecord {
  const id = newId("hlt");
  const observedAt = nowIso();
  const message = redactText(input.message ?? "");
  const latencyMs =
    input.latencyMs === undefined || input.latencyMs === null
      ? null
      : Math.max(0, Math.round(input.latencyMs));

  db.prepare(
    `INSERT INTO system_health_events (
       id, component, check_type, status, message, latency_ms, request_id,
       details_json, observed_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    id,
    input.component,
    input.checkType,
    input.status,
    message,
    latencyMs,
    input.requestId,
    JSON.stringify(input.details ?? {}),
    observedAt,
  );

  return {
    id,
    component: input.component,
    checkType: input.checkType,
    status: input.status,
    message,
    latencyMs,
    observedAt,
  };
}

export function checkDatabaseHealth(
  db: FoundationDatabase,
  input: HealthCheckInput,
): HealthEventRecord {
  const startedAt = Date.now();
  try {
    const row = db.prepare("SELECT 1 AS ok").get() as { ok?: number } | undefined;
    const latencyMs = Date.now() - startedAt;
    const healthy = row?.ok === 1;
    return recordHealthEvent(db, {
      ...input,
      status: healthy ? "healthy" : "unhealthy",
      message: healthy ? "Database responded" : "Database returned an unexpected result",
      latencyMs,
    });
  } catch (error) {
    return recordHealthEvent(db, {
      ...input,
      status: "unhealthy",
      message: error instanceof Error ? error.message : "Database check failed",
      latencyMs: Date.now() - startedAt,
    });
  }
}

export function hasFoundationSchema(db: FoundationDatabase): boolean {
  const row = db
    .prepare(
      `SELECT name FROM sqlite_master
       WHERE type = 'table' AND name = 'system_health_events'`,
    )
    .get() as { name?: string } | undefined;
  return row?.name === "system_health_events";
}

export function getLatestHealthEvent(
  db: FoundationDatabase,
  component: string,
): HealthEventRecord | undefined {
  const row = db
    .prepare(
      `SELECT id, component, check_type, status, message, latency_ms, observed_at
       FROM system_health_events
       WHERE component = ?
       ORDER BY observed_at DESC, created_at DESC
       LIMIT 1`,
    )
    .get(component) as
    | {
        id: string;
        component: string;
        check_type: string;
        status: HealthStatus;
        message: string;
        latency_ms: number | null;
        observed_at: string;
      }
    | undefined;
  if (!row) {
    return undefined;
  }
  return {
    id: row.id,
    component: row.component,
    checkType: row.check_type,
    status: row.status,
    message: row.message,
    latencyMs: row.latency_ms,
    observedAt: row.observed_at,
  };
}
