/**
 * The device entity and everything the app derives from it.
 *
 * A device is one industrial unit with a stop date and an optional stop letter.
 * All of the "is it valid / expiring / expired / deleted" logic lives here so
 * the views only have to draw what this module decides.
 */

import { DAY_MS, FIELD_LIMITS } from "./constants.js";
import { daysLeft } from "./dates.js";
import { fail, isoDate, ok, text } from "./validation.js";
import { validateAttachment } from "./attachment.js";

export const isTrashed = (device) => !!device.deletedAt;

/** Live = everything that is not sitting in the trash. */
export const liveDevices = (devices) => devices.filter((d) => !isTrashed(d));

/** Still valid today. */
export const activeDevices = (devices) =>
  liveDevices(devices).filter((d) => daysLeft(d.stop) >= 0);

/** Past their stop date; they belong to the expired section. */
export const expiredDevices = (devices) =>
  liveDevices(devices).filter((d) => daysLeft(d.stop) < 0);

/** Trash, newest deletion first. */
export const trashDevices = (devices) =>
  devices.filter(isTrashed).sort((a, b) => b.deletedAt - a.deletedAt);

/** Whole days left before a trashed device is removed for good. */
export const trashDaysLeft = (device, trashDays, now = Date.now()) =>
  Math.max(0, Math.ceil((device.deletedAt + trashDays * DAY_MS - now) / DAY_MS));

/** Badge class and label for a number of days left. */
export function deviceStatus(days, alertDays) {
  if (days < 0) return { cls: "b-red", text: "منتهي من " + -days + " يوم" };
  if (days === 0) return { cls: "b-red", text: "ينتهي النهاردة" };
  if (days <= alertDays) return { cls: "b-amber", text: "باقي " + days + " يوم" };
  return { cls: "b-green", text: "باقي " + days + " يوم" };
}

/** Rough KB label for a stored attachment. */
export function attachmentKb(file) {
  if (!file || !file.data) return 0;
  return Math.max(1, Math.round((String(file.data).length * 3) / 4 / 1024));
}

/**
 * Validates the fields of the add/edit form.
 * @returns {{ok:true,value:{name:string,start:string,stop:string}}|{ok:false,code:string,field?:string}}
 */
export function validateDeviceInput({ name, start, stop }) {
  const nameResult = text(name, { field: "name", max: FIELD_LIMITS.name });
  if (!nameResult.ok) return nameResult;
  const startResult = isoDate(start, { field: "start" });
  if (!startResult.ok) return startResult;
  const stopResult = isoDate(stop, { field: "stop" });
  if (!stopResult.ok) return stopResult;
  if (stopResult.value < startResult.value) return fail("stop_before_start", "stop");
  return ok({ name: nameResult.value, start: startResult.value, stop: stopResult.value });
}

/**
 * Validates a whole record coming from a backup file, keeping only the fields
 * the app owns. Unknown properties are dropped instead of being stored.
 */
export function validateDeviceRecord(raw) {
  if (!raw || typeof raw !== "object") return fail("bad_record");
  const base = validateDeviceInput({ name: raw.name, start: raw.start, stop: raw.stop });
  if (!base.ok) return base;
  const record = { ...base.value };
  if (raw.file) {
    const fileResult = validateAttachment(raw.file, "file");
    if (!fileResult.ok) return fileResult;
    record.file = fileResult.value;
  }
  return ok(record);
}
