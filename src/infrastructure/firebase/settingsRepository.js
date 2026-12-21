/**
 * Firestore adapter for the shared settings document.
 */

import { COLLECTIONS, SETTINGS_DOC_ID } from "../../domain/constants.js";
import { mapBackendError } from "./errorMap.js";

export function createSettingsRepository({ db, sdk }) {
  const settingsRef = () => sdk.doc(db, COLLECTIONS.SETTINGS, SETTINGS_DOC_ID);

  return {
    /**
     * Watches the settings document.
     * @param {{onValue:(settings:Object|null, meta:Object)=>void, onError:(err:Error)=>void}} handlers
     */
    subscribe({ onValue, onError }) {
      return sdk.onSnapshot(
        settingsRef(),
        (snapshot) => {
          onValue(snapshot.exists() ? snapshot.data() : null, snapshot.metadata || {});
        },
        (err) => onError(mapBackendError(err))
      );
    },

    async save(settings) {
      try {
        await sdk.setDoc(settingsRef(), settings, { merge: true });
      } catch (err) {
        throw mapBackendError(err);
      }
    }
  };
}
