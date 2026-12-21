/**
 * The report entity: a maintenance report filed for a device.
 */

import { FIELD_LIMITS } from "./constants.js";
import { fail, isoDate, multiline, ok, text } from "./validation.js";
import { validateAttachment } from "./attachment.js";

/**
 * Validates the report form.
 * @returns {{ok:true,value:{date:string,reason:string,actions:string}}|{ok:false,code:string,field?:string}}
 */
export function validateReportInput({ date, reason, actions }) {
  const dateResult = isoDate(date, { field: "date" });
  if (!dateResult.ok) return dateResult;
  const reasonResult = text(reason, { field: "reason", max: FIELD_LIMITS.reason });
  if (!reasonResult.ok) return reasonResult;
  const actionsResult = multiline(actions, { field: "actions", max: FIELD_LIMITS.actions });
  if (!actionsResult.ok) return actionsResult;
  return ok({
    date: dateResult.value,
    reason: reasonResult.value,
    actions: actionsResult.value
  });
}

/** Validates a report record coming from a backup file. */
export function validateReportRecord(raw) {
  if (!raw || typeof raw !== "object") return fail("bad_record");
  const base = validateReportInput(raw);
  if (!base.ok) return base;
  const record = { ...base.value };
  if (raw.file) {
    const fileResult = validateAttachment(raw.file, "file");
    if (!fileResult.ok) return fileResult;
    record.file = fileResult.value;
  }
  return ok(record);
}

/** Newest first, the order the reports table shows. */
export const sortReports = (reports) =>
  [...reports].sort((a, b) => String(b.date).localeCompare(String(a.date)));
