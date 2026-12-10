/**
 * Derive a compendium theme from the id and the name of a pack.
 *
 * The color comes from the package family of the pack id, so the packs listed
 * under one package read as shades of the same color; the icon comes from the
 * pack id, the pack name or the document type. The derived themes are enabled by
 * default and can be disabled with the `autoTheme` world setting. They never
 * replace a theme registered by a module: a registered theme always wins for its
 * pack.
 * @module
 */

/** @import { Theme, ThemeMap } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { isPackId } from "./pack-id.js";

/** Group key that owns the derived themes. */
export const AUTO_THEME_GROUP = `${MODULE_ID}-auto`;

/**
 * Base color family of a package, keyed by the first segment of a pack id.
 *
 * Every pack of one package shares the family hue and differs only by the small
 * per-pack variation applied by {@link colorForPack}, so the packs listed under
 * the same package read as shades of one color instead of unrelated colors.
 */
export const PACKAGE_FAMILIES = Object.freeze({
  dnd5e: Object.freeze({ hue: 40, saturation: 0.62 }),
  "black-flag": Object.freeze({ hue: 208, saturation: 0.55 }),
  pf2e: Object.freeze({ hue: 356, saturation: 0.58 }),
});

/** Half of the hue spread, in degrees, applied around the family hue. */
const HUE_SPREAD = 12;
/** Lowest relative luminance a derived color keeps for the pack label. */
const MIN_LUMINANCE = 0.4;
/** Lowest and highest lightness tried before the luminance floor is enforced. */
const LIGHTNESS_RANGE = Object.freeze({ min: 0.6, max: 0.92, steps: 11, step: 0.01 });

/**
 * Ordered name rules, matched against the pack label and id.
 *
 * The first match wins, so the more specific rules come before the generic
 * ones: "Class & Subclass Features" is a feature pack, not a class pack. Every
 * alternative is anchored to a word boundary, so a name that merely contains a
 * stem ("Feather Tokens", "Spelljammer Items") is not mistaken for the rule.
 * The rules choose the icon only: the color comes from the pack id family.
 */
const NAME_RULES = Object.freeze([
  {
    pattern: /\b(?:spells?|incantesim\w*|magi[ae]|grimoire)\b/iu,
    icon: "fa-solid fa-wand-sparkles",
  },
  {
    pattern: /\b(?:monsters?|mostr\w*|creatures?|bestiar\w*|npcs?|antagonist\w*)\b/iu,
    icon: "fa-solid fa-dragon",
  },
  {
    pattern: /\b(?:features?|feats?|talent\w*|abilit\w*|capacit\w*)\b/iu,
    icon: "fa-solid fa-star",
  },
  {
    pattern: /\b(?:subclass\w*|archetyp\w*|sottoclass\w*|archetip\w*)\b/iu,
    icon: "fa-solid fa-sitemap",
  },
  { pattern: /\bclass(?:es|i)?\b/iu, icon: "fa-solid fa-hat-wizard" },
  {
    pattern: /\b(?:races?|species|specie|lineages?|heritage|ancestr\w*|razz\w*|discendenz\w*|retagg\w*)\b/iu,
    icon: "fa-solid fa-dna",
  },
  {
    pattern: /\b(?:backgrounds?|origins?|passat\w*)\b/iu,
    icon: "fa-solid fa-scroll",
  },
  {
    pattern: /\b(?:items?|equipment|gears?|weapons?|armou?rs?|equipaggiament\w*|oggett\w*|arm[ai]|armatur\w*)\b/iu,
    icon: "fa-solid fa-suitcase",
  },
  {
    pattern: /\b(?:tables?|rolltables?|loot|tabell\w*|bottin\w*)\b/iu,
    icon: "fa-solid fa-table-list",
  },
  {
    pattern: /\b(?:journals?|rules?|books?|lore|handbooks?|manuals?|regol\w*|diari\w*|libr\w*|manual\w*)\b/iu,
    icon: "fa-solid fa-book",
  },
  {
    pattern: /\b(?:effects?|conditions?|status|effett\w*|condizion\w*)\b/iu,
    icon: "fa-solid fa-bolt",
  },
  { pattern: /\bmacros?\b/iu, icon: "fa-solid fa-code" },
  {
    pattern: /\b(?:playlists?|sounds?|audio|music\w*|suon\w*|bran[oi])\b/iu,
    icon: "fa-solid fa-music",
  },
  {
    pattern: /\b(?:scenes?|maps?|mapp\w*|scen\w*)\b/iu,
    icon: "fa-solid fa-map",
  },
  {
    pattern: /\b(?:vehicles?|mounts?|transport|veicol\w*|cavalcat\w*)\b/iu,
    icon: "fa-solid fa-horse",
  },
  {
    pattern: /\b(?:currency|currencies|treasure|gold|coins?|tesor\w*|monet\w*|denar\w*)\b/iu,
    icon: "fa-solid fa-coins",
  },
]);

/** Fallback icon per document type, used when no name rule matches. */
const TYPE_ICONS = Object.freeze({
  Actor: "fa-solid fa-user",
  Adventure: "fa-solid fa-compass",
  Cards: "fa-solid fa-clone",
  Item: "fa-solid fa-suitcase",
  JournalEntry: "fa-solid fa-book",
  Macro: "fa-solid fa-code",
  Playlist: "fa-solid fa-music",
  RollTable: "fa-solid fa-table-list",
  Scene: "fa-solid fa-map",
});

/**
 * Dedicated icon per pack id segment.
 *
 * The key is the part of the pack id after the package, lowercased, without
 * punctuation, without a trailing generation number and without the `srd`
 * suffix, so `dnd5e.spells`, `pf2e.spells-srd` and `black-flag.spells` resolve
 * to the same icon without listing every package by hand.
 */
const ID_ICONS = Object.freeze({
  actionspf2e: "fa-solid fa-hand-fist",
  actors: "fa-solid fa-users",
  adventures: "fa-solid fa-compass",
  ancestries: "fa-solid fa-dna",
  backgrounds: "fa-solid fa-scroll",
  bestiary: "fa-solid fa-dragon",
  classes: "fa-solid fa-hat-wizard",
  classfeatures: "fa-solid fa-star",
  conditionitems: "fa-solid fa-bolt",
  conditions: "fa-solid fa-bolt",
  equipment: "fa-solid fa-suitcase",
  feats: "fa-solid fa-star",
  hazards: "fa-solid fa-triangle-exclamation",
  heritages: "fa-solid fa-dna",
  items: "fa-solid fa-suitcase",
  journals: "fa-solid fa-book",
  macros: "fa-solid fa-code",
  monsters: "fa-solid fa-dragon",
  origins: "fa-solid fa-scroll",
  races: "fa-solid fa-dna",
  rolltables: "fa-solid fa-table-list",
  species: "fa-solid fa-dna",
  spells: "fa-solid fa-wand-sparkles",
  subclasses: "fa-solid fa-sitemap",
  tables: "fa-solid fa-table-list",
  tradegoods: "fa-solid fa-coins",
  vehicles: "fa-solid fa-horse",
});

/**
 * Hash a pack reference with FNV-1a.
 *
 * The result is stable across clients, so every user derives the same color for
 * the same pack instead of a color that changes on each render.
 * @param {string} value
 * @returns {number}
 */
export function hashPackId(value) {
  let hash = 0x811c9dc5;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

/**
 * Resolve the color family of the package that owns a pack.
 *
 * Known systems keep a curated hue so a dnd5e, a pf2e and a black-flag library
 * stay visually distinct; any other package gets a stable hue from its name.
 * @param {string} packId
 * @returns {{hue: number, saturation: number}}
 */
export function familyForPack(packId) {
  const packageId = String(packId).split(".")[0].toLowerCase();
  const known = PACKAGE_FAMILIES[packageId];
  if (known) return known;
  const hash = hashPackId(packageId);
  return { hue: hash % 360, saturation: 0.5 + ((hash >>> 9) % 16) / 100 };
}

/**
 * Convert an HSL triplet to a lowercase `#rrggbb` color.
 * @param {number} hue - Hue in degrees.
 * @param {number} saturation - Saturation between 0 and 1.
 * @param {number} lightness - Lightness between 0 and 1.
 * @returns {string}
 */
function hslToHex(hue, saturation, lightness) {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const sector = ((((hue % 360) + 360) % 360) / 60) % 6;
  const second = chroma * (1 - Math.abs((sector % 2) - 1));
  const [red, green, blue] =
    sector < 1
      ? [chroma, second, 0]
      : sector < 2
        ? [second, chroma, 0]
        : sector < 3
          ? [0, chroma, second]
          : sector < 4
            ? [0, second, chroma]
            : sector < 5
              ? [second, 0, chroma]
              : [chroma, 0, second];
  const offset = lightness - chroma / 2;
  return `#${[red, green, blue]
    .map((channel) =>
      Math.round((channel + offset) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/**
 * Compute the WCAG relative luminance of a `#rrggbb` color.
 * @param {string} color
 * @returns {number}
 */
function relativeLuminance(color) {
  const [red, green, blue] = [1, 3, 5]
    .map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Pick the color assigned to one pack.
 *
 * The package family sets the hue; the pack id shifts it by a few degrees and a
 * few lightness steps, so the packs of one package stay related while remaining
 * distinguishable. The lightness is raised until the color keeps the documented
 * luminance floor, so a dark family hue never makes the label unreadable.
 * @param {string} packId
 * @returns {string}
 */
export function colorForPack(packId) {
  const reference = String(packId);
  const family = familyForPack(reference);
  const hash = hashPackId(reference);
  const hue = family.hue + (hash % (HUE_SPREAD * 2 + 1)) - HUE_SPREAD;
  // Start from the lowest lightness that keeps the luminance floor, then add the
  // per-pack variation on top: raising the floor first would flatten every shade
  // of a dark family hue into the same color.
  let lightness = LIGHTNESS_RANGE.min;
  while (relativeLuminance(hslToHex(hue, family.saturation, lightness)) < MIN_LUMINANCE && lightness < 0.95) {
    lightness += LIGHTNESS_RANGE.step;
  }
  lightness = Math.min(lightness + ((hash >>> 8) % LIGHTNESS_RANGE.steps) * LIGHTNESS_RANGE.step, LIGHTNESS_RANGE.max);
  return hslToHex(hue, family.saturation, lightness);
}

/**
 * Resolve the dedicated icon of a pack from its id segment.
 * @param {string} packId
 * @returns {string} The icon classes, or an empty string when the id is unknown.
 */
function iconForPack(packId) {
  const reference = String(packId);
  const segment = reference
    .slice(reference.indexOf(".") + 1)
    .toLowerCase()
    .replace(/[^a-z0-9]/gu, "")
    .replace(/\d+$/u, "")
    .replace(/srd$/u, "");
  return ID_ICONS[segment] ?? "";
}

/**
 * Derive the theme of one pack from its id, label and document type.
 *
 * The color always comes from the package family of the id, so the packs of one
 * system stay related; the icon comes from the id segment, then from the label
 * rules, then from the document type.
 * @param {{id?: string, label?: string, type?: string}} [pack]
 * @returns {Theme | null}
 */
export function autoThemeFor({ id, label = "", type = "" } = {}) {
  if (!isPackId(id)) return null;
  const text = `${label} ${id}`;
  const rule = NAME_RULES.find((candidate) => candidate.pattern.test(text));
  return {
    dataPack: id,
    colorText: colorForPack(id),
    iconText: iconForPack(id) || rule?.icon || TYPE_ICONS[type] || "",
  };
}

/**
 * Collect the derived themes of the packs that have no explicit theme.
 * @param {ThemeMap} [explicit] - Themes registered by the module or its users.
 * @param {Map<string, object>} [packs] - Foundry compendium collection.
 * @returns {Theme[]}
 */
export function collectAutoThemes(explicit = {}, packs = globalThis.game?.packs) {
  const themed = new Set();
  for (const entries of Object.values(explicit)) {
    if (!Array.isArray(entries)) continue;
    for (const theme of entries) if (typeof theme?.dataPack === "string") themed.add(theme.dataPack);
  }

  const derived = [];
  if (!packs || typeof packs.values !== "function") return derived;
  for (const pack of packs.values()) {
    const metadata = pack?.metadata ?? {};
    const id = typeof metadata.id === "string" ? metadata.id : pack?.collection;
    if (typeof id !== "string" || themed.has(id)) continue;
    const theme = autoThemeFor({ id, label: metadata.label ?? "", type: metadata.type ?? "" });
    if (theme) derived.push(theme);
  }
  return derived;
}

/**
 * Add the derived themes to a theme map when the setting is enabled.
 * @param {ThemeMap} themes
 * @param {{autoTheme?: boolean}} [options]
 * @param {Map<string, object>} [packs]
 * @returns {ThemeMap}
 */
export function withAutoThemes(themes, { autoTheme = true } = {}, packs = globalThis.game?.packs) {
  if (!autoTheme) return themes;
  const derived = collectAutoThemes(themes, packs);
  if (!derived.length) return themes;
  return { ...themes, [AUTO_THEME_GROUP]: derived };
}
