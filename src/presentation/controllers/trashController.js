/**
 * The trash card: restore, permanent delete, opening a stored letter and the
 * grace period control.
 */

import { $, on } from "../dom.js";
import { ALERTS, CONFIRMS, STATUS_LINES, describeFailure, withPrefix } from "../messages.js";
import { currentUndoId, toggleTrashRow } from "../views/trashView.js";
import { isValidTrashDays } from "../../application/settingsService.js";
import { attachmentBlob, openBlobWindow } from "../../infrastructure/files/files.js";

export function createTrashController(ctx) {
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
