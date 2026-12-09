/**
 * Apply the compendium themes to the rendered directory and pack windows.
 * @module
 */

/** @import { Theme, ThemeMap, ThemeOptions } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { logger } from "../../logger.js";

/** Class toggled on a directory root to enable the compact layout. */
export const MINIMAL_CLASS = `${MODULE_ID}-minimal`;
/** Class toggled on a directory root to hide the pack source footer. */
export const HIDE_SOURCE_CLASS = `${MODULE_ID}-hide-source`;
/** Class toggled on a directory root to hide the pack banner images. */
export const HIDE_BANNERS_CLASS = `${MODULE_ID}-hide-banners`;

/**
 * Containers that may hold the compendium directory, newest markup first.
 * Foundry 13 and 14 render the tab through ApplicationV2, so the legacy
 * `.compendium-sidebar` class is only one of several candidates.
 */
const DIRECTORY_ROOTS = [
  "#compendium",
  '[data-tab="compendium"]',
  ".compendium-sidebar",
  '[data-application-part="directory"]',
];

/** Pack references accepted by the runtime selectors, such as `mmm.mmmm`. */
const PACK_PATTERN = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/u;

/** Preferences used before the world settings become readable. */
export const DEFAULT_OPTIONS = Object.freeze({
  bannerHeight: 70,
  labelAlignment: "center",
  hideSource: false,
  removeBanners: false,
  applyMinimalCss: false,
});

/**
 * Read every element matching a selector, tolerating a missing API.
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {Element[]}
 */
function queryAll(root, selector) {
  return typeof root.querySelectorAll === "function" ? [...root.querySelectorAll(selector)] : [];
}

/**
 * Resolve the directory containers present under a root.
 * @param {ParentNode} root
 * @returns {Element[]}
 */
export function findDirectoryRoots(root) {
  const roots = new Set();
  for (const selector of DIRECTORY_ROOTS) {
    if (root instanceof Element && root.matches(selector)) roots.add(root);
    for (const element of queryAll(root, selector)) roots.add(element);
  }
  return [...roots];
}

/**
 * Add or remove a marker class.
 * @param {Element} element
 * @param {string} name
 * @param {boolean} enabled
 * @returns {void}
 */
function toggleClass(element, name, enabled) {
  element.classList.toggle(name, enabled);
}

/**
 * Apply the color, background and font preferences to one label element.
 * @param {HTMLElement} element
 * @param {Theme} theme
 * @returns {void}
 */
function applyLabelStyle(element, theme) {
  if (theme.colorText) element.style.color = theme.colorText;
  if (theme.backgroundColorText) {
    element.style.background = theme.backgroundColorText;
    element.style.opacity = "0.7";
  }
  if (theme.fontFamilyText) element.style.fontFamily = theme.fontFamilyText;
}

/**
 * Replace the icon classes of a pack label.
 * @param {Element | null} icon
 * @param {Theme} theme
 * @returns {void}
 */
function applyIcon(icon, theme) {
  if (icon && theme.iconText) icon.setAttribute("class", theme.iconText);
}

/**
 * Resolve the pack containers for one theme inside a root.
 * @param {ParentNode} root
 * @param {string} dataPack
 * @returns {Element[]}
 */
function findPackContainers(root, dataPack) {
  if (typeof dataPack !== "string" || !PACK_PATTERN.test(dataPack)) {
    logger.debug("Skipping a compendium theme with an invalid dataPack.", dataPack);
    return [];
  }
  const selector = `[data-pack="${dataPack}"]`;
  const containers = queryAll(root, selector);
  if (root instanceof Element && root.matches(selector)) containers.unshift(root);
  return containers;
}

/**
 * Theme one directory entry.
 * @param {Element} entry
 * @param {Theme} theme
 * @returns {void}
 */
function themeEntry(entry, theme) {
  const banner = entry.querySelector(".compendium-banner") ?? entry.querySelector("img");
  if (banner instanceof HTMLElement && theme.bannerImage) banner.dataset.src = theme.bannerImage;

  const label = entry.querySelector(".compendium-name") ?? entry.querySelector("h3");
  if (label instanceof HTMLElement) applyLabelStyle(label, theme);

  const source = entry.querySelector(".compendium-footer .source");
  if (source instanceof HTMLElement) applyLabelStyle(source, theme);

  applyIcon(
    entry.querySelector(".compendium-name > i") ?? entry.querySelector("h3 > i") ?? entry.querySelector("i"),
    theme,
  );
}

/**
 * Theme the header banner of an opened compendium pack.
 * @param {Element} container
 * @param {Theme} theme
 * @returns {void}
 */
function themeHeader(container, theme) {
  const banner = container.querySelector(".header-banner");
  if (banner instanceof HTMLElement && theme.bannerImage) {
    banner.style.backgroundImage = `url('${theme.bannerImage}')`;
    banner.style.backgroundRepeat = "no-repeat";
    banner.style.backgroundPosition = "center";
    banner.style.backgroundSize = "cover";
  }

  const label =
    container.querySelector(".header-banner > h3") ??
    container.querySelector(".header-banner .compendium-name") ??
    container.querySelector(".header-banner h3");
  if (label instanceof HTMLElement) applyLabelStyle(label, theme);

  applyIcon(
    container.querySelector(".header-banner .compendium-name > i") ?? container.querySelector(".header-banner i"),
    theme,
  );
}

/**
 * Apply the layout and theme preferences to one directory container.
 * @param {Element} directory
 * @param {ThemeMap} themes
 * @param {ThemeOptions} options
 * @returns {void}
 */
function themeDirectory(directory, themes, options) {
  toggleClass(directory, MINIMAL_CLASS, Boolean(options.applyMinimalCss));
  toggleClass(directory, HIDE_SOURCE_CLASS, Boolean(options.hideSource));
  toggleClass(directory, HIDE_BANNERS_CLASS, Boolean(options.removeBanners));

  const entries = queryAll(directory, "[data-pack]");
  if (!options.applyMinimalCss) {
    for (const entry of entries) {
      if (!(entry instanceof HTMLElement)) continue;
      entry.style.alignItems = options.labelAlignment;
      entry.style.height = `${options.bannerHeight}px`;
    }
  }

  for (const entriesForModule of Object.values(themes)) {
    if (!Array.isArray(entriesForModule)) continue;
    for (const theme of entriesForModule) {
      for (const container of findPackContainers(directory, theme.dataPack)) {
        themeEntry(container, theme);
      }
    }
  }
}

/**
 * Apply the layout and theme preferences to every rendered container.
 * @param {ParentNode} [root]
 * @param {{themes?: ThemeMap, options?: ThemeOptions}} [context]
 * @returns {void}
 */
export function applyThemes(root = globalThis.document, { themes = {}, options = DEFAULT_OPTIONS } = {}) {
  if (!root) return;
  const resolvedOptions = { ...DEFAULT_OPTIONS, ...options };

  for (const directory of findDirectoryRoots(root)) themeDirectory(directory, themes, resolvedOptions);

  for (const entriesForModule of Object.values(themes)) {
    if (!Array.isArray(entriesForModule)) continue;
    for (const theme of entriesForModule) {
      for (const container of findPackContainers(root, theme.dataPack)) themeHeader(container, theme);
    }
  }
}
