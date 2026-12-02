import { describe, expect, it } from "vitest";

import {
  ConfigurationError,
  createLogger,
  parseFoundationConfig,
  redact,
  redactText,
} from "../src/index.js";

describe("typed configuration", () => {
  it("parses a complete environment", () => {
    expect(
      parseFoundationConfig({
        NODE_ENV: "test",
        APP_URL: "https://example.test",
        DATABASE_PATH: "./.data/test.db",
        LOG_LEVEL: "warn",
      }),
    ).toEqual({
      NODE_ENV: "test",
      APP_URL: "https://example.test/",
      DATABASE_PATH: "./.data/test.db",
      LOG_LEVEL: "warn",
    });
  });

  it("fails fast on missing or invalid values", () => {
    expect(() => parseFoundationConfig({})).toThrow(ConfigurationError);
    expect(() =>
      parseFoundationConfig({
        APP_URL: "not-a-url",
        DATABASE_PATH: "db.sqlite",
      }),
    ).toThrow(/APP_URL/);
    expect(() =>
      parseFoundationConfig({
        APP_URL: "https://example.test",
        DATABASE_PATH: "db.sqlite",
        NODE_ENV: "staging",
      }),
    ).toThrow(/NODE_ENV/);
    expect(() =>
      parseFoundationConfig({
        APP_URL: "https://example.test",
        DATABASE_PATH: "db.sqlite",
        LOG_LEVEL: "verbose",
      }),
    ).toThrow(/LOG_LEVEL/);
  });
});

describe("redaction", () => {
  it("redacts keyed secrets, emails and token patterns", () => {
    expect(
      redact({
        password: "hunter2",
        nested: {
          authorization: "Bearer abc.def",
          email: "person@example.com",
          safe: "visible",
        },
      }),
    ).toEqual({
      password: "[REDACTED]",
      nested: {
        authorization: "[REDACTED]",
        email: "[REDACTED_EMAIL]",
        safe: "visible",
      },
    });

    expect(redactText("token sk-1234567890abcdef and owner@example.com")).toBe(
      "token [REDACTED_API_KEY] and [REDACTED_EMAIL]",
    );
  });

  it("handles circular structures without throwing", () => {
    const value: Record<string, unknown> = { safe: true };
    value.self = value;
    expect(redact(value)).toEqual({ safe: true, self: "[CIRCULAR]" });
  });
});

describe("structured logging", () => {
  it("emits redacted JSON with a correlation ID", () => {
    const lines: string[] = [];
    const logger = createLogger({
      level: "debug",
      sink: (line) => lines.push(line),
      context: { component: "foundation" },
      now: () => "2026-12-02T00:00:00.000Z",
    }).withRequestId("req-123");

    logger.info("Authorization failed for owner@example.com", {
      token: "secret-token",
      nested: { password: "hunter2" },
    });

    expect(lines).toHaveLength(1);
    const entry = JSON.parse(lines[0] ?? "{}") as {
      timestamp: string;
      level: string;
      message: string;
      requestId: string;
      context: Record<string, unknown>;
    };

    expect(entry.timestamp).toBe("2026-12-02T00:00:00.000Z");
    expect(entry.level).toBe("info");
    expect(entry.requestId).toBe("req-123");
    expect(entry.message).toContain("[REDACTED_EMAIL]");
    expect(entry.context).toMatchObject({
      component: "foundation",
      token: "[REDACTED]",
      nested: { password: "[REDACTED]" },
    });
    expect(lines[0]).not.toContain("secret-token");
    expect(lines[0]).not.toContain("hunter2");
  });

  it("honours the configured level", () => {
    const lines: string[] = [];
    const logger = createLogger({
      level: "warn",
      sink: (line) => lines.push(line),
    });
    logger.debug("hidden");
    logger.info("hidden");
    logger.warn("shown");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "{}").level).toBe("warn");
  });
});
