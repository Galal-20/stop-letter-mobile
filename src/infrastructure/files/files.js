/**
 * File helpers: reading a picked file, turning stored bytes back into a Blob
 * and handing a Blob to the user as a download.
 *
 * Stored attachments are handed back with a sanitised type, so a file that was
 * uploaded as a web page can only be downloaded, never rendered inside the app.
 */

import { renderType } from "../../domain/attachment.js";
import { openFile as openOnAndroid, saveFile as saveOnAndroid } from "../platform/androidHost.js";
import { MAX_FILE_BYTES } from "../../domain/constants.js";

const DATA_URL_RE = /^data:([a-z0-9.+/-]{1,80});base64,([A-Za-z0-9+/]+={0,2})$/i;

/** Reads a picked file as a base64 data URL. */
export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

/** Reads a text file, refusing anything larger than the given limit. */
export function readFileAsText(file, maxBytes = MAX_FILE_BYTES * 8) {
  if (file.size > maxBytes) return Promise.reject(new Error("file too large"));
  return file.text();
}

/** Decodes a stored data URL into bytes. */
function dataUrlToBytes(dataUrl) {
  const match = DATA_URL_RE.exec(String(dataUrl || ""));
  if (!match) return null;
  const binary = atob(match[2]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/**
 * Builds a Blob from a stored attachment, with a type that is safe to render.
 * @returns {Blob|null}
 */
export function attachmentBlob(attachment) {
  if (!attachment || !attachment.data) return null;
  const bytes = dataUrlToBytes(attachment.data);
  if (!bytes) return null;
  return new Blob([bytes], { type: renderType(attachment.type) });
}

/** Starts a download of the given Blob under the given name. */
export function downloadBlob(blob, fileName) {
  // Inside the APK there is no download manager; the shell saves the file.
  if (saveOnAndroid(blob, fileName)) return null;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return url;
}

/**
 * Opens a Blob in its own window (used for letters and report attachments).
 * Inside the APK a WebView cannot open a window, so the shell hands the file
 * to the viewer app for its type instead.
 */
export function openBlobWindow(blob, fileName = "attachment") {
  if (openOnAndroid(blob, fileName)) return;
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
