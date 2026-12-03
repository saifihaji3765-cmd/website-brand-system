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

  it("rejects a caller-declared class that conflicts with server classification", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const action = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "A",
      subjectType: "invoice",
      subjectId: "inv-labeled-a",
      requestId: "req-mislabeled-class",
    });

    expect(action.decision).toBe("blocked");
    expect(action.authorityClass).toBe("B");
    expect(action.reason).toMatch(/does not match server classification/);

    const row = db
      .prepare("SELECT authority_class, decision FROM agent_actions WHERE id = ?")
      .get(action.id) as { authority_class: string; decision: string };
    expect(row).toEqual({ authority_class: "B", decision: "blocked" });
    expect(getAuditEventsByRequestId(db, "req-mislabeled-class")).toHaveLength(1);
    db.close();
  });

  it("denies class A actions that omit the tool name", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const action = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-no-tool",
      requestId: "req-no-tool",
      requestedDataScopes: ["crm"],
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/toolName is required/);
    db.close();
  });

  it("denies class A actions that omit or malform the requested data scopes", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const missing = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-no-scope",
      requestId: "req-no-scope",
      toolName: "crm.read",
    });
    expect(missing.decision).toBe("blocked");
    expect(missing.reason).toMatch(/requestedDataScopes is required/);

    const malformed = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-bad-scope",
      requestId: "req-bad-scope",
      toolName: "crm.read",
      requestedDataScopes: ["crm", ""],
    });
    expect(malformed.decision).toBe("blocked");
    expect(malformed.reason).toMatch(/non-empty strings/);
    db.close();
  });

  it("enforces the active policy routineActions list", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const action = recordAgentAction(db, {
      agentId,
      actionType: "crm.export_all",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-export",
      requestId: "req-policy-action",
      toolName: "crm.read",
      requestedDataScopes: ["crm"],
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/not permitted by the active policy/);
    db.close();
  });

  it("blocks unregistered tools and unregistered action types", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const unregisteredTool = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-unknown-tool",
      requestId: "req-unknown-tool",
      toolName: "unknown.tool",
      requestedDataScopes: ["crm"],
    });
    expect(unregisteredTool.decision).toBe("blocked");
    expect(unregisteredTool.reason).toMatch(/does not match server classification/);

    const unregisteredAction = recordAgentAction(db, {
      agentId,
      actionType: "unknown.action",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-unknown-action",
      requestId: "req-unknown-action",
      toolName: "crm.read",
      requestedDataScopes: ["crm"],
    });
    expect(unregisteredAction.decision).toBe("blocked");
    expect(unregisteredAction.reason).toMatch(/does not match server classification/);
    db.close();
  });

  it("rejects financial, legal, destructive and unregistered tools at registration", () => {
    const { db, policyVersionId } = seedFoundation(createTestDatabase());

    for (const toolName of [
      "billing.submit",
      "invoice.settle",
      "stripe.transfer",
      "ledger.debit",
      "payment.execute",
      "contract.sign",
      "crm.delete_all",
      "unknown.tool",
    ]) {
      expect(() =>
        registerAgent(db, {
          key: `rejected-${toolName}`,
          name: "Rejected agent",
          purpose: "Test",
          currentPolicyVersionId: policyVersionId,
          toolAllowlist: [toolName],
          dataScopes: ["crm"],
        }),
      ).toThrow(PolicyBlockedError);
    }

    db.close();
  });

  it("rejects registration against a draft policy and actions using another policy", () => {
    const { db, agentId, policyId } = seedFoundation(createTestDatabase());
    const draft = createPolicyVersion(db, {
      policyId,
      version: 2,
      content: { routineActions: ["crm.read"] },
      authoredBy: "author",
      approvedBy: "owner",
      status: "draft",
    });

    expect(() =>
      registerAgent(db, {
        key: "draft-agent",
        name: "Draft agent",
        purpose: "Test",
        currentPolicyVersionId: draft.id,
        toolAllowlist: ["crm.read"],
        dataScopes: ["crm"],
      }),
    ).toThrow(PolicyBlockedError);

    const otherPolicy = createPolicy(db, { key: "other-policy", name: "Other policy" });
    const otherVersion = createPolicyVersion(db, {
      policyId: otherPolicy.id,
      version: 1,
      content: { routineActions: ["crm.read"] },
      authoredBy: "author",
      approvedBy: "owner",
      status: "active",
    });

    expect(() =>
      recordAgentAction(db, {
        agentId,
        actionType: "crm.read",
        authorityClass: "A",
        subjectType: "contact",
        subjectId: "contact-other-policy",
        requestId: "req-other-policy",
        policyVersionId: otherVersion.id,
        toolName: "crm.read",
        requestedDataScopes: ["crm"],
      }),
    ).toThrow(PolicyBlockedError);

    db.close();
  });

  it("records a controlled denial for an unknown authorization id", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());
    const hash = subjectHash("invoice-unknown-auth");

    const action = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-unknown-auth",
      subjectHash: hash,
      requestId: "req-unknown-auth",
      authorizationRequestId: "authz_missing",
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/unknown authorization request/i);

    const row = db
      .prepare("SELECT decision, authorization_request_id FROM agent_actions WHERE id = ?")
      .get(action.id) as { decision: string; authorization_request_id: string | null };
    expect(row).toEqual({ decision: "blocked", authorization_request_id: null });
    expect(getAuditEventsByRequestId(db, "req-unknown-auth")).toHaveLength(1);
    db.close();
  });

  it("records controlled denials for authorization bound to a different subject or action", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());
    const hash = subjectHash("invoice-bound");
    const request = createAuthorizationRequest(db, {
      actionType: "charge",
      amountMinor: 900,
      currency: "USD",
      counterparty: "Vendor",
      purpose: "Bound authorization",
      subjectType: "invoice",
      subjectId: "inv-bound",
      subjectHash: hash,
      requestedByType: "agent",
      requestedById: "agent-requester",
      requestId: "req-bound-create",
    });
    authorizeAuthorizationRequest(db, {
      authorizationId: request.id,
      authorizedByType: "owner",
      authorizedById: "owner-1",
      requestId: "req-bound-authorize",
    });

    const wrongSubject = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-other",
      subjectHash: hash,
      requestId: "req-bound-subject",
      authorizationRequestId: request.id,
    });
    expect(wrongSubject.decision).toBe("blocked");
    expect(wrongSubject.reason).toMatch(/subject does not match/i);
    expect(getAuditEventsByRequestId(db, "req-bound-subject")).toHaveLength(1);

    const wrongHash = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-bound",
      subjectHash: subjectHash("different-invoice"),
      requestId: "req-bound-hash",
      authorizationRequestId: request.id,
    });
    expect(wrongHash.decision).toBe("blocked");
    expect(wrongHash.reason).toMatch(/subject hash does not match/i);

    const wrongAction = recordAgentAction(db, {
      agentId,
      actionType: "refund",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-bound",
      subjectHash: hash,
      requestId: "req-bound-action",
      authorizationRequestId: request.id,
    });
    expect(wrongAction.decision).toBe("blocked");
    expect(wrongAction.reason).toMatch(/action type does not match/i);

    const rows = db
      .prepare(
        `SELECT authorization_request_id, decision FROM agent_actions
         WHERE request_id IN ('req-bound-subject', 'req-bound-hash', 'req-bound-action')
         ORDER BY request_id`,
      )
      .all() as Array<{ authorization_request_id: string | null; decision: string }>;
    expect(rows).toHaveLength(3);
    expect(rows.every((row) => row.authorization_request_id === request.id)).toBe(true);
    expect(rows.every((row) => row.decision === "blocked")).toBe(true);
    db.close();
  });

  it("records an audit trail for denied tools and data scopes", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());

    const deniedTool = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-denied-tool",
      requestId: "req-audit-denied-tool",
      toolName: "payment.execute",
      requestedDataScopes: ["crm"],
    });
    expect(deniedTool.decision).toBe("blocked");
    expect(getAuditEventsByRequestId(db, "req-audit-denied-tool")).toHaveLength(1);

    const deniedScope = recordAgentAction(db, {
      agentId,
      actionType: "crm.read",
      authorityClass: "A",
      subjectType: "contact",
      subjectId: "contact-denied-scope",
      requestId: "req-audit-denied-scope",
      toolName: "crm.read",
      requestedDataScopes: ["billing"],
    });
    expect(deniedScope.decision).toBe("blocked");
    expect(getAuditEventsByRequestId(db, "req-audit-denied-scope")).toHaveLength(1);
    db.close();
  });

  it("records a controlled denial for an expired authorization", () => {
    const { db, agentId } = seedFoundation(createTestDatabase());
    const hash = subjectHash("invoice-expired");
    const request = createAuthorizationRequest(db, {
      actionType: "charge",
      amountMinor: 1500,
      currency: "USD",
      counterparty: "Vendor",
      purpose: "Expired test",
      subjectType: "invoice",
      subjectId: "inv-expired",
      subjectHash: hash,
      requestedByType: "agent",
      requestedById: "agent-requester",
      requestId: "req-expired-create",
      expiresInMinutes: 30,
    });
    authorizeAuthorizationRequest(db, {
      authorizationId: request.id,
      authorizedByType: "owner",
      authorizedById: "owner-1",
      requestId: "req-expired-authorize",
    });
    db.prepare(`UPDATE authorization_requests SET expires_at = ? WHERE id = ?`).run(
      "2000-01-01T00:00:00.000Z",
      request.id,
    );

    const action = recordAgentAction(db, {
      agentId,
      actionType: "charge",
      authorityClass: "B",
      subjectType: "invoice",
      subjectId: "inv-expired",
      subjectHash: hash,
      requestId: "req-expired-action",
      authorizationRequestId: request.id,
    });

    expect(action.decision).toBe("blocked");
    expect(action.reason).toMatch(/expired/);
    expect(getAuditEventsByRequestId(db, "req-expired-action")).toHaveLength(1);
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
