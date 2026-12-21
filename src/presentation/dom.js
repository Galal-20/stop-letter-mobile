/**
 * Small DOM helpers. Everything that reaches the page goes through `esc` or
 * `setText`, so a device name or a report reason can never be read as markup.
 */

export const $ = (id) => document.getElementById(id);

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escapes text for use inside an HTML template. */
export const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** Sets plain text, never markup. */
export function setText(element, value) {
  if (element) element.textContent = value == null ? "" : String(value);
}

/** Sets innerHTML from markup this app built and escaped itself. */
export function setHTML(element, markup) {
  if (element) element.innerHTML = markup;
}

export function show(element, visible = true) {
  if (element) element.hidden = !visible;
}

/** Shows or hides by inline display, the way the login and app shells swap. */
export function setDisplay(element, visible) {
  if (element) element.style.display = visible ? "block" : "none";
}

export function on(element, event, handler, options) {
  if (element) element.addEventListener(event, handler, options);
}

export function onAll(selector, event, handler) {
  document.querySelectorAll(selector).forEach((element) => element.addEventListener(event, handler));
}

export const isOnline = () => (typeof navigator === "undefined" ? true : navigator.onLine !== false);
