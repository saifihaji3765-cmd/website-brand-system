import { describe, expect, it } from "vitest";

import { recordAgentAction, sha256 } from "../src/index.js";
import { createTestDatabase, seedFoundation, subjectHash } from "./helpers.js";

describe("schema integrity", () => {
  it("creates all Phase 1 tables and enables foreign keys", () => {
    const db = createTestDatabase();

    const tables = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => (row as { name: string }).name);

    expect(tables).toEqual(
      expect.arrayContaining([
        "agent_actions",
        "agents",
        "audit_events",
        "authorization_requests",
        "incidents",
        "policies",
        "policy_versions",
        "schema_migrations",
        "system_health_events",
        "tasks",
      ]),
    );

    expect(db.prepare("PRAGMA foreign_keys").get()).toEqual({ foreign_keys: 1 });
    db.close();
  });

  it("rejects orphaned references and invalid agent authority classes", () => {
    const db = createTestDatabase();

    expect(() =>
      db
        .prepare(
          `INSERT INTO agents (id, key, name, purpose, current_policy_version_id)
           VALUES ('agt_orphan', 'orphan', 'Orphan', 'Test', 'pv_missing')`,
        )
        .run(),
    ).toThrow(/FOREIGN KEY/i);

    expect(() =>
      db
        .prepare(
          `INSERT INTO agents (id, key, name, purpose, authority_class)
           VALUES ('agt_b', 'agent-b', 'Agent B', 'Test', 'B')`,
        )
        .run(),
    ).toThrow(/CHECK/i);

    db.close();
  });

  it("enforces task idempotency and retry bounds", () => {
    const { db, agentId, policyVersionId } = seedFoundation(createTestDatabase());
    const insertTask = db.prepare(
      `INSERT INTO tasks (
         id, agent_id, policy_version_id, type, objective, idempotency_key,
         request_id, attempts, max_attempts
       ) VALUES (?, ?, ?, 'test', 'Test', ?, ?, ?, ?)`,
    );

    insertTask.run("tsk_1", agentId, policyVersionId, "idem-1", "req-1", 1, 2);
    expect(() =>
      insertTask.run("tsk_2", agentId, policyVersionId, "idem-1", "req-2", 0, 2),
    ).toThrow(/UNIQUE/i);
    expect(() =>
      insertTask.run("tsk_3", agentId, policyVersionId, "idem-2", "req-3", 4, 4),
    ).toThrow(/CHECK/i);
    expect(() =>
      insertTask.run("tsk_4", agentId, policyVersionId, "idem-3", "req-4", 0, 4),
    ).toThrow(/CHECK/i);

    db.close();
  });

  it("preserves append-only audit evidence", () => {
    const { db } = seedFoundation(createTestDatabase());
    db.prepare(
      `INSERT INTO audit_events (
         id, event_type, actor_type, actor_id, action, subject_type, subject_id, request_id
       ) VALUES ('aud_1', 'test', 'system', 'test', 'test.action', 'test', '1', 'req-audit')`,
    ).run();

    expect(() => db.exec("UPDATE audit_events SET action = 'changed' WHERE id = 'aud_1'")).toThrow(
      /append-only/,
    );
    expect(() => db.exec("DELETE FROM audit_events WHERE id = 'aud_1'")).toThrow(/append-only/);

    db.close();
  });

  it("keeps authorization records single-use and hash-bound", () => {
    const { db } = seedFoundation(createTestDatabase());
    db.prepare(
      `INSERT INTO authorization_requests (
         id, action_type, amount_minor, currency, counterparty, purpose,
         subject_type, subject_id, subject_hash, requested_by_type,
         requested_by_id, expires_at
       ) VALUES (
         'authz_1', 'charge', 100, 'USD', 'Vendor', 'Test',
         'invoice', 'inv_1', ?, 'agent', 'agent-1', '2099-01-01T00:00:00.000Z'
       )`,
    ).run(subjectHash("invoice-1"));

    expect(() =>
      db
        .prepare(
          `INSERT INTO authorization_requests (
             id, action_type, amount_minor, currency, counterparty, purpose,
             subject_type, subject_id, subject_hash, requested_by_type,
             requested_by_id, expires_at, status, authorized_by_type,
             authorized_by_id, authorized_at
           ) VALUES (
             'authz_2', 'charge', 100, 'USD', 'Vendor', 'Test',
             'invoice', 'inv_1', ?, 'agent', 'same-id', '2099-01-01T00:00:00.000Z',
             'authorized', 'owner', 'same-id', '2026-01-01T00:00:00.000Z'
           )`,
        )
        .run(subjectHash("invoice-1")),
    ).toThrow(/CHECK/i);

    db.close();
  });

  it("rejects direct update and delete of policy versions", () => {
    const { db, policyVersionId } = seedFoundation(createTestDatabase());

    expect(() =>
      db
        .prepare(`UPDATE policy_versions SET content_json = '{}' WHERE id = ?`)
        .run(policyVersionId),
    ).toThrow(/append-only/);
    expect(() =>
      db.prepare(`DELETE FROM policy_versions WHERE id = ?`).run(policyVersionId),
    ).toThrow(/append-only/);

    db.close();
  });

  it("blocks actions when policy content does not match its recorded hash", () => {
    const db = createTestDatabase();
    db.prepare(
      `INSERT INTO policies (id, key, name) VALUES ('pol_hash', 'hash-policy', 'Hash')`,
    ).run();
    db.prepare(
      `INSERT INTO policy_versions (
         id, policy_id, version, status, content_json, content_hash, authored_by, approved_by
       ) VALUES ('pv_hash', 'pol_hash', 1, 'active', ?, ?, 'author', 'owner')`,
    ).run('{"routineActions":["crm.read"]}', "0".repeat(64));
    db.prepare(
      `INSERT INTO agents (
         id, key, name, purpose, current_policy_version_id, tool_allowlist_json, data_scope_json
       ) VALUES ('agt_hash', 'hash-agent', 'Hash agent', 'Test', 'pv_hash', '["crm.read"]', '{"scopes":["crm"]}')`,
    ).run();

    const action = recordAgentAction(db, {
      agentId: "agt_hash",
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-1",
      requestId: "req-policy-hash",
      toolName: "crm.read",
      requestedDataScopes: ["crm"],
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/hash/i);
    db.close();
  });

  it("fails closed when active policy content has no valid routineActions", () => {
    const db = createTestDatabase();
    const content = JSON.stringify({ routineActions: "crm.read" });
    db.prepare(
      `INSERT INTO policies (id, key, name) VALUES ('pol_bad', 'bad-policy', 'Bad')`,
    ).run();
    db.prepare(
      `INSERT INTO policy_versions (
         id, policy_id, version, status, content_json, content_hash, authored_by, approved_by
       ) VALUES ('pv_bad', 'pol_bad', 1, 'active', ?, ?, 'author', 'owner')`,
    ).run(content, sha256(content));
    db.prepare(
      `INSERT INTO agents (
         id, key, name, purpose, current_policy_version_id, tool_allowlist_json, data_scope_json
       ) VALUES ('agt_bad', 'bad-agent', 'Bad agent', 'Test', 'pv_bad', '["crm.read"]', '{"scopes":["crm"]}')`,
    ).run();

    const action = recordAgentAction(db, {
      agentId: "agt_bad",
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-1",
      requestId: "req-policy-shape",
      toolName: "crm.read",
      requestedDataScopes: ["crm"],
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/routineActions/);
    db.close();
  });
});
