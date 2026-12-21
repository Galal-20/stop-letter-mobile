/**
 * The letter composer: device picker, live sheet preview, fit-to-pane sizing
 * and the per-device draft that survives a reload.
 */

import { $, esc, setHTML, setText } from "../dom.js";
import { arabicDate, toArabicDigits } from "../../domain/dates.js";
import { letterBodyText, letterLineCount } from "../../domain/letter.js";
import { LETTER } from "../../domain/constants.js";
import { liveDevices } from "../../domain/device.js";

/** Refreshes the device picker, only when the list actually changed. */
export function renderDeviceOptions(devices, letterId) {
  const select = $("ltDevice");
  if (!select) return letterId;

  const live = liveDevices(devices);
  const signature = live.map((device) => device.id + "|" + device.name).join(",");
  if (select.dataset.sig !== signature) {
    setHTML(
      select,
      '<option value="">— بدون جهاز —</option>' +
        live
          .map((device) => `<option value="${esc(device.id)}">${esc(device.name)}</option>`)
          .join("")
    );
    select.dataset.sig = signature;
  }

  let current = letterId;
  if (current && !live.some((device) => device.id === current)) {
    current = null;
    updateMeta(null);
  }
  if (document.activeElement !== select) select.value = current || "";
  return current;
}

/** The line under the body that names the selected device. */
export function updateMeta(device) {
  setText(
    $("ltMeta"),
    device
      ? "بيانات الجهاز: " +
          device.name +
          "، التشغيل: " +
          toArabicDigits(String(device.start || "").replace(/-/g, "/")) +
          "، التوقف: " +
          toArabicDigits(String(device.stop || "").replace(/-/g, "/"))
      : "مفيش جهاز مختار. اختار جهاز من القائمة لو عايز تدرج بياناته في الخطاب."
  );
}

/**
 * Copies the form into the printed sheet.
 * @returns {{lines:number, stripped:boolean, text:string}}
 */
export function syncSheet() {
  const date = $("ltDate").value.trim();
  setText($("letterDate"), date);

  const raw = $("ltBody").value;
  const parsed = letterBodyText(raw);
  setText($("letterBody"), parsed.text);
  $("ltDup").style.display = parsed.stripped ? "" : "none";

  const lines = parsed.text.trim() ? letterLineCount($("letterBody").offsetHeight) : 0;
  setText($("ltCount"), "السطور: " + toArabicDigits(lines));
  $("ltCount").classList.toggle("warn", lines > LETTER.MAX_LINES_WARN);

  return { lines, stripped: parsed.stripped, text: parsed.text, date };
}

/** Scales the A4 sheet to the preview pane. */
export function fitSheet(zoom) {
  const pane = $("lpreview");
  const fit = $("lfit");
  const sheet = $("letterSheet");
  if (!pane || !sheet || !pane.clientWidth) return;
  const width = (210 * 96) / 25.4;
  const height = (297 * 96) / 25.4;
  const byWidth = (pane.clientWidth - 24) / width;
  const byHeight = (pane.clientHeight - 24) / height;
  const scale = Math.max(0.15, Math.min(zoom ? byWidth : Math.min(byWidth, byHeight), 1));
  sheet.style.setProperty("--lz", scale);
  fit.style.width = width * scale + "px";
  fit.style.height = height * scale + "px";
}

let fitQueued = false;

/** Coalesces resize bursts into one frame. */
export function queueFit(zoom) {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    fitSheet(zoom);
  });
}

/** Loads the draft saved for a device (or the free draft). */
export function loadDraft(store, id, resetIfMissing) {
  const draft = store.getDraft(id);
  if (draft && (draft.date || draft.body)) {
    $("ltDate").value = draft.date || arabicDate(new Date());
    $("ltBody").value = draft.body || "";
  } else if (resetIfMissing) {
    $("ltDate").value = arabicDate(new Date());
    $("ltBody").value = "";
  }
}

export function saveDraft(store, id, date, body) {
  store.setDraft(id, { date, body });
}
