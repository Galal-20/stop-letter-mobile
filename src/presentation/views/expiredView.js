/**
 * The expired letters section: its own card, hidden when nothing is expired,
 * with a live count in the header.
 */

import { $, setHTML, setText, show } from "../dom.js";
import { expiredDevices } from "../../domain/device.js";
import { deviceRow } from "./devicesView.js";

/**
 * @param {{devices:Array<Object>, alertDays:number, openRows:Set<string>, loading:boolean}} input
 */
export function renderExpiredSection({ devices, alertDays, openRows, loading }) {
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
export function bindExpiredSection(store) {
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
export const isExpiredSectionOpen = () => {
  const card = $("expiredCard");
  return !!(card && card.open);
};

export { show };
