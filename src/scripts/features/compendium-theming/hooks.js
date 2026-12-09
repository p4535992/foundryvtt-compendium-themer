/**
 * Bind the compendium theming to the Foundry render hooks.
 * @module
 */

/** @import { ThemeOptions } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { logger, reportError } from "../../logger.js";
import { applyThemes } from "./dom.js";
import { getThemes } from "./theme-store.js";

let registered = false;
let pendingRefresh;

/**
 * Read the client preferences that control the directory theming.
 * @returns {ThemeOptions}
 */
export function readThemeOptions() {
  /**
   * Read one setting, falling back before the world settings are readable.
   * @param {string} key
   * @param {unknown} fallback
   * @returns {unknown}
   */
  const read = (key, fallback) => {
    try {
      return game.settings.get(MODULE_ID, key);
    } catch (error) {
      logger.debug(`The ${key} setting is not readable yet.`, error);
      return fallback;
    }
  };
  const bannerHeight = Number(read("bannerHeight", 70));
  return {
    bannerHeight: Number.isFinite(bannerHeight) && bannerHeight > 0 ? bannerHeight : 70,
    labelAlignment: String(read("labelAlignment", "center")),
    hideSource: Boolean(read("hideSource", false)),
    removeBanners: Boolean(read("removeBanners", false)),
    applyMinimalCss: Boolean(read("applyMinimalCss", false)),
  };
}

/**
 * Apply the current configuration to a rendered root.
 * @param {ParentNode} [root]
 * @returns {void}
 */
export function refreshTheming(root = globalThis.document) {
  try {
    applyThemes(root, { themes: getThemes(), options: readThemeOptions() });
  } catch (error) {
    reportError("Applying the compendium themes", error, { notify: false });
  }
}

/**
 * Re-apply the configuration once after a burst of settings changes.
 * @returns {void}
 */
export function scheduleRefresh() {
  clearTimeout(pendingRefresh);
  pendingRefresh = setTimeout(() => refreshTheming(), 50);
}

/**
 * Register the render hooks for the directory and the opened pack window.
 * @returns {void}
 */
export function registerThemingHooks() {
  if (registered) return;
  registered = true;
  Hooks.on("renderCompendiumDirectory", (_application, element) => refreshTheming(element));
  Hooks.on("renderCompendium", (_application, element) => refreshTheming(element));
}
