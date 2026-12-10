/**
 * Index the banner images available to the folder themes.
 *
 * Two sources are read: the images shipped with the module and a folder inside
 * the world, where the operator can place its own banners. The module never
 * uploads files, so that folder is only read: it is scanned on demand and
 * cached, and opening the folder theme window does not browse the data
 * directory on every render.
 * @module
 */

/** @import { FolderAssetIndex } from "../../types.js" */

import { MODULE_ID, MODULE_PATH } from "../../constants.js";
import { logger } from "../../logger.js";

/** Images shipped with the module. */
export const BUNDLED_ASSET_PATH = `${MODULE_PATH}/assets/folders`;

/** Extensions accepted as a folder banner. */
export const IMAGE_EXTENSIONS = Object.freeze([".webp", ".png", ".jpg", ".jpeg", ".gif", ".avif"]);

/** Source browsed through the Foundry file picker. */
const DATA_SOURCE = "data";

/** Cached result of the last scan. */
let cache = null;

/**
 * Path of the world folder that holds the banners added by the operator.
 * @param {string} [worldId]
 * @returns {string | null}
 */
export function userAssetPath(worldId = globalThis.game?.world?.id) {
  return worldId ? `worlds/${worldId}/${MODULE_ID}/folders` : null;
}

/**
 * Check whether a path points to an image accepted as a banner.
 * @param {unknown} path
 * @returns {boolean}
 */
export function isImagePath(path) {
  if (typeof path !== "string") return false;
  const lower = path.toLowerCase();
  return IMAGE_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

/**
 * Keep the image files of a browsed directory, sorted by path.
 * @param {unknown} files
 * @returns {string[]}
 */
export function normalizeAssetList(files) {
  if (!Array.isArray(files)) return [];
  return [...new Set(files.filter((file) => isImagePath(file)))].sort((left, right) => left.localeCompare(right));
}

/**
 * Browse one directory, returning an empty list when it does not exist.
 * @param {string | null} path
 * @returns {Promise<string[]>}
 */
async function browse(path) {
  if (!path) return [];
  const picker = globalThis.foundry?.applications?.apps?.FilePicker?.implementation;
  if (typeof picker?.browse !== "function") return [];
  try {
    const result = await picker.browse(DATA_SOURCE, path);
    return normalizeAssetList(result?.files);
  } catch (error) {
    // A missing folder is the normal state until an image is placed there.
    logger.debug(`The folder ${path} is not available.`, error);
    return [];
  }
}

/**
 * List the banner images available to the folder themes.
 * @param {{rescan?: boolean}} [options]
 * @returns {Promise<FolderAssetIndex>}
 */
export async function listFolderAssets({ rescan = false } = {}) {
  if (cache && !rescan) return cache;
  const [bundled, user] = await Promise.all([browse(BUNDLED_ASSET_PATH), browse(userAssetPath())]);
  cache = { bundled, user };
  return cache;
}

/**
 * Forget the cached scan, so the next call browses the folders again.
 * @returns {void}
 */
export function clearAssetCache() {
  cache = null;
}
