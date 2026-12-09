/**
 * Derive a compendium theme from the name of a pack.
 *
 * The derived themes are enabled by default and can be disabled with the
 * `autoTheme` world setting. They never replace a theme registered by a module:
 * a registered theme always wins for its pack.
 * @module
 */

/** @import { Theme, ThemeMap } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";

/** Group key that owns the derived themes. */
export const AUTO_THEME_GROUP = `${MODULE_ID}-auto`;

/** Pack references accepted by the runtime selectors, such as `mmm.mmmm`. */
const PACK_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u;

/**
 * Label colors readable over the dark banner rendered by Foundry 13 and 14.
 *
 * Every entry keeps a relative luminance above 0.45, so the pack label and its
 * icon stay legible on the default banner and on a dark label background.
 */
export const AUTO_COLORS = Object.freeze([
  "#f0d27a",
  "#9dc4f0",
  "#a8d5a2",
  "#c9a6ff",
  "#ffb27a",
  "#8fd6d3",
  "#f2a0b5",
  "#d8d2c4",
  "#b7e08a",
  "#e0b3ff",
]);

/**
 * Ordered name rules, matched against the pack label and id.
 *
 * The first match wins, so the more specific rules come before the generic
 * ones: "Class & Subclass Features" is a feature pack, not a class pack.
 */
const NAME_RULES = Object.freeze([
  { pattern: /spell|incantesim|magia|grimoire/iu, color: "#c9a6ff", icon: "fa-solid fa-wand-sparkles" },
  { pattern: /monster|mostr|creature|bestiar|npc|antagonist/iu, color: "#ff8a5c", icon: "fa-solid fa-dragon" },
  { pattern: /feature|feat|talent|abilit|capacit/iu, color: "#ffe6b3", icon: "fa-solid fa-star" },
  { pattern: /subclass|archetype|sottoclass/iu, color: "#e3bf74", icon: "fa-solid fa-sitemap" },
  { pattern: /class|classi/iu, color: "#f0d27a", icon: "fa-solid fa-hat-wizard" },
  { pattern: /race|species|lineage|heritage|ancestr|razz|discendenz/iu, color: "#9dc4f0", icon: "fa-solid fa-dna" },
  { pattern: /background|origin|passat/iu, color: "#a8d5a2", icon: "fa-solid fa-scroll" },
  {
    pattern: /item|equipment|gear|weapon|armor|equipaggiament|oggett|arma|armatur/iu,
    color: "#ffe6b3",
    icon: "fa-solid fa-suitcase",
  },
  { pattern: /table|rolltable|loot|tabell|bottin/iu, color: "#8fd6d3", icon: "fa-solid fa-table-list" },
  { pattern: /journal|rule|book|lore|handbook|manual|regol|diario/iu, color: "#d8d2c4", icon: "fa-solid fa-book" },
  { pattern: /effect|condition|status|effett|condizion/iu, color: "#f2a0b5", icon: "fa-solid fa-bolt" },
  { pattern: /macro/iu, color: "#b7e08a", icon: "fa-solid fa-code" },
  { pattern: /playlist|sound|audio|music|suon/iu, color: "#e0b3ff", icon: "fa-solid fa-music" },
  { pattern: /scene|map|mappa|scen/iu, color: "#a8d5a2", icon: "fa-solid fa-map" },
  { pattern: /vehicle|mount|transport|veicol|cavalcat/iu, color: "#ffb27a", icon: "fa-solid fa-horse" },
  { pattern: /currency|treasure|gold|coin|tesor|monet/iu, color: "#f0d27a", icon: "fa-solid fa-coins" },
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
 * Pick the palette color assigned to one pack.
 * @param {string} packId
 * @returns {string}
 */
export function colorForPack(packId) {
  return AUTO_COLORS[hashPackId(String(packId)) % AUTO_COLORS.length];
}

/**
 * Derive the theme of one pack from its label, id and document type.
 * @param {{id?: string, label?: string, type?: string}} [pack]
 * @returns {Theme | null}
 */
export function autoThemeFor({ id, label = "", type = "" } = {}) {
  if (typeof id !== "string" || !PACK_PATTERN.test(id)) return null;
  const text = `${label} ${id}`;
  const rule = NAME_RULES.find((candidate) => candidate.pattern.test(text));
  return {
    dataPack: id,
    colorText: rule?.color ?? colorForPack(id),
    iconText: rule?.icon ?? TYPE_ICONS[type] ?? "",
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
