/**
 * Every sentence the user can be shown about a failure.
 *
 * The app speaks in plain Arabic: no error codes, no console paths, no provider
 * wording, and nothing about the account that a stranger could use.
 */

import { ErrorKind } from "../domain/errors.js";

/** One sentence per failure kind. */
export const FAILURE = Object.freeze({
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
export const FALLBACK = Object.freeze({
  signIn: "الدخول متمّش. جرب تاني، ولو المشكلة فضلت كلم مسؤول النظام.",
  saveDevice: "البيانات لسه في الفورم، جرب تحفظ تاني.",
  trashDevice: "الجهاز زي ما هو في الجدول، جرب تاني.",
  restoreDevice: "الجهاز لسه في المحذوفات، جرب تاني.",
  saveReport: "البيانات لسه في الفورم، جرب تحفظ تاني.",
  importBackup: "اتأكد إنه نسخة احتياطية بصيغة JSON طلعت من البرنامج.",
  saveRetention: "المدة ما اتغيرتش، جرب تاني."
});

/** Shown when the connection library itself could not be loaded. */
export const STARTUP_FAILED =
  "مش قادر أحمّل ملفات الاتصال. اتأكد إن فيه إنترنت وافتح الصفحة تاني.";

/** Sentence used when an action fails and no kind is known. */
export const GENERIC_FAILURE = "حصلت مشكلة. جرب تاني.";

/** Validation codes raised by the domain. */
const FIELD_REQUIRED = {
  name: "اكتب اسم الجهاز.",
  start: "اختار تاريخ التشغيل.",
  stop: "اختار تاريخ التوقف.",
  date: "اختار تاريخ البلاغ.",
  reason: "اكتب سبب البلاغ.",
  actions: "اكتب الإجراءات الفورية."
};

export const VALIDATION = Object.freeze({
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
export function describeValidation(code, field) {
  const resolver = VALIDATION[code];
  if (typeof resolver === "function") return resolver(field);
  if (typeof resolver === "string") return resolver;
  return GENERIC_FAILURE;
}

/** Turns any thrown value into one sentence a user can act on. */
export function describeFailure(err, fallbackKey) {
  if (err && err.name === "ValidationError") return describeValidation(err.code, err.field);
  const kind = err && err.kind;
  if (kind && FAILURE[kind]) return FAILURE[kind];
  return (fallbackKey && FALLBACK[fallbackKey]) || GENERIC_FAILURE;
}

/** Prefix + sentence, the shape every alert in the app uses. */
export const withPrefix = (prefix, sentence) => prefix + " " + sentence;

export const ALERTS = Object.freeze({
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

export const CONFIRMS = Object.freeze({
  deleteReport: "متأكد إنك عايز تحذف البلاغ ده؟",
  purgeDevice: (name) => "حذف نهائي: «" + name + "» هيتشال خلاص ومش هينفع ترجعه. تكمل؟",
  importCount: (count) => "هيتم إضافة " + count + " جهاز على الموجودين. تكمل؟"
});

export const STATUS_LINES = Object.freeze({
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
