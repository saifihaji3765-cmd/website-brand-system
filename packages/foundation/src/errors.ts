export type FoundationErrorCode =
  | "VALIDATION_ERROR"
  | "CONFIGURATION_ERROR"
  | "NOT_FOUND"
  | "CONFLICT"
  | "AUTHORIZATION_ERROR"
  | "POLICY_BLOCKED"
  | "MIGRATION_ERROR"
  | "HEALTH_CHECK_ERROR"
  | "INTERNAL_ERROR";

export interface FoundationErrorOptions {
  code: FoundationErrorCode;
  safeMessage: string;
  statusCode?: number;
  retryable?: boolean;
  details?: Record<string, unknown>;
  cause?: unknown;
}

export class FoundationError extends Error {
  readonly code: FoundationErrorCode;
  readonly safeMessage: string;
  readonly statusCode: number;
  readonly retryable: boolean;
  readonly details?: Record<string, unknown>;

  constructor(message: string, options: FoundationErrorOptions) {
    super(message, { cause: options.cause });
    this.name = "FoundationError";
    this.code = options.code;
    this.safeMessage = options.safeMessage;
    this.statusCode = options.statusCode ?? 500;
    this.retryable = options.retryable ?? false;
    this.details = options.details;
  }
}

export class ValidationError extends FoundationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, {
      code: "VALIDATION_ERROR",
      safeMessage: "The request was not valid.",
      statusCode: 400,
      details,
    });
    this.name = "ValidationError";
  }
}

export class NotFoundError extends FoundationError {
  constructor(message: string) {
    super(message, {
      code: "NOT_FOUND",
      safeMessage: "The requested record was not found.",
      statusCode: 404,
    });
    this.name = "NotFoundError";
  }
}

export class ConflictError extends FoundationError {
  constructor(message: string) {
    super(message, {
      code: "CONFLICT",
      safeMessage: "The request conflicts with the current state.",
      statusCode: 409,
    });
    this.name = "ConflictError";
  }
}

export class ConfigurationError extends FoundationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, {
      code: "CONFIGURATION_ERROR",
      safeMessage: "The application configuration is invalid.",
      statusCode: 500,
      details,
    });
    this.name = "ConfigurationError";
  }
}

export class AuthorizationError extends FoundationError {
  constructor(message: string) {
    super(message, {
      code: "AUTHORIZATION_ERROR",
      safeMessage: "This action is not permitted.",
      statusCode: 403,
    });
    this.name = "AuthorizationError";
  }
}

export class PolicyBlockedError extends FoundationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, {
      code: "POLICY_BLOCKED",
      safeMessage: "Policy blocked this action.",
      statusCode: 403,
      details,
    });
    this.name = "PolicyBlockedError";
  }
}

export class MigrationError extends FoundationError {
  constructor(message: string, cause?: unknown) {
    super(message, {
      code: "MIGRATION_ERROR",
      safeMessage: "The database migration failed.",
      statusCode: 500,
      cause,
    });
    this.name = "MigrationError";
  }
}

export class HealthCheckError extends FoundationError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, {
      code: "HEALTH_CHECK_ERROR",
      safeMessage: "A required component is not healthy.",
      statusCode: 503,
      retryable: true,
      details,
    });
    this.name = "HealthCheckError";
  }
}

export function isFoundationError(error: unknown): error is FoundationError {
  return error instanceof FoundationError;
}

export interface SafeError {
  code: FoundationErrorCode;
  message: string;
  retryable: boolean;
}

export function toSafeError(error: unknown): SafeError {
  if (isFoundationError(error)) {
    return {
      code: error.code,
      message: error.safeMessage,
      retryable: error.retryable,
    };
  }

  return {
    code: "INTERNAL_ERROR",
    message: "An internal error occurred.",
    retryable: false,
  };
}
