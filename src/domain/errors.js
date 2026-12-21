/**
 * Application error model.
 *
 * The domain and application layers only ever describe *what* went wrong by
 * kind. Mapping a backend failure onto a kind happens once, in infrastructure;
 * turning a kind into a sentence happens once, in presentation. Nothing outside
 * infrastructure ever sees a provider error code.
 */

export const ErrorKind = Object.freeze({
  VALIDATION: "validation",
  CREDENTIALS: "credentials",
  EMAIL: "email",
  DISABLED: "disabled",
  THROTTLED: "throttled",
  PERMISSION: "permission",
  OFFLINE: "offline",
  BUSY: "busy",
  UNAVAILABLE: "unavailable",
  UNKNOWN: "unknown"
});

export class AppError extends Error {
  /**
   * @param {string} kind one of ErrorKind
   * @param {string} [message] internal message, never shown to a user
   * @param {{cause?: unknown, field?: string}} [meta]
   */
  constructor(kind, message, meta) {
    super(message || kind);
    this.name = "AppError";
    this.kind = kind || ErrorKind.UNKNOWN;
    this.cause = meta && meta.cause;
    this.field = meta && meta.field;
  }
}

export const isAppError = (err) => err instanceof AppError;

/** A validation failure that carries a message code, not user copy. */
export class ValidationError extends AppError {
  /**
   * @param {string} code message code resolved by presentation
   * @param {string} [field] the input the code belongs to
   */
  constructor(code, field) {
    super(ErrorKind.VALIDATION, code, { field });
    this.name = "ValidationError";
    this.code = code;
  }
}

/** Wraps anything thrown into an AppError without leaking its details. */
export function toAppError(err) {
  if (isAppError(err)) return err;
  return new AppError(ErrorKind.UNKNOWN, "unexpected failure", { cause: err });
}
