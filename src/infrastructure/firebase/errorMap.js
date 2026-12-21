/**
 * Turns a backend failure into an application error.
 *
 * This is the only place a provider error code is read, and the code is not
 * kept: the caller receives a kind. That is what keeps console paths, project
 * names and SDK wording out of anything a user can see.
 */

import { AppError, ErrorKind } from "../../domain/errors.js";

const CODE_KINDS = {
  "auth/invalid-email": ErrorKind.EMAIL,
  "auth/user-disabled": ErrorKind.DISABLED,
  "auth/too-many-requests": ErrorKind.THROTTLED,
  "auth/network-request-failed": ErrorKind.OFFLINE,
  "permission-denied": ErrorKind.PERMISSION,
  unauthenticated: ErrorKind.PERMISSION,
  "resource-exhausted": ErrorKind.BUSY,
  unavailable: ErrorKind.UNAVAILABLE,
  "deadline-exceeded": ErrorKind.UNAVAILABLE,
  internal: ErrorKind.UNAVAILABLE
};

/**
 * @param {unknown} err whatever the SDK threw
 * @returns {AppError}
 */
export function mapBackendError(err) {
  const code = String((err && err.code) || "");
  let kind = CODE_KINDS[code];

  // Any other sign-in failure is reported as wrong credentials: saying more
  // would tell an attacker whether the address exists.
  if (!kind && code.indexOf("auth/") === 0) kind = ErrorKind.CREDENTIALS;
  if (!kind && typeof navigator !== "undefined" && navigator.onLine === false) kind = ErrorKind.OFFLINE;

  return new AppError(kind || ErrorKind.UNKNOWN, "backend request failed", { cause: err });
}
