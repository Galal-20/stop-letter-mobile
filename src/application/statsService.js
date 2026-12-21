/**
 * Statistics use case: one call that gives the view everything it draws.
 */

import { letterStats, reportStats } from "../domain/stats.js";

export function createStatsService() {
  /**
   * @param {{devices:Array<Object>, reports:Array<Object>, alertDays:number, now?:Date}} input
   */
  function overview({ devices, reports, alertDays, now }) {
    return {
      reports: reportStats(reports, now || new Date()),
      letters: letterStats(devices, { alertDays, now })
    };
  }

  return { overview };
}
