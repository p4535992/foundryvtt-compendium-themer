/**
 * Index the Font Awesome icons available to the folder themes.
 *
 * Foundry ships Font Awesome with the client, so the picker reads the icon
 * names from the stylesheets already loaded in the page instead of downloading
 * an index or bundling a copy: the list matches the installed Font Awesome
 * version, needs no network call and only offers icons the directory can
 * render. The scan runs once and is cached until the window asks for a new
 * one.
 * @module
 */

import { logger } from "../../logger.js";

/** Icon styles offered by the picker, in the order the window lists them. */
export const ICON_FAMILIES = Object.freeze(["solid", "regular", "brands"]);

/** Style used when a stored class names no known style. */
export const DEFAULT_ICON_FAMILY = "solid";

/**
 * Icon names used when the stylesheets cannot be read.
 *
 * The list covers the folder and document icons a compendium theme usually
 * needs, so the picker stays usable in a browser that hides its stylesheets.
 * Every name is a Font Awesome Free icon, so the fallback needs no Pro license.
 */
export const FALLBACK_ICON_NAMES = Object.freeze([
  "book",
  "book-open",
  "bookmark",
  "box-archive",
  "box-open",
  "briefcase",
  "bug",
  "bullseye",
  "chess",
  "chess-knight",
  "compass",
  "crown",
  "dice-d20",
  "dice-d6",
  "door-open",
  "dragon",
  "dungeon",
  "feather",
  "flask",
  "flask-vial",
  "folder",
  "folder-open",
  "folder-tree",
  "gem",
  "ghost",
  "hand-fist",
  "hat-wizard",
  "heart",
  "helmet-safety",
  "hourglass",
  "key",
  "leaf",
  "list",
  "location-dot",
  "map",
  "mask",
  "monument",
  "moon",
  "music",
  "person",
  "radiation",
  "scroll",
  "shield",
  "shield-halved",
  "skull",
  "skull-crossbones",
  "spa",
  "sparkles",
  "staff-snake",
  "star",
  "sun",
  "sword",
  "tag",
  "tools",
  "torii-gate",
  "tree",
  "user",
  "users",
  "wand-magic-sparkles",
  "water",
  "wheat-awn",
]);

/** Cached scan of the loaded stylesheets. */
let cache = null;

/**
 * Keep the Font Awesome names declared by a list of CSS rules.
 *
 * Font Awesome 6.5 and later declare one `--fa` custom property per icon, while
 * older releases use a `content` declaration on the `::before` pseudo-element;
 * both shapes are read, and nested rules are followed so a stylesheet wrapped
 * in a cascade layer is indexed as well.
 * @param {CSSRuleList} rules
 * @param {Set<string>} names
 * @returns {void}
 */
function collectFromRules(rules, names) {
  for (const rule of rules) {
    if (rule.cssRules) {
      try {
        collectFromRules(rule.cssRules, names);
      } catch {
        // A nested rule list can belong to another origin; skip it.
      }
    }
    if (rule.styleSheet) {
      try {
        collectFromRules(rule.styleSheet.cssRules, names);
      } catch {
        // An imported stylesheet can belong to another origin; skip it.
      }
    }
    const selector = typeof rule.selectorText === "string" ? rule.selectorText.trim() : "";
    if (!selector) continue;
    const match = /^\.fa-([a-z0-9-]+)$/.exec(selector) ?? /^\.fa-([a-z0-9-]+):{1,2}before$/.exec(selector);
    if (!match) continue;
    const style = rule.style;
    if (style?.getPropertyValue("--fa") || style?.getPropertyValue("content")) names.add(match[1]);
  }
}

/**
 * Read the icon names declared by the stylesheets of the current page.
 * @returns {string[]}
 */
export function collectIconNames() {
  const names = new Set();
  for (const sheet of globalThis.document?.styleSheets ?? []) {
    try {
      collectFromRules(sheet.cssRules, names);
    } catch (error) {
      logger.debug("A stylesheet could not be read for the icon list.", error);
    }
  }
  return [...names].sort((left, right) => left.localeCompare(right));
}

/**
 * List the icon names the picker offers, falling back to the bundled subset.
 *
 * An empty scan is not cached, so a stylesheet that loads later is still read.
 * @returns {string[]}
 */
export function listIconNames() {
  if (cache) return cache;
  const found = collectIconNames();
  if (!found.length) {
    logger.debug("No Font Awesome icon was found in the loaded stylesheets.");
    return [...FALLBACK_ICON_NAMES];
  }
  cache = found;
  return cache;
}

/**
 * Filter the icon names by a search term.
 * @param {string} term
 * @param {{names?: string[], limit?: number}} [options]
 * @returns {{matches: string[], total: number}}
 */
export function searchIcons(term, { names = listIconNames(), limit = 240 } = {}) {
  const query = String(term ?? "")
    .trim()
    .toLowerCase();
  const matches = query ? names.filter((name) => name.includes(query)) : names;
  return { matches: matches.slice(0, limit), total: matches.length };
}

/**
 * Split a stored icon class into the style and the icon name.
 * @param {string} value
 * @returns {{family: string, name: string}}
 */
export function parseIconClass(value) {
  const classes = String(value ?? "")
    .split(/\s+/)
    .filter(Boolean);
  const family = ICON_FAMILIES.find((candidate) => classes.includes(`fa-${candidate}`)) ?? DEFAULT_ICON_FAMILY;
  const name = classes.find((candidate) => candidate.startsWith("fa-") && !ICON_FAMILIES.includes(candidate.slice(3)));
  return { family, name: name ? name.slice(3) : "" };
}

/**
 * Build the class list applied to one icon.
 * @param {string} name
 * @param {string} [family]
 * @returns {string}
 */
export function iconClass(name, family = DEFAULT_ICON_FAMILY) {
  const style = ICON_FAMILIES.includes(family) ? family : DEFAULT_ICON_FAMILY;
  const iconName = String(name ?? "")
    .trim()
    .replace(/^fa-/, "");
  return iconName ? `fa-${style} fa-${iconName}` : "";
}
