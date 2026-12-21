/**
 * Backup use cases: the JSON export and the import that reads it back.
 */

import { MAX_IMPORT_BYTES, MAX_IMPORT_ITEMS } from "../domain/constants.js";
import { liveDevices, validateDeviceRecord } from "../domain/device.js";
import { ValidationError } from "../domain/errors.js";

export function createBackupService() {
  /**
   * The records to write into a backup file: live devices only, without their
   * database ids, so an import cannot overwrite an existing document.
   */
  function buildBackup(devices) {
    return liveDevices(devices).map(({ id, ...rest }) => rest);
  }

  /**
   * Parses and validates a backup file.
   * @param {string} text raw file contents
   * @returns {{rows:Array<Object>, skipped:number, total:number}}
   * @throws {ValidationError} when the file is not a backup of this app
   */
  function parseBackup(text) {
    const raw = typeof text === "string" ? text : "";
    if (!raw) throw new ValidationError("bad_backup", "backup");
    if (raw.length > MAX_IMPORT_BYTES) throw new ValidationError("backup_too_large", "backup");

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      throw new ValidationError("bad_backup", "backup");
    }
    if (!Array.isArray(parsed)) throw new ValidationError("bad_backup", "backup");

    const rows = [];
    let skipped = 0;
    for (const row of parsed.slice(0, MAX_IMPORT_ITEMS)) {
      const result = validateDeviceRecord(row);
      if (result.ok) rows.push(result.value);
      else skipped++;
    }
    return { rows, skipped, total: Math.min(parsed.length, MAX_IMPORT_ITEMS) };
  }

  return { buildBackup, parseBackup };
}
