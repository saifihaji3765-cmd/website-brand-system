import type { FoundationDatabase } from "./database.js";

export function withTransaction<T>(db: FoundationDatabase, operation: () => T): T {
  db.exec("BEGIN IMMEDIATE;");
  try {
    const result = operation();
    db.exec("COMMIT;");
    return result;
  } catch (error) {
    db.exec("ROLLBACK;");
    throw error;
  }
}
