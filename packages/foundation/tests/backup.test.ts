import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import {
  backupChecksum,
  backupDatabase,
  openDatabase,
  runMigrations,
  writeAuditEvent,
} from "../src/index.js";
import { seedFoundation, subjectHash } from "./helpers.js";

describe("database backup and restoration", () => {
  it("creates a consistent standalone backup with a matching checksum", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "foundation-backup-"));
    const sourcePath = path.join(directory, "source.db");
    const destinationPath = path.join(directory, "restore", "backup.db");

    const source = openDatabase(sourcePath);
    source.exec("PRAGMA wal_autocheckpoint = 1;");
    runMigrations(source);
    const { db, policyId } = seedFoundation(source);
    writeAuditEvent(db, {
      eventType: "backup_test",
      actorType: "system",
      actorId: "test",
      action: "backup.test",
      subjectType: "policy",
      subjectId: policyId,
      requestId: "req-backup",
      details: { token: "must-not-appear" },
    });

    const result = backupDatabase(source, destinationPath);
    expect(result.path).toBe(destinationPath);
    expect(result.sizeBytes).toBeGreaterThan(0);
    expect(result.checksum).toMatch(/^[a-f0-9]{64}$/);
    expect(backupChecksum(destinationPath)).toBe(result.checksum);
    source.close();

    const restored = openDatabase(destinationPath);
    const restoredPolicy = restored
      .prepare("SELECT id FROM policies WHERE id = ?")
      .get(policyId) as { id: string } | undefined;
    expect(restoredPolicy?.id).toBe(policyId);

    const audit = restored
      .prepare("SELECT details_json FROM audit_events WHERE request_id = 'req-backup'")
      .get() as { details_json: string } | undefined;
    expect(audit?.details_json).toContain("[REDACTED]");
    expect(audit?.details_json).not.toContain("must-not-appear");

    const integrity = restored.prepare("PRAGMA integrity_check").get() as
      { integrity_check?: string } | undefined;
    expect(integrity?.integrity_check).toBe("ok");
    restored.close();
  });

  it("stores authorization hashes, not raw invoice data, in the backup", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "foundation-backup-hash-"));
    const sourcePath = path.join(directory, "source.db");
    const destinationPath = path.join(directory, "backup.db");
    const source = openDatabase(sourcePath);
    runMigrations(source);
    source
      .prepare(
        `INSERT INTO authorization_requests (
           id, action_type, amount_minor, currency, counterparty, purpose,
           subject_type, subject_id, subject_hash, requested_by_type,
           requested_by_id, expires_at
         ) VALUES (
           'authz_hash', 'charge', 100, 'USD', 'Vendor', 'Test',
           'invoice', 'inv_1', ?, 'agent', 'agent-1', '2099-01-01T00:00:00.000Z'
         )`,
      )
      .run(subjectHash("invoice"));
    backupDatabase(source, destinationPath);
    source.close();

    const restored = openDatabase(destinationPath);
    const row = restored
      .prepare("SELECT subject_hash FROM authorization_requests WHERE id = 'authz_hash'")
      .get() as { subject_hash: string };
    expect(row.subject_hash).toHaveLength(64);
    expect(row.subject_hash).toBe(subjectHash("invoice"));
    restored.close();
  });
});
