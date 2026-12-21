/**
 * Firebase Auth adapter.
 */

import { mapBackendError } from "./errorMap.js";

export function createAuthGateway({ auth, sdk }) {
  return {
    async signIn(email, password) {
      try {
        const credential = await sdk.signInWithEmailAndPassword(auth, email, password);
        return credential.user;
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    async signOut() {
      try {
        await sdk.signOut(auth);
      } catch (err) {
        throw mapBackendError(err);
      }
    },

    /** @param {(user: Object|null) => void} handler */
    onUserChanged(handler) {
      return sdk.onAuthStateChanged(auth, (user) => handler(user || null));
    }
  };
}
