/**
 * Device use cases: everything the app can do to a device record.
 *
 * The service takes validated input, asks the domain for the rules and calls
 * the repository. It never touches the DOM and never sees a provider error.
 */

import { DAY_MS, MAX_IMPORT_ITEMS } from "../domain/constants.js";
import { validateDeviceInput, validateDeviceRecord } from "../domain/device.js";
import { validateAttachment } from "../domain/attachment.js";
import { unwrap } from "../domain/validation.js";

export function createDeviceService({ deviceRepository }) {
  // Ids whose permanent delete is already running, so a second pass does not
  // fire the same delete twice.
  const purging = new Set();

  /**
   * Live list of devices.
   * @param {(devices:Array<Object>, meta:Object)=>void} handler
   * @param {(err:Error)=>void} onError
   */
  const subscribe = (handler, onError) => deviceRepository.subscribe(handler, onError);

  /** Checks the three form fields without touching storage. */
  const check = (input) => validateDeviceInput(input);

  /**
   * Creates or updates a device.
   * @param {{id?:string, name:string, start:string, stop:string, file?:{name:string,type:string,data:string}}} input
   * @returns {Promise<{id:string, created:boolean}>}
   */
  async function save(input) {
    const fields = unwrap(validateDeviceInput(input));
    const record = { ...fields };
    if (input.file) record.file = unwrap(validateAttachment(input.file, "file"));
    if (input.id) {
      await deviceRepository.update(input.id, record);
      return { id: input.id, created: false };
    }
    const id = await deviceRepository.create(record);
    return { id, created: true };
  }

  /** Moves a device to the trash, keeping the moment it was deleted. */
  async function moveToTrash(id) {
    await deviceRepository.patch(id, { deletedAt: Date.now() });
  }

  /** Brings a device back to the main table. */
  async function restore(id) {
    await deviceRepository.patch(id, { deletedAt: null });
  }

  /** Removes a device for good. */
  async function removePermanently(id) {
    await deviceRepository.remove(id);
  }

  /**
   * Deletes every trashed device whose grace period has run out.
   * @param {Array<Object>} devices current devices
   * @param {number} trashDays grace period in days
   * @param {number} now
   */
  async function purgeExpired(devices, trashDays, now = Date.now()) {
    const cutoff = now - trashDays * DAY_MS;
    const stale = devices.filter(
      (device) => device.deletedAt && device.deletedAt <= cutoff && !purging.has(device.id)
    );
    for (const device of stale) {
      purging.add(device.id);
      try {
        await deviceRepository.remove(device.id);
      } catch (err) {
        purging.delete(device.id);
      }
    }
  }

  /**
   * Adds the devices of a backup file. Invalid rows are skipped rather than
   * aborting the whole import.
   * @param {Array<unknown>} rows
   * @returns {Promise<{imported:number, skipped:number}>}
   */
  async function importDevices(rows) {
    const list = Array.isArray(rows) ? rows.slice(0, MAX_IMPORT_ITEMS) : [];
    let imported = 0;
    let skipped = 0;
    for (const row of list) {
      const result = validateDeviceRecord(row);
      if (!result.ok) {
        skipped++;
        continue;
      }
      await deviceRepository.create(result.value);
      imported++;
    }
    return { imported, skipped };
  }

  return { subscribe, check, save, moveToTrash, restore, removePermanently, purgeExpired, importDevices };
}
