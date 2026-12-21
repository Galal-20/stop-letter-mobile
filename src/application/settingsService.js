/**
 * Shared settings use case: the trash grace period lives in the database so it
 * applies to every device the same account signs in from.
 */

import { TRASH_DAYS } from "../domain/constants.js";
import { integerInRange } from "../domain/validation.js";
import { ValidationError } from "../domain/errors.js";

export const isValidTrashDays = (value) =>
  Number.isInteger(value) && value >= TRASH_DAYS.MIN && value <= TRASH_DAYS.MAX;

export function createSettingsService({ settingsRepository, cache }) {
  let trashDays = cache.read() || TRASH_DAYS.DEFAULT;
  let ready = false;

  /** The value in use right now. */
  const getTrashDays = () => trashDays;

  /**
   * True once the database value has arrived. Permanent deletion never runs
   * before this, so a stale local value cannot wipe data.
   */
  const isReady = () => ready;

  function apply(value) {
    trashDays = isValidTrashDays(value) ? value : TRASH_DAYS.DEFAULT;
    cache.write(trashDays);
    return trashDays;
  }

  /**
   * Subscribes to the settings document.
   * @param {{onValue:(state:{days:number, changed:boolean, exists:boolean})=>void,
   *          onError:(err:Error)=>void, onMissing:()=>void}} handlers
   */
  function subscribe({ onValue, onError, onMissing }) {
    return settingsRepository.subscribe({
      onValue: (settings, meta) => {
        const exists = !!settings;
        const incoming = exists ? settings.trashGracePeriodDays : undefined;
        const changed = isValidTrashDays(incoming) && incoming !== trashDays;
        apply(incoming);
        ready = true;
        onValue({ days: trashDays, changed, exists });
        if (!exists && meta && !meta.fromCache && onMissing) onMissing();
      },
      onError: (err) => {
        ready = false;
        apply(cache.read());
        onError(err);
      }
    });
  }

  /**
   * Saves a new grace period after checking it is a whole number in range.
   * @throws {ValidationError} when the value is out of range
   */
  async function saveTrashDays(value) {
    const result = integerInRange(value, { field: "trashDays", min: TRASH_DAYS.MIN, max: TRASH_DAYS.MAX });
    if (!result.ok) throw new ValidationError(result.code, result.field);
    await settingsRepository.save({ trashGracePeriodDays: result.value });
    ready = true;
    apply(result.value);
    return result.value;
  }

  /**
   * Forgets the database value, for example after signing out. The cached value
   * is used again until the next sign in reads the real one.
   */
  function reset() {
    ready = false;
    return apply(cache.read());
  }

  /** First run: writes the last value known on this device if none exists yet. */
  async function seedFromCache() {
    const value = cache.read();
    if (!value) return;
    try {
      await settingsRepository.save({ trashGracePeriodDays: value });
    } catch (err) {
      // Nothing to recover: the next sync will try again.
    }
  }

  return { getTrashDays, isReady, subscribe, saveTrashDays, seedFromCache, reset };
}
