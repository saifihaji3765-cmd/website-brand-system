import { describe, expect, it } from "vitest";

import {
  ConflictError,
  checkDatabaseHealth,
  createIncident,
  getLatestHealthEvent,
  transitionIncident,
  verifyIncident,
} from "../src/index.js";
import { createTestDatabase } from "./helpers.js";

describe("incident lifecycle", () => {
  function createVerifyingIncident(db: ReturnType<typeof createTestDatabase>) {
    const incident = createIncident(db, {
      title: "Test incident",
      severity: "S2",
      scope: "foundation",
      customerImpact: "Test only",
      customerSafeSummary: "Contact security@example.com for updates",
      fixAuthor: "fixer",
      requestId: "req-incident",
    });
    transitionIncident(db, {
      incidentId: incident.id,
      to: "assigned",
      actorType: "system",
      actorId: "foundation",
      requestId: "req-1",
      reason: "Assign",
    });
    transitionIncident(db, {
      incidentId: incident.id,
      to: "investigating",
      actorType: "staff",
      actorId: "responder",
      requestId: "req-2",
      reason: "Investigate",
    });
    transitionIncident(db, {
      incidentId: incident.id,
      to: "mitigating",
      actorType: "staff",
      actorId: "fixer",
      requestId: "req-3",
      reason: "Mitigate",
    });
    transitionIncident(db, {
      incidentId: incident.id,
      to: "verifying",
      actorType: "staff",
      actorId: "fixer",
      requestId: "req-4",
      reason: "Ready for verification",
    });
    return incident;
  }

  it("refuses resolution before successful verification", () => {
    const db = createTestDatabase();
    const incident = createVerifyingIncident(db);

    expect(() =>
      transitionIncident(db, {
        incidentId: incident.id,
        to: "resolved",
        actorType: "system",
        actorId: "foundation",
        requestId: "req-resolve",
        reason: "Close it",
      }),
    ).toThrow(ConflictError);

    db.close();
  });

  it("requires an independent verifier and evidence", () => {
    const db = createTestDatabase();
    const incident = createVerifyingIncident(db);

    expect(() =>
      verifyIncident(db, {
        incidentId: incident.id,
        verifiedBy: "fixer",
        passed: true,
        evidence: { check: "health" },
        requestId: "req-self-verify",
      }),
    ).toThrow(ConflictError);

    expect(() =>
      verifyIncident(db, {
        incidentId: incident.id,
        verifiedBy: "reviewer",
        passed: true,
        evidence: {},
        requestId: "req-no-evidence",
      }),
    ).toThrow(/evidence/i);

    const resolved = verifyIncident(db, {
      incidentId: incident.id,
      verifiedBy: "reviewer",
      passed: true,
      evidence: { health: "healthy", requestId: "req-check" },
      requestId: "req-verify",
      summary: "Verified with synthetic check",
    });
    expect(resolved.status).toBe("resolved");
    expect(resolved.verificationStatus).toBe("pass");

    const closed = transitionIncident(db, {
      incidentId: incident.id,
      to: "closed",
      actorType: "owner",
      actorId: "owner-1",
      requestId: "req-close",
      reason: "Verified resolution accepted",
    });
    expect(closed.status).toBe("closed");

    db.close();
  });

  it("prevents direct SQL bypass of verification for resolution", () => {
    const db = createTestDatabase();
    const incident = createIncident(db, {
      title: "Direct update test",
      severity: "S3",
      scope: "foundation",
      customerImpact: "None",
      requestId: "req-direct",
    });

    expect(() =>
      db
        .prepare(
          `UPDATE incidents SET status = 'resolved', resolved_at = '2026-01-01T00:00:00.000Z'
           WHERE id = ?`,
        )
        .run(incident.id),
    ).toThrow(/CHECK/i);

    db.close();
  });

  it("rejects direct modification of verified and closed incident evidence", () => {
    const db = createTestDatabase();
    const incident = createVerifyingIncident(db);

    verifyIncident(db, {
      incidentId: incident.id,
      verifiedBy: "reviewer",
      passed: true,
      evidence: { health: "healthy" },
      requestId: "req-immutable-verify",
      summary: "Verified evidence",
    });

    expect(() =>
      db
        .prepare(`UPDATE incidents SET resolution_evidence_json = '{"tampered":true}' WHERE id = ?`)
        .run(incident.id),
    ).toThrow(/immutable/);
    expect(() =>
      db
        .prepare(`UPDATE incidents SET customer_safe_summary = 'tampered' WHERE id = ?`)
        .run(incident.id),
    ).toThrow(/immutable/);

    transitionIncident(db, {
      incidentId: incident.id,
      to: "closed",
      actorType: "owner",
      actorId: "owner-1",
      requestId: "req-immutable-close",
      reason: "Verified resolution accepted",
    });

    expect(() =>
      db
        .prepare(`UPDATE incidents SET resolution_summary = 'tampered' WHERE id = ?`)
        .run(incident.id),
    ).toThrow(/immutable/);
    expect(() => db.prepare(`DELETE FROM incidents WHERE id = ?`).run(incident.id)).toThrow(
      /cannot be deleted/,
    );
    expect(() =>
      db
        .prepare(`UPDATE incidents SET verification_status = 'pending' WHERE id = ?`)
        .run(incident.id),
    ).toThrow(/immutable/);

    transitionIncident(db, {
      incidentId: incident.id,
      to: "reopened",
      actorType: "owner",
      actorId: "owner-1",
      requestId: "req-immutable-reopen",
      reason: "Reinvestigate",
    });
    expect(() =>
      db
        .prepare(`UPDATE incidents SET resolution_evidence_json = '{"tampered":true}' WHERE id = ?`)
        .run(incident.id),
    ).toThrow(/immutable/);

    db.close();
  });

  it("redacts sensitive values from the customer-safe summary", () => {
    const db = createTestDatabase();
    const incident = createVerifyingIncident(db);
    const row = db
      .prepare("SELECT customer_safe_summary FROM incidents WHERE id = ?")
      .get(incident.id) as { customer_safe_summary: string };
    expect(row.customer_safe_summary).toContain("[REDACTED_EMAIL]");
    expect(row.customer_safe_summary).not.toContain("security@example.com");
    db.close();
  });
});

describe("health checks", () => {
  it("records an append-only healthy observation", () => {
    const db = createTestDatabase();
    const event = checkDatabaseHealth(db, {
      component: "foundation",
      checkType: "database",
      requestId: "req-health",
    });

    expect(event.status).toBe("healthy");
    expect(event.latencyMs).not.toBeNull();
    expect(getLatestHealthEvent(db, "foundation")?.id).toBe(event.id);

    expect(() =>
      db.exec(`UPDATE system_health_events SET status = 'unhealthy' WHERE id = '${event.id}'`),
    ).toThrow(/append-only/);
    expect(() => db.exec(`DELETE FROM system_health_events WHERE id = '${event.id}'`)).toThrow(
      /append-only/,
    );

    db.close();
  });

  it("redacts diagnostic secrets from health messages", () => {
    const db = createTestDatabase();
    const event = checkDatabaseHealth(db, {
      component: "foundation",
      checkType: "database",
      requestId: "req-health-safe",
    });
    expect(event.message).not.toContain("sk-");
    expect(event.message).not.toContain("@");
    db.close();
  });
});
