/**
 * Sign-in use cases. The gateway owns the provider; this layer only decides
 * what a caller gets back.
 */

export function createAuthService({ authGateway }) {
  /**
   * @returns {Promise<Object>} the signed in user
   * @throws {import("../domain/errors.js").AppError} with a provider-free kind
   */
  async function signIn(email, password) {
    return authGateway.signIn(email, password);
  }

  async function signOut() {
    return authGateway.signOut();
  }

  /** @param {(user: Object|null) => void} handler */
  function onUserChanged(handler) {
    return authGateway.onUserChanged(handler);
  }

  return { signIn, signOut, onUserChanged };
}
