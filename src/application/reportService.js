/**
 * Report use cases.
 */

import { validateReportInput } from "../domain/report.js";
import { validateAttachment } from "../domain/attachment.js";
import { unwrap } from "../domain/validation.js";

export function createReportService({ reportRepository }) {
  /**
   * Live list of reports.
   * @param {(reports:Array<Object>, meta:Object)=>void} handler
   * @param {(err:Error)=>void} onError
   */
  const subscribe = (handler, onError) => reportRepository.subscribe(handler, onError);

  /**
   * Creates or updates a maintenance report.
   * @returns {Promise<{id:string, created:boolean}>}
   */
  async function save(input) {
    const fields = unwrap(validateReportInput(input));
    const record = { ...fields };
    if (input.file) record.file = unwrap(validateAttachment(input.file, "file"));
    if (input.id) {
      await reportRepository.update(input.id, record);
      return { id: input.id, created: false };
    }
    const id = await reportRepository.create(record);
    return { id, created: true };
  }

  async function remove(id) {
    await reportRepository.remove(id);
  }

  return { subscribe, save, remove };
}
