/**
 * Date rules and Arabic numeral formatting.
 * Everything here is pure: same input, same output, no clock unless passed in.
 */

import { DAY_MS } from "./constants.js";

export const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

export const pad2 = (n) => String(n).padStart(2, "0");

/** Converts every ASCII digit in a value to its Arabic-Indic counterpart. */
export const toArabicDigits = (value) =>
  String(value == null ? "" : value).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

/** Local calendar date of a Date as yyyy-mm-dd. */
export function toISODate(date) {
  return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
}

/** Local calendar date of a timestamp in milliseconds as yyyy-mm-dd. */
export const toDateString = (ms) => toISODate(new Date(ms));

export const todayISO = () => toISODate(new Date());

/**
 * True when the value is a real calendar date written as yyyy-mm-dd.
 * Rejects 2026-02-31 and anything that is not zero padded.
 */
export function isValidISODate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const probe = new Date(y, m - 1, d);
  return probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d;
}

/** Whole days from the given instant to the stop date, local midnight based. */
export function daysLeftAt(stop, at) {
  const base = new Date(at);
  base.setHours(0, 0, 0, 0);
  return Math.round((new Date(stop + "T00:00:00") - base) / DAY_MS);
}

/** Whole days from now to the stop date. */
export const daysLeft = (stop) => daysLeftAt(stop, Date.now());

/** Arabic short date, for the letter sheet. */
export const arabicDate = (date) =>
  toArabicDigits(date.getFullYear() + "/" + (date.getMonth() + 1) + "/" + date.getDate());

/** Arabic date from an ISO date string. */
export const arabicSlash = (iso) => toArabicDigits(String(iso || "").replace(/-/g, "/"));
