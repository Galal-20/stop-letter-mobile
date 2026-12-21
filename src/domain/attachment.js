/**
 * Attachment rules for stop letters and report files.
 *
 * An attachment is stored inline as a base64 data URL. Two things matter for
 * safety: the payload must really be a base64 data URL of an allowed size, and
 * only a short list of document types may ever be rendered as a document.
 * Anything else is handed to the user as a download instead of being opened,
 * so an uploaded page can never run inside the app.
 */

import { FIELD_LIMITS, MAX_FILE_BYTES } from "./constants.js";
import { fail, ok } from "./validation.js";

/** Types the app is willing to display in its own window. */
const DISPLAYABLE_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff"
]);

const DATA_URL_RE = /^data:([a-z0-9.+/-]{1,80});base64,([A-Za-z0-9+/]+={0,2})$/i;

/** Strips anything that could escape a folder or break a download name. */
export function safeFileName(value, fallback = "device") {
  return String(value == null ? "" : value)
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_")
    .slice(0, FIELD_LIMITS.attachmentName) || fallback;
}

/** A stored attachment may only be displayed when its type is on the list. */
export const isDisplayableType = (type) => DISPLAYABLE_TYPES.has(String(type || "").toLowerCase());

/** Type used when handing stored bytes back to the browser. */
export const renderType = (type) =>
  isDisplayableType(type) ? String(type).toLowerCase() : "application/octet-stream";

/** Decoded byte length of a base64 data URL, without decoding it. */
export function dataUrlByteLength(dataUrl) {
  const match = DATA_URL_RE.exec(String(dataUrl || ""));
  if (!match) return -1;
  const payload = match[2];
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

/** Validates the shape and the size of an attachment object. */
export function validateAttachment(file, field = "file") {
  if (!file || typeof file !== "object") return fail("bad_attachment", field);
  const name = safeFileName(file.name, "file");
  const type = String(file.type || "").toLowerCase().slice(0, 80);
  const data = typeof file.data === "string" ? file.data : "";
  if (!DATA_URL_RE.test(data)) return fail("bad_attachment", field);
  const size = dataUrlByteLength(data);
  if (size < 0) return fail("bad_attachment", field);
  if (size > MAX_FILE_BYTES) return fail("file_too_large", field);
  return ok({ name, type, data });
}

/** Builds the stored attachment from a picked File plus its data URL. */
export function attachmentFromFile(file, dataUrl) {
  return validateAttachment({ name: file.name, type: file.type, data: dataUrl }, "file");
}
