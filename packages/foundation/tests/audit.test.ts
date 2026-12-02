import { describe, expect, it } from "vitest";

import { getAuditEventsByRequestId, writeAuditEvent } from "../src/index.js";
import { createTestDatabase } from "./helpers.js";

describe("append-only audit trail", () => {
  it("records correlated, redacted audit events", () => {
    const db = createTestDatabase();
    const event = writeAuditEvent(db, {
      eventType: "test_event",
      actorType: "agent",
      actorId: "agent-1",
      action: "test.action",
      subjectType: "invoice",
      subjectId: "inv-1",
      requestId: "req-shared",
      policyVersionId: undefined,
      details: {
        reason: "Synthetic test",
        token: "secret-token",
        nested: { email: "person@example.com" },
      },
    });

    expect(event.requestId).toBe("req-shared");
    const events = getAuditEventsByRequestId(db, "req-shared");
    expect(events).toHaveLength(1);
    expect(events[0]?.eventType).toBe("test_event");

    const raw = db.prepare("SELECT details_json FROM audit_events WHERE id = ?").get(event.id) as {
      details_json: string;
    };
    expect(raw.details_json).toContain("[REDACTED]");
    expect(raw.details_json).toContain("[REDACTED_EMAIL]");
    expect(raw.details_json).not.toContain("secret-token");
    expect(raw.details_json).not.toContain("person@example.com");

    expect(() =>
      db.prepare("UPDATE audit_events SET action = 'changed' WHERE id = ?").run(event.id),
    ).toThrow(/append-only/);
    expect(() => db.prepare("DELETE FROM audit_events WHERE id = ?").run(event.id)).toThrow(
      /append-only/,
    );

    db.close();
  });
});
