/**
 * Bind the compendium theming to the Foundry render hooks.
 * @module
 */

/** @import { ThemeOptions } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { logger, reportError } from "../../logger.js";
import { withAutoThemes } from "./auto-theme.js";
import { applyPackHeader, applyThemes, indexThemes, resetTheming } from "./dom.js";
import { isPackId } from "./pack-id.js";
import { getThemes } from "./theme-store.js";

let registered = false;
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
  const autoThemeHue = Number(read("autoThemeHue", -1));
  const autoThemeSaturation = Number(read("autoThemeSaturation", 60));
  return {
    bannerHeight: Number.isFinite(bannerHeight) && bannerHeight > 0 ? bannerHeight : 70,
    labelAlignment: String(read("labelAlignment", "center")),
    hideSource: Boolean(read("hideSource", false)),
    removeBanners: Boolean(read("removeBanners", true)),
    applyMinimalCss: Boolean(read("applyMinimalCss", false)),
    wrapNames: read("wrapNames", true) !== false,
    autoTheme: Boolean(read("autoTheme", true)),
    autoThemeHue: Number.isFinite(autoThemeHue) ? autoThemeHue : -1,
    autoThemeSaturation: Number.isFinite(autoThemeSaturation) ? autoThemeSaturation : 60,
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
  // A document-wide reset also clears badges and styles from open windows.
  scheduleThemeReload();
}

/**
 * Apply the theme to an open pack's header and internal folders.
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
    // Restore the core markup first, so a removed theme stops applying to a
    // window that is already open.
    resetTheming(element);
    const options = readThemeOptions();
    const theme = resolveTheme(packId, options);
    applyPackHeader(element, theme, options.wrapNames);
  } catch (error) {
    reportError("Applying the compendium pack theme", error, { notify: false });
  }
}

/**
 * Resolve the theme applied to one pack, including the derived automatic theme.
 * @param {string} packId - Pack reference such as `dnd5e.items`.
 * @param {ThemeOptions} [options] - Current display preferences.
 * @returns {import("../../types.js").Theme | null}
 */
export function resolveTheme(packId, options = readThemeOptions()) {
  if (!isPackId(packId)) return null;
  return indexThemes(withAutoThemes(getThemes(), options)).get(packId) ?? null;
}

/**
 * Re-apply the current theme to every pack window that is already open.
 *
 * A pack window does not carry the pack reference in the DOM, so it is not
 * reached by a document-wide pass: the rendered applications are visited here.
 * @returns {void}
 */
export function refreshOpenPackWindows() {
  for (const pack of globalThis.game?.packs?.values?.() ?? []) {
    for (const app of pack?.apps ?? []) {
      if (app?.rendered && app.element) refreshPackTheming(app, app.element);
    }
  }
}

/**
 * Re-apply the stored themes after a burst of stored theme changes.
 *
 * The world setting is synchronized by the core, so this also restores the core
 * look on every other client when a theme is removed.
 * @returns {void}
 */
export function scheduleThemeReload() {
  clearTimeout(pendingReload);
  pendingReload = setTimeout(() => {
    refreshTheming();
    refreshOpenPackWindows();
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
