/**
 * The native side of the Android shell.
 *
 * The APK runs this same page inside a WebView, and a WebView has no browser
 * around it: window.print() does nothing and a download link has no download
 * manager to land in. The shell therefore exposes three small native methods,
 * and this module is the only place that knows they exist.
 *
 * Every helper answers "not handled" when the object is absent, which is the
 * case on the desktop app and in a normal browser, so the web path stays in
 * charge there.
 */

/** The native bridge, or null when the page is not running inside the APK. */
function host() {
  const candidate = typeof window === "undefined" ? null : window.AndroidHost;
  return candidate && typeof candidate.printPage === "function" ? candidate : null;
}

/** True inside the Android shell. */
export const isAndroidApp = () => Boolean(host());

/** Reads a Blob as bare base64, without the data: prefix. */
function toBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const comma = result.indexOf(",");
      resolve(comma >= 0 ? result.slice(comma + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(blob);
  });
}

/**
 * Sends a page to Android's print dialog (which also offers "Save as PDF").
 * @returns {boolean} false when there is no Android shell.
 */
export function printPage(jobName) {
  const target = host();
  if (!target) return false;
  target.printPage(String(jobName || "letter"));
  return true;
}

/**
 * Saves one Blob through the Android share sheet.
 * @returns {boolean} false when there is no Android shell.
 */
export function saveFile(blob, fileName) {
  const target = host();
  if (!target) return false;
  toBase64(blob)
    .then((data) => target.saveFile(fileName, blob.type || "application/octet-stream", data))
    .catch(() => {});
  return true;
}

/**
 * Saves several Blobs at once, so the user picks one destination for all of them.
 * @param {{blob: Blob, name: string}[]} items
 * @returns {boolean} false when there is no Android shell.
 */
export function saveFiles(items) {
  const target = host();
  if (!target || !items.length) return false;
  Promise.all(
    items.map((item) =>
      toBase64(item.blob).then((data) => ({
        name: item.name,
        type: item.blob.type || "application/octet-stream",
        data
      }))
    )
  )
    .then((payload) => target.saveFiles(JSON.stringify(payload)))
    .catch(() => {});
  return true;
}

/**
 * Hands one Blob to the viewer app for its type, falling back to the share sheet.
 * @returns {boolean} false when there is no Android shell.
 */
export function openFile(blob, fileName) {
  const target = host();
  if (!target) return false;
  toBase64(blob)
    .then((data) => target.openFile(fileName, blob.type || "application/octet-stream", data))
    .catch(() => {});
  return true;
}

/**
 * Points window.print() at Android's print dialog. The app keeps calling
 * window.print() exactly as it does on the desktop.
 * @returns {boolean} true when the override was installed.
 */
export function installPrintOverride() {
  if (!host()) return false;
  window.print = () => {
    const target = host();
    if (target) target.printPage("letter");
  };
  return true;
}
