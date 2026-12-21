/**
 * Domain constants: the numeric rules the app is built on.
 * No framework, no DOM, no network here.
 */

export const DAY_MS = 86400000;

/** Largest attachment the app accepts for a letter or a report (700 KB). */
export const MAX_FILE_BYTES = 700 * 1024;

/** Largest backup file accepted on import. */
export const MAX_IMPORT_BYTES = 8 * 1024 * 1024;

/** Largest number of devices a single backup may contain. */
export const MAX_IMPORT_ITEMS = 2000;

/** Hard caps on user text so a document can never be filled with junk. */
export const FIELD_LIMITS = Object.freeze({
  name: 120,
  reason: 200,
  actions: 4000,
  letterBody: 20000,
  attachmentName: 160,
  date: 10
});

/** Grace period before a deleted device is removed for good. */
export const TRASH_DAYS = Object.freeze({ DEFAULT: 30, MIN: 1, MAX: 365 });

/** How many days ahead the dashboard warns about an expiring letter. */
export const ALERT_DAYS = Object.freeze({ DEFAULT: 30, MIN: 1, MAX: 365 });

/** Letter sheet measurements. */
export const LETTER = Object.freeze({
  LINE_HEIGHT_PX: 36.74 * 96 / 72,
  MAX_LINES_WARN: 5
});

/** Collections used by the backend. */
export const COLLECTIONS = Object.freeze({
  DEVICES: "devices",
  REPORTS: "reports",
  SETTINGS: "settings"
});

export const SETTINGS_DOC_ID = "app";
