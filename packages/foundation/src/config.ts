import { ConfigurationError } from "./errors.js";

const LOG_LEVELS = ["debug", "info", "warn", "error"] as const;
const NODE_ENVIRONMENTS = ["development", "test", "production"] as const;

export type LogLevel = (typeof LOG_LEVELS)[number];
export type NodeEnvironment = (typeof NODE_ENVIRONMENTS)[number];

export interface FoundationConfig {
  NODE_ENV: NodeEnvironment;
  APP_URL: string;
  DATABASE_PATH: string;
  LOG_LEVEL: LogLevel;
}

export type ConfigEnvironment = Record<string, string | undefined>;

function fail(message: string): never {
  throw new ConfigurationError(`Invalid configuration: ${message}`);
}

function parseUrl(value: string | undefined): string {
  if (!value) {
    return fail("APP_URL is required");
  }
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") {
      fail("APP_URL must use http or https");
    }
    return url.toString();
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Invalid configuration:")) {
      throw error;
    }
    return fail("APP_URL must be a valid URL");
  }
}

export function parseFoundationConfig(env: ConfigEnvironment): FoundationConfig {
  const nodeEnv = env.NODE_ENV ?? "development";
  if (!NODE_ENVIRONMENTS.includes(nodeEnv as NodeEnvironment)) {
    fail(`NODE_ENV must be one of ${NODE_ENVIRONMENTS.join(", ")}`);
  }

  const logLevel = env.LOG_LEVEL ?? "info";
  if (!LOG_LEVELS.includes(logLevel as LogLevel)) {
    fail(`LOG_LEVEL must be one of ${LOG_LEVELS.join(", ")}`);
  }

  const databasePath = env.DATABASE_PATH?.trim();
  if (!databasePath) {
    fail("DATABASE_PATH is required");
  }
  if (databasePath.includes("\0")) {
    fail("DATABASE_PATH contains an invalid character");
  }

  return {
    NODE_ENV: nodeEnv as NodeEnvironment,
    APP_URL: parseUrl(env.APP_URL),
    DATABASE_PATH: databasePath,
    LOG_LEVEL: logLevel as LogLevel,
  };
}

export function getFoundationConfig(env: ConfigEnvironment = process.env): FoundationConfig {
  return parseFoundationConfig(env);
}
