/**
 * The trash card: the grace period control, the list and its undo affordances.
 */

import { $, esc, setHTML, setText, show } from "../dom.js";
import { daysLeftAt, toDateString } from "../../domain/dates.js";
import { attachmentKb, deviceStatus, trashDaysLeft, trashDevices } from "../../domain/device.js";

let toastTimer = null;
let toastUndoId = null;

/** Small confirmation strip at the bottom, with an optional undo. */
export function showToast(message, undoId) {
  setText($("toastMsg"), message);
  toastUndoId = undoId || null;
  show($("toastUndo"), !!undoId);
  show($("toast"), true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 9000);
}

export function hideToast() {
  show($("toast"), false);
  toastUndoId = null;
}

export const currentUndoId = () => toastUndoId;

/** The panel inside a trashed device. */
function trashDetail(device, alertDays, trashDays) {
  const daysAtDelete = daysLeftAt(device.stop, device.deletedAt);
  const status = deviceStatus(daysAtDelete, alertDays);
  const kb = attachmentKb(device.file);
  return `<dl class="detail-grid">
      <div><dt>اسم الجهاز</dt><dd>${esc(device.name)}</dd></div>
      <div><dt>تاريخ التشغيل</dt><dd>${esc(device.start)}</dd></div>
      <div><dt>تاريخ التوقف</dt><dd>${esc(device.stop)}</dd></div>
      <div><dt>الأيام المتبقية وقت الحذف</dt><dd>${daysAtDelete}</dd></div>
      <div><dt>الحالة وقت الحذف</dt><dd><span class="badge ${status.cls}">${status.text}</span></dd></div>
      <div><dt>وقت الحذف</dt><dd>${esc(toDateString(device.deletedAt))} ${new Date(
    device.deletedAt
  ).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" })}</dd></div>
      <div><dt>الحذف النهائي بعد</dt><dd>${trashDaysLeft(device, trashDays)} يوم</dd></div>
      <div><dt>جواب التوقف</dt><dd>${
        device.file
          ? `<a href="#" data-trash-open="${esc(device.id)}">${esc(device.file.name)}</a>${
              kb ? ` <span class="small">(${kb} ك.ب)</span>` : ""
            }`
          : "لا يوجد"
      }</dd></div>
    </dl>`;
}

/**
 * Draws the trash list.
 * @param {{devices:Array<Object>, alertDays:number, trashDays:number, openRows:Set<string>}} input
 */
export function renderTrash({ devices, alertDays, trashDays, openRows }) {
  const list = trashDevices(devices);
  const badge = $("trashCount");
  show(badge, list.length > 0);
  setText(badge, String(list.length));
  show($("trashEmpty"), list.length === 0);

  const ids = new Set(list.map((device) => device.id));
  openRows.forEach((id) => {
    if (!ids.has(id)) openRows.delete(id);
  });

  setHTML(
    $("trashList"),
    list
      .map((device) => {
        const left = trashDaysLeft(device, trashDays);
        const badgeClass = left <= 3 ? "b-red" : "b-amber";
        const badgeText = left <= 0 ? "بيتشال النهاردة" : "باقي " + left + " يوم";
        const open = openRows.has(device.id);
        const id = esc(device.id);
        return `<div class="trash-item${open ? " is-open" : ""}" data-trash-row="${id}">
      <div class="trash-summary">
        <div class="trash-main">
          <button type="button" class="row-toggle trash-toggle" data-trash-toggle="${id}" aria-expanded="${
          open ? "true" : "false"
        }" aria-controls="trash-det-${id}"><span class="chev" aria-hidden="true">▾</span><span class="trash-name">${esc(
          device.name
        )}</span></button>
          <div class="small">التشغيل: ${esc(device.start)} · التوقف: ${esc(device.stop)} · اتحذف: ${esc(
          toDateString(device.deletedAt)
        )}</div>
        </div>
        <div class="trash-actions">
          <span class="badge ${badgeClass}">${badgeText}</span>
          <button type="button" data-restore="${id}">رجّع</button>
          <button type="button" class="danger" data-purge="${id}">حذف نهائي</button>
        </div>
      </div>
      <div class="trash-detail" id="trash-det-${id}"${open ? "" : " hidden"}>${trashDetail(device, alertDays, trashDays)}</div>
    </div>`;
      })
      .join("")
  );
}

/** Opens or closes one trashed device. */
export function toggleTrashRow(id, openRows) {
  const row = Array.from($("trashList").querySelectorAll("[data-trash-row]")).find(
    (element) => element.dataset.trashRow === id
  );
  const detail = document.getElementById("trash-det-" + id);
  if (!row || !detail) return;
  const open = !openRows.has(id);
  if (open) openRows.add(id);
  else openRows.delete(id);
  detail.hidden = !open;
  const button = row.querySelector("[data-trash-toggle]");
  if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
  row.classList.toggle("is-open", open);
}

/** Writes the grace period into the number input without stealing focus. */
export function renderTrashDays(days) {
  const input = $("trashRetentionDays");
  if (input && document.activeElement !== input) input.value = String(days);
}
