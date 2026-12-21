/**
 * Firestore adapter for devices.
 */

import { COLLECTIONS } from "../../domain/constants.js";
import { mapBackendError } from "./errorMap.js";

export function createDeviceRepository({ db, sdk }) {
  const devicesRef = () => sdk.collection(db, COLLECTIONS.DEVICES);
  const deviceRef = (id) => sdk.doc(db, COLLECTIONS.DEVICES, id);

  return {
    /** Live list of devices, sorted by stop date. */
    subscribe(handler, onError) {
      return sdk.onSnapshot(
        devicesRef(),
        (snapshot) => {
          const devices = snapshot.docs
            .map((entry) => ({ id: entry.id, ...entry.data() }))
            .sort((a, b) => String(a.stop).localeCompare(String(b.stop)));
          handler(devices, snapshot.metadata);
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async create(record) {
      try {
        const created = await sdk.addDoc(devicesRef(), record);
        return created.id;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async update(id, record) {
      try {
        await sdk.updateDoc(deviceRef(id), record);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async patch(id, changes) {
      try {
        await sdk.updateDoc(deviceRef(id), changes);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async remove(id) {
      try {
        await sdk.deleteDoc(deviceRef(id));
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}
