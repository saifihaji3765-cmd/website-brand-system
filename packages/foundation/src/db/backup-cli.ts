import { existsSync } from "node:fs";

import { getFoundationConfig, type ConfigEnvironment } from "../config.js";
import { backupDatabase } from "./backup.js";
import { openDatabase } from "./database.js";

if (existsSync(".env")) {
  process.loadEnvFile(".env");
}

const destination = process.argv[2];
if (!destination) {
  console.error("usage: npm run db:backup -- <destination.db>");
  process.exit(2);
}

const env: ConfigEnvironment = {
  ...process.env,
  APP_URL: process.env.APP_URL ?? "http://127.0.0.1:3000",
  DATABASE_PATH: process.env.DATABASE_PATH ?? "./.data/foundation.db",
};
const config = getFoundationConfig(env);

if (config.DATABASE_PATH === ":memory:" || !existsSync(config.DATABASE_PATH)) {
  console.error(`database does not exist: ${config.DATABASE_PATH}`);
  process.exit(2);
}

const db = openDatabase(config.DATABASE_PATH);
try {
  const result = backupDatabase(db, destination);
  console.log(JSON.stringify(result));
} finally {
  db.close();
}
