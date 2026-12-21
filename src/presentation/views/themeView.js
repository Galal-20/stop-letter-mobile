/**
 * Light and dark theme: follows the system until the user picks one, then
 * remembers the pick.
 */

import { onAll } from "../dom.js";

const SUN_ICON = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
const MOON_ICON = `<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

export function createThemeView(store) {
  const effective = () =>
    store.getTheme() || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

  function apply(theme) {
    document.documentElement.dataset.theme = theme;
    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.innerHTML = theme === "dark" ? SUN_ICON : MOON_ICON;
      button.title = theme === "dark" ? "التبديل للوضع النهاري" : "التبديل للوضع الليلي";
    });
  }

  function bind() {
    apply(effective());
    onAll("[data-theme-toggle]", "click", () => {
      const next = effective() === "dark" ? "light" : "dark";
      store.setTheme(next);
      apply(next);
    });
  }

  return { bind, apply };
}
