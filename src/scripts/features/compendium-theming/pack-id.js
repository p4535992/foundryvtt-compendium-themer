/**
 * Validate the compendium pack references used by the runtime selectors.
 * @module
 */

/** Pack references accepted by the runtime selectors, such as `mmm.mmmm`. */
export const PACK_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u;

/**
 * Whether a value is a usable pack reference.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isPackId(value) {
  return typeof value === "string" && PACK_PATTERN.test(value);
}
