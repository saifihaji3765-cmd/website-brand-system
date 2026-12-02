import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

import { getFoundationConfig, type ConfigEnvironment } from "../config.js";
import { openDatabase } from "./database.js";
import { runMigrations } from "./migrations.js";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const env: ConfigEnvironment = {
  ...process.env,
  APP_URL: process.env.APP_URL ?? "http://127.0.0.1:3000",
  DATABASE_PATH: process.env.DATABASE_PATH ?? "./.data/foundation.db",
};
const config = getFoundationConfig(env);

if (config.DATABASE_PATH !== ":memory:") {
  mkdirSync(path.dirname(path.resolve(config.DATABASE_PATH)), { recursive: true });
}

const db = openDatabase(config.DATABASE_PATH);
try {
  const result = runMigrations(db);
  console.log(
    JSON.stringify({
      database: config.DATABASE_PATH,
      applied: result.applied,
      alreadyApplied: result.alreadyApplied,
      currentVersion: result.currentVersion,
    }),
  );
} finally {
  db.close();
}
