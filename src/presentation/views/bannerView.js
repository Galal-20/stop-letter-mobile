/**
 * The red/amber strip above the table, the window title badge and the desktop
 * notification that goes with them.
 */

import { $, setText } from "../dom.js";
import { daysLeft } from "../../domain/dates.js";
import { liveDevices } from "../../domain/device.js";

/** Expired and nearly expired devices, the two groups the banner talks about. */
export function alertGroups(devices, alertDays) {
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
export function renderBanner({ devices, alertDays }) {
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
export function notifyExpiring({ devices, alertDays }) {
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
