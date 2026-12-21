/**
 * The devices table, its detail block and the empty state.
 */

import { $, esc, setHTML, setText, show } from "../dom.js";
import { daysLeft } from "../../domain/dates.js";
import { activeDevices, attachmentKb, deviceStatus, liveDevices, trashDevices } from "../../domain/device.js";

/** Placeholder rows while the first snapshot is on its way. */
export function shimmerRows(count = 4) {
  return Array.from(
    { length: count },
    () => `
    <tr aria-hidden="true">
      <td><div class="shimmer w-lg"></div></td>
      <td><div class="shimmer w-sm"></div></td>
      <td><div class="shimmer w-sm"></div></td>
      <td><div class="shimmer pill"></div></td>
      <td><div class="shimmer w-md"></div></td>
      <td><div class="shimmer w-md"></div></td>
    </tr>
  `
  ).join("");
}

/** The panel that opens under a device row. */
export function deviceDetail(device, alertDays) {
  const days = daysLeft(device.stop);
  const status = deviceStatus(days, alertDays);
  const kb = attachmentKb(device.file);
  return `<dl class="detail-grid">
      <div><dt>اسم الجهاز</dt><dd>${esc(device.name)}</dd></div>
      <div><dt>تاريخ التشغيل</dt><dd>${esc(device.start)}</dd></div>
      <div><dt>تاريخ التوقف</dt><dd>${esc(device.stop)}</dd></div>
      <div><dt>الأيام المتبقية</dt><dd>${days}</dd></div>
      <div><dt>الحالة</dt><dd><span class="badge ${status.cls}">${status.text}</span></dd></div>
      <div><dt>جواب التوقف</dt><dd>${
        device.file
          ? `<a href="#" data-open="${esc(device.id)}">${esc(device.file.name)}</a>${
              kb ? ` <span class="small">(${kb} ك.ب)</span>` : ""
            }`
          : "لا يوجد"
      }</dd></div>
    </dl>`;
}

/** One table row plus its hidden detail row. */
export function deviceRow(device, { alertDays, openRows, expired }) {
  const status = deviceStatus(daysLeft(device.stop), alertDays);
  const open = openRows.has(device.id);
  const id = esc(device.id);
  return `<tr class="rec${expired ? " rec-exp" : ""}${open ? " is-open" : ""}" data-rec="${id}">
      <td><button type="button" class="row-toggle" data-toggle="${id}" aria-expanded="${
        open ? "true" : "false"
      }" aria-controls="det-${id}"><span class="chev" aria-hidden="true">▾</span><span>${esc(
        device.name
      )}</span></button></td>
      <td>${esc(device.start)}</td><td>${esc(device.stop)}</td>
      <td><span class="badge ${status.cls}">${status.text}</span></td>
      <td>${device.file ? `<a href="#" data-open="${id}">${esc(device.file.name)}</a>` : "-"}</td>
      <td class="row device-actions" style="flex-wrap:nowrap">
        <button data-edit="${id}">تعديل</button>
        <button class="danger" data-del="${id}">حذف</button>
      </td></tr>
      <tr class="rec-detail" id="det-${id}"${open ? "" : " hidden"}><td colspan="6"><div class="detail-in">${deviceDetail(
    device,
    alertDays
  )}</div></td></tr>`;
}

/** Text shown when the main table has nothing in it. */
function emptyMessage(devices) {
  const live = liveDevices(devices);
  if (live.length > activeDevices(devices).length) {
    return "مفيش أجهزة سارية. الجوابات اللي خلصت بقت في سيكشن «الجوابات المنتهية» تحت.";
  }
  if (trashDevices(devices).length) return "مفيش أجهزة في الجدول. اللي اتحذف موجود في المحذوفات تحت.";
  return "لسه مفيش أجهزة. ضيف أول جهاز من الفورم فوق.";
}

/**
 * Draws the main table.
 * @param {{devices:Array<Object>, alertDays:number, openRows:Set<string>, loading:boolean}} input
 */
export function renderDevicesTable({ devices, alertDays, openRows, loading }) {
  const empty = $("empty");
  if (loading) {
    show(empty, false);
    setHTML($("rows"), shimmerRows(4));
    return;
  }
  const active = activeDevices(devices);
  show(empty, active.length === 0);
  setText(empty, emptyMessage(devices));
  setHTML(
    $("rows"),
    active.map((device) => deviceRow(device, { alertDays, openRows, expired: false })).join("")
  );
}
