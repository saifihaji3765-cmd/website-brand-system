export const AUTHORITY_CLASSES = ["A", "B", "C", "D"] as const;
export type AuthorityClass = (typeof AUTHORITY_CLASSES)[number];

export const AUTHORITY_CLASS_DESCRIPTIONS: Record<AuthorityClass, string> = {
  A: "Routine business action executed autonomously inside an active policy.",
  B: "Restricted financial or account action requiring protected owner authorization.",
  C: "Legal, contractual or account-ownership action outside the agent runtime.",
  D: "Novel, ambiguous or high-risk situation that requires escalation.",
};

const DENIED_TOOL_PATTERN =
  /(payment|payout|refund|charge|bank|card|credential|secret|legal|contract|signature|account[_-]?ownership|delete[_-]?account|unrestricted[_-]?filesystem)/i;

export const DENIED_AGENT_TOOLS = [
  "payment.execute",
  "payment.refund",
  "bank.change",
  "legal.sign",
  "contract.sign",
  "account.transfer_ownership",
  "credential.read",
  "filesystem.unrestricted",
] as const;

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

export function isDeniedAgentTool(toolName: string): boolean {
  return (
    DENIED_TOOL_PATTERN.test(toolName) ||
    DENIED_AGENT_TOOLS.some((denied) => denied.toLowerCase() === toolName.toLowerCase())
  );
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
