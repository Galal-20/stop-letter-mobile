/**
 * The statistics card: reports on the right, letters on the left.
 * Everything here formats; the numbers come from the domain.
 */

import { $, esc, setHTML, setText, show } from "../dom.js";
import { toArabicDigits } from "../../domain/dates.js";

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
export function renderStatistics(compute) {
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
