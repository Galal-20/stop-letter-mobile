/**
 * Local, non-authoritative state: theme, alert window, letter drafts, the
 * collapsed state of the expired section and a cache of the grace period.
 *
 * Every access is guarded: a locked down or full profile must never break the
 * app, it only loses the convenience value.
 */

const KEYS = {
  theme: "theme",
  alertDays: "limit",
  draft: (id) => "letterDraft:" + (id || "free"),
  expiredOpen: "expiredSectionOpen",
  trashDays: "trashGracePeriodDays"
};

export function createLocalStore(storage) {
  const store = storage || (typeof localStorage !== "undefined" ? localStorage : null);

  const read = (key) => {
    try {
      return store ? store.getItem(key) : null;
    } catch (err) {
      return null;
    }
  };

  const write = (key, value) => {
    try {
      if (store) store.setItem(key, value);
    } catch (err) {
      // Quota or a blocked profile: the value is a convenience only.
    }
  };

  const remove = (key) => {
    try {
      if (store) store.removeItem(key);
    } catch (err) {
      // ignored on purpose
    }
  };

  return {
    getTheme() {
      const saved = read(KEYS.theme);
      return saved === "dark" || saved === "light" ? saved : null;
    },
    setTheme(value) {
      write(KEYS.theme, value);
    },

    getAlertDays() {
      try {
        return parseInt(read(KEYS.alertDays), 10) || 30;
      } catch (err) {
        return 30;
      }
    },
    setAlertDays(value) {
      write(KEYS.alertDays, String(value));
    },

    getDraft(id) {
      try {
        return JSON.parse(read(KEYS.draft(id)) || "null");
      } catch (err) {
        return null;
      }
    },
    setDraft(id, draft) {
      write(KEYS.draft(id), JSON.stringify(draft));
    },

    getExpiredOpen() {
      return read(KEYS.expiredOpen) === "1";
    },
    setExpiredOpen(open) {
      write(KEYS.expiredOpen, open ? "1" : "0");
    },

    getTrashDaysCache() {
      const raw = read(KEYS.trashDays);
      if (raw === null) return null;
      const value = Number(raw);
      return Number.isInteger(value) ? value : null;
    },
    setTrashDaysCache(value) {
      write(KEYS.trashDays, String(value));
    },

    clearDraft(id) {
      remove(KEYS.draft(id));
    }
  };
}
