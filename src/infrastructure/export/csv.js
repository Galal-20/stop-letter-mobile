/**
 * CSV export of the devices table. Excel opens the file directly, so it is
 * written with a BOM and CRLF line endings.
 */

import { daysLeft } from "../../domain/dates.js";
import { deviceStatus } from "../../domain/device.js";

const cell = (value) => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';

const HEADERS = ["اسم الجهاز", "تاريخ التشغيل", "تاريخ التوقف", "الأيام المتبقية", "الحالة", "اسم ملف الجواب"];

/** @returns {string} the whole CSV document */
export function devicesToCsv(devices, alertDays) {
  const rows = devices.map((device) => {
    const days = daysLeft(device.stop);
    const status = deviceStatus(days, alertDays);
    return [device.name, device.start, device.stop, days, status.text, device.file ? device.file.name : "لا يوجد"]
      .map(cell)
      .join(",");
  });
  return "\uFEFF" + [HEADERS.map(cell).join(","), ...rows].join("\r\n");
}

/** Dated file name for an export, same shape the app has always written. */
export const exportFileName = (prefix, extension) =>
  prefix + new Date().toISOString().slice(0, 10) + "." + extension;
