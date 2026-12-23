export type ServiceErrorCode =
  | "unconfigured"
  | "unauthenticated"
  | "consent_required"
  | "forbidden"
  | "not_found"
  | "conflict"
  | "ai_unavailable"
  | "ai_failed"
  | "ai_logging_failed"
  | "execution_unavailable"
  | "database"
  | "network";

/** Error with a code and a message that is safe to show to participants. */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode;
  constructor(code: ServiceErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = "ServiceError";
    this.code = code;
  }
}

export function toServiceError(err: unknown, fallback = "Something went wrong. Please try again."): ServiceError {
  if (err instanceof ServiceError) return err;
  if (err instanceof TypeError) return new ServiceError("network", "Could not reach the server. Check your connection and try again.", { cause: err });
  return new ServiceError("database", fallback, { cause: err });
}

export function errorMessage(err: unknown, fallback?: string): string {
  return toServiceError(err, fallback).message;
}
