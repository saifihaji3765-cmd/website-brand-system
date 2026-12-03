export const AUTHORITY_CLASSES = ["A", "B", "C", "D"] as const;
export type AuthorityClass = (typeof AUTHORITY_CLASSES)[number];

export const AUTHORITY_CLASS_DESCRIPTIONS: Record<AuthorityClass, string> = {
  A: "Routine business action executed autonomously inside an active policy.",
  B: "Restricted financial or account action requiring protected owner authorization.",
  C: "Legal, contractual or account-ownership action outside the agent runtime.",
  D: "Novel, ambiguous or high-risk situation that requires escalation.",
};

/**
 * Server-controlled action classification. Callers never choose the authority
 * class for an action: they may only assert the class that the server derives.
 * Anything that does not match a known routine namespace is treated as
 * unregistered and cannot execute.
 */
export const ROUTINE_NAMESPACES = [
  "crm",
  "research",
  "web",
  "browser",
  "lead",
  "content",
  "qa",
  "support",
  "report",
  "proposal",
  "price",
  "task",
  "asset",
  "email",
  "communication",
  "docs",
  "kb",
  "ticket",
  "incident",
  "escalation",
] as const;

const ROUTINE_NAMESPACE_SET = new Set<string>(ROUTINE_NAMESPACES);

const FINANCIAL_PATTERN =
  /(^|[._:-])(charge|capture|refund|payout|payment|billing|invoice|ledger|stripe|checkout|bank|card|debit|credit|transfer|settle)([._:-]|$)/i;

const LEGAL_ACCOUNT_PATTERN =
  /(^|[._:-])(legal|contract|sign|signature|terms|tax|regulatory|registrar|ownership|insurance|dpa|agreement|licence|license|compliance)([._:-]|$)/i;

const DESTRUCTIVE_PATTERN = /(^|[._:-])(delete|destroy|purge|drop|truncate|wipe|erase)([._:-]|$)/i;

const FORBIDDEN_PATTERN =
  /(^|[._:-])(credential|secret|filesystem|unrestricted|account[._-]?ownership)([._:-]|$)/i;

export const DENIED_AGENT_TOOLS = [
  "payment.execute",
  "payment.refund",
  "payment.capture",
  "payment.payout",
  "billing.submit",
  "invoice.settle",
  "stripe.transfer",
  "ledger.debit",
  "bank.change",
  "legal.sign",
  "contract.sign",
  "account.transfer_ownership",
  "credential.read",
  "filesystem.unrestricted",
] as const;

const DENIED_TOOL_SET = new Set<string>(DENIED_AGENT_TOOLS);

export type ActionCategory =
  "routine" | "financial" | "legal_account" | "destructive" | "denied" | "unknown";

export interface ActionClassification {
  authorityClass: AuthorityClass;
  category: ActionCategory;
  registered: boolean;
  actionClass: AuthorityClass;
  toolClass: AuthorityClass;
}

export interface AuthorityEvaluationInput {
  authorityClass: AuthorityClass;
  actionType: string;
  toolName?: string;
  hasValidAuthorization?: boolean;
}

export interface AuthorityEvaluation {
  authorityClass: AuthorityClass;
  allowed: boolean;
  requiresAuthorization: boolean;
  escalationRequired: boolean;
  reason: string;
}

interface TokenClassification {
  authorityClass: AuthorityClass;
  category: ActionCategory;
  registered: boolean;
}

function isRoutineName(value: string): boolean {
  const namespace = value.toLowerCase().split(/[._:-]/, 1)[0];
  return namespace !== undefined && ROUTINE_NAMESPACE_SET.has(namespace);
}

function classifyToken(value: string): TokenClassification {
  const trimmed = value.trim();
  if (!trimmed) {
    return { authorityClass: "D", category: "unknown", registered: false };
  }
  if (DENIED_TOOL_SET.has(trimmed.toLowerCase())) {
    return { authorityClass: "D", category: "denied", registered: true };
  }

  if (LEGAL_ACCOUNT_PATTERN.test(trimmed)) {
    return { authorityClass: "C", category: "legal_account", registered: true };
  }
  if (FINANCIAL_PATTERN.test(trimmed)) {
    return { authorityClass: "B", category: "financial", registered: true };
  }
  if (FORBIDDEN_PATTERN.test(trimmed)) {
    return { authorityClass: "D", category: "denied", registered: true };
  }
  if (DESTRUCTIVE_PATTERN.test(trimmed)) {
    return { authorityClass: "D", category: "destructive", registered: true };
  }
  if (isRoutineName(trimmed)) {
    return { authorityClass: "A", category: "routine", registered: true };
  }

  return { authorityClass: "D", category: "unknown", registered: false };
}

function rank(authorityClass: AuthorityClass): number {
  return AUTHORITY_CLASSES.indexOf(authorityClass);
}

/**
 * Derive the class for an action from server-controlled patterns. The highest
 * class wins, so a routine action type cannot hide a restricted tool and a
 * caller cannot downgrade a financial or legal action.
 */
export function classifyAction(input: {
  actionType: string;
  toolName?: string;
}): ActionClassification {
  const action = classifyToken(input.actionType);
  const tool = input.toolName
    ? classifyToken(input.toolName)
    : {
        authorityClass: "A" as AuthorityClass,
        category: "routine" as ActionCategory,
        registered: true,
      };

  const authorityClass =
    rank(action.authorityClass) >= rank(tool.authorityClass)
      ? action.authorityClass
      : tool.authorityClass;
  const category = authorityClass === action.authorityClass ? action.category : tool.category;

  return {
    authorityClass,
    category,
    registered: action.registered && tool.registered,
    actionClass: action.authorityClass,
    toolClass: tool.authorityClass,
  };
}

export function isDeniedAgentTool(toolName: string): boolean {
  const classification = classifyToken(toolName);
  return !classification.registered || classification.authorityClass !== "A";
}

export function evaluateAuthority(input: AuthorityEvaluationInput): AuthorityEvaluation {
  if (input.toolName && isDeniedAgentTool(input.toolName)) {
    return {
      authorityClass: input.authorityClass,
      allowed: false,
      requiresAuthorization: input.authorityClass === "B",
      escalationRequired: input.authorityClass === "C" || input.authorityClass === "D",
      reason: `Tool ${input.toolName} is outside the agent runtime`,
    };
  }

  switch (input.authorityClass) {
    case "A":
      return {
        authorityClass: "A",
        allowed: true,
        requiresAuthorization: false,
        escalationRequired: false,
        reason: "Routine action inside the active policy",
      };
    case "B":
      return {
        authorityClass: "B",
        allowed: false,
        requiresAuthorization: true,
        escalationRequired: false,
        reason: input.hasValidAuthorization
          ? "Protected owner authorization exists; the agent cannot execute the financial action"
          : "Protected owner authorization is required before execution",
      };
    case "C":
      return {
        authorityClass: "C",
        allowed: false,
        requiresAuthorization: false,
        escalationRequired: true,
        reason: "Legal, contractual or account-ownership action is outside the agent runtime",
      };
    case "D":
      return {
        authorityClass: "D",
        allowed: false,
        requiresAuthorization: false,
        escalationRequired: true,
        reason: "Novel, ambiguous or high-risk action requires escalation",
      };
  }
}
