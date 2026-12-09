/**
 * Bind the compendium theming to the Foundry render hooks.
 * @module
 */

/** @import { ThemeOptions } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { logger, reportError } from "../../logger.js";
import { withAutoThemes } from "./auto-theme.js";
import { applyPackHeader, applyThemes } from "./dom.js";
import { getThemes } from "./theme-store.js";

let registered = false;
let pendingRefresh;
let pendingReload;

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
    autoTheme: Boolean(read("autoTheme", false)),
  };
}

/**
 * Apply the current configuration to a rendered root.
 * @param {ParentNode} [root]
 * @returns {void}
 */
export function refreshTheming(root = globalThis.document) {
  try {
    const options = readThemeOptions();
    applyThemes(root, { themes: withAutoThemes(getThemes(), options), options });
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
 * Apply the theme of the opened pack to its window header.
 *
 * Foundry 13 and 14 do not expose the pack reference as a `data-pack` attribute
 * on the window element, so the collection id comes from the rendered
 * application instead of a DOM selector.
 * @param {object} application - The rendered `Compendium` application.
 * @param {ParentNode} [element] - The rendered window element.
 * @returns {void}
 */
export function refreshPackTheming(application, element) {
  const packId = application?.collection?.metadata?.id;
  if (!packId || !element) return;
  try {
    const themes = withAutoThemes(getThemes(), readThemeOptions());
    for (const entries of Object.values(themes)) {
      if (!Array.isArray(entries)) continue;
      for (const theme of entries) {
        if (theme.dataPack === packId) applyPackHeader(element, theme);
      }
    }
  } catch (error) {
    reportError("Applying the compendium pack theme", error, { notify: false });
  }
}

/**
 * Re-render the compendium directory so the current themes are applied to a
 * clean DOM.
 *
 * Applying a theme only adds classes and inline styles, so a directory that is
 * already rendered keeps the previous look until the core renders it again.
 * @returns {void}
 */
export function rerenderCompendiumDirectory() {
  const directory = globalThis.ui?.compendium;
  if (!directory?.rendered) return;
  Promise.resolve(directory.render({ force: true })).catch((error) => {
    reportError("Re-rendering the compendium directory", error, { notify: false });
  });
}

/**
 * Rebuild the directory once after a burst of stored theme changes.
 *
 * The world setting is synchronized by the core, so this also restores the core
 * look on every other client when a theme is removed.
 * @returns {void}
 */
export function scheduleThemeReload() {
  clearTimeout(pendingReload);
  pendingReload = setTimeout(() => {
    rerenderCompendiumDirectory();
    refreshTheming();
  }, 50);
}

/**
 * Register the render hooks for the directory and the opened pack window.
 * @returns {void}
 */
export function registerThemingHooks() {
  if (registered) return;
  registered = true;
  Hooks.on("renderCompendiumDirectory", (_application, element) => refreshTheming(element));
  Hooks.on("renderCompendium", (application, element) => refreshPackTheming(application, element));
}
