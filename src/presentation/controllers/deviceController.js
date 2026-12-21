/**
 * The add/edit device form and every action inside a device row.
 */

import { $, on, setText } from "../dom.js";
import { ALERTS, describeFailure, describeValidation, withPrefix } from "../messages.js";
import { attachmentBlob, openBlobWindow, readFileAsDataUrl } from "../../infrastructure/files/files.js";
import { MAX_FILE_BYTES } from "../../domain/constants.js";

export function createDeviceController(ctx) {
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
