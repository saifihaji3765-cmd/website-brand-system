import { DatabaseSync } from "node:sqlite";

export type FoundationDatabase = DatabaseSync;

export function openDatabase(filename: string): FoundationDatabase {
  const db = new DatabaseSync(filename, {
    timeout: 5_000,
    enableForeignKeyConstraints: true,
  });

  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");

  if (filename !== ":memory:") {
    db.exec("PRAGMA journal_mode = WAL;");
    db.exec("PRAGMA synchronous = NORMAL;");
  }

  return db;
}

export function closeDatabase(db: FoundationDatabase): void {
  db.close();
}

export function assertForeignKeysEnabled(db: FoundationDatabase): void {
  const row = db.prepare("PRAGMA foreign_keys").get() as { foreign_keys?: number } | undefined;
  if (row?.foreign_keys !== 1) {
    throw new Error("SQLite foreign key enforcement is not enabled");
  }
}
