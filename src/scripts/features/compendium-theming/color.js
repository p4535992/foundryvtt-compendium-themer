/**
 * Parse the CSS colors used as a palette base.
 * @module
 */

/** Matches the `#rgb` and `#rrggbb` forms accepted as a palette base. */
const HEX_PATTERN = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/iu;

/**
 * Check whether a value is a hexadecimal color understood by `parseColor`.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isHexColor(value) {
  if (typeof value !== "string") return false;
  return HEX_PATTERN.test(value.trim());
}

/**
 * Convert a CSS color into the hue and saturation used as a palette base.
 *
 * Foundry stores a folder color as a `Color` instance, while a caller may pass
 * the plain `#rrggbb` string, so both are accepted together with the short
 * `#rgb` form. The lightness is ignored on purpose: the derived colors are
 * always raised to the readable luminance floor.
 * @param {unknown} value
 * @returns {{hue: number, saturation: number} | null}
 */
export function parseColor(value) {
  if (value === null || value === undefined) return null;
  const text = (typeof value === "string" ? value : String(value)).trim();
  const match = HEX_PATTERN.exec(text);
  if (!match) return null;
  const digits = match[1].length === 3 ? [...match[1]].map((digit) => digit + digit).join("") : match[1];
  const [red, green, blue] = [0, 2, 4].map((offset) => Number.parseInt(digits.slice(offset, offset + 2), 16) / 255);
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const delta = max - min;
  const lightness = (max + min) / 2;
  if (delta === 0) return { hue: 0, saturation: 0 };
  const sector =
    max === red ? ((green - blue) / delta) % 6 : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return {
    hue: (sector * 60 + 360) % 360,
    saturation: delta / (1 - Math.abs(2 * lightness - 1)),
  };
}
