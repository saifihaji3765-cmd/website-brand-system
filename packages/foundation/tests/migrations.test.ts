import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { MigrationError, getAppliedMigrations, openDatabase, runMigrations } from "../src/index.js";

describe("migration runner", () => {
  it("applies the foundation schema once and is idempotent", () => {
    const db = openDatabase(":memory:");

    const first = runMigrations(db);
    expect(first.applied).toEqual([1, 2]);
    expect(first.alreadyApplied).toEqual([]);
    expect(first.currentVersion).toBe(2);
    expect(getAppliedMigrations(db)).toHaveLength(2);

    const second = runMigrations(db);
    expect(second.applied).toEqual([]);
    expect(second.alreadyApplied).toEqual([1, 2]);
    expect(second.currentVersion).toBe(2);

    db.close();
  });

  it("rejects changed SQL after a migration has been applied", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "foundation-migration-"));
    const migrationPath = path.join(directory, "0001_test.sql");
    writeFileSync(migrationPath, "CREATE TABLE sample (id TEXT PRIMARY KEY);");

    const db = openDatabase(":memory:");
    expect(runMigrations(db, directory).applied).toEqual([1]);

    writeFileSync(migrationPath, "CREATE TABLE sample (id TEXT PRIMARY KEY, extra TEXT);");
    expect(() => runMigrations(db, directory)).toThrow(MigrationError);
    expect(() => runMigrations(db, directory)).toThrow(/checksum mismatch/i);

    db.close();
  });

  it("rolls back a failed migration and preserves the last good version", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "foundation-migration-rollback-"));
    writeFileSync(
      path.join(directory, "0001_good.sql"),
      "CREATE TABLE good_table (id TEXT PRIMARY KEY);",
    );
    writeFileSync(
      path.join(directory, "0002_bad.sql"),
      "CREATE TABLE bad_table (id TEXT PRIMARY KEY);\nTHIS IS NOT SQL;",
    );

    const db = openDatabase(":memory:");
    expect(() => runMigrations(db, directory)).toThrow(MigrationError);
    expect(getAppliedMigrations(db).map((migration) => migration.version)).toEqual([1]);

    const good = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'good_table'")
      .get();
    const bad = db
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'bad_table'")
      .get();
    expect(good).toBeDefined();
    expect(bad).toBeUndefined();

    db.close();
  });
});
