/**
 * The alerts card: browser notifications for expiring letters.
 */

import { $, on } from "../dom.js";
import { ALERTS } from "../messages.js";
import { notifyExpiring } from "../views/bannerView.js";

export function createSettingsController(ctx) {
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
