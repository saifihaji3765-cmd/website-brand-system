import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import type { FoundationDatabase } from "./database.js";

export interface BackupResult {
  path: string;
  sizeBytes: number;
  checksum: string;
}

function quoteSqlString(value: string): string {
  return `'${value.replaceAll("'", "''")}'`;
}

export function backupDatabase(db: FoundationDatabase, destination: string): BackupResult {
  const absoluteDestination = path.resolve(destination);
  mkdirSync(path.dirname(absoluteDestination), { recursive: true });

  // VACUUM INTO creates a consistent standalone copy without relying on a
  // filesystem copy of WAL/database sidecar files.
  db.exec(`VACUUM INTO ${quoteSqlString(absoluteDestination)}`);

  const bytes = readFileSync(absoluteDestination);
  return {
    path: absoluteDestination,
    sizeBytes: statSync(absoluteDestination).size,
    checksum: createHash("sha256").update(bytes).digest("hex"),
  };
}

export function backupChecksum(filePath: string): string {
  return createHash("sha256").update(readFileSync(filePath)).digest("hex");
}
