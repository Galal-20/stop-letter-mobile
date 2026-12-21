/**
 * Backup, export and import controls.
 */

import { $, on } from "../dom.js";
import { ALERTS, CONFIRMS, describeFailure, withPrefix } from "../messages.js";
import { liveDevices } from "../../domain/device.js";
import { safeFileName } from "../../domain/attachment.js";
import { devicesToCsv, exportFileName } from "../../infrastructure/export/csv.js";
import { downloadBlob, readFileAsText } from "../../infrastructure/files/files.js";
import { isAndroidApp, saveFiles } from "../../infrastructure/platform/androidHost.js";
import { MAX_IMPORT_BYTES } from "../../domain/constants.js";

export function createBackupController(ctx) {
  const { state, services } = ctx;
  const { devices, backup } = services;

  function exportExcel() {
    const live = liveDevices(state.devices);
    if (!live.length) {
      alert(ALERTS.nothingToExport);
      return;
    }
    const csv = devicesToCsv(live, state.alertDays);
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      exportFileName("stop-letters-", "csv")
    );
  }

  async function downloadLetterFiles() {
    const withFiles = liveDevices(state.devices).filter((device) => device.file && device.file.data);
    if (!withFiles.length) {
      alert(ALERTS.noLetterFiles);
      return;
    }
    $("filesBtn").disabled = true;
    try {
      if (isAndroidApp()) {
        // A phone has no download manager, and one share sheet per file would
        // stack up, so every attachment goes out in a single hand-off.
        const items = [];
        for (const device of withFiles) {
          const blob = ctx.services.files.attachmentBlob(device.file);
          if (blob) {
            items.push({
              blob,
              name: safeFileName(device.name) + " - " + safeFileName(device.file.name)
            });
          }
        }
        saveFiles(items);
        return;
      }
      for (const device of withFiles) {
        const blob = ctx.services.files.attachmentBlob(device.file);
        if (blob) {
          downloadBlob(blob, safeFileName(device.name) + " - " + safeFileName(device.file.name));
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    } finally {
      $("filesBtn").disabled = false;
    }
  }

  function exportBackup() {
    const data = backup.buildBackup(state.devices);
    downloadBlob(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
      exportFileName("stop-letters-backup-", "json")
    );
  }

  async function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file, MAX_IMPORT_BYTES);
      const parsed = backup.parseBackup(text);
      if (!confirm(CONFIRMS.importCount(parsed.total))) {
        event.target.value = "";
        return;
      }
      const result = await devices.importDevices(parsed.rows);
      alert("تم استيراد " + result.imported + " جهاز.");
    } catch (err) {
      alert(withPrefix(ALERTS.importFailed, describeFailure(err, "importBackup")));
    }
    event.target.value = "";
  }

  function bind() {
    on($("excelBtn"), "click", exportExcel);
    on($("filesBtn"), "click", downloadLetterFiles);
    on($("exportBtn"), "click", exportBackup);
    on($("importBtn"), "click", () => $("importFile").click());
    on($("importFile"), "change", importBackup);
  }

  return { bind };
}
