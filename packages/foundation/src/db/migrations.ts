import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";

import type { FoundationDatabase } from "./database.js";
import { MigrationError } from "../errors.js";
import { nowIso } from "../time.js";

export const MIGRATIONS_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

export interface MigrationFile {
  version: number;
  name: string;
  filename: string;
  sql: string;
  checksum: string;
}

export interface MigrationResult {
  applied: number[];
  alreadyApplied: number[];
  currentVersion: number;
}

interface AppliedMigrationRow {
  version: number;
  name: string;
  checksum: string;
}

const MIGRATION_FILE_PATTERN = /^(\d+)[_-](.+)\.sql$/;

function ensureMigrationsTable(db: FoundationDatabase): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      checksum TEXT NOT NULL,
      applied_at TEXT NOT NULL,
      execution_ms INTEGER NOT NULL
    );
  `);
}

function checksum(sql: string): string {
  return createHash("sha256").update(sql).digest("hex");
}

export function listMigrationFiles(directory: string = MIGRATIONS_DIR): MigrationFile[] {
  if (!existsSync(directory)) {
    throw new MigrationError(`Migration directory does not exist: ${directory}`);
  }

  return readdirSync(directory)
    .map((filename) => {
      const match = filename.match(MIGRATION_FILE_PATTERN);
      if (!match) {
        return undefined;
      }

      const version = Number.parseInt(match[1] ?? "", 10);
      const name = match[2] ?? filename;
      if (!Number.isSafeInteger(version) || version < 1) {
        throw new MigrationError(`Invalid migration version in ${filename}`);
      }

      const sql = readFileSync(path.join(directory, filename), "utf8");
      return { version, name, filename, sql, checksum: checksum(sql) };
    })
    .filter((file): file is MigrationFile => file !== undefined)
    .sort((left, right) => left.version - right.version);
}

function appliedMigrations(db: FoundationDatabase): Map<number, AppliedMigrationRow> {
  const rows = db
    .prepare("SELECT version, name, checksum FROM schema_migrations ORDER BY version ASC")
    .all() as unknown as AppliedMigrationRow[];
  return new Map(rows.map((row) => [row.version, row]));
}

function currentVersion(db: FoundationDatabase): number {
  const row = db
    .prepare("SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations")
    .get() as { version?: number } | undefined;
  return row?.version ?? 0;
}

export function runMigrations(
  db: FoundationDatabase,
  directory: string = MIGRATIONS_DIR,
): MigrationResult {
  ensureMigrationsTable(db);
  const applied = appliedMigrations(db);
  const files = listMigrationFiles(directory);
  const appliedNow: number[] = [];
  const alreadyApplied: number[] = [];

  for (const file of files) {
    const existing = applied.get(file.version);
    if (existing) {
      if (existing.checksum !== file.checksum) {
        throw new MigrationError(
          `Migration checksum mismatch for version ${file.version} (${file.filename})`,
        );
      }
      alreadyApplied.push(file.version);
      continue;
    }

    const startedAt = Date.now();
    db.exec("BEGIN IMMEDIATE;");
    try {
      db.exec(file.sql);
      db.prepare(
        `INSERT INTO schema_migrations (version, name, checksum, applied_at, execution_ms)
         VALUES (?, ?, ?, ?, ?)`,
      ).run(file.version, file.name, file.checksum, nowIso(), Date.now() - startedAt);
      db.exec("COMMIT;");
      appliedNow.push(file.version);
    } catch (error) {
      db.exec("ROLLBACK;");
      throw new MigrationError(`Migration ${file.filename} failed`, error);
    }
  }

  return {
    applied: appliedNow,
    alreadyApplied,
    currentVersion: currentVersion(db),
  };
}

export function getAppliedMigrations(db: FoundationDatabase): AppliedMigrationRow[] {
  ensureMigrationsTable(db);
  return db
    .prepare("SELECT version, name, checksum FROM schema_migrations ORDER BY version ASC")
    .all() as unknown as AppliedMigrationRow[];
}
