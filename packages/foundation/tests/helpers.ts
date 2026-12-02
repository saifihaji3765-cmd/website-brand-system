import {
  createPolicy,
  createPolicyVersion,
  openDatabase,
  registerAgent,
  runMigrations,
  sha256,
  type FoundationDatabase,
} from "../src/index.js";

export interface SeededFoundation {
  db: FoundationDatabase;
  policyId: string;
  policyVersionId: string;
  agentId: string;
}

export function createTestDatabase(): FoundationDatabase {
  const db = openDatabase(":memory:");
  runMigrations(db);
  return db;
}

export function seedFoundation(
  db: FoundationDatabase,
  overrides: {
    toolAllowlist?: string[];
    dataScopes?: string[];
  } = {},
): SeededFoundation {
  const policy = createPolicy(db, {
    key: "phase1-test-policy",
    name: "Phase 1 test policy",
  });
  const version = createPolicyVersion(db, {
    policyId: policy.id,
    version: 1,
    content: { routineActions: ["crm.read"] },
    authoredBy: "author",
    approvedBy: "owner",
    status: "active",
  });
  const agent = registerAgent(db, {
    key: "test-agent",
    name: "Test agent",
    purpose: "Exercise the policy engine",
    currentPolicyVersionId: version.id,
    toolAllowlist: overrides.toolAllowlist ?? ["crm.read"],
    dataScopes: overrides.dataScopes ?? ["crm"],
  });

  return {
    db,
    policyId: policy.id,
    policyVersionId: version.id,
    agentId: agent.id,
  };
}

export function subjectHash(value = "subject"): string {
  return sha256(value);
}
