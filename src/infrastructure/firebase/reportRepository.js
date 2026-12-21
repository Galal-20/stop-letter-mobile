/**
 * Firestore adapter for reports.
 */

import { COLLECTIONS } from "../../domain/constants.js";
import { mapBackendError } from "./errorMap.js";

export function createReportRepository({ db, sdk }) {
  const reportsRef = () => sdk.collection(db, COLLECTIONS.REPORTS);
  const reportRef = (id) => sdk.doc(db, COLLECTIONS.REPORTS, id);

  return {
    /** Live list of reports, newest first. */
    subscribe(handler, onError) {
      return sdk.onSnapshot(
        reportsRef(),
        (snapshot) => {
          const reports = snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .sort((a, b) => String(b.date).localeCompare(String(a.date)));
          handler(reports, snapshot.metadata);
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async create(record) {
      try {
        const created = await sdk.addDoc(reportsRef(), record);
        return created.id;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async update(id, record) {
      try {
        await sdk.updateDoc(reportRef(id), record);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async remove(id) {
      try {
        await sdk.deleteDoc(reportRef(id));
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}
