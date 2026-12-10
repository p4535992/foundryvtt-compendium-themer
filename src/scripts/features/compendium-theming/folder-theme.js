/**
 * Read and write the theme registered on a compendium folder.
 *
 * The theme is stored on the `Folder` document itself, so it travels with the
 * folder, survives a world export and needs no extra world setting. Every field
 * is optional: a folder may set only the icon and keep the color of the folder
 * or of the package.
 * @module
 */

/** @import { FolderTheme, FolderThemeEntry } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { logger, reportError } from "../../logger.js";
import { isHexColor } from "./color.js";

/** Flag key that stores the theme on a `Folder` document. */
export const FOLDER_THEME_FLAG = "theme";

/** Fields accepted on a folder theme, in rendering order. */
export const FOLDER_THEME_FIELDS = Object.freeze([
  "colorText",
  "iconText",
  "bannerImage",
  "backgroundColorText",
  "fontFamilyText",
]);

/**
 * Depth cap while walking the folder chain of a pack.
 *
 * A malformed chain must not loop forever while the directory is being painted.
 */
export const MAX_FOLDER_DEPTH = 10;

/**
 * Banner value that removes the background image of the packs inside a folder.
 *
 * The value is not a file path, so it never collides with an uploaded image; it
 * overrides the `removeBanners` world setting for the folder that stores it.
 */
export const BANNER_NONE = "none";

/**
 * Banner value that restores the image shipped with the pack.
 *
 * It overrides the `removeBanners` world setting, so a folder can re-enable the
 * background that the world hides by default.
 */
export const BANNER_CORE = "core";

/**
 * Keep only the known string fields of one folder theme.
 *
 * Blank values are dropped instead of stored, so an empty input clears the
 * field and the folder falls back to its color or to the package palette.
 * @param {unknown} value
 * @returns {FolderTheme | null}
 */
export function normalizeFolderTheme(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const theme = {};
  for (const field of FOLDER_THEME_FIELDS) {
    const entry = value[field];
    if (typeof entry !== "string") continue;
    const text = entry.trim();
    if (text) theme[field] = text;
  }
  return Object.keys(theme).length ? theme : null;
}

/**
 * Read the theme stored on one folder.
 * @param {object | null} folder - A Foundry `Folder` document.
 * @returns {FolderTheme | null}
 */
export function readFolderTheme(folder) {
  if (!folder || typeof folder.getFlag !== "function") return null;
  try {
    return normalizeFolderTheme(folder.getFlag(MODULE_ID, FOLDER_THEME_FLAG));
  } catch (error) {
    logger.debug("The theme of a compendium folder is not readable.", error);
    return null;
  }
}

/**
 * Read the color of one folder as a `#rrggbb` string.
 * @param {object | null} folder
 * @returns {string | null}
 */
function colorOf(folder) {
  const color = folder?.color;
  if (!color) return null;
  const text = typeof color === "string" ? color : String(color);
  return isHexColor(text) ? text : null;
}

/**
 * Resolve the theme and the color of the nearest ancestors of a folder.
 *
 * The theme comes from the nearest ancestor that registered one, while the
 * color comes from the nearest ancestor that sets a `colorText` or a native
 * folder color: a pack keeps the color of the group it belongs to.
 * @param {object | null} folder - Parent folder of a compendium collection.
 * @returns {{theme: FolderTheme | null, color: string | null}}
 */
export function folderThemeChain(folder) {
  let current = folder ?? null;
  let theme = null;
  let color = null;
  for (let depth = 0; current && depth < MAX_FOLDER_DEPTH; depth += 1) {
    const candidate = readFolderTheme(current);
    if (candidate) {
      if (!theme) theme = candidate;
      if (!color && isHexColor(candidate.colorText)) color = candidate.colorText;
    }
    if (!color) color = colorOf(current);
    current = current.folder ?? null;
  }
  return { theme, color };
}

/**
 * Count the compendium packs stored in one folder, subfolders excluded.
 * @param {object} folder
 * @returns {number}
 */
function countPacks(folder) {
  const packs = globalThis.game?.packs;
  if (!packs || typeof packs.values !== "function") return 0;
  let total = 0;
  for (const pack of packs.values()) if (pack?.folder?.id === folder?.id) total += 1;
  return total;
}

/**
 * List the compendium folders of this world with their current theme.
 * @returns {FolderThemeEntry[]}
 */
export function listFolderThemes() {
  const folders = globalThis.game?.folders;
  if (!folders || typeof folders.values !== "function") return [];
  const entries = [];
  for (const folder of folders.values()) {
    if (folder?.type !== "Compendium") continue;
    entries.push({
      id: folder.id,
      name: folder.name ?? "",
      depth: Number(folder.depth ?? 1),
      color: colorOf(folder) ?? "",
      theme: readFolderTheme(folder) ?? {},
      packs: countPacks(folder),
    });
  }
  return entries.sort((left, right) => left.name.localeCompare(right.name));
}

/**
 * Resolve one compendium folder by id.
 * @param {string} folderId
 * @returns {object}
 */
function resolveFolder(folderId) {
  if (typeof folderId !== "string" || !folderId) throw new TypeError("A compendium folder id is required.");
  const folder = globalThis.game?.folders?.get?.(folderId) ?? null;
  if (!folder) throw new TypeError(`Unknown compendium folder: ${folderId}.`);
  if (folder.type !== "Compendium") throw new TypeError(`The folder ${folderId} is not a compendium folder.`);
  return folder;
}

/**
 * Read the theme registered on one folder.
 * @param {string} folderId
 * @returns {FolderTheme | null}
 */
export function getFolderTheme(folderId) {
  try {
    return readFolderTheme(resolveFolder(folderId));
  } catch (error) {
    logger.debug("The requested compendium folder is not available.", error);
    return null;
  }
}

/**
 * Register the theme of one folder.
 *
 * A blank field is removed from the stored theme, so the folder keeps the
 * behavior of the level below it for that field.
 * @param {string} folderId
 * @param {FolderTheme} theme
 * @returns {Promise<FolderTheme | null>}
 */
export async function setFolderTheme(folderId, theme) {
  const folder = resolveFolder(folderId);
  const normalized = normalizeFolderTheme(theme);
  if (!normalized) {
    await folder.unsetFlag(MODULE_ID, FOLDER_THEME_FLAG);
    return null;
  }
  await folder.setFlag(MODULE_ID, FOLDER_THEME_FLAG, normalized);
  return normalized;
}

/**
 * Remove the theme registered on one folder.
 * @param {string} folderId
 * @returns {Promise<void>}
 */
export async function removeFolderTheme(folderId) {
  const folder = resolveFolder(folderId);
  try {
    await folder.unsetFlag(MODULE_ID, FOLDER_THEME_FLAG);
  } catch (error) {
    reportError("Removing the theme of a compendium folder", error);
  }
}
