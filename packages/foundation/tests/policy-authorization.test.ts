import { describe, expect, it } from "vitest";

import {
  AuthorizationError,
  ConflictError,
  PolicyBlockedError,
  authorizeAuthorizationRequest,
  consumeAuthorizationRequest,
  createAuthorizationRequest,
  createPolicy,
  createPolicyVersion,
  getAuthorization,
  getAuditEventsByRequestId,
  recordAgentAction,
  registerAgent,
} from "../src/index.js";
import { createTestDatabase, seedFoundation, subjectHash } from "./helpers.js";

describe("policy and authority engine", () => {
  it("allows routine class A actions and records attribution", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const action = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-1",
      requestId: "req-a",
      toolName: "crm.read",
      requestedDataScopes: ["crm"],
    });

    expect(action.decision).toBe("allowed");
    expect(action.reason).toMatch(/Routine action/);
    expect(getAuditEventsByRequestId(db, "req-a")).toHaveLength(1);
    db.close();
  });

  it("blocks tools outside the allowlist and denied payment tools", () => {
    const first = seedFoundation(createTestDatabase());

    expect(
      recordAgentAction(first.db, {
        agentId: first.agentId,
        actionType: "crm.write",
        authorityClass: "A",
        subjectType: "contact",
        subjectId: "contact-1",
        requestId: "req-tool",
        toolName: "crm.write",
      }).decision,
    ).toBe("blocked");

    expect(
      recordAgentAction(first.db, {
        agentId: first.agentId,
        actionType: "payment.charge",
        authorityClass: "A",
        subjectType: "invoice",
        subjectId: "inv-1",
        requestId: "req-denied",
        toolName: "payment.execute",
      }).decision,
    ).toBe("blocked");

    first.db.close();
  });

  it("blocks data access outside the agent boundary", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const action = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-1",
      requestId: "req-scope",
      toolName: "crm.read",
      requestedDataScopes: ["crm", "billing"],
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/data scope/);
    db.close();
  });

  it("blocks restricted financial and legal classes from agent execution", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    expect(
      recordAgentAction(db, {
        agentId,
        actionType: "charge",
        authorityClass: "B",
        subjectType: "invoice",
        subjectId: "inv-1",
        requestId: "req-b",
      }).decision,
    ).toBe("blocked");

    expect(
      recordAgentAction(db, {
        agentId,
        actionType: "contract.sign",
        authorityClass: "C",
        subjectType: "contract",
        subjectId: "contract-1",
        requestId: "req-c",
      }).decision,
    ).toBe("blocked");

    expect(
      recordAgentAction(db, {
        agentId,
        actionType: "novel_high_risk",
        authorityClass: "D",
        subjectType: "case",
        subjectId: "case-1",
        requestId: "req-d",
      }).decision,
    ).toBe("escalated");

    db.close();
  });

  it("requires independent policy approval and prohibits self-approved active policy", () => {
    const db = createTestDatabase();
    const policy = createPolicy(db, { key: "policy", name: "Policy" });

    expect(() =>
      createPolicyVersion(db, {
        policyId: policy.id,
        version: 1,
        content: {},
        authoredBy: "same-person",
        approvedBy: "same-person",
        status: "active",
      }),
    ).toThrow(/independent approval/i);

    db.close();
  });

  it("rejects agents that request prohibited tools at registration", () => {
    const db = createTestDatabase();
    const policy = createPolicy(db, { key: "policy", name: "Policy" });
    const version = createPolicyVersion(db, {
      policyId: policy.id,
      version: 1,
      content: {},
      authoredBy: "author",
      approvedBy: "owner",
      status: "active",
    });

    expect(() =>
      registerAgent(db, {
        key: "bad-agent",
        name: "Bad agent",
        purpose: "Test",
        currentPolicyVersionId: version.id,
        toolAllowlist: ["payment.execute"],
        dataScopes: [],
      }),
    ).toThrow(PolicyBlockedError);

    db.close();
  });

  it("does not let an agent authorize its own request", () => {
    const { db } = seedFoundation(createTestDatabase());
    const request = createAuthorizationRequest(db, {
      actionType: "charge",
      amountMinor: 2500,
      currency: "USD",
      counterparty: "Vendor",
      purpose: "Test charge",
      subjectType: "invoice",
      subjectId: "inv-1",
      subjectHash: subjectHash("invoice-1"),
      requestedByType: "agent",
      requestedById: "agent-identity",
      requestId: "req-authz-request",
    });

    expect(() =>
      authorizeAuthorizationRequest(db, {
        authorizationId: request.id,
        authorizedByType: "owner",
        authorizedById: "agent-identity",
        requestId: "req-authz-self",
      }),
    ).toThrow(AuthorizationError);

    db.close();
  });
});

describe("restricted financial authorization", () => {
  it("supports authorization, binding checks, invalidation and single use", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());
    const hash = subjectHash("invoice-42");
    const request = createAuthorizationRequest(db, {
      actionType: "charge",
      amountMinor: 4200,
      currency: "USD",
      counterparty: "Supplier",
      purpose: "Approved invoice",
      subjectType: "invoice",
      subjectId: "inv-42",
      subjectHash: hash,
      requestedByType: "agent",
      requestedById: "agent-requester",
      requestId: "req-create",
      expiresInMinutes: 30,
    });

    expect(request.status).toBe("requested");

    const authorized = authorizeAuthorizationRequest(db, {
      authorizationId: request.id,
      authorizedByType: "owner",
      authorizedById: "owner-1",
      requestId: "req-authorize",
    });
    expect(authorized.status).toBe("authorized");
    expect(authorized.authorizedById).toBe("owner-1");

    const blocked = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-42",
      subjectHash: hash,
      requestId: "req-agent-b",
      authorizationRequestId: request.id,
    });
    expect(blocked.decision).toBe("blocked");
    expect(blocked.reason).toMatch(/agent cannot execute/i);

    const used = consumeAuthorizationRequest(db, {
      authorizationId: request.id,
      subjectHash: hash,
      amountMinor: 4200,
      currency: "USD",
      counterparty: "Supplier",
      requestId: "req-consume",
      providerReference: "provider-test-1",
    });
    expect(used.status).toBe("used");

    expect(() =>
      consumeAuthorizationRequest(db, {
        authorizationId: request.id,
        subjectHash: hash,
        amountMinor: 4200,
        currency: "USD",
        counterparty: "Supplier",
        requestId: "req-replay",
      }),
    ).toThrow(ConflictError);

    db.close();
  });

  it("invalidates an authorization when the bound amount changes", () => {
    const { db } = seedFoundation(createTestDatabase());
    const hash = subjectHash("invoice-edit");
    const request = createAuthorizationRequest(db, {
      actionType: "charge",
      amountMinor: 1000,
      currency: "USD",
      counterparty: "Supplier",
      purpose: "Invoice",
      subjectType: "invoice",
      subjectId: "inv-edit",
      subjectHash: hash,
      requestedByType: "agent",
      requestedById: "agent-requester",
      requestId: "req-edit-create",
    });
    authorizeAuthorizationRequest(db, {
      authorizationId: request.id,
      authorizedByType: "owner",
      authorizedById: "owner-1",
      requestId: "req-edit-authorize",
    });

    expect(() =>
      consumeAuthorizationRequest(db, {
        authorizationId: request.id,
        subjectHash: hash,
        amountMinor: 1001,
        currency: "USD",
        counterparty: "Supplier",
        requestId: "req-edit-consume",
      }),
    ).toThrow(ConflictError);

    expect(getAuthorization(db, request.id)?.status).toBe("invalidated");
    db.close();
  });
});
