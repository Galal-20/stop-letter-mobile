/**
 * The reports card: the form fields are bound in the controller, this module
 * draws the table of filed reports.
 */

import { $, esc, setHTML, show } from "../dom.js";

/** Draws the reports table. */
export function renderReports(reports) {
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
export function fillReportForm(report, todayValue) {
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
