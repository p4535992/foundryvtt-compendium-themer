/**
 * Derive a compendium theme from the id and the name of a pack.
 *
 * The color comes from the package that owns the pack, so the packs listed under
 * one package read as shades of the same color; the icon comes from the pack id,
 * the pack name or the document type. Nothing is hardcoded per game system: the
 * hue of every package is spread over the color wheel, a colored compendium
 * folder overrides it for the packs it contains, and the GM can force the hue and
 * the saturation with the `autoThemeHue` and `autoThemeSaturation` world settings.
 * The derived themes are enabled by default and can be disabled with the
 * `autoTheme` world setting. They never replace a theme registered by a module: a
 * registered theme always wins for its pack.
 * @module
 */

/** @import { Theme, ThemeMap } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { isPackId } from "./pack-id.js";

/** Group key that owns the derived themes. */
export const AUTO_THEME_GROUP = `${MODULE_ID}-auto`;

/** Palette used before the world settings become readable. */
export const DEFAULT_PALETTE = Object.freeze({ hue: -1, saturation: 60 });

/**
 * Hue buckets the packages are spread over.
 *
 * The buckets are fifteen degrees apart and the per-pack variation stays within
 * four degrees, so the packs of two packages never share a hue. A world with
 * more packages than buckets reuses the hues in the same deterministic order.
 */
const HUE_BUCKETS = 24;
/** Half of the hue spread, in degrees, applied around the package hue. */
const HUE_SPREAD = 4;
/** Lowest relative luminance a derived color keeps for the pack label. */
const MIN_LUMINANCE = 0.4;
/** Lowest and highest lightness tried before the luminance floor is enforced. */
const LIGHTNESS_RANGE = Object.freeze({ min: 0.6, max: 0.92, steps: 17, step: 0.01 });

/**
 * Ordered name rules, matched against the pack label and id.
 *
 * The first match wins, so the more specific rules come before the generic
 * ones: "Class & Subclass Features" is a feature pack, not a class pack. Every
 * alternative is anchored to a word boundary, so a name that merely contains a
 * stem ("Feather Tokens", "Spelljammer Items") is not mistaken for the rule.
 * The rules choose the icon only: the color comes from the package palette.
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
 * Resolve the package that owns a pack.
 * @param {string} packId
 * @returns {string} The first segment of the pack id, lowercased.
 */
export function packageOf(packId) {
  return String(packId).split(".")[0].toLowerCase();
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
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/iu.exec(text);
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

/**
 * Clamp a saturation setting to the 0-1 range used by the palette.
 * @param {unknown} value - Percentage between 0 and 100.
 * @returns {number}
 */
function normalizeSaturation(value) {
  const percentage = Number(value);
  if (!Number.isFinite(percentage)) return DEFAULT_PALETTE.saturation / 100;
  return Math.min(Math.max(percentage, 0), 100) / 100;
}

/**
 * Spread the installed packages over the hue buckets.
 *
 * Every package gets the bucket of its own hash; a package whose bucket is
 * already taken probes the next free one, so two packages never share a hue.
 * The packages are visited in sorted order, so every client derives the same
 * assignment from the same set of packages.
 * @param {Iterable<string>} [packageIds]
 * @returns {Map<string, number>} Hue in degrees, keyed by the package id.
 */
export function assignPackageHues(packageIds = []) {
  const unique = [...new Set([...packageIds].map((packageId) => String(packageId).toLowerCase()))].sort();
  const hues = new Map();
  const taken = new Set();
  for (const packageId of unique) {
    const preferred = hashPackId(packageId) % HUE_BUCKETS;
    let bucket = preferred;
    for (let step = 0; taken.has(bucket) && step < HUE_BUCKETS; step += 1) {
      bucket = (preferred + step + 1) % HUE_BUCKETS;
    }
    taken.add(bucket);
    hues.set(packageId, (bucket * 360) / HUE_BUCKETS);
  }
  return hues;
}

/**
 * Resolve the palette of one pack.
 *
 * A colored compendium folder wins, because it is the most specific choice the
 * GM made; then a hue forced by the `autoThemeHue` setting; then the hue
 * assigned to the package. The saturation comes from the folder color when it is
 * used and from the `autoThemeSaturation` setting otherwise.
 * @param {string} packId
 * @param {{hue?: number, saturation?: number, folderColor?: unknown, hues?: Map<string, number>}} [palette]
 * @returns {{hue: number, saturation: number}}
 */
export function paletteForPack(packId, palette = {}) {
  const { hue = DEFAULT_PALETTE.hue, saturation = DEFAULT_PALETTE.saturation, folderColor, hues } = palette;
  const fromFolder = parseColor(folderColor);
  if (fromFolder) return fromFolder;

  const forced = Number(hue);
  if (Number.isFinite(forced) && forced >= 0) return { hue: forced % 360, saturation: normalizeSaturation(saturation) };

  const packageId = packageOf(packId);
  const assigned = hues?.get?.(packageId);
  if (Number.isFinite(assigned)) return { hue: assigned, saturation: normalizeSaturation(saturation) };

  return { hue: hashPackId(packageId) % 360, saturation: normalizeSaturation(saturation) };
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
 * The palette sets the hue and the saturation; the pack id shifts the hue by a
 * few degrees and a few lightness steps, so the packs of one package stay
 * related while remaining distinguishable. The lightness is raised until the
 * color keeps the documented luminance floor, so a dark hue never makes the
 * label unreadable.
 * @param {string} packId
 * @param {{hue?: number, saturation?: number, folderColor?: unknown, hues?: Map<string, number>}} [palette]
 * @returns {string}
 */
export function colorForPack(packId, palette = {}) {
  const reference = String(packId);
  const base = paletteForPack(reference, palette);
  const hash = hashPackId(reference);
  const hue = base.hue + (hash % (HUE_SPREAD * 2 + 1)) - HUE_SPREAD;
  // Start from the lowest lightness that keeps the luminance floor, then add the
  // per-pack variation on top: raising the floor first would flatten every shade
  // of a dark hue into the same color.
  let lightness = LIGHTNESS_RANGE.min;
  while (relativeLuminance(hslToHex(hue, base.saturation, lightness)) < MIN_LUMINANCE && lightness < 0.95) {
    lightness += LIGHTNESS_RANGE.step;
  }
  lightness = Math.min(lightness + ((hash >>> 8) % LIGHTNESS_RANGE.steps) * LIGHTNESS_RANGE.step, LIGHTNESS_RANGE.max);
  return hslToHex(hue, base.saturation, lightness);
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
 * Read the color of the compendium folder that contains a pack.
 *
 * Foundry exposes the parent folder as a `Folder` document whose `color` is a
 * `Color` instance, or `null` when the GM never colored the folder; the plain
 * string form is accepted as well. Nested folders are walked up to the nearest
 * colored ancestor, so a pack keeps the color of the group it belongs to.
 * @param {object} pack - A Foundry compendium collection.
 * @returns {string | null}
 */
export function folderColorOf(pack) {
  let folder = pack?.folder ?? null;
  // A malformed chain must not loop forever while the directory is being painted.
  for (let depth = 0; folder && depth < 10; depth += 1) {
    const color = folder.color;
    if (color) {
      const text = typeof color === "string" ? color : String(color);
      if (parseColor(text)) return text;
    }
    folder = folder.folder ?? null;
  }
  return null;
}

/**
 * Derive the theme of one pack from its id, label, document type and folder.
 *
 * The color comes from the palette of the pack, so the packs of one system stay
 * related; the icon comes from the id segment, then from the label rules, then
 * from the document type.
 * @param {{id?: string, label?: string, type?: string, folderColor?: unknown}} [pack]
 * @param {{hue?: number, saturation?: number, hues?: Map<string, number>}} [palette]
 * @returns {Theme | null}
 */
export function autoThemeFor({ id, label = "", type = "", folderColor = null } = {}, palette = {}) {
  if (!isPackId(id)) return null;
  const text = `${label} ${id}`;
  const rule = NAME_RULES.find((candidate) => candidate.pattern.test(text));
  return {
    dataPack: id,
    colorText: colorForPack(id, { ...palette, folderColor }),
    iconText: iconForPack(id) || rule?.icon || TYPE_ICONS[type] || "",
  };
}

/**
 * Collect the derived themes of the packs that have no explicit theme.
 * @param {ThemeMap} [explicit] - Themes registered by the module or its users.
 * @param {Map<string, object>} [packs] - Foundry compendium collection.
 * @param {{hue?: number, saturation?: number}} [palette] - Palette overrides.
 * @returns {Theme[]}
 */
export function collectAutoThemes(explicit = {}, packs = globalThis.game?.packs, palette = {}) {
  const themed = new Set();
  for (const entries of Object.values(explicit)) {
    if (!Array.isArray(entries)) continue;
    for (const theme of entries) if (typeof theme?.dataPack === "string") themed.add(theme.dataPack);
  }

  const derived = [];
  if (!packs || typeof packs.values !== "function") return derived;

  const entries = [];
  for (const pack of packs.values()) {
    const metadata = pack?.metadata ?? {};
    const id = typeof metadata.id === "string" ? metadata.id : pack?.collection;
    if (typeof id === "string") entries.push({ pack, metadata, id });
  }

  // The hue of a package depends on the packages installed in this world, so the
  // assignment is computed over the whole collection instead of per pack: adding
  // an explicit theme never recolors the other packages.
  const hues = assignPackageHues(entries.map(({ id }) => packageOf(id)));
  for (const { pack, metadata, id } of entries) {
    if (themed.has(id)) continue;
    const theme = autoThemeFor(
      { id, label: metadata.label ?? "", type: metadata.type ?? "", folderColor: folderColorOf(pack) },
      { ...palette, hues },
    );
    if (theme) derived.push(theme);
  }
  return derived;
}

/**
 * Add the derived themes to a theme map when the setting is enabled.
 * @param {ThemeMap} themes
 * @param {{autoTheme?: boolean, autoThemeHue?: number, autoThemeSaturation?: number}} [options]
 * @param {Map<string, object>} [packs]
 * @returns {ThemeMap}
 */
export function withAutoThemes(
  themes,
  { autoTheme = true, autoThemeHue = DEFAULT_PALETTE.hue, autoThemeSaturation = DEFAULT_PALETTE.saturation } = {},
  packs = globalThis.game?.packs,
) {
  if (!autoTheme) return themes;
  const derived = collectAutoThemes(themes, packs, { hue: autoThemeHue, saturation: autoThemeSaturation });
  if (!derived.length) return themes;
  return { ...themes, [AUTO_THEME_GROUP]: derived };
}
