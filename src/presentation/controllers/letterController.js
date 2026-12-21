/**
 * The letter composer controls: device picker, typing, zoom, insert and print.
 */

import { $, on, setText } from "../dom.js";
import { ALERTS } from "../messages.js";
import { arabicDate } from "../../domain/dates.js";
import { appendLine, deviceLine } from "../../domain/letter.js";
import { liveDevices } from "../../domain/device.js";
import { fitSheet, loadDraft, queueFit, saveDraft, syncSheet, updateMeta } from "../views/letterView.js";

export function createLetterController(ctx) {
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
