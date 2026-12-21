/*!
 * جوابات التوقف - app.bundle.js
 * ملف مبني آليًا من src/ بواسطة scripts/bundle.mjs - متعدّلوش بإيدك.
 * Built: 2026-12-21T09:46:46.266Z
 */
(function () {
  "use strict";

  var __defs = Object.create(null);
  var __loaded = Object.create(null);

  function __define(name, factory) {
    __defs[name] = factory;
  }

  function __req(name) {
    var ready = __loaded[name];
    if (ready) return ready.exports;
    var factory = __defs[name];
    if (!factory) throw new Error("bundle: unknown module " + name);
    var record = { exports: {} };
    __loaded[name] = record;
    factory(record, record.exports, __req);
    return record.exports;
  }

  /* ---- modules, dependencies first ---- */
/* ===== src/infrastructure/firebase/client.js ===== */
__define("src/infrastructure/firebase/client.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The only module that knows which backend the app talks to.
 *
 * The Firebase web SDK is fetched from its CDN with a dynamic import inside
 * initFirebase. That is deliberate: a static `import ... from "https://..."` is
 * an ES module feature, and the page has to be a single classic script so it
 * can open straight from the folder. Everything else in the app depends on the
 * small `sdk` object handed out here, so swapping the backend never reaches the
 * use cases.
 */

/* ===== Put your project settings here (Firebase console -> Project settings -> Your apps) ===== */
const FIREBASE_CONFIG = {
  apiKey: "AIzaSyBdIATFliKS_9iTzvvXYg0Z_CWsF50rF3Q",
  authDomain: "shalater-6b145.firebaseapp.com",
  projectId: "shalater-6b145",
  appId: "1:165705297456:web:62039a71558eb56c4387f5"
};
/* ====================================================================================== */

// Pinned on purpose: a floating version would let a CDN change what runs here.
const SDK = "https://www.gstatic.com/firebasejs/10.12.2/";

/** The app can only start when the project settings are filled in. */
const isConfigured = () =>
  Boolean(FIREBASE_CONFIG.apiKey && FIREBASE_CONFIG.projectId);

/**
 * Starts the SDK once and returns the handles the adapters need.
 * @returns {Promise<{auth:Object, db:Object, sdk:Object}>}
 */
async function initFirebase() {
  const [appSdk, authSdk, firestoreSdk] = await Promise.all([
    import(SDK + "firebase-app.js"),
    import(SDK + "firebase-auth.js"),
    import(SDK + "firebase-firestore.js")
  ]);

  const { initializeApp } = appSdk;
  const { getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged } = authSdk;
  const {
    initializeFirestore,
    persistentLocalCache,
    collection,
    doc,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot
  } = firestoreSdk;

  const app = initializeApp(FIREBASE_CONFIG);
  const auth = getAuth(app);
  const db = initializeFirestore(app, { localCache: persistentLocalCache() });
  const sdk = {
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    collection,
    doc,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    onSnapshot
  };
  return { auth, db, sdk };
}

  __exp.FIREBASE_CONFIG = FIREBASE_CONFIG;
  __exp.isConfigured = isConfigured;
  __exp.initFirebase = initFirebase;
});

/* ===== src/infrastructure/storage/localStore.js ===== */
__define("src/infrastructure/storage/localStore.js", function (__mod, __exp, __req) {
  "use strict";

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

function createLocalStore(storage) {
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

  __exp.createLocalStore = createLocalStore;
});

/* ===== src/domain/constants.js ===== */
__define("src/domain/constants.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Domain constants: the numeric rules the app is built on.
 * No framework, no DOM, no network here.
 */

const DAY_MS = 86400000;

/** Largest attachment the app accepts for a letter or a report (700 KB). */
const MAX_FILE_BYTES = 700 * 1024;

/** Largest backup file accepted on import. */
const MAX_IMPORT_BYTES = 8 * 1024 * 1024;

/** Largest number of devices a single backup may contain. */
const MAX_IMPORT_ITEMS = 2000;

/** Hard caps on user text so a document can never be filled with junk. */
const FIELD_LIMITS = Object.freeze({
  name: 120,
  reason: 200,
  actions: 4000,
  letterBody: 20000,
  attachmentName: 160,
  date: 10
});

/** Grace period before a deleted device is removed for good. */
const TRASH_DAYS = Object.freeze({ DEFAULT: 30, MIN: 1, MAX: 365 });

/** How many days ahead the dashboard warns about an expiring letter. */
const ALERT_DAYS = Object.freeze({ DEFAULT: 30, MIN: 1, MAX: 365 });

/** Letter sheet measurements. */
const LETTER = Object.freeze({
  LINE_HEIGHT_PX: 36.74 * 96 / 72,
  MAX_LINES_WARN: 5
});

/** Collections used by the backend. */
const COLLECTIONS = Object.freeze({
  DEVICES: "devices",
  REPORTS: "reports",
  SETTINGS: "settings"
});

const SETTINGS_DOC_ID = "app";

  __exp.DAY_MS = DAY_MS;
  __exp.MAX_FILE_BYTES = MAX_FILE_BYTES;
  __exp.MAX_IMPORT_BYTES = MAX_IMPORT_BYTES;
  __exp.MAX_IMPORT_ITEMS = MAX_IMPORT_ITEMS;
  __exp.FIELD_LIMITS = FIELD_LIMITS;
  __exp.TRASH_DAYS = TRASH_DAYS;
  __exp.ALERT_DAYS = ALERT_DAYS;
  __exp.LETTER = LETTER;
  __exp.COLLECTIONS = COLLECTIONS;
  __exp.SETTINGS_DOC_ID = SETTINGS_DOC_ID;
});

/* ===== src/domain/errors.js ===== */
__define("src/domain/errors.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Application error model.
 *
 * The domain and application layers only ever describe *what* went wrong by
 * kind. Mapping a backend failure onto a kind happens once, in infrastructure;
 * turning a kind into a sentence happens once, in presentation. Nothing outside
 * infrastructure ever sees a provider error code.
 */

const ErrorKind = Object.freeze({
  VALIDATION: "validation",
  CREDENTIALS: "credentials",
  EMAIL: "email",
  DISABLED: "disabled",
  THROTTLED: "throttled",
  PERMISSION: "permission",
  OFFLINE: "offline",
  BUSY: "busy",
  UNAVAILABLE: "unavailable",
  UNKNOWN: "unknown"
});

class AppError extends Error {
  /**
   * @param {string} kind one of ErrorKind
   * @param {string} [message] internal message, never shown to a user
   * @param {{cause?: unknown, field?: string}} [meta]
   */
  constructor(kind, message, meta) {
    super(message || kind);
    this.name = "AppError";
    this.kind = kind || ErrorKind.UNKNOWN;
    this.cause = meta && meta.cause;
    this.field = meta && meta.field;
  }
}

const isAppError = (err) => err instanceof AppError;

/** A validation failure that carries a message code, not user copy. */
class ValidationError extends AppError {
  /**
   * @param {string} code message code resolved by presentation
   * @param {string} [field] the input the code belongs to
   */
  constructor(code, field) {
    super(ErrorKind.VALIDATION, code, { field });
    this.name = "ValidationError";
    this.code = code;
  }
}

/** Wraps anything thrown into an AppError without leaking its details. */
function toAppError(err) {
  if (isAppError(err)) return err;
  return new AppError(ErrorKind.UNKNOWN, "unexpected failure", { cause: err });
}

  __exp.ErrorKind = ErrorKind;
  __exp.AppError = AppError;
  __exp.isAppError = isAppError;
  __exp.ValidationError = ValidationError;
  __exp.toAppError = toAppError;
});

/* ===== src/infrastructure/firebase/errorMap.js ===== */
__define("src/infrastructure/firebase/errorMap.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Turns a backend failure into an application error.
 *
 * This is the only place a provider error code is read, and the code is not
 * kept: the caller receives a kind. That is what keeps console paths, project
 * names and SDK wording out of anything a user can see.
 */

  var __exports = __req("src/domain/errors.js");
  var AppError = __exports.AppError,
      ErrorKind = __exports.ErrorKind;

const CODE_KINDS = {
  "auth/invalid-email": ErrorKind.EMAIL,
  "auth/user-disabled": ErrorKind.DISABLED,
  "auth/too-many-requests": ErrorKind.THROTTLED,
  "auth/network-request-failed": ErrorKind.OFFLINE,
  "permission-denied": ErrorKind.PERMISSION,
  unauthenticated: ErrorKind.PERMISSION,
  "resource-exhausted": ErrorKind.BUSY,
  unavailable: ErrorKind.UNAVAILABLE,
  "deadline-exceeded": ErrorKind.UNAVAILABLE,
  internal: ErrorKind.UNAVAILABLE
};

/**
 * @param {unknown} err whatever the SDK threw
 * @returns {AppError}
 */
function mapBackendError(err) {
  const code = String((err && err.code) || "");
  let kind = CODE_KINDS[code];

  // Any other sign-in failure is reported as wrong credentials: saying more
  // would tell an attacker whether the address exists.
  if (!kind && code.indexOf("auth/") === 0) kind = ErrorKind.CREDENTIALS;
  if (!kind && typeof navigator !== "undefined" && navigator.onLine === false) kind = ErrorKind.OFFLINE;

  return new AppError(kind || ErrorKind.UNKNOWN, "backend request failed", { cause: err });
}

  __exp.mapBackendError = mapBackendError;
});

/* ===== src/infrastructure/firebase/deviceRepository.js ===== */
__define("src/infrastructure/firebase/deviceRepository.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Firestore adapter for devices.
 */

  var __exports = __req("src/domain/constants.js");
  var COLLECTIONS = __exports.COLLECTIONS;
  var __exports = __req("src/infrastructure/firebase/errorMap.js");
  var mapBackendError = __exports.mapBackendError;

function createDeviceRepository({ db, sdk }) {
  const devicesRef = () => sdk.collection(db, COLLECTIONS.DEVICES);
  const deviceRef = (id) => sdk.doc(db, COLLECTIONS.DEVICES, id);

  return {
    /** Live list of devices, sorted by stop date. */
    subscribe(handler, onError) {
      return sdk.onSnapshot(
        devicesRef(),
        (snapshot) => {
          const devices = snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .sort((a, b) => String(a.stop).localeCompare(String(b.stop)));
          handler(devices, snapshot.metadata);
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async create(record) {
      try {
        const created = await sdk.addDoc(devicesRef(), record);
        return created.id;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async update(id, record) {
      try {
        await sdk.updateDoc(deviceRef(id), record);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async patch(id, changes) {
      try {
        await sdk.updateDoc(deviceRef(id), changes);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async remove(id) {
      try {
        await sdk.deleteDoc(deviceRef(id));
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}

  __exp.createDeviceRepository = createDeviceRepository;
});

/* ===== src/infrastructure/firebase/reportRepository.js ===== */
__define("src/infrastructure/firebase/reportRepository.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Firestore adapter for reports.
 */

  var __exports = __req("src/domain/constants.js");
  var COLLECTIONS = __exports.COLLECTIONS;
  var __exports = __req("src/infrastructure/firebase/errorMap.js");
  var mapBackendError = __exports.mapBackendError;

function createReportRepository({ db, sdk }) {
  const reportsRef = () => sdk.collection(db, COLLECTIONS.REPORTS);
  const reportRef = (id) => sdk.doc(db, COLLECTIONS.REPORTS, id);

  return {
    /** Live list of reports, newest first. */
    subscribe(handler, onError) {
      return sdk.onSnapshot(
        reportsRef(),
        (snapshot) => {
          const reports = snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .sort((a, b) => String(b.date).localeCompare(String(a.date)));
          handler(reports, snapshot.metadata);
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async create(record) {
      try {
        const created = await sdk.addDoc(reportsRef(), record);
        return created.id;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async update(id, record) {
      try {
        await sdk.updateDoc(reportRef(id), record);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async remove(id) {
      try {
        await sdk.deleteDoc(reportRef(id));
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}

  __exp.createReportRepository = createReportRepository;
});

/* ===== src/infrastructure/firebase/settingsRepository.js ===== */
__define("src/infrastructure/firebase/settingsRepository.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Firestore adapter for the shared settings document.
 */

  var __exports = __req("src/domain/constants.js");
  var COLLECTIONS = __exports.COLLECTIONS,
      SETTINGS_DOC_ID = __exports.SETTINGS_DOC_ID;
  var __exports = __req("src/infrastructure/firebase/errorMap.js");
  var mapBackendError = __exports.mapBackendError;

function createSettingsRepository({ db, sdk }) {
  const settingsRef = () => sdk.doc(db, COLLECTIONS.SETTINGS, SETTINGS_DOC_ID);

  return {
    /**
     * Watches the settings document.
     * @param {{onValue:(settings:Object|null, meta:Object)=>void, onError:(err:Error)=>void}} handlers
     */
    subscribe({ onValue, onError }) {
      return sdk.onSnapshot(
        settingsRef(),
        (snapshot) => {
          onValue(snapshot.exists() ? snapshot.data() : null, snapshot.metadata || {});
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async save(settings) {
      try {
        await sdk.setDoc(settingsRef(), settings, { merge: true });
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}

  __exp.createSettingsRepository = createSettingsRepository;
});

/* ===== src/infrastructure/firebase/authGateway.js ===== */
__define("src/infrastructure/firebase/authGateway.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Firebase Auth adapter.
 */

  var __exports = __req("src/infrastructure/firebase/errorMap.js");
  var mapBackendError = __exports.mapBackendError;

function createAuthGateway({ auth, sdk }) {
  return {
    async signIn(email, password) {
      try {
        const credential = await sdk.signInWithEmailAndPassword(auth, email, password);
        return credential.user;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async signOut() {
      try {
        await sdk.signOut(auth);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    /** @param {(user: Object|null) => void} handler */
    onUserChanged(handler) {
      return sdk.onAuthStateChanged(auth, (user) => handler(user || null));
    }
  };
}

  __exp.createAuthGateway = createAuthGateway;
});

/* ===== src/domain/dates.js ===== */
__define("src/domain/dates.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Date rules and Arabic numeral formatting.
 * Everything here is pure: same input, same output, no clock unless passed in.
 */

  var __exports = __req("src/domain/constants.js");
  var DAY_MS = __exports.DAY_MS;

const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

const pad2 = (n) => String(n).padStart(2, "0");

/** Converts every ASCII digit in a value to its Arabic-Indic counterpart. */
const toArabicDigits = (value) =>
  String(value == null ? "" : value).replace(/[0-9]/g, (d) => AR_DIGITS[Number(d)]);

/** Local calendar date of a Date as yyyy-mm-dd. */
function toISODate(date) {
  return date.getFullYear() + "-" + pad2(date.getMonth() + 1) + "-" + pad2(date.getDate());
}

/** Local calendar date of a timestamp in milliseconds as yyyy-mm-dd. */
const toDateString = (ms) => toISODate(new Date(ms));

const todayISO = () => toISODate(new Date());

/**
 * True when the value is a real calendar date written as yyyy-mm-dd.
 * Rejects 2026-02-31 and anything that is not zero padded.
 */
function isValidISODate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  if (y < 1900 || y > 2200 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const probe = new Date(y, m - 1, d);
  return probe.getFullYear() === y && probe.getMonth() === m - 1 && probe.getDate() === d;
}

/** Whole days from the given instant to the stop date, local midnight based. */
function daysLeftAt(stop, at) {
  const base = new Date(at);
  base.setHours(0, 0, 0, 0);
  return Math.round((new Date(stop + "T00:00:00") - base) / DAY_MS);
}

/** Whole days from now to the stop date. */
const daysLeft = (stop) => daysLeftAt(stop, Date.now());

/** Arabic short date, for the letter sheet. */
const arabicDate = (date) =>
  toArabicDigits(date.getFullYear() + "/" + (date.getMonth() + 1) + "/" + date.getDate());

/** Arabic date from an ISO date string. */
const arabicSlash = (iso) => toArabicDigits(String(iso || "").replace(/-/g, "/"));

  __exp.AR_DIGITS = AR_DIGITS;
  __exp.pad2 = pad2;
  __exp.toArabicDigits = toArabicDigits;
  __exp.toISODate = toISODate;
  __exp.toDateString = toDateString;
  __exp.todayISO = todayISO;
  __exp.isValidISODate = isValidISODate;
  __exp.daysLeftAt = daysLeftAt;
  __exp.daysLeft = daysLeft;
  __exp.arabicDate = arabicDate;
  __exp.arabicSlash = arabicSlash;
});

/* ===== src/domain/validation.js ===== */
__define("src/domain/validation.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Input rules. Each helper returns {ok:true, value} or {ok:false, code, field}
 * so callers stay free of copy and the messages live in presentation.
 */

  var __exports = __req("src/domain/constants.js");
  var FIELD_LIMITS = __exports.FIELD_LIMITS;
  var __exports = __req("src/domain/dates.js");
  var isValidISODate = __exports.isValidISODate;
  var __exports = __req("src/domain/errors.js");
  var ValidationError = __exports.ValidationError;

const ok = (value) => ({ ok: true, value });
const fail = (code, field) => ({ ok: false, code, field });

/** Throws the ValidationError that a failed result describes. */
function unwrap(result) {
  if (result.ok) return result.value;
  throw new ValidationError(result.code, result.field);
}

/** Trimmed, length capped text. */
function text(value, { field, max = FIELD_LIMITS.name, required = true } = {}) {
  const raw = typeof value === "string" ? value : value == null ? "" : String(value);
  const trimmed = raw.trim();
  if (required && !trimmed) return fail("required", field);
  if (trimmed.length > max) return fail("too_long", field);
  return ok(trimmed);
}

/** Multi-line text: trimmed, keeps its inner newlines. */
function multiline(value, { field, max = FIELD_LIMITS.actions, required = true } = {}) {
  const raw = typeof value === "string" ? value : value == null ? "" : String(value);
  const trimmed = raw.trim();
  if (required && !trimmed) return fail("required", field);
  if (trimmed.length > max) return fail("too_long", field);
  return ok(trimmed);
}

/** yyyy-mm-dd calendar date. */
function isoDate(value, { field } = {}) {
  const raw = typeof value === "string" ? value.trim() : "";
  if (!raw) return fail("required", field);
  if (!isValidISODate(raw)) return fail("bad_date", field);
  return ok(raw);
}

/** Positive integer inside a range. */
function integerInRange(value, { field, min, max } = {}) {
  const n = Number(value);
  if (!Number.isInteger(n) || n < min || n > max) return fail("out_of_range", field);
  return ok(n);
}

  __exp.ok = ok;
  __exp.fail = fail;
  __exp.unwrap = unwrap;
  __exp.text = text;
  __exp.multiline = multiline;
  __exp.isoDate = isoDate;
  __exp.integerInRange = integerInRange;
});

/* ===== src/domain/attachment.js ===== */
__define("src/domain/attachment.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Attachment rules for stop letters and report files.
 *
 * An attachment is stored inline as a base64 data URL. Two things matter for
 * safety: the payload must really be a base64 data URL of an allowed size, and
 * only a short list of document types may ever be rendered as a document.
 * Anything else is handed to the user as a download instead of being opened,
 * so an uploaded page can never run inside the app.
 */

  var __exports = __req("src/domain/constants.js");
  var FIELD_LIMITS = __exports.FIELD_LIMITS,
      MAX_FILE_BYTES = __exports.MAX_FILE_BYTES;
  var __exports = __req("src/domain/validation.js");
  var fail = __exports.fail,
      ok = __exports.ok;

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
function safeFileName(value, fallback = "device") {
  return String(value == null ? "" : value)
    .trim()
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_")
    .slice(0, FIELD_LIMITS.attachmentName) || fallback;
}

/** A stored attachment may only be displayed when its type is on the list. */
const isDisplayableType = (type) => DISPLAYABLE_TYPES.has(String(type || "").toLowerCase());

/** Type used when handing stored bytes back to the browser. */
const renderType = (type) =>
  isDisplayableType(type) ? String(type).toLowerCase() : "application/octet-stream";

/** Decoded byte length of a base64 data URL, without decoding it. */
function dataUrlByteLength(dataUrl) {
  const match = DATA_URL_RE.exec(String(dataUrl || ""));
  if (!match) return -1;
  const payload = match[2];
  const padding = payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0;
  return Math.floor((payload.length * 3) / 4) - padding;
}

/** Validates the shape and the size of an attachment object. */
function validateAttachment(file, field = "file") {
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
function attachmentFromFile(file, dataUrl) {
  return validateAttachment({ name: file.name, type: file.type, data: dataUrl }, "file");
}

  __exp.safeFileName = safeFileName;
  __exp.isDisplayableType = isDisplayableType;
  __exp.renderType = renderType;
  __exp.dataUrlByteLength = dataUrlByteLength;
  __exp.validateAttachment = validateAttachment;
  __exp.attachmentFromFile = attachmentFromFile;
});

/* ===== src/domain/device.js ===== */
__define("src/domain/device.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The device entity and everything the app derives from it.
 *
 * A device is one industrial unit with a stop date and an optional stop letter.
 * All of the "is it valid / expiring / expired / deleted" logic lives here so
 * the views only have to draw what this module decides.
 */

  var __exports = __req("src/domain/constants.js");
  var DAY_MS = __exports.DAY_MS,
      FIELD_LIMITS = __exports.FIELD_LIMITS;
  var __exports = __req("src/domain/dates.js");
  var daysLeft = __exports.daysLeft;
  var __exports = __req("src/domain/validation.js");
  var fail = __exports.fail,
      isoDate = __exports.isoDate,
      ok = __exports.ok,
      text = __exports.text;
  var __exports = __req("src/domain/attachment.js");
  var validateAttachment = __exports.validateAttachment;

const isTrashed = (device) => !!device.deletedAt;

/** Live = everything that is not sitting in the trash. */
const liveDevices = (devices) => devices.filter((d) => !isTrashed(d));

/** Still valid today. */
const activeDevices = (devices) =>
  liveDevices(devices).filter((d) => daysLeft(d.stop) >= 0);

/** Past their stop date; they belong to the expired section. */
const expiredDevices = (devices) =>
  liveDevices(devices).filter((d) => daysLeft(d.stop) < 0);

/** Trash, newest deletion first. */
const trashDevices = (devices) =>
  devices.filter(isTrashed).sort((a, b) => b.deletedAt - a.deletedAt);

/** Whole days left before a trashed device is removed for good. */
const trashDaysLeft = (device, trashDays, now = Date.now()) =>
  Math.max(0, Math.ceil((device.deletedAt + trashDays * DAY_MS - now) / DAY_MS));

/** Badge class and label for a number of days left. */
function deviceStatus(days, alertDays) {
  if (days < 0) return { cls: "b-red", text: "منتهي من " + -days + " يوم" };
  if (days === 0) return { cls: "b-red", text: "ينتهي النهاردة" };
  if (days <= alertDays) return { cls: "b-amber", text: "باقي " + days + " يوم" };
  return { cls: "b-green", text: "باقي " + days + " يوم" };
}

/** Rough KB label for a stored attachment. */
function attachmentKb(file) {
  if (!file || !file.data) return 0;
  return Math.max(1, Math.round((String(file.data).length * 3) / 4 / 1024));
}

/**
 * Validates the fields of the add/edit form.
 * @returns {{ok:true,value:{name:string,start:string,stop:string}}|{ok:false,code:string,field?:string}}
 */
function validateDeviceInput({ name, start, stop }) {
  const nameResult = text(name, { field: "name", max: FIELD_LIMITS.name });
  if (!nameResult.ok) return nameResult;
  const startResult = isoDate(start, { field: "start" });
  if (!startResult.ok) return startResult;
  const stopResult = isoDate(stop, { field: "stop" });
  if (!stopResult.ok) return stopResult;
  if (stopResult.value < startResult.value) return fail("stop_before_start", "stop");
  return ok({ name: nameResult.value, start: startResult.value, stop: stopResult.value });
}

/**
 * Validates a whole record coming from a backup file, keeping only the fields
 * the app owns. Unknown properties are dropped instead of being stored.
 */
function validateDeviceRecord(raw) {
  if (!raw || typeof raw !== "object") return fail("bad_record");
  const base = validateDeviceInput({ name: raw.name, start: raw.start, stop: raw.stop });
  if (!base.ok) return base;
  const record = { ...base.value };
  if (raw.file) {
    const fileResult = validateAttachment(raw.file, "file");
    if (!fileResult.ok) return fileResult;
    record.file = fileResult.value;
  }
  return ok(record);
}

  __exp.isTrashed = isTrashed;
  __exp.liveDevices = liveDevices;
  __exp.activeDevices = activeDevices;
  __exp.expiredDevices = expiredDevices;
  __exp.trashDevices = trashDevices;
  __exp.trashDaysLeft = trashDaysLeft;
  __exp.deviceStatus = deviceStatus;
  __exp.attachmentKb = attachmentKb;
  __exp.validateDeviceInput = validateDeviceInput;
  __exp.validateDeviceRecord = validateDeviceRecord;
});

/* ===== src/application/deviceService.js ===== */
__define("src/application/deviceService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Device use cases: everything the app can do to a device record.
 *
 * The service takes validated input, asks the domain for the rules and calls
 * the repository. It never touches the DOM and never sees a provider error.
 */

  var __exports = __req("src/domain/constants.js");
  var DAY_MS = __exports.DAY_MS,
      MAX_IMPORT_ITEMS = __exports.MAX_IMPORT_ITEMS;
  var __exports = __req("src/domain/device.js");
  var validateDeviceInput = __exports.validateDeviceInput,
      validateDeviceRecord = __exports.validateDeviceRecord;
  var __exports = __req("src/domain/attachment.js");
  var validateAttachment = __exports.validateAttachment;
  var __exports = __req("src/domain/validation.js");
  var unwrap = __exports.unwrap;

function createDeviceService({ deviceRepository }) {
  // Ids whose permanent delete is already running, so a second pass does not
  // fire the same delete twice.
  const purging = new Set();

  /**
   * Live list of devices.
   * @param {(devices:Array<Object>, meta:Object)=>void} handler
   * @param {(err:Error)=>void} onError
   */
  const subscribe = (handler, onError) => deviceRepository.subscribe(handler, onError);

  /** Checks the three form fields without touching storage. */
  const check = (input) => validateDeviceInput(input);

  /**
   * Creates or updates a device.
   * @param {{id?:string, name:string, start:string, stop:string, file?:{name:string,type:string,data:string}}} input
   * @returns {Promise<{id:string, created:boolean}>}
   */
  async function save(input) {
    const fields = unwrap(validateDeviceInput(input));
    const record = { ...fields };
    if (input.file) record.file = unwrap(validateAttachment(input.file, "file"));
    if (input.id) {
      await deviceRepository.update(input.id, record);
      return { id: input.id, created: false };
    }
    const id = await deviceRepository.create(record);
    return { id, created: true };
  }

  /** Moves a device to the trash, keeping the moment it was deleted. */
  async function moveToTrash(id) {
    await deviceRepository.patch(id, { deletedAt: Date.now() });
  }

  /** Brings a device back to the main table. */
  async function restore(id) {
    await deviceRepository.patch(id, { deletedAt: null });
  }

  /** Removes a device for good. */
  async function removePermanently(id) {
    await deviceRepository.remove(id);
  }

  /**
   * Deletes every trashed device whose grace period has run out.
   * @param {Array<Object>} devices current devices
   * @param {number} trashDays grace period in days
   * @param {number} now
   */
  async function purgeExpired(devices, trashDays, now = Date.now()) {
    const cutoff = now - trashDays * DAY_MS;
    const stale = devices.filter(
      (device) => device.deletedAt && device.deletedAt <= cutoff && !purging.has(device.id)
    );
    for (const device of stale) {
      purging.add(device.id);
      try {
        await deviceRepository.remove(device.id);
      } catch (err) {
        purging.delete(device.id);
      }
    }
  }

  /**
   * Adds the devices of a backup file. Invalid rows are skipped rather than
   * aborting the whole import.
   * @param {Array<unknown>} rows
   * @returns {Promise<{imported:number, skipped:number}>}
   */
  async function importDevices(rows) {
    const list = Array.isArray(rows) ? rows.slice(0, MAX_IMPORT_ITEMS) : [];
    let imported = 0;
    let skipped = 0;
    for (const row of list) {
      const result = validateDeviceRecord(row);
      if (!result.ok) {
        skipped++;
        continue;
      }
      await deviceRepository.create(result.value);
      imported++;
    }
    return { imported, skipped };
  }

  return { subscribe, check, save, moveToTrash, restore, removePermanently, purgeExpired, importDevices };
}

  __exp.createDeviceService = createDeviceService;
});

/* ===== src/domain/report.js ===== */
__define("src/domain/report.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The report entity: a maintenance report filed for a device.
 */

  var __exports = __req("src/domain/constants.js");
  var FIELD_LIMITS = __exports.FIELD_LIMITS;
  var __exports = __req("src/domain/validation.js");
  var fail = __exports.fail,
      isoDate = __exports.isoDate,
      multiline = __exports.multiline,
      ok = __exports.ok,
      text = __exports.text;
  var __exports = __req("src/domain/attachment.js");
  var validateAttachment = __exports.validateAttachment;

/**
 * Validates the report form.
 * @returns {{ok:true,value:{date:string,reason:string,actions:string}}|{ok:false,code:string,field?:string}}
 */
function validateReportInput({ date, reason, actions }) {
  const dateResult = isoDate(date, { field: "date" });
  if (!dateResult.ok) return dateResult;
  const reasonResult = text(reason, { field: "reason", max: FIELD_LIMITS.reason });
  if (!reasonResult.ok) return reasonResult;
  const actionsResult = multiline(actions, { field: "actions", max: FIELD_LIMITS.actions });
  if (!actionsResult.ok) return actionsResult;
  return ok({
    date: dateResult.value,
    reason: reasonResult.value,
    actions: actionsResult.value
  });
}

/** Validates a report record coming from a backup file. */
function validateReportRecord(raw) {
  if (!raw || typeof raw !== "object") return fail("bad_record");
  const base = validateReportInput(raw);
  if (!base.ok) return base;
  const record = { ...base.value };
  if (raw.file) {
    const fileResult = validateAttachment(raw.file, "file");
    if (!fileResult.ok) return fileResult;
    record.file = fileResult.value;
  }
  return ok(record);
}

/** Newest first, the order the reports table shows. */
const sortReports = (reports) =>
  [...reports].sort((a, b) => String(b.date).localeCompare(String(a.date)));

  __exp.validateReportInput = validateReportInput;
  __exp.validateReportRecord = validateReportRecord;
  __exp.sortReports = sortReports;
});

/* ===== src/application/reportService.js ===== */
__define("src/application/reportService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Report use cases.
 */

  var __exports = __req("src/domain/report.js");
  var validateReportInput = __exports.validateReportInput;
  var __exports = __req("src/domain/attachment.js");
  var validateAttachment = __exports.validateAttachment;
  var __exports = __req("src/domain/validation.js");
  var unwrap = __exports.unwrap;

function createReportService({ reportRepository }) {
  /**
   * Live list of reports.
   * @param {(reports:Array<Object>, meta:Object)=>void} handler
   * @param {(err:Error)=>void} onError
   */
  const subscribe = (handler, onError) => reportRepository.subscribe(handler, onError);

  /**
   * Creates or updates a maintenance report.
   * @returns {Promise<{id:string, created:boolean}>}
   */
  async function save(input) {
    const fields = unwrap(validateReportInput(input));
    const record = { ...fields };
    if (input.file) record.file = unwrap(validateAttachment(input.file, "file"));
    if (input.id) {
      await reportRepository.update(input.id, record);
      return { id: input.id, created: false };
    }
    const id = await reportRepository.create(record);
    return { id, created: true };
  }

  async function remove(id) {
    await reportRepository.remove(id);
  }

  return { subscribe, save, remove };
}

  __exp.createReportService = createReportService;
});

/* ===== src/application/settingsService.js ===== */
__define("src/application/settingsService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Shared settings use case: the trash grace period lives in the database so it
 * applies to every device the same account signs in from.
 */

  var __exports = __req("src/domain/constants.js");
  var TRASH_DAYS = __exports.TRASH_DAYS;
  var __exports = __req("src/domain/validation.js");
  var integerInRange = __exports.integerInRange;
  var __exports = __req("src/domain/errors.js");
  var ValidationError = __exports.ValidationError;

const isValidTrashDays = (value) =>
  Number.isInteger(value) && value >= TRASH_DAYS.MIN && value <= TRASH_DAYS.MAX;

function createSettingsService({ settingsRepository, cache }) {
  let trashDays = cache.read() || TRASH_DAYS.DEFAULT;
  let ready = false;

  /** The value in use right now. */
  const getTrashDays = () => trashDays;

  /**
   * True once the database value has arrived. Permanent deletion never runs
   * before this, so a stale local value cannot wipe data.
   */
  const isReady = () => ready;

  function apply(value) {
    trashDays = isValidTrashDays(value) ? value : TRASH_DAYS.DEFAULT;
    cache.write(trashDays);
    return trashDays;
  }

  /**
   * Subscribes to the settings document.
   * @param {{onValue:(state:{days:number, changed:boolean, exists:boolean})=>void,
   *          onError:(err:Error)=>void, onMissing:()=>void}} handlers
   */
  function subscribe({ onValue, onError, onMissing }) {
    return settingsRepository.subscribe({
      onValue: (settings, meta) => {
        const exists = !!settings;
        const incoming = exists ? settings.trashGracePeriodDays : undefined;
        const changed = isValidTrashDays(incoming) && incoming !== trashDays;
        apply(incoming);
        ready = true;
        onValue({ days: trashDays, changed, exists });
        if (!exists && meta && !meta.fromCache && onMissing) onMissing();
      },
      onError: (err) => {
        ready = false;
        apply(cache.read());
        onError(err);
      }
    });
  }

  /**
   * Saves a new grace period after checking it is a whole number in range.
   * @throws {ValidationError} when the value is out of range
   */
  async function saveTrashDays(value) {
    const result = integerInRange(value, { field: "trashDays", min: TRASH_DAYS.MIN, max: TRASH_DAYS.MAX });
    if (!result.ok) throw new ValidationError(result.code, result.field);
    await settingsRepository.save({ trashGracePeriodDays: result.value });
    ready = true;
    apply(result.value);
    return result.value;
  }

  /**
   * Forgets the database value, for example after signing out. The cached value
   * is used again until the next sign in reads the real one.
   */
  function reset() {
    ready = false;
    return apply(cache.read());
  }

  /** First run: writes the last value known on this device if none exists yet. */
  async function seedFromCache() {
    const value = cache.read();
    if (!value) return;
    try {
      await settingsRepository.save({ trashGracePeriodDays: value });
    } catch (err) {
      // Nothing to recover: the next sync will try again.
    }
  }

  return { getTrashDays, isReady, subscribe, saveTrashDays, seedFromCache, reset };
}

  __exp.isValidTrashDays = isValidTrashDays;
  __exp.createSettingsService = createSettingsService;
});

/* ===== src/application/backupService.js ===== */
__define("src/application/backupService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Backup use cases: the JSON export and the import that reads it back.
 */

  var __exports = __req("src/domain/constants.js");
  var MAX_IMPORT_BYTES = __exports.MAX_IMPORT_BYTES,
      MAX_IMPORT_ITEMS = __exports.MAX_IMPORT_ITEMS;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices,
      validateDeviceRecord = __exports.validateDeviceRecord;
  var __exports = __req("src/domain/errors.js");
  var ValidationError = __exports.ValidationError;

function createBackupService() {
  /**
   * The records to write into a backup file: live devices only, without their
   * database ids, so an import cannot overwrite an existing document.
   */
  function buildBackup(devices) {
    return liveDevices(devices).map(({ id, ...rest }) => rest);
  }

  /**
   * Parses and validates a backup file.
   * @param {string} text raw file contents
   * @returns {{rows:Array<Object>, skipped:number, total:number}}
   * @throws {ValidationError} when the file is not a backup of this app
   */
  function parseBackup(text) {
    const raw = typeof text === "string" ? text : "";
    if (!raw) throw new ValidationError("bad_backup", "backup");
    if (raw.length > MAX_IMPORT_BYTES) throw new ValidationError("backup_too_large", "backup");

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      throw new ValidationError("bad_backup", "backup");
    }
    if (!Array.isArray(parsed)) throw new ValidationError("bad_backup", "backup");

    const rows = [];
    let skipped = 0;
    for (const row of parsed.slice(0, MAX_IMPORT_ITEMS)) {
      const result = validateDeviceRecord(row);
      if (result.ok) rows.push(result.value);
      else skipped++;
    }
    return { rows, skipped, total: Math.min(parsed.length, MAX_IMPORT_ITEMS) };
  }

  return { buildBackup, parseBackup };
}

  __exp.createBackupService = createBackupService;
});

/* ===== src/application/authService.js ===== */
__define("src/application/authService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Sign-in use cases. The gateway owns the provider; this layer only decides
 * what a caller gets back.
 */

function createAuthService({ authGateway }) {
  /**
   * @returns {Promise<Object>} the signed in user
   * @throws {import("../domain/errors.js").AppError} with a provider-free kind
   */
  async function signIn(email, password) {
    return authGateway.signIn(email, password);
  }

  async function signOut() {
    return authGateway.signOut();
  }

  /** @param {(user: Object|null) => void} handler */
  function onUserChanged(handler) {
    return authGateway.onUserChanged(handler);
  }

  return { signIn, signOut, onUserChanged };
}

  __exp.createAuthService = createAuthService;
});

/* ===== src/domain/stats.js ===== */
__define("src/domain/stats.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Statistics computed from devices and reports.
 * Pure functions: the statistics view only formats what comes out of here.
 */

  var __exports = __req("src/domain/dates.js");
  var daysLeft = __exports.daysLeft,
      pad2 = __exports.pad2;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices,
      trashDevices = __exports.trashDevices;

const monthKey = (date) => date.getFullYear() + "-" + pad2(date.getMonth() + 1);

/** Report counters for the statistics panel. */
function reportStats(reports, now = new Date()) {
  const list = Array.isArray(reports) ? reports : [];
  const total = list.length;
  const currentMonthKey = monthKey(now);
  const currentYear = String(now.getFullYear());

  const months = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ key: monthKey(date), date, n: 0 });
  }

  let thisMonth = 0;
  let thisYear = 0;
  let withFile = 0;
  const reasons = new Map();

  list.forEach((report) => {
    const date = String(report.date || "");
    if (date.slice(0, 7) === currentMonthKey) thisMonth++;
    if (date.slice(0, 4) === currentYear) thisYear++;
    if (report.file && report.file.name) withFile++;

    const month = months.find((m) => m.key === date.slice(0, 7));
    if (month) month.n++;

    const label = String(report.reason || "").trim().replace(/\s+/g, " ");
    if (label) {
      const key = label.toLowerCase();
      const entry = reasons.get(key) || { text: label, n: 0 };
      entry.n++;
      reasons.set(key, entry);
    }
  });

  const peak = Math.max(0, ...months.map((m) => m.n));
  const peakMonth = months.filter((m) => m.n === peak && peak > 0).pop();
  const topReasons = Array.from(reasons.values())
    .sort((a, b) => b.n - a.n)
    .slice(0, 3);
  const lastDate = list
    .map((r) => String(r.date || ""))
    .filter(Boolean)
    .sort()
    .pop();

  return {
    total,
    thisMonth,
    previousMonth: months[4] ? months[4].n : 0,
    thisYear,
    withFile,
    withoutFile: total - withFile,
    months,
    peak,
    peakMonth,
    topReasons,
    lastDate
  };
}

/** Letter counters for the statistics panel. */
function letterStats(devices, { alertDays, now } = {}) {
  const live = liveDevices(devices || []);
  const total = live.length;
  let expired = 0;
  let soon = 0;
  let safe = 0;
  let withFile = 0;
  let leftSum = 0;
  let leftCount = 0;
  let nearest = null;

  live.forEach((device) => {
    const days = daysLeft(device.stop);
    if (days < 0) expired++;
    else if (days <= alertDays) soon++;
    else safe++;
    if (device.file && device.file.data) withFile++;
    if (days >= 0) {
      leftSum += days;
      leftCount++;
      if (!nearest || days < daysLeft(nearest.stop)) nearest = device;
    }
  });

  return {
    total,
    expired,
    soon,
    safe,
    withFile,
    withoutFile: total - withFile,
    percentCovered: total ? Math.round((withFile * 100) / total) : 0,
    averageDaysLeft: leftCount ? Math.round(leftSum / leftCount) : 0,
    trashed: trashDevices(devices || []).length,
    nearest,
    nearestDays: nearest ? daysLeft(nearest.stop) : 0,
    alertDays
  };
}

  __exp.reportStats = reportStats;
  __exp.letterStats = letterStats;
});

/* ===== src/application/statsService.js ===== */
__define("src/application/statsService.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Statistics use case: one call that gives the view everything it draws.
 */

  var __exports = __req("src/domain/stats.js");
  var letterStats = __exports.letterStats,
      reportStats = __exports.reportStats;

function createStatsService() {
  /**
   * @param {{devices:Array<Object>, reports:Array<Object>, alertDays:number, now?:Date}} input
   */
  function overview({ devices, reports, alertDays, now }) {
    return {
      reports: reportStats(reports, now || new Date()),
      letters: letterStats(devices, { alertDays, now })
    };
  }

  return { overview };
}

  __exp.createStatsService = createStatsService;
});

/* ===== src/presentation/dom.js ===== */
__define("src/presentation/dom.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Small DOM helpers. Everything that reaches the page goes through `esc` or
 * `setText`, so a device name or a report reason can never be read as markup.
 */

const $ = (id) => document.getElementById(id);

const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escapes text for use inside an HTML template. */
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ENTITIES[char]);

/** Sets plain text, never markup. */
function setText(element, value) {
  if (element) element.textContent = value == null ? "" : String(value);
}

/** Sets innerHTML from markup this app built and escaped itself. */
function setHTML(element, markup) {
  if (element) element.innerHTML = markup;
}

function show(element, visible = true) {
  if (element) element.hidden = !visible;
}

/** Shows or hides by inline display, the way the login and app shells swap. */
function setDisplay(element, visible) {
  if (element) element.style.display = visible ? "block" : "none";
}

function on(element, event, handler, options) {
  if (element) element.addEventListener(event, handler, options);
}

function onAll(selector, event, handler) {
  document.querySelectorAll(selector).forEach((element) => element.addEventListener(event, handler));
}

const isOnline = () => (typeof navigator === "undefined" ? true : navigator.onLine !== false);

  __exp.$ = $;
  __exp.esc = esc;
  __exp.setText = setText;
  __exp.setHTML = setHTML;
  __exp.show = show;
  __exp.setDisplay = setDisplay;
  __exp.on = on;
  __exp.onAll = onAll;
  __exp.isOnline = isOnline;
});

/* ===== src/presentation/views/devicesView.js ===== */
__define("src/presentation/views/devicesView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The devices table, its detail block and the empty state.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      esc = __exports.esc,
      setHTML = __exports.setHTML,
      setText = __exports.setText,
      show = __exports.show;
  var __exports = __req("src/domain/dates.js");
  var daysLeft = __exports.daysLeft;
  var __exports = __req("src/domain/device.js");
  var activeDevices = __exports.activeDevices,
      attachmentKb = __exports.attachmentKb,
      deviceStatus = __exports.deviceStatus,
      liveDevices = __exports.liveDevices,
      trashDevices = __exports.trashDevices;

/** Placeholder rows while the first snapshot is on its way. */
function shimmerRows(count = 4) {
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
function deviceDetail(device, alertDays) {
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
function deviceRow(device, { alertDays, openRows, expired }) {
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
function renderDevicesTable({ devices, alertDays, openRows, loading }) {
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

  __exp.shimmerRows = shimmerRows;
  __exp.deviceDetail = deviceDetail;
  __exp.deviceRow = deviceRow;
  __exp.renderDevicesTable = renderDevicesTable;
});

/* ===== src/presentation/views/expiredView.js ===== */
__define("src/presentation/views/expiredView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The expired letters section: its own card, hidden when nothing is expired,
 * with a live count in the header.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      setHTML = __exports.setHTML,
      setText = __exports.setText,
      show = __exports.show;
  var __exports = __req("src/domain/device.js");
  var expiredDevices = __exports.expiredDevices;
  var __exports = __req("src/presentation/views/devicesView.js");
  var deviceRow = __exports.deviceRow;

/**
 * @param {{devices:Array<Object>, alertDays:number, openRows:Set<string>, loading:boolean}} input
 */
function renderExpiredSection({ devices, alertDays, openRows, loading }) {
  const card = $("expiredCard");
  if (!card) return;
  if (loading) {
    card.hidden = true;
    setHTML($("expRows"), "");
    return;
  }
  const list = expiredDevices(devices).sort((a, b) => String(b.stop).localeCompare(String(a.stop)));
  card.hidden = list.length === 0;
  setText($("expCount"), String(list.length));
  setHTML(
    $("expRows"),
    list.map((device) => deviceRow(device, { alertDays, openRows, expired: true })).join("")
  );
}

/** Remembers whether the section was left open on this device. */
function bindExpiredSection(store) {
  const card = $("expiredCard");
  if (!card) return;
  try {
    card.open = store.getExpiredOpen();
  } catch (err) {
    card.open = false;
  }
  card.addEventListener("toggle", () => store.setExpiredOpen(card.open));
}

/** Used by the views that need to know the section state. */
const isExpiredSectionOpen = () => {
  const card = $("expiredCard");
  return !!(card && card.open);
};

  __exp.renderExpiredSection = renderExpiredSection;
  __exp.bindExpiredSection = bindExpiredSection;
  __exp.isExpiredSectionOpen = isExpiredSectionOpen;
  __exp.show = show;
});

/* ===== src/presentation/views/bannerView.js ===== */
__define("src/presentation/views/bannerView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The red/amber strip above the table, the window title badge and the desktop
 * notification that goes with them.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      setText = __exports.setText;
  var __exports = __req("src/domain/dates.js");
  var daysLeft = __exports.daysLeft;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices;

/** Expired and nearly expired devices, the two groups the banner talks about. */
function alertGroups(devices, alertDays) {
  const live = liveDevices(devices);
  return {
    expired: live.filter((device) => daysLeft(device.stop) < 0),
    soon: live.filter((device) => {
      const days = daysLeft(device.stop);
      return days >= 0 && days <= alertDays;
    })
  };
}

const names = (list) => list.map((device) => device.name).join("، ");

/** Draws the banner and the title counter. */
function renderBanner({ devices, alertDays }) {
  const { expired, soon } = alertGroups(devices, alertDays);
  const banner = $("banner");
  banner.className = "";
  setText(banner, "");

  if (expired.length) {
    banner.className = "bad";
    setText(
      banner,
      "جوابات منتهية (" +
        expired.length +
        "): " +
        names(expired) +
        " — في سيكشن الجوابات المنتهية تحت" +
        (soon.length ? " — وقربت تنتهي: " + names(soon) : "")
    );
  } else if (soon.length) {
    banner.className = "warn";
    setText(
      banner,
      "جوابات قربت تنتهي: " +
        soon
          .map((device) => device.name + " (" + daysLeft(device.stop) + " يوم)")
          .join("، ")
    );
  }

  document.title =
    (expired.length + soon.length ? "(" + (expired.length + soon.length) + ") " : "") +
    "متابعة جوابات التوقف";
}

/** Raises a desktop notification when something needs attention. */
function notifyExpiring({ devices, alertDays }) {
  const { expired, soon } = alertGroups(devices, alertDays);
  if (!("Notification" in window) || Notification.permission !== "granted") return;
  if (!expired.length && !soon.length) return;
  try {
    new Notification("تنبيه جوابات التوقف", {
      body:
        (expired.length ? "منتهي: " + names(expired) + "\n" : "") +
        (soon.length ? "قرب ينتهي: " + names(soon) : "")
    });
  } catch (err) {
    // A blocked or unavailable notification centre must not break the page.
  }
}

  __exp.alertGroups = alertGroups;
  __exp.renderBanner = renderBanner;
  __exp.notifyExpiring = notifyExpiring;
});

/* ===== src/presentation/views/trashView.js ===== */
__define("src/presentation/views/trashView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The trash card: the grace period control, the list and its undo affordances.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      esc = __exports.esc,
      setHTML = __exports.setHTML,
      setText = __exports.setText,
      show = __exports.show;
  var __exports = __req("src/domain/dates.js");
  var daysLeftAt = __exports.daysLeftAt,
      toDateString = __exports.toDateString;
  var __exports = __req("src/domain/device.js");
  var attachmentKb = __exports.attachmentKb,
      deviceStatus = __exports.deviceStatus,
      trashDaysLeft = __exports.trashDaysLeft,
      trashDevices = __exports.trashDevices;

let toastTimer = null;
let toastUndoId = null;

/** Small confirmation strip at the bottom, with an optional undo. */
function showToast(message, undoId) {
  setText($("toastMsg"), message);
  toastUndoId = undoId || null;
  show($("toastUndo"), !!undoId);
  show($("toast"), true);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, 9000);
}

function hideToast() {
  show($("toast"), false);
  toastUndoId = null;
}

const currentUndoId = () => toastUndoId;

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
function renderTrash({ devices, alertDays, trashDays, openRows }) {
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
function toggleTrashRow(id, openRows) {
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
function renderTrashDays(days) {
  const input = $("trashRetentionDays");
  if (input && document.activeElement !== input) input.value = String(days);
}

  __exp.showToast = showToast;
  __exp.hideToast = hideToast;
  __exp.currentUndoId = currentUndoId;
  __exp.renderTrash = renderTrash;
  __exp.toggleTrashRow = toggleTrashRow;
  __exp.renderTrashDays = renderTrashDays;
});

/* ===== src/presentation/views/reportsView.js ===== */
__define("src/presentation/views/reportsView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The reports card: the form fields are bound in the controller, this module
 * draws the table of filed reports.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      esc = __exports.esc,
      setHTML = __exports.setHTML,
      show = __exports.show;

/** Draws the reports table. */
function renderReports(reports) {
  show($("rEmpty"), reports.length === 0);
  setHTML(
    $("rRows"),
    reports
      .map(
        (report) => `<tr>
      <td>${esc(report.date)}</td>
      <td class="pre">${esc(report.reason)}</td>
      <td class="pre">${esc(report.actions)}</td>
      <td>${
        report.file
          ? `<a href="#" data-ropen="${esc(report.id)}">${esc(report.file.name)}</a>`
          : "-"
      }</td>
      <td class="row" style="flex-wrap:nowrap">
        <button data-redit="${esc(report.id)}">تعديل</button>
        <button class="danger" data-rdel="${esc(report.id)}">حذف</button>
      </td></tr>`
      )
      .join("")
  );
}

/** Fills the report form for editing, or clears it. */
function fillReportForm(report, todayValue) {
  if (!report) {
    $("rf").reset();
    $("rDate").value = todayValue;
    $("reportFormTitle").textContent = "البلاغات";
    $("rCancelBtn").hidden = true;
    $("rFileHint").textContent = "";
    return;
  }
  $("rDate").value = report.date;
  $("rReason").value = report.reason;
  $("rActions").value = report.actions;
  $("reportFormTitle").textContent = "تعديل بلاغ";
  $("rCancelBtn").hidden = false;
  $("rFileHint").textContent = report.file
    ? "المرفق الحالي: " + report.file.name + " (اختار ملف جديد لو عايز تستبدله)"
    : "";
}

  __exp.renderReports = renderReports;
  __exp.fillReportForm = fillReportForm;
});

/* ===== src/presentation/views/statsView.js ===== */
__define("src/presentation/views/statsView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The statistics card: reports on the right, letters on the left.
 * Everything here formats; the numbers come from the domain.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      esc = __exports.esc,
      setHTML = __exports.setHTML,
      setText = __exports.setText,
      show = __exports.show;
  var __exports = __req("src/domain/dates.js");
  var toArabicDigits = __exports.toArabicDigits;

const dg = toArabicDigits;
const dgDate = (iso) => dg(String(iso || "").replace(/-/g, "/"));
const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Counts up from the previous value instead of jumping to the new one. */
function countTo(element, value) {
  if (!element) return;
  const target = Math.max(0, Number(value) || 0);
  const from = Number(element.dataset.v || 0) || 0;
  element.dataset.v = String(target);
  cancelAnimationFrame(element._raf);
  if (reduceMotion() || from === target || !window.requestAnimationFrame) {
    element.textContent = dg(target);
    return;
  }
  const started = performance.now();
  const duration = 620;
  const step = (now) => {
    const progress = Math.min(1, (now - started) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = dg(Math.round(from + (target - from) * eased));
    if (progress < 1) element._raf = requestAnimationFrame(step);
  };
  element._raf = requestAnimationFrame(step);
}

const tile = (label, value, warn, note) =>
  `<div class="tile${warn ? " is-warn" : ""}"><b>${dg(value)}</b><span>${esc(label)}</span>${
    note ? `<em>${esc(note)}</em>` : ""
  }</div>`;

/** Reports panel. */
function renderReportStats(stats, loading) {
  const total = stats.total;

  $("stRepTotal").parentElement.hidden = total === 0;
  countTo($("stRepTotal"), total);

  setHTML(
    $("stRepTiles"),
    total
      ? tile("الشهر ده", stats.thisMonth, false, "الشهر اللي فات: " + dg(stats.previousMonth)) +
          tile("السنة دي", stats.thisYear) +
          tile("بمرفق", stats.withFile) +
          tile("من غير مرفق", stats.withoutFile, stats.withoutFile > 0)
      : ""
  );

  const peak = stats.peak;
  setHTML(
    $("stRepBars"),
    stats.months
      .map((month) => {
        const height = peak ? Math.max(6, Math.round((month.n / peak) * 100)) : 6;
        const label = month.date.toLocaleDateString("ar-EG", { month: "short" });
        return `<div class="bar-col" title="${esc(label)}: ${dg(month.n)} بلاغ">
        <span class="bar-val">${dg(month.n)}</span>
        <div class="bar-wrap"><div class="bar${month.n ? "" : " is-zero"}" style="height:${height}%"></div></div>
        <span class="bar-lab">${esc(label)}</span>
      </div>`;
      })
      .join("")
  );
  setText(
    $("stRepPeak"),
    stats.peakMonth
      ? "أعلى شهر: " + stats.peakMonth.date.toLocaleDateString("ar-EG", { month: "long" })
      : ""
  );

  setHTML(
    $("stRepReasons"),
    stats.topReasons
      .map((reason) => `<span class="chip"><span>${esc(reason.text)}</span><b>${dg(reason.n)}</b></span>`)
      .join("")
  );

  const isEmpty = total === 0;
  show($("stRepBarsBlock"), !isEmpty);
  show($("stRepReasonsBlock"), !isEmpty && stats.topReasons.length > 0);
  show($("stRepEmpty"), isEmpty);
  setText(
    $("stRepEmpty"),
    loading
      ? "جاري تحميل البلاغات..."
      : "لسه مفيش بلاغات مسجّلة. أول بلاغ تكتبه هيظهر هنا بالإحصائيات."
  );
  show($("stRepFoot"), !isEmpty);
  setHTML(
    $("stRepFoot"),
    stats.lastDate
      ? "آخر بلاغ مسجّل: <b>" + esc(dgDate(stats.lastDate)) + "</b>"
      : "في <b>" + dg(total) + "</b> بلاغ مسجّل"
  );
}

/** Letters panel. */
function renderLetterStats(stats, loading) {
  const total = stats.total;
  const percent = stats.percentCovered;

  $("stLetTotal").parentElement.hidden = total === 0;
  countTo($("stLetTotal"), total);
  countTo($("stLetCoverPct"), percent);

  setHTML(
    $("stLetTiles"),
    total
      ? tile("عليها جواب", stats.withFile) +
          tile("من غير جواب", stats.withoutFile, stats.withoutFile > 0) +
          tile("متوسط الأيام المتبقية", stats.averageDaysLeft) +
          tile("في المحذوفات", stats.trashed)
      : ""
  );

  const degrees = Math.round(percent * 3.6);
  $("stLetDonut").style.setProperty(
    "--dgrad",
    "conic-gradient(from -90deg, var(--ac) 0deg, var(--ac2) " +
      degrees +
      "deg, var(--line) " +
      degrees +
      "deg 360deg)"
  );
  $("stLetDonut").setAttribute(
    "aria-label",
    "نسبة الأجهزة اللي عليها جواب مرفق: " + dg(percent) + "٪ من " + dg(total)
  );

  setHTML(
    $("stLetLegend"),
    `<div><i style="--dc:var(--ac)"></i>عليها جواب<b>${dg(stats.withFile)}</b></div>` +
      `<div><i style="--dc:var(--line)"></i>من غير جواب<b>${dg(stats.withoutFile)}</b></div>` +
      `<div><i style="--dc:var(--muted)"></i>إجمالي الأجهزة<b>${dg(total)}</b></div>`
  );

  const share = (n) => (total ? (n * 100) / total : 0);
  setHTML(
    $("stLetStack"),
    `<i style="width:${share(stats.safe)}%;background:var(--green)"></i>` +
      `<i style="width:${share(stats.soon)}%;background:var(--amber)"></i>` +
      `<i style="width:${share(stats.expired)}%;background:var(--red)"></i>`
  );
  setHTML(
    $("stLetStatus"),
    `<div><i style="--dc:var(--green)"></i>سارية<b>${dg(stats.safe)}</b></div>` +
      `<div><i style="--dc:var(--amber)"></i>قربت تنتهي (${dg(stats.alertDays)} يوم)<b>${dg(
        stats.soon
      )}</b></div>` +
      `<div><i style="--dc:var(--red)"></i>منتهية<b>${dg(stats.expired)}</b></div>`
  );
  setText($("stLetSoonNote"), stats.soon ? dg(stats.soon) + " محتاجة متابعة" : "");

  const isEmpty = total === 0;
  show($("stLetDonutBlock"), !isEmpty);
  show($("stLetStackBlock"), !isEmpty);
  show($("stLetEmpty"), isEmpty);
  setText(
    $("stLetEmpty"),
    loading
      ? "جاري تحميل الأجهزة..."
      : "لسه مفيش أجهزة مسجّلة. أول جهاز تضيفه هيظهر هنا بالإحصائيات."
  );
  show($("stLetFoot"), !isEmpty);

  if (!total) {
    setHTML($("stLetFoot"), "");
  } else if (stats.expired && !stats.soon && !stats.safe) {
    setHTML($("stLetFoot"), "كل الأجهزة منتهية. راجع الجدول أو ضيف أجهزة جديدة.");
  } else if (stats.nearest) {
    const days = stats.nearestDays;
    setHTML(
      $("stLetFoot"),
      "أقرب جهاز ينتهي: <b>" +
        esc(stats.nearest.name) +
        "</b> " +
        (days === 0 ? "النهاردة" : "بعد " + dg(days) + " يوم")
    );
  } else {
    setHTML($("stLetFoot"), "مفيش أجهزة سارية حاليًا.");
  }
}

let queued = false;

/**
 * Draws both panels, coalescing bursts of updates into one frame.
 *
 * The numbers are computed inside the frame, from the data that is current at
 * that moment, so a burst of updates can never leave the panel showing an older
 * count than the tables above it.
 *
 * @param {() => {stats:{reports:Object, letters:Object}, loading:boolean}} compute
 */
function renderStatistics(compute) {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => {
    queued = false;
    try {
      const { stats, loading } = compute();
      renderReportStats(stats.reports, loading);
      renderLetterStats(stats.letters, loading);
    } catch (err) {
      // Statistics are a summary: a failure here must never blank the app.
    }
  });
}

  __exp.renderStatistics = renderStatistics;
});

/* ===== src/domain/letter.js ===== */
__define("src/domain/letter.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Stop letter rules: the body text that ends up on the printed sheet.
 *
 * The closing sentence is already printed on the sheet, so if it is typed into
 * the body as well it is dropped from the printed text only. What the user
 * typed and the saved draft stay untouched.
 */

  var __exports = __req("src/domain/constants.js");
  var LETTER = __exports.LETTER;
  var __exports = __req("src/domain/dates.js");
  var arabicSlash = __exports.arabicSlash;

const CLOSING_RE = /وتفضلوا\s+سيادتكم\s+بقبول\s+فائق\s+الاحترام\s*[،,.]*\s*$/;

/**
 * @param {string} raw what the user typed
 * @returns {{text:string, stripped:boolean}}
 */
function letterBodyText(raw) {
  let value = String(raw || "").replace(/\r/g, "").replace(/\s+$/, "");
  const stripped = CLOSING_RE.test(value);
  if (stripped) value = value.replace(CLOSING_RE, "");
  value = value.replace(/[ \t]+([.،؛:!؟])/g, "$1").replace(/\s+$/, "");
  return { text: value, stripped };
}

/** Line count measured from the rendered sheet height, not from the input. */
const letterLineCount = (renderedHeightPx) =>
  Math.round(renderedHeightPx / LETTER.LINE_HEIGHT_PX);

/** The single line inserted by the "insert device data" button. */
function deviceLine(device) {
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
function appendLine(body, line) {
  const current = String(body || "").replace(/\s+$/, "");
  return (current ? current + "\n" : "") + line;
}

/** The meta line under the letter body. */
function letterMetaText(device) {
  return device
    ? "بيانات الجهاز: " +
        device.name +
        "، التشغيل: " +
        arabicSlash(device.start) +
        "، التوقف: " +
        arabicSlash(device.stop)
    : "مفيش جهاز مختار. اختار جهاز من القائمة لو عايز تدرج بياناته في الخطاب.";
}

  __exp.letterBodyText = letterBodyText;
  __exp.letterLineCount = letterLineCount;
  __exp.deviceLine = deviceLine;
  __exp.appendLine = appendLine;
  __exp.letterMetaText = letterMetaText;
});

/* ===== src/presentation/views/letterView.js ===== */
__define("src/presentation/views/letterView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The letter composer: device picker, live sheet preview, fit-to-pane sizing
 * and the per-device draft that survives a reload.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      esc = __exports.esc,
      setHTML = __exports.setHTML,
      setText = __exports.setText;
  var __exports = __req("src/domain/dates.js");
  var arabicDate = __exports.arabicDate,
      toArabicDigits = __exports.toArabicDigits;
  var __exports = __req("src/domain/letter.js");
  var letterBodyText = __exports.letterBodyText,
      letterLineCount = __exports.letterLineCount;
  var __exports = __req("src/domain/constants.js");
  var LETTER = __exports.LETTER;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices;

/** Refreshes the device picker, only when the list actually changed. */
function renderDeviceOptions(devices, letterId) {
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
function updateMeta(device) {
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
function syncSheet() {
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
function fitSheet(zoom) {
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
function queueFit(zoom) {
  if (fitQueued) return;
  fitQueued = true;
  requestAnimationFrame(() => {
    fitQueued = false;
    fitSheet(zoom);
  });
}

/** Loads the draft saved for a device (or the free draft). */
function loadDraft(store, id, resetIfMissing) {
  const draft = store.getDraft(id);
  if (draft && (draft.date || draft.body)) {
    $("ltDate").value = draft.date || arabicDate(new Date());
    $("ltBody").value = draft.body || "";
  } else if (resetIfMissing) {
    $("ltDate").value = arabicDate(new Date());
    $("ltBody").value = "";
  }
}

function saveDraft(store, id, date, body) {
  store.setDraft(id, { date, body });
}

  __exp.renderDeviceOptions = renderDeviceOptions;
  __exp.updateMeta = updateMeta;
  __exp.syncSheet = syncSheet;
  __exp.fitSheet = fitSheet;
  __exp.queueFit = queueFit;
  __exp.loadDraft = loadDraft;
  __exp.saveDraft = saveDraft;
});

/* ===== src/presentation/views/themeView.js ===== */
__define("src/presentation/views/themeView.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Light and dark theme: follows the system until the user picks one, then
 * remembers the pick.
 */

  var __exports = __req("src/presentation/dom.js");
  var onAll = __exports.onAll;

const SUN_ICON = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`;
const MOON_ICON = `<svg viewBox="0 0 24 24"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;

function createThemeView(store) {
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

  __exp.createThemeView = createThemeView;
});

/* ===== src/presentation/messages.js ===== */
__define("src/presentation/messages.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Every sentence the user can be shown about a failure.
 *
 * The app speaks in plain Arabic: no error codes, no console paths, no provider
 * wording, and nothing about the account that a stranger could use.
 */

  var __exports = __req("src/domain/errors.js");
  var ErrorKind = __exports.ErrorKind;

/** One sentence per failure kind. */
const FAILURE = Object.freeze({
  [ErrorKind.OFFLINE]: "مفيش اتصال بالإنترنت. اتأكد من الشبكة وجرب تاني.",
  [ErrorKind.CREDENTIALS]: "الإيميل أو كلمة السر مش صح. اتأكد منهم وجرب تاني.",
  [ErrorKind.EMAIL]: "شكل الإيميل مش مظبوط. اكتبه زي name@example.com.",
  [ErrorKind.DISABLED]: "الحساب ده موقوف. كلم مسؤول النظام.",
  [ErrorKind.THROTTLED]: "محاولات كتير في وقت قصير. استنى دقيقتين وجرب تاني.",
  [ErrorKind.PERMISSION]:
    "الحساب ده مش عنده صلاحية للوصول للبيانات. سجّل الدخول تاني، ولو المشكلة فضلت كلم مسؤول النظام.",
  [ErrorKind.BUSY]: "الخدمة مشغولة دلوقتي. استنى لحظة وجرب تاني.",
  [ErrorKind.UNAVAILABLE]: "مش قادر أوصل للسيرفر. اتأكد من الاتصال وجرب تاني."
});

/** What to say when the kind alone is not the whole story. */
const FALLBACK = Object.freeze({
  signIn: "الدخول متمّش. جرب تاني، ولو المشكلة فضلت كلم مسؤول النظام.",
  saveDevice: "البيانات لسه في الفورم، جرب تحفظ تاني.",
  trashDevice: "الجهاز زي ما هو في الجدول، جرب تاني.",
  restoreDevice: "الجهاز لسه في المحذوفات، جرب تاني.",
  saveReport: "البيانات لسه في الفورم، جرب تحفظ تاني.",
  importBackup: "اتأكد إنه نسخة احتياطية بصيغة JSON طلعت من البرنامج.",
  saveRetention: "المدة ما اتغيرتش، جرب تاني."
});

/** Shown when the connection library itself could not be loaded. */
const STARTUP_FAILED =
  "مش قادر أحمّل ملفات الاتصال. اتأكد إن فيه إنترنت وافتح الصفحة تاني.";

/** Sentence used when an action fails and no kind is known. */
const GENERIC_FAILURE = "حصلت مشكلة. جرب تاني.";

/** Validation codes raised by the domain. */
const FIELD_REQUIRED = {
  name: "اكتب اسم الجهاز.",
  start: "اختار تاريخ التشغيل.",
  stop: "اختار تاريخ التوقف.",
  date: "اختار تاريخ البلاغ.",
  reason: "اكتب سبب البلاغ.",
  actions: "اكتب الإجراءات الفورية."
};

const VALIDATION = Object.freeze({
  required: (field) => FIELD_REQUIRED[field] || "كمّل البيانات الناقصة.",
  too_long: "الكلام أطول من اللازم. اختصره شوية.",
  bad_date: "التاريخ مش مظبوط. اختاره من التقويم.",
  stop_before_start: "تاريخ التوقف لازم يكون بعد تاريخ التشغيل.",
  file_too_large: "الملف أكبر من 700 كيلوبايت. صغّره أو صوّره بجودة أقل.",
  bad_attachment: "الملف مش مقروء. جرب تختاره تاني.",
  bad_backup: "الملف مش نسخة احتياطية صحيحة.",
  backup_too_large: "الملف كبير جدًا. استورد نسخة أصغر.",
  out_of_range: "اكتب عددًا صحيحًا من 1 إلى 365 يومًا.",
  bad_record: "الملف فيه بيانات ناقصة."
});

/** One sentence for a validation code the domain raised. */
function describeValidation(code, field) {
  const resolver = VALIDATION[code];
  if (typeof resolver === "function") return resolver(field);
  if (typeof resolver === "string") return resolver;
  return GENERIC_FAILURE;
}

/** Turns any thrown value into one sentence a user can act on. */
function describeFailure(err, fallbackKey) {
  if (err && err.name === "ValidationError") return describeValidation(err.code, err.field);
  const kind = err && err.kind;
  if (kind && FAILURE[kind]) return FAILURE[kind];
  return (fallbackKey && FALLBACK[fallbackKey]) || GENERIC_FAILURE;
}

/** Prefix + sentence, the shape every alert in the app uses. */
const withPrefix = (prefix, sentence) => prefix + " " + sentence;

const ALERTS = Object.freeze({
  saveDeviceFailed: "تعذر حفظ الجهاز.",
  trashFailed: "تعذر نقل الجهاز للمحذوفات.",
  restoreFailed: "تعذر رجوع الجهاز للجدول.",
  purgeFailed: "تعذر الحذف النهائي.",
  saveReportFailed: "تعذر حفظ البلاغ.",
  importFailed: "تعذر استيراد الملف.",
  saveRetentionFailed: "تعذر حفظ المدة.",
  nothingToExport: "لا توجد بيانات لتصديرها.",
  noLetterFiles: "لا توجد ملفات جوابات مرفقة لتنزيلها.",
  noNotifications: "المتصفح ده مش بيدعم الإشعارات.",
  notificationsBlocked: "الإشعارات مش مفعّلة. التنبيه هيفضل ظاهر في شريط أعلى الصفحة.",
  pickDeviceFirst: "اختار جهاز من القائمة الأول عشان تدرج بياناته في الخطاب."
});

const CONFIRMS = Object.freeze({
  deleteReport: "متأكد إنك عايز تحذف البلاغ ده؟",
  purgeDevice: (name) => "حذف نهائي: «" + name + "» هيتشال خلاص ومش هينفع ترجعه. تكمل؟",
  importCount: (count) => "هيتم إضافة " + count + " جهاز على الموجودين. تكمل؟"
});

const STATUS_LINES = Object.freeze({
  loadingDevices: "جاري تحميل الأجهزة...",
  syncing: "جاري المزامنة...",
  syncFailed: "تعذر تحديث البيانات. اتأكد من الاتصال وجرب تحديث الصفحة.",
  reportsFailed: "تعذر تحميل البلاغات. جرب تحديث الصفحة.",
  retentionSaved: "المدة محفوظة في قاعدة البيانات وبتتطبق على كل الأجهزة.",
  retentionChangedFromOther: (days) =>
    "المدة اتغيرت من جهاز تاني وبقت " + days + " يوم هنا كمان.",
  retentionUnreadable:
    "تعذر قراءة المدة من السيرفر. بستخدم آخر قيمة محفوظة على هذا الجهاز، والمسح التلقائي واقف لحد ما الاتصال يرجع.",
  retentionSaving: "جاري الحفظ في قاعدة البيانات...",
  retentionSavedNow: (days) => "اتحفظت المدة: " + days + " يوم. بقت مطبقة على كل الأجهزة."
});

  __exp.FAILURE = FAILURE;
  __exp.FALLBACK = FALLBACK;
  __exp.STARTUP_FAILED = STARTUP_FAILED;
  __exp.GENERIC_FAILURE = GENERIC_FAILURE;
  __exp.VALIDATION = VALIDATION;
  __exp.describeValidation = describeValidation;
  __exp.describeFailure = describeFailure;
  __exp.withPrefix = withPrefix;
  __exp.ALERTS = ALERTS;
  __exp.CONFIRMS = CONFIRMS;
  __exp.STATUS_LINES = STATUS_LINES;
});

/* ===== src/infrastructure/platform/androidHost.js ===== */
__define("src/infrastructure/platform/androidHost.js", function (__mod, __exp, __req) {
  "use strict";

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
const isAndroidApp = () => Boolean(host());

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
function printPage(jobName) {
  const target = host();
  if (!target) return false;
  target.printPage(String(jobName || "letter"));
  return true;
}

/**
 * Saves one Blob through the Android share sheet.
 * @returns {boolean} false when there is no Android shell.
 */
function saveFile(blob, fileName) {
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
function saveFiles(items) {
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
function openFile(blob, fileName) {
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
function installPrintOverride() {
  if (!host()) return false;
  window.print = () => {
    const target = host();
    if (target) target.printPage("letter");
  };
  return true;
}

  __exp.isAndroidApp = isAndroidApp;
  __exp.printPage = printPage;
  __exp.saveFile = saveFile;
  __exp.saveFiles = saveFiles;
  __exp.openFile = openFile;
  __exp.installPrintOverride = installPrintOverride;
});

/* ===== src/infrastructure/files/files.js ===== */
__define("src/infrastructure/files/files.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * File helpers: reading a picked file, turning stored bytes back into a Blob
 * and handing a Blob to the user as a download.
 *
 * Stored attachments are handed back with a sanitised type, so a file that was
 * uploaded as a web page can only be downloaded, never rendered inside the app.
 */

  var __exports = __req("src/domain/attachment.js");
  var renderType = __exports.renderType;
  var __exports = __req("src/infrastructure/platform/androidHost.js");
  var openOnAndroid = __exports.openFile,
      saveOnAndroid = __exports.saveFile;
  var __exports = __req("src/domain/constants.js");
  var MAX_FILE_BYTES = __exports.MAX_FILE_BYTES;

const DATA_URL_RE = /^data:([a-z0-9.+/-]{1,80});base64,([A-Za-z0-9+/]+={0,2})$/i;

/** Reads a picked file as a base64 data URL. */
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(file);
  });
}

/** Reads a text file, refusing anything larger than the given limit. */
function readFileAsText(file, maxBytes = MAX_FILE_BYTES * 8) {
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
function attachmentBlob(attachment) {
  if (!attachment || !attachment.data) return null;
  const bytes = dataUrlToBytes(attachment.data);
  if (!bytes) return null;
  return new Blob([bytes], { type: renderType(attachment.type) });
}

/** Starts a download of the given Blob under the given name. */
function downloadBlob(blob, fileName) {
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
function openBlobWindow(blob, fileName = "attachment") {
  if (openOnAndroid(blob, fileName)) return;
  const url = URL.createObjectURL(blob);
  window.open(url, "_blank");
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

  __exp.readFileAsDataUrl = readFileAsDataUrl;
  __exp.readFileAsText = readFileAsText;
  __exp.attachmentBlob = attachmentBlob;
  __exp.downloadBlob = downloadBlob;
  __exp.openBlobWindow = openBlobWindow;
});

/* ===== src/presentation/controllers/deviceController.js ===== */
__define("src/presentation/controllers/deviceController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The add/edit device form and every action inside a device row.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on,
      setText = __exports.setText;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS,
      describeFailure = __exports.describeFailure,
      describeValidation = __exports.describeValidation,
      withPrefix = __exports.withPrefix;
  var __exports = __req("src/infrastructure/files/files.js");
  var attachmentBlob = __exports.attachmentBlob,
      openBlobWindow = __exports.openBlobWindow,
      readFileAsDataUrl = __exports.readFileAsDataUrl;
  var __exports = __req("src/domain/constants.js");
  var MAX_FILE_BYTES = __exports.MAX_FILE_BYTES;

function createDeviceController(ctx) {
  const { state, services, render } = ctx;
  const { devices, settings } = services;

  function resetForm() {
    state.editingDeviceId = null;
    $("f").reset();
    setText($("formTitle"), "إضافة جهاز");
    $("cancelBtn").hidden = true;
    setText($("fileHint"), "");
  }

  /** Tells the user which file is attached, if any. */
  function describeCurrentFile(device) {
    setText(
      $("fileHint"),
      device.file
        ? "الملف الحالي: " + device.file.name + " (اختار ملف جديد لو عايز تستبدله)"
        : ""
    );
  }

  async function submit(event) {
    event.preventDefault();
    const name = $("name").value;
    const start = $("start").value;
    const stop = $("stop").value;

    const check = devices.check({ name, start, stop });
    if (!check.ok) {
      alert(describeValidation(check.code, check.field));
      return;
    }

    const input = { id: state.editingDeviceId, name, start, stop };
    const picked = $("file").files[0];
    if (picked) {
      if (picked.size > MAX_FILE_BYTES) {
        alert(describeValidation("file_too_large", "file"));
        return;
      }
      try {
        input.file = {
          name: picked.name,
          type: picked.type,
          data: await readFileAsDataUrl(picked)
        };
      } catch (err) {
        alert(describeValidation("bad_attachment", "file"));
        return;
      }
    }

    $("saveBtn").disabled = true;
    try {
      await devices.save(input);
      resetForm();
    } catch (err) {
      const sentence = describeFailure(err, "saveDevice");
      alert(err && err.name === "ValidationError" ? sentence : withPrefix(ALERTS.saveDeviceFailed, sentence));
    }
    $("saveBtn").disabled = false;
  }

  /** Handles a click anywhere inside a device row. */
  async function onRowClick(event) {
    const target = event.target;
    const action = target.closest ? target.closest("[data-del],[data-edit],[data-open]") : null;

    if (action) {
      if (action.dataset.del) {
        const device = state.devices.find((entry) => entry.id === action.dataset.del);
        try {
          await devices.moveToTrash(action.dataset.del);
          ctx.toast(
            "اتنقل «" +
              (device ? device.name : "") +
              "» للمحذوفات، هيفضل هناك " +
              settings.getTrashDays() +
              " يوم.",
            action.dataset.del
          );
        } catch (err) {
          alert(withPrefix(ALERTS.trashFailed, describeFailure(err, "trashDevice")));
        }
      } else if (action.dataset.edit) {
        const device = state.devices.find((entry) => entry.id === action.dataset.edit);
        if (!device) return;
        state.editingDeviceId = device.id;
        $("name").value = device.name;
        $("start").value = device.start;
        $("stop").value = device.stop;
        setText($("formTitle"), "تعديل: " + device.name);
        $("cancelBtn").hidden = false;
        describeCurrentFile(device);
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else if (action.dataset.open) {
        event.preventDefault();
        const device = state.devices.find((entry) => entry.id === action.dataset.open);
        const blob = device ? attachmentBlob(device.file) : null;
        if (blob) openBlobWindow(blob, device.file.name);
      }
      return;
    }

    // The row button toggles the detail panel; Enter and Space work because it
    // is a real button.
    const toggle = target.closest ? target.closest("[data-toggle]") : null;
    if (toggle) {
      toggleRow(toggle.dataset.toggle);
      return;
    }
    if (target.closest && target.closest("a,button,input,select,textarea")) return;
    const row = target.closest ? target.closest("tr.rec") : null;
    if (row && row.dataset.rec) toggleRow(row.dataset.rec);
  }

  function toggleRow(id) {
    const detail = document.getElementById("det-" + id);
    const row = detail ? detail.previousElementSibling : null;
    if (!row || !detail) return;
    const open = !state.openRows.has(id);
    if (open) state.openRows.add(id);
    else state.openRows.delete(id);
    detail.hidden = !open;
    row.classList.toggle("is-open", open);
    const button = row.querySelector("[data-toggle]");
    if (button) button.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function bind() {
    on($("f"), "submit", submit);
    on($("cancelBtn"), "click", resetForm);
    ["rows", "expRows"].forEach((id) => {
      const body = $(id);
      if (body) body.addEventListener("click", onRowClick);
    });

    $("limit").value = String(state.alertDays);
    on($("limit"), "change", () => {
      const value = Math.max(1, parseInt($("limit").value, 10) || 30);
      $("limit").value = String(value);
      state.alertDays = value;
      ctx.store.setAlertDays(value);
      render();
    });
  }

  return { bind, resetForm };
}

  __exp.createDeviceController = createDeviceController;
});

/* ===== src/presentation/controllers/reportController.js ===== */
__define("src/presentation/controllers/reportController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The maintenance report form and its table actions.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS,
      CONFIRMS = __exports.CONFIRMS,
      describeFailure = __exports.describeFailure,
      describeValidation = __exports.describeValidation,
      withPrefix = __exports.withPrefix;
  var __exports = __req("src/domain/dates.js");
  var todayISO = __exports.todayISO;
  var __exports = __req("src/infrastructure/files/files.js");
  var attachmentBlob = __exports.attachmentBlob,
      openBlobWindow = __exports.openBlobWindow,
      readFileAsDataUrl = __exports.readFileAsDataUrl;
  var __exports = __req("src/domain/constants.js");
  var MAX_FILE_BYTES = __exports.MAX_FILE_BYTES;
  var __exports = __req("src/presentation/views/reportsView.js");
  var fillReportForm = __exports.fillReportForm;

function createReportController(ctx) {
  const { state, services } = ctx;
  const { reports } = services;

  function reset() {
    state.editingReportId = null;
    fillReportForm(null, todayISO());
  }

  async function submit(event) {
    event.preventDefault();
    const input = {
      id: state.editingReportId,
      date: $("rDate").value,
      reason: $("rReason").value,
      actions: $("rActions").value
    };

    const picked = $("rFile").files[0];
    if (picked) {
      if (picked.size > MAX_FILE_BYTES) {
        alert(describeValidation("file_too_large", "file"));
        return;
      }
      try {
        input.file = {
          name: picked.name,
          type: picked.type,
          data: await readFileAsDataUrl(picked)
        };
      } catch (err) {
        alert(describeValidation("bad_attachment", "file"));
        return;
      }
    }

    $("rSaveBtn").disabled = true;
    try {
      await reports.save(input);
      reset();
    } catch (err) {
      const sentence = describeFailure(err, "saveReport");
      alert(
        err && err.name === "ValidationError" ? sentence : withPrefix(ALERTS.saveReportFailed, sentence)
      );
    }
    $("rSaveBtn").disabled = false;
  }

  async function onRowClick(event) {
    const target = event.target;
    if (target.dataset.rdel) {
      if (!confirm(CONFIRMS.deleteReport)) return;
      try {
        await reports.remove(target.dataset.rdel);
      } catch (err) {
        alert(withPrefix(ALERTS.saveReportFailed, describeFailure(err, "saveReport")));
      }
      return;
    }
    if (target.dataset.redit) {
      const report = state.reports.find((entry) => entry.id === target.dataset.redit);
      if (!report) return;
      state.editingReportId = report.id;
      fillReportForm(report, todayISO());
      $("reportsCard").scrollIntoView({ behavior: "smooth" });
      return;
    }
    if (target.dataset.ropen) {
      event.preventDefault();
      const report = state.reports.find((entry) => entry.id === target.dataset.ropen);
      const blob = report ? attachmentBlob(report.file) : null;
      if (blob) openBlobWindow(blob, report.file.name);
    }
  }

  function bind() {
    fillReportForm(null, todayISO());
    on($("rf"), "submit", submit);
    on($("rCancelBtn"), "click", reset);
    const body = $("rRows");
    if (body) body.addEventListener("click", onRowClick);
  }

  return { bind };
}

  __exp.createReportController = createReportController;
});

/* ===== src/presentation/controllers/trashController.js ===== */
__define("src/presentation/controllers/trashController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The trash card: restore, permanent delete, opening a stored letter and the
 * grace period control.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS,
      CONFIRMS = __exports.CONFIRMS,
      STATUS_LINES = __exports.STATUS_LINES,
      describeFailure = __exports.describeFailure,
      withPrefix = __exports.withPrefix;
  var __exports = __req("src/presentation/views/trashView.js");
  var currentUndoId = __exports.currentUndoId,
      toggleTrashRow = __exports.toggleTrashRow;
  var __exports = __req("src/application/settingsService.js");
  var isValidTrashDays = __exports.isValidTrashDays;
  var __exports = __req("src/infrastructure/files/files.js");
  var attachmentBlob = __exports.attachmentBlob,
      openBlobWindow = __exports.openBlobWindow;

function createTrashController(ctx) {
  const { state, services, renderTrash, purgeTrash, applyTrashDays, setRetentionStatus } = ctx;
  const { devices, settings } = services;

  async function onListClick(event) {
    const target = event.target;

    const fileLink = target.closest("[data-trash-open]");
    if (fileLink) {
      event.preventDefault();
      const device = state.devices.find((entry) => entry.id === fileLink.dataset.trashOpen);
      const blob = device ? attachmentBlob(device.file) : null;
      if (blob) openBlobWindow(blob, device.file.name);
      return;
    }

    const button = target.closest("[data-restore],[data-purge]");
    if (button) {
      const id = button.dataset.restore || button.dataset.purge;
      const device = state.devices.find((entry) => entry.id === id);

      if (button.dataset.restore) {
        button.disabled = true;
        try {
          await devices.restore(id);
          ctx.toast("رجّعت «" + (device ? device.name : "") + "» للجدول.", null);
        } catch (err) {
          alert(withPrefix(ALERTS.restoreFailed, describeFailure(err, "restoreDevice")));
        }
        button.disabled = false;
      } else {
        if (!confirm(CONFIRMS.purgeDevice(device ? device.name : ""))) return;
        button.disabled = true;
        try {
          await devices.removePermanently(id);
        } catch (err) {
          alert(withPrefix(ALERTS.purgeFailed, describeFailure(err, "restoreDevice")));
        }
        button.disabled = false;
      }
      return;
    }

    const toggle = target.closest("[data-trash-toggle]");
    if (toggle) {
      toggleTrashRow(toggle.dataset.trashToggle, state.openTrashRows);
      return;
    }
    if (target.closest("a,button,input,select,textarea")) return;
    const row = target.closest("[data-trash-row]");
    if (row) toggleTrashRow(row.dataset.trashRow, state.openTrashRows);
  }

  async function undoDelete() {
    const id = currentUndoId();
    ctx.hideToast();
    if (!id) return;
    try {
      await devices.restore(id);
    } catch (err) {
      alert(withPrefix(ALERTS.restoreFailed, describeFailure(err, "restoreDevice")));
    }
  }

  async function saveRetention() {
    const raw = $("trashRetentionDays").value.trim();
    const value = Number(raw);
    const button = $("saveTrashRetention");

    if (!/^\d+$/.test(raw) || !Number.isInteger(value) || !isValidTrashDays(value)) {
      setRetentionStatus(describeFailure({ name: "ValidationError", code: "out_of_range" }), true);
      $("trashRetentionDays").focus();
      return;
    }

    button.disabled = true;
    setRetentionStatus(STATUS_LINES.retentionSaving, false);
    try {
      const saved = await settings.saveTrashDays(value);
      applyTrashDays(saved);
      purgeTrash();
      state.retentionHoldUntil = Date.now() + 6000;
      setRetentionStatus(STATUS_LINES.retentionSavedNow(saved), false);
    } catch (err) {
      const sentence = describeFailure(err, "saveRetention");
      setRetentionStatus(withPrefix(ALERTS.saveRetentionFailed, sentence), true);
    } finally {
      button.disabled = false;
    }
  }

  function bind() {
    on($("trashList"), "click", onListClick);
    on($("toastUndo"), "click", undoDelete);
    on($("saveTrashRetention"), "click", saveRetention);
    $("trashRetentionDays").value = String(settings.getTrashDays());
    renderTrash();
  }

  return { bind };
}

  __exp.createTrashController = createTrashController;
});

/* ===== src/presentation/controllers/letterController.js ===== */
__define("src/presentation/controllers/letterController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The letter composer controls: device picker, typing, zoom, insert and print.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on,
      setText = __exports.setText;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS;
  var __exports = __req("src/domain/dates.js");
  var arabicDate = __exports.arabicDate;
  var __exports = __req("src/domain/letter.js");
  var appendLine = __exports.appendLine,
      deviceLine = __exports.deviceLine;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices;
  var __exports = __req("src/presentation/views/letterView.js");
  var fitSheet = __exports.fitSheet,
      loadDraft = __exports.loadDraft,
      queueFit = __exports.queueFit,
      saveDraft = __exports.saveDraft,
      syncSheet = __exports.syncSheet,
      updateMeta = __exports.updateMeta;

function createLetterController(ctx) {
  const { state, store } = ctx;

  /** The device the letter is about, if it is still in the live list. */
  const selectedDevice = () =>
    state.letterId
      ? liveDevices(state.devices).find((device) => device.id === state.letterId) || null
      : null;

  /** Copies the form into the sheet and saves the draft. */
  function sync() {
    const result = syncSheet();
    saveDraft(store, state.letterId, result.date, $("ltBody").value);
    return result;
  }

  function onDeviceChange() {
    state.letterId = $("ltDevice").value || null;
    loadDraft(store, state.letterId, false);
    updateMeta(selectedDevice());
    sync();
  }

  function insertDeviceLine() {
    const device = selectedDevice();
    if (!device) {
      alert(ALERTS.pickDeviceFirst);
      $("ltDevice").focus();
      return;
    }
    const body = $("ltBody");
    body.value = appendLine(body.value, deviceLine(device));
    sync();
    body.focus();
  }

  function toggleZoom() {
    state.letterZoom = !state.letterZoom;
    setText($("ltZoom"), state.letterZoom ? "الورقة كاملة" : "تكبير الورقة");
    fitSheet(state.letterZoom);
  }

  function print() {
    sync();
    $("letterCard").open = true;
    fitSheet(state.letterZoom);
    window.print();
  }

  function bind() {
    on($("ltDevice"), "change", onDeviceChange);
    on($("ltDate"), "input", sync);
    on($("ltBody"), "input", sync);
    on($("ltToday"), "click", () => {
      $("ltDate").value = arabicDate(new Date());
      sync();
    });
    on($("ltZoom"), "click", toggleZoom);
    on($("ltPrint"), "click", print);
    on($("ltInsert"), "click", insertDeviceLine);
    on($("letterCard"), "toggle", () => {
      if ($("letterCard").open) queueFit(state.letterZoom);
    });

    // Printing from the menu or Ctrl+P while the section is collapsed must
    // still print the sheet, so it is opened first.
    window.addEventListener("beforeprint", () => {
      $("letterCard").open = true;
      fitSheet(state.letterZoom);
    });
    window.addEventListener("resize", () => queueFit(state.letterZoom));
    if (window.ResizeObserver) {
      new ResizeObserver(() => queueFit(state.letterZoom)).observe($("lpreview"));
    }
  }

  /** First paint of the sheet, after the data layer exists. */
  function initialise() {
    updateMeta(selectedDevice());
    $("ltDate").value = arabicDate(new Date());
    sync();
  }

  return { bind, initialise, sync };
}

  __exp.createLetterController = createLetterController;
});

/* ===== src/infrastructure/export/csv.js ===== */
__define("src/infrastructure/export/csv.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * CSV export of the devices table. Excel opens the file directly, so it is
 * written with a BOM and CRLF line endings.
 */

  var __exports = __req("src/domain/dates.js");
  var daysLeft = __exports.daysLeft;
  var __exports = __req("src/domain/device.js");
  var deviceStatus = __exports.deviceStatus;

const cell = (value) => '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"';

const HEADERS = ["اسم الجهاز", "تاريخ التشغيل", "تاريخ التوقف", "الأيام المتبقية", "الحالة", "اسم ملف الجواب"];

/** @returns {string} the whole CSV document */
function devicesToCsv(devices, alertDays) {
  const rows = devices.map((device) => {
    const days = daysLeft(device.stop);
    const status = deviceStatus(days, alertDays);
    return [device.name, device.start, device.stop, days, status.text, device.file ? device.file.name : "لا يوجد"]
      .map(cell)
      .join(",");
  });
  return "\uFEFF" + [HEADERS.map(cell).join(","), ...rows].join("\r\n");
}

/** Dated file name for an export, same shape the app has always written. */
const exportFileName = (prefix, extension) =>
  prefix + new Date().toISOString().slice(0, 10) + "." + extension;

  __exp.devicesToCsv = devicesToCsv;
  __exp.exportFileName = exportFileName;
});

/* ===== src/presentation/controllers/backupController.js ===== */
__define("src/presentation/controllers/backupController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Backup, export and import controls.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS,
      CONFIRMS = __exports.CONFIRMS,
      describeFailure = __exports.describeFailure,
      withPrefix = __exports.withPrefix;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices;
  var __exports = __req("src/domain/attachment.js");
  var safeFileName = __exports.safeFileName;
  var __exports = __req("src/infrastructure/export/csv.js");
  var devicesToCsv = __exports.devicesToCsv,
      exportFileName = __exports.exportFileName;
  var __exports = __req("src/infrastructure/files/files.js");
  var downloadBlob = __exports.downloadBlob,
      readFileAsText = __exports.readFileAsText;
  var __exports = __req("src/infrastructure/platform/androidHost.js");
  var isAndroidApp = __exports.isAndroidApp,
      saveFiles = __exports.saveFiles;
  var __exports = __req("src/domain/constants.js");
  var MAX_IMPORT_BYTES = __exports.MAX_IMPORT_BYTES;

function createBackupController(ctx) {
  const { state, services } = ctx;
  const { devices, backup } = services;

  function exportExcel() {
    const live = liveDevices(state.devices);
    if (!live.length) {
      alert(ALERTS.nothingToExport);
      return;
    }
    const csv = devicesToCsv(live, state.alertDays);
    downloadBlob(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
      exportFileName("stop-letters-", "csv")
    );
  }

  async function downloadLetterFiles() {
    const withFiles = liveDevices(state.devices).filter((device) => device.file && device.file.data);
    if (!withFiles.length) {
      alert(ALERTS.noLetterFiles);
      return;
    }
    $("filesBtn").disabled = true;
    try {
      if (isAndroidApp()) {
        // A phone has no download manager, and one share sheet per file would
        // stack up, so every attachment goes out in a single hand-off.
        const items = [];
        for (const device of withFiles) {
          const blob = ctx.services.files.attachmentBlob(device.file);
          if (blob) {
            items.push({
              blob,
              name: safeFileName(device.name) + " - " + safeFileName(device.file.name)
            });
          }
        }
        saveFiles(items);
        return;
      }
      for (const device of withFiles) {
        const blob = ctx.services.files.attachmentBlob(device.file);
        if (blob) {
          downloadBlob(blob, safeFileName(device.name) + " - " + safeFileName(device.file.name));
        }
        await new Promise((resolve) => setTimeout(resolve, 250));
      }
    } finally {
      $("filesBtn").disabled = false;
    }
  }

  function exportBackup() {
    const data = backup.buildBackup(state.devices);
    downloadBlob(
      new Blob([JSON.stringify(data)], { type: "application/json" }),
      exportFileName("stop-letters-backup-", "json")
    );
  }

  async function importBackup(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const text = await readFileAsText(file, MAX_IMPORT_BYTES);
      const parsed = backup.parseBackup(text);
      if (!confirm(CONFIRMS.importCount(parsed.total))) {
        event.target.value = "";
        return;
      }
      const result = await devices.importDevices(parsed.rows);
      alert("تم استيراد " + result.imported + " جهاز.");
    } catch (err) {
      alert(withPrefix(ALERTS.importFailed, describeFailure(err, "importBackup")));
    }
    event.target.value = "";
  }

  function bind() {
    on($("excelBtn"), "click", exportExcel);
    on($("filesBtn"), "click", downloadLetterFiles);
    on($("exportBtn"), "click", exportBackup);
    on($("importBtn"), "click", () => $("importFile").click());
    on($("importFile"), "change", importBackup);
  }

  return { bind };
}

  __exp.createBackupController = createBackupController;
});

/* ===== src/presentation/controllers/settingsController.js ===== */
__define("src/presentation/controllers/settingsController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * The alerts card: browser notifications for expiring letters.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on;
  var __exports = __req("src/presentation/messages.js");
  var ALERTS = __exports.ALERTS;
  var __exports = __req("src/presentation/views/bannerView.js");
  var notifyExpiring = __exports.notifyExpiring;

function createSettingsController(ctx) {
  const { state } = ctx;

  async function enableNotifications() {
    if (!("Notification" in window)) {
      alert(ALERTS.noNotifications);
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      notifyExpiring({ devices: state.devices, alertDays: state.alertDays });
    } else {
      alert(ALERTS.notificationsBlocked);
    }
  }

  function bind() {
    on($("notifBtn"), "click", enableNotifications);
  }

  return { bind };
}

  __exp.createSettingsController = createSettingsController;
});

/* ===== src/presentation/controllers/authController.js ===== */
__define("src/presentation/controllers/authController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Sign in, sign out and the show-password toggle.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      on = __exports.on,
      setText = __exports.setText;
  var __exports = __req("src/presentation/messages.js");
  var describeFailure = __exports.describeFailure;

function createAuthController({ services }) {
  const { auth } = services;

  async function submit(event) {
    event.preventDefault();
    setText($("loginErr"), "");
    $("loginBtn").disabled = true;
    setText($("loginBtn"), "جاري الدخول...");
    try {
      await auth.signIn($("email").value.trim(), $("pass").value);
    } catch (err) {
      setText($("loginErr"), describeFailure(err, "signIn"));
    }
    $("loginBtn").disabled = false;
    setText($("loginBtn"), "تسجيل الدخول");
  }

  function togglePassword() {
    const input = $("pass");
    const hidden = input.type === "password";
    input.type = hidden ? "text" : "password";
    setText($("togglePass"), hidden ? "إخفاء" : "إظهار");
  }

  function bind() {
    on($("loginForm"), "submit", submit);
    on($("togglePass"), "click", togglePassword);
    on($("logoutBtn"), "click", () => auth.signOut());
  }

  return { bind };
}

  __exp.createAuthController = createAuthController;
});

/* ===== src/appController.js ===== */
__define("src/appController.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Wires the layers together for the page.
 *
 * The controller owns the state, decides when each view is redrawn and calls
 * the use cases. It is the only place that knows about both the DOM and the
 * application services, which is what keeps the other layers independent.
 */

  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      setDisplay = __exports.setDisplay,
      setText = __exports.setText;
  var devicesView = __req("src/presentation/views/devicesView.js");
  var expiredView = __req("src/presentation/views/expiredView.js");
  var bannerView = __req("src/presentation/views/bannerView.js");
  var trashView = __req("src/presentation/views/trashView.js");
  var reportsView = __req("src/presentation/views/reportsView.js");
  var statsView = __req("src/presentation/views/statsView.js");
  var letterView = __req("src/presentation/views/letterView.js");
  var __exports = __req("src/presentation/views/themeView.js");
  var createThemeView = __exports.createThemeView;
  var __exports = __req("src/presentation/messages.js");
  var STATUS_LINES = __exports.STATUS_LINES;
  var __exports = __req("src/domain/dates.js");
  var todayISO = __exports.todayISO;
  var __exports = __req("src/domain/device.js");
  var liveDevices = __exports.liveDevices;
  var __exports = __req("src/presentation/controllers/deviceController.js");
  var createDeviceController = __exports.createDeviceController;
  var __exports = __req("src/presentation/controllers/reportController.js");
  var createReportController = __exports.createReportController;
  var __exports = __req("src/presentation/controllers/trashController.js");
  var createTrashController = __exports.createTrashController;
  var __exports = __req("src/presentation/controllers/letterController.js");
  var createLetterController = __exports.createLetterController;
  var __exports = __req("src/presentation/controllers/backupController.js");
  var createBackupController = __exports.createBackupController;
  var __exports = __req("src/presentation/controllers/settingsController.js");
  var createSettingsController = __exports.createSettingsController;
  var __exports = __req("src/presentation/controllers/authController.js");
  var createAuthController = __exports.createAuthController;

function createAppController({ services, store }) {
  const { devices, reports, settings, auth, stats } = services;

  const state = {
    user: null,
    devices: [],
    reports: [],
    loading: false,
    firstSyncDone: false,
    alertDays: store.getAlertDays(),
    openRows: new Set(),
    openTrashRows: new Set(),
    editingDeviceId: null,
    editingReportId: null,
    letterId: null,
    letterZoom: false,
    retentionHoldUntil: 0
  };

  const theme = createThemeView(store);
  let unsubscribeDevices = null;
  let unsubscribeReports = null;
  let unsubscribeSettings = null;

  const currentStats = () =>
    stats.overview({
      devices: state.devices,
      reports: state.reports,
      alertDays: state.alertDays
    });

  function renderStats() {
    statsView.renderStatistics(() => ({ stats: currentStats(), loading: state.loading }));
  }

  function renderReportsTable() {
    reportsView.renderReports(state.reports);
    renderStats();
  }

  function renderTrash() {
    trashView.renderTrash({
      devices: state.devices,
      alertDays: state.alertDays,
      trashDays: settings.getTrashDays(),
      openRows: state.openTrashRows
    });
  }

  /** Redraws the whole dashboard. */
  function render() {
    if (state.loading) {
      devicesView.renderDevicesTable({
        devices: state.devices,
        alertDays: state.alertDays,
        openRows: state.openRows,
        loading: true
      });
      expiredView.renderExpiredSection({
        devices: state.devices,
        alertDays: state.alertDays,
        openRows: state.openRows,
        loading: true
      });
      renderTrash();
      state.letterId = letterView.renderDeviceOptions(state.devices, state.letterId);
      renderStats();
      return;
    }

    // Rows that no longer exist must not stay marked as open.
    const liveIds = new Set(liveDevices(state.devices).map((device) => device.id));
    state.openRows.forEach((id) => {
      if (!liveIds.has(id)) state.openRows.delete(id);
    });

    devicesView.renderDevicesTable({
      devices: state.devices,
      alertDays: state.alertDays,
      openRows: state.openRows,
      loading: false
    });
    expiredView.renderExpiredSection({
      devices: state.devices,
      alertDays: state.alertDays,
      openRows: state.openRows,
      loading: false
    });
    bannerView.renderBanner({ devices: state.devices, alertDays: state.alertDays });
    renderTrash();
    state.letterId = letterView.renderDeviceOptions(state.devices, state.letterId);
    renderStats();
  }

  /** Deletes trashed devices whose grace period has run out. */
  async function purgeTrash() {
    if (!settings.isReady()) return;
    await devices.purgeExpired(state.devices, settings.getTrashDays());
  }

  function setRetentionStatus(message, isError) {
    const element = $("trashRetentionStatus");
    if (!element) return;
    element.className = isError ? "small err" : "small";
    setText(element, message);
  }

  /** Keeps the trash badges in step with a new grace period. */
  function applyTrashDays(days) {
    trashView.renderTrashDays(days);
    renderTrash();
  }

  function startSettingsSync() {
    unsubscribeSettings = settings.subscribe({
      onValue: ({ days, changed, exists }) => {
        applyTrashDays(days);
        if (exists && Date.now() >= state.retentionHoldUntil) {
          setRetentionStatus(
            changed ? STATUS_LINES.retentionChangedFromOther(days) : STATUS_LINES.retentionSaved,
            false
          );
        }
        purgeTrash();
      },
      onError: () => {
        applyTrashDays(settings.getTrashDays());
        setRetentionStatus(STATUS_LINES.retentionUnreadable, true);
      },
      onMissing: () => settings.seedFromCache()
    });
  }

  function stopSubscriptions() {
    if (unsubscribeDevices) unsubscribeDevices();
    if (unsubscribeReports) unsubscribeReports();
    if (unsubscribeSettings) unsubscribeSettings();
    unsubscribeDevices = unsubscribeReports = unsubscribeSettings = null;
  }

  /** Starts the live subscriptions for the signed in account. */
  function startSync() {
    state.loading = true;
    setText($("sync"), STATUS_LINES.loadingDevices);
    render();
    startSettingsSync();

    unsubscribeDevices = devices.subscribe(
      (list, meta) => {
        state.devices = list;
        state.loading = false;
        purgeTrash();
        setText(
          $("sync"),
          meta && meta.fromCache && meta.hasPendingWrites ? STATUS_LINES.syncing : ""
        );
        render();
        if (!state.firstSyncDone) {
          state.firstSyncDone = true;
          bannerView.notifyExpiring({ devices: state.devices, alertDays: state.alertDays });
        }
      },
      () => {
        state.loading = false;
        setText($("sync"), STATUS_LINES.syncFailed);
        render();
      }
    );

    unsubscribeReports = reports.subscribe(
      (list) => {
        state.reports = list;
        renderReportsTable();
      },
      () => {
        if (!$("sync").textContent) setText($("sync"), STATUS_LINES.reportsFailed);
      }
    );
  }

  const ctx = {
    state,
    store,
    services,
    render,
    renderTrash,
    renderStats,
    purgeTrash,
    applyTrashDays,
    setRetentionStatus,
    toast: trashView.showToast,
    hideToast: trashView.hideToast
  };

  const deviceController = createDeviceController(ctx);
  const reportController = createReportController(ctx);
  const trashController = createTrashController(ctx);
  const letterController = createLetterController(ctx);
  const backupController = createBackupController(ctx);
  const settingsController = createSettingsController(ctx);
  const authController = createAuthController(ctx);

  function onSignedOut() {
    state.devices = [];
    state.reports = [];
    state.loading = false;
    state.firstSyncDone = false;
    state.editingDeviceId = null;
    state.editingReportId = null;
    settings.reset();
    applyTrashDays(settings.getTrashDays());
  }

  /** Binds every control on the page once. */
  function bind() {
    theme.bind();
    authController.bind();
    deviceController.bind();
    reportController.bind();
    trashController.bind();
    letterController.bind();
    backupController.bind();
    settingsController.bind();
    expiredView.bindExpiredSection(store);

    // A letter that expires while the app is open moves to its section on its own.
    let lastDay = todayISO();
    setInterval(() => {
      const today = todayISO();
      if (today !== lastDay) {
        lastDay = today;
        render();
      }
    }, 60 * 1000);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) render();
    });

    setInterval(() => {
      if (state.user) {
        bannerView.notifyExpiring({ devices: state.devices, alertDays: state.alertDays });
      }
    }, 6 * 3600 * 1000);
  }

  /** Starts the app: controls first, then follow the signed in state. */
  function start() {
    bind();
    auth.onUserChanged((user) => {
      state.user = user;
      setDisplay($("login"), !user);
      setDisplay($("app"), !!user);
      if (user) {
        setText($("loginErr"), "");
        $("loginBtn").disabled = false;
        setText($("loginBtn"), "تسجيل الدخول");
      }
      stopSubscriptions();
      if (user) startSync();
      else onSignedOut();
    });
    letterController.initialise();
  }

  return { start, state, render };
}

  __exp.createAppController = createAppController;
});

/* ===== src/main.js ===== */
__define("src/main.js", function (__mod, __exp, __req) {
  "use strict";

/**
 * Composition root.
 *
 * This is the only file that decides which adapter to build. Everything above
 * it works against interfaces, so a different backend or a different storage
 * would be a change here and nowhere else.
 */

  var __exports = __req("src/infrastructure/firebase/client.js");
  var isConfigured = __exports.isConfigured,
      initFirebase = __exports.initFirebase;
  var __exports = __req("src/infrastructure/storage/localStore.js");
  var createLocalStore = __exports.createLocalStore;
  var __exports = __req("src/infrastructure/firebase/deviceRepository.js");
  var createDeviceRepository = __exports.createDeviceRepository;
  var __exports = __req("src/infrastructure/firebase/reportRepository.js");
  var createReportRepository = __exports.createReportRepository;
  var __exports = __req("src/infrastructure/firebase/settingsRepository.js");
  var createSettingsRepository = __exports.createSettingsRepository;
  var __exports = __req("src/infrastructure/firebase/authGateway.js");
  var createAuthGateway = __exports.createAuthGateway;
  var __exports = __req("src/application/deviceService.js");
  var createDeviceService = __exports.createDeviceService;
  var __exports = __req("src/application/reportService.js");
  var createReportService = __exports.createReportService;
  var __exports = __req("src/application/settingsService.js");
  var createSettingsService = __exports.createSettingsService;
  var __exports = __req("src/application/backupService.js");
  var createBackupService = __exports.createBackupService;
  var __exports = __req("src/application/authService.js");
  var createAuthService = __exports.createAuthService;
  var __exports = __req("src/application/statsService.js");
  var createStatsService = __exports.createStatsService;
  var __exports = __req("src/appController.js");
  var createAppController = __exports.createAppController;
  var __exports = __req("src/presentation/dom.js");
  var $ = __exports.$,
      setDisplay = __exports.setDisplay,
      setText = __exports.setText;
  var __exports = __req("src/presentation/messages.js");
  var STARTUP_FAILED = __exports.STARTUP_FAILED;
  var files = __req("src/infrastructure/files/files.js");
  var __exports = __req("src/infrastructure/platform/androidHost.js");
  var installPrintOverride = __exports.installPrintOverride;

const store = createLocalStore();

// Inside the APK, window.print() is a silent no-op; point it at Android's print
// dialog. On the desktop nothing changes: the override is not installed.
installPrintOverride();

/** Brings the app up once the SDK is in place. */
function startApp({ auth, db, sdk }) {
  const services = {
    devices: createDeviceService({
      deviceRepository: createDeviceRepository({ db, sdk })
    }),
    reports: createReportService({
      reportRepository: createReportRepository({ db, sdk })
    }),
    settings: createSettingsService({
      settingsRepository: createSettingsRepository({ db, sdk }),
      cache: {
        read: () => store.getTrashDaysCache(),
        write: (value) => store.setTrashDaysCache(value)
      }
    }),
    backup: createBackupService(),
    auth: createAuthService({ authGateway: createAuthGateway({ auth, sdk }) }),
    stats: createStatsService(),
    files
  };

  createAppController({ services, store }).start();
}

/**
 * The SDK is loaded from its CDN at start-up, so a missing connection would
 * otherwise leave a blank page. Show the sign-in card with one plain sentence
 * instead, and leave the form disabled.
 */
function showStartupFailure() {
  setDisplay($("login"), true);
  setText($("loginErr"), STARTUP_FAILED);
  const button = $("loginBtn");
  if (button) button.disabled = true;
}

if (!isConfigured()) {
  // Without project settings there is nothing to sign in to; say so plainly.
  setDisplay($("setup"), true);
} else {
  initFirebase().then(startApp).catch(showStartupFailure);
}
});


  /* ---- start ---- */
  __req("src/main.js");
})();
