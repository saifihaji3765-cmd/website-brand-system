import path from "node:path";

import { defineConfig, devices } from "@playwright/test";

const appUrl = process.env.APP_URL ?? "http://127.0.0.1:3000";
const parsedAppUrl = new URL(appUrl);
const port = parsedAppUrl.port || (parsedAppUrl.protocol === "https:" ? "443" : "80");
const databasePath = process.env.DATABASE_PATH ?? path.resolve(process.cwd(), "../../.data/e2e.db");

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./test-results",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 1,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: parsedAppUrl.origin,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run start -- --hostname ${parsedAppUrl.hostname} --port ${port}`,
    url: parsedAppUrl.origin,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      NODE_ENV: "production",
      APP_URL: parsedAppUrl.origin,
      DATABASE_PATH: databasePath,
    },
  },
});
