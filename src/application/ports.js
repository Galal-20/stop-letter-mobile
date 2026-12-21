/**
 * Ports the application layer depends on.
 *
 * These are interfaces only: the application knows the shape of the storage it
 * needs and infrastructure supplies an implementation. Swapping the backend
 * means writing new adapters, not touching a use case.
 *
 * @typedef {Object} DeviceRepository
 * @property {(handler: (devices: Array<Object>) => void, onError: (err: Error) => void) => () => void} subscribe
 * @property {(record: Object) => Promise<string>} create
 * @property {(id: string, record: Object) => Promise<void>} update
 * @property {(id: string, patch: Object) => Promise<void>} patch
 * @property {(id: string) => Promise<void>} remove
 *
 * @typedef {Object} ReportRepository
 * @property {(handler: (reports: Array<Object>) => void, onError: (err: Error) => void) => () => void} subscribe
 * @property {(record: Object) => Promise<string>} create
 * @property {(id: string, record: Object) => Promise<void>} update
 * @property {(id: string) => Promise<void>} remove
 *
 * @typedef {Object} SettingsRepository
 * @property {(handler: (settings: Object, meta: Object) => void, onError: (err: Error) => void) => () => void} subscribe
 * @property {(settings: Object) => Promise<void>} save
 *
 * @typedef {Object} AuthGateway
 * @property {(email: string, password: string) => Promise<Object>} signIn
 * @property {() => Promise<void>} signOut
 * @property {(handler: (user: Object|null) => void) => () => void} onUserChanged
 */

export {};
