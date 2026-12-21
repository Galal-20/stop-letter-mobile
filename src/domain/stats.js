/**
 * Statistics computed from devices and reports.
 * Pure functions: the statistics view only formats what comes out of here.
 */

import { daysLeft, pad2 } from "./dates.js";
import { liveDevices, trashDevices } from "./device.js";

const monthKey = (date) => date.getFullYear() + "-" + pad2(date.getMonth() + 1);

/** Report counters for the statistics panel. */
export function reportStats(reports, now = new Date()) {
  const list = Array.isArray(reports) ? reports : [];
  const total = list.length;
  const currentMonthKey = monthKey(now);
  const currentYear = String(now.getFullYear());

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: monthKey(date), date, n: 0 });
  }

  let thisMonth = 0;
  let thisYear = 0;
  let withFile = 0;
  const reasons = new Map();

  list.forEach((report) => {
    const date = String(report.date || "");
    if (date.slice(0, 7) === currentMonthKey) thisMonth++;
    if (date.slice(0, 4) === currentYear) thisYear++;
    if (report.file && report.file.name) withFile++;

    const month = months.find((m) => m.key === date.slice(0, 7));
    if (month) month.n++;

    const label = String(report.reason || "").trim().replace(/\s+/g, " ");
    if (label) {
      const key = label.toLowerCase();
      const entry = reasons.get(key) || { text: label, n: 0 };
      entry.n++;
      reasons.set(key, entry);
    }
  });

  const peak = Math.max(0, ...months.map((m) => m.n));
  const peakMonth = months.filter((m) => m.n === peak && peak > 0).pop();
  const topReasons = Array.from(reasons.values())
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const lastDate = list
    .map((r) => String(r.date || ""))
    .filter(Boolean)
    .sort()
    .pop();

  return {
    total,
    thisMonth,
    previousMonth: months[4] ? months[4].n : 0,
    thisYear,
    withFile,
    withoutFile: total - withFile,
    months,
    peak,
    peakMonth,
    topReasons,
    lastDate
  };
}

/** Letter counters for the statistics panel. */
export function letterStats(devices, { alertDays, now } = {}) {
  const live = liveDevices(devices || []);
  const total = live.length;
  let expired = 0;
  let soon = 0;
  let safe = 0;
  let withFile = 0;
  let leftSum = 0;
  let leftCount = 0;
  let nearest = null;

  live.forEach((device) => {
    const days = daysLeft(device.stop);
    if (days < 0) expired++;
    else if (days <= alertDays) soon++;
    else safe++;
    if (device.file && device.file.data) withFile++;
    if (days >= 0) {
      leftSum += days;
      leftCount++;
      if (!nearest || days < daysLeft(nearest.stop)) nearest = device;
    }
  });

  return {
    total,
    expired,
    soon,
    safe,
    withFile,
    withoutFile: total - withFile,
    percentCovered: total ? Math.round((withFile * 100) / total) : 0,
    averageDaysLeft: leftCount ? Math.round(leftSum / leftCount) : 0,
    trashed: trashDevices(devices || []).length,
    nearest,
    nearestDays: nearest ? daysLeft(nearest.stop) : 0,
    alertDays
  };
}
