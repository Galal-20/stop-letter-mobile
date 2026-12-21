/**
 * Stop letter rules: the body text that ends up on the printed sheet.
 *
 * The closing sentence is already printed on the sheet, so if it is typed into
 * the body as well it is dropped from the printed text only. What the user
 * typed and the saved draft stay untouched.
 */

import { LETTER } from "./constants.js";
import { arabicSlash } from "./dates.js";

const CLOSING_RE = /وتفضلوا\s+سيادتكم\s+بقبول\s+فائق\s+الاحترام\s*[،,.]*\s*$/;

/**
 * @param {string} raw what the user typed
 * @returns {{text:string, stripped:boolean}}
 */
export function letterBodyText(raw) {
  let value = String(raw || "").replace(/\r/g, "").replace(/\s+$/, "");
  const stripped = CLOSING_RE.test(value);
  if (stripped) value = value.replace(CLOSING_RE, "");
  value = value.replace(/[ \t]+([.،؛:!؟])/g, "$1").replace(/\s+$/, "");
  return { text: value, stripped };
}

/** Line count measured from the rendered sheet height, not from the input. */
export const letterLineCount = (renderedHeightPx) =>
  Math.round(renderedHeightPx / LETTER.LINE_HEIGHT_PX);

/** The single line inserted by the "insert device data" button. */
export function deviceLine(device) {
  return (
    "الوحدة الإنتاجية: " +
    device.name +
    "، تاريخ التشغيل: " +
    arabicSlash(device.start) +
    "، تاريخ التوقف: " +
    arabicSlash(device.stop)
  );
}

/** Adds a line to the end of the letter body without leaving a blank tail. */
export function appendLine(body, line) {
  const current = String(body || "").replace(/\s+$/, "");
  return (current ? current + "\n" : "") + line;
}

/** The meta line under the letter body. */
export function letterMetaText(device) {
  return device
    ? "بيانات الجهاز: " +
        device.name +
        "، التشغيل: " +
        arabicSlash(device.start) +
        "، التوقف: " +
        arabicSlash(device.stop)
    : "مفيش جهاز مختار. اختار جهاز من القائمة لو عايز تدرج بياناته في الخطاب.";
}
