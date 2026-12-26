/**
 * Own the persisted compendium theme configuration.
 * @module
 */

/** @import { Theme, ThemeMap } from "../../types.js" */

import { MODULE_ID, MODULE_PATH } from "../../constants.js";
import { logger } from "../../logger.js";
import { isHexColor } from "./color.js";
import { isPackId } from "./pack-id.js";

/** World-scoped setting that stores themes added at runtime. */
export const THEME_SETTING_KEY = "configurations";

/** Theme fields copied from a caller definition. */
const THEME_FIELDS = ["dataPack", "colorText", "iconText", "bannerImage", "backgroundColorText", "fontFamilyText"];

/**
 * Build the built-in themes shipped with the module.
 * @returns {ThemeMap}
 */
function createDefaultThemes() {
  return {
    mmm: [
      {
        dataPack: "mmm.mmmmi",
        colorText: "#ff5252",
        iconText: "fa-solid fa-skull-crossbones",
        bannerImage: `${MODULE_PATH}/assets/mmm/cover.webp`,
      },
      {
        dataPack: "mmm.mmmm",
        colorText: "#ff5252",
        iconText: "",
        bannerImage: `${MODULE_PATH}/assets/mmm/cover.webp`,
      },
      {
        dataPack: "mmm.mmmmj",
        colorText: "#ff5252",
        iconText: "",
        bannerImage: `${MODULE_PATH}/assets/mmm/cover.webp`,
      },
    ],
    "compendiums-mythos-workshop-dnd5e": [
      {
        dataPack: "compendiums-mythos-workshop-dnd5e.compendiums-mythos-workshop-dnd5e-items",
        colorText: "#FB9E00",
        iconText: "",
        bannerImage: `${MODULE_PATH}/assets/compendiums-mythos-workshop-dnd5e/cover.webp`,
      },
    ],
    "brodericks-compendium": [
      {
        dataPack: "brodericks-compendium.monsters",
        colorText: "#136b00",
        iconText: "fa-solid fa-ghost",
        bannerImage: "modules/brodericks-compendium/images/banner-monsters.webp",
        backgroundColorText: "#D3B683",
      },
      {
        dataPack: "brodericks-compendium.plants",
        colorText: "#136b00",
        iconText: "fa-solid fa-hand-holding-seedling",
        bannerImage: "modules/brodericks-compendium/images/banner-plants.webp",
        backgroundColorText: "#D3B683",
      },
      {
        dataPack: "brodericks-compendium.books",
        colorText: "#136b00",
        iconText: "fa-solid fa-book-section",
        bannerImage: "modules/brodericks-compendium/images/banner-books.webp",
        backgroundColorText: "#D3B683",
      },
      {
        dataPack: "brodericks-compendium.planttables",
        colorText: "#136b00",
        iconText: "fa-solid fa-bag-seedling",
        bannerImage: "modules/brodericks-compendium/images/banner-planttables.webp",
        backgroundColorText: "#D3B683",
      },
    ],
  };
}

/** Themes shipped with the module, keyed by the owning module id. */
export const DEFAULT_THEMES = Object.freeze(createDefaultThemes());

/**
 * Reject values that are not plain objects.
 * @param {unknown} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/**
 * Copy a pack's folder styles without keeping references to caller objects.
 * @param {unknown} entries
 * @returns {Record<string, import("../../types.js").PackFolderTheme> | null}
 */
function normalizePackFolders(entries) {
  if (!isPlainObject(entries)) return null;
  const folders = {};
  for (const [id, entry] of Object.entries(entries)) {
    if (!/^[a-zA-Z0-9_-]+$/u.test(id) || id === "__proto__" || !isPlainObject(entry)) return null;
    const { color, colorText, badge } = entry;
    if (!isHexColor(color) || (colorText !== undefined && !isHexColor(colorText))) return null;
    if (badge !== undefined && typeof badge !== "string") return null;
    folders[id] = { color: color.trim().replace(/^#?/u, "#") };
    if (colorText) folders[id].colorText = colorText.trim().replace(/^#?/u, "#");
    if (badge?.trim()) folders[id].badge = badge.trim();
  }
  return folders;
}

/**
 * Keep only the supported fields of one theme definition.
 * @param {unknown} entry
 * @returns {Theme | null}
 */
export function normalizeTheme(entry) {
  if (!isPlainObject(entry)) return null;
  const theme = {};
  for (const field of THEME_FIELDS) {
    const value = entry[field];
    if (value === undefined || value === null) continue;
    if (typeof value !== "string") return null;
    theme[field] = value;
  }
  if (!isPackId(theme.dataPack)) return null;
  if (entry.packFolders !== undefined) {
    const folders = normalizePackFolders(entry.packFolders);
    if (!folders) return null;
    theme.packFolders = folders;
  }
  return theme;
}

/**
 * Read the themes stored in this world.
 * @returns {ThemeMap}
 */
export function getStoredThemes() {
  try {
    const stored = game.settings.get(MODULE_ID, THEME_SETTING_KEY);
    return isPlainObject(stored) ? /** @type {ThemeMap} */ (stored) : {};
  } catch (error) {
    logger.debug("The stored compendium themes are not readable yet.", error);
    return {};
  }
}

/**
 * Merge the built-in themes with the themes stored in this world.
 * @returns {ThemeMap}
 */
export function getThemes() {
  return { ...DEFAULT_THEMES, ...getStoredThemes() };
}

/**
 * Count the themed packs across every module.
 * @param {ThemeMap} [themes]
 * @returns {number}
 */
export function countThemedPacks(themes = getThemes()) {
  return Object.values(themes).reduce((total, entries) => total + (Array.isArray(entries) ? entries.length : 0), 0);
}

/**
 * Summarize the registered themes for the settings window.
 * @param {ThemeMap} [themes]
 * @returns {import("../../types.js").ThemeSummary[]}
 */
export function summarizeThemes(themes = getThemes()) {
  return Object.entries(themes)
    .filter(([, entries]) => Array.isArray(entries) && entries.length)
    .map(([moduleId, entries]) => ({ moduleId, packs: entries.length }));
}

/**
 * Persist the stored themes.
 * @param {ThemeMap} themes
 * @returns {Promise<ThemeMap>}
 */
async function saveStoredThemes(themes) {
  await game.settings.set(MODULE_ID, THEME_SETTING_KEY, themes);
  return themes;
}

/**
 * Validate and persist a module integration.
 * @param {string} moduleId
 * @param {Theme | Theme[]} options
 * @returns {Promise<ThemeMap>}
 */
export async function addModuleTheme(moduleId, options) {
  if (typeof moduleId !== "string" || !moduleId.trim()) {
    throw new TypeError("addModule | moduleId must be a nonempty string.");
  }
  const entries = Array.isArray(options) ? options : [options];
  if (!entries.length) throw new TypeError("addModule | at least one theme is required.");
  const themes = entries.map((entry) => normalizeTheme(entry));
  if (themes.some((theme) => theme === null)) {
    throw new TypeError("addModule | every theme needs a dataPack such as `module.pack` and valid theme fields.");
  }
  const stored = getStoredThemes();
  stored[moduleId] = /** @type {Theme[]} */ (themes);
  return saveStoredThemes(stored);
}

/**
 * Remove a module integration.
 * @param {string} moduleId
 * @returns {Promise<ThemeMap>}
 */
export async function removeModuleTheme(moduleId) {
  if (typeof moduleId !== "string" || !moduleId.trim()) {
    throw new TypeError("removeModule | moduleId must be a nonempty string.");
  }
  const stored = getStoredThemes();
  delete stored[moduleId];
  return saveStoredThemes(stored);
}
