/**
 * The maintenance report form and its table actions.
 */

import { $, on } from "../dom.js";
import { ALERTS, CONFIRMS, describeFailure, describeValidation, withPrefix } from "../messages.js";
import { todayISO } from "../../domain/dates.js";
import { attachmentBlob, openBlobWindow, readFileAsDataUrl } from "../../infrastructure/files/files.js";
import { MAX_FILE_BYTES } from "../../domain/constants.js";
import { fillReportForm } from "../views/reportsView.js";

export function createReportController(ctx) {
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
