/**
 * Input rules. Each helper returns {ok:true, value} or {ok:false, code, field}
 * so callers stay free of copy and the messages live in presentation.
 */

import { FIELD_LIMITS } from "./constants.js";
import { isValidISODate } from "./dates.js";
import { ValidationError } from "./errors.js";

export const ok = (value) => ({ ok: true, value });
export const fail = (code, field) => ({ ok: false, code, field });

/** Throws the ValidationError that a failed result describes. */
export function unwrap(result) {
  if (result.ok) return result.value;
  throw new ValidationError(result.code, result.field);
}

/** Trimmed, length capped text. */
export function text(value, { field, max = FIELD_LIMITS.name, required = true } = {}) {
  const raw = typeof value === "string" ? value : value == null ? "" : String(value);
  const trimmed = raw.trim();
  if (required && !trimmed) return fail("required", field);
  if (trimmed.length > max) return fail("too_long", field);
  return ok(trimmed);
}

/** Multi-line text: trimmed, keeps its inner newlines. */
export function multiline(value, { field, max = FIELD_LIMITS.actions, required = true } = {}) {
  const raw = typeof value === "string" ? value : value == null ? "" : String(value);
  const trimmed = raw.trim();
  if (required && !trimmed) return fail("required", field);
  if (trimmed.length > max) return fail("too_long", field);
  return ok(trimmed);
}

/** yyyy-mm-dd calendar date. */
export function isoDate(value, { field } = {}) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fail("required", field);
  if (!isValidISODate(raw)) return fail("bad_date", field);
  return ok(raw);
}

/** Positive integer inside a range. */
export function integerInRange(value, { field, min, max } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return fail("out_of_range", field);
  return ok(n);
}
