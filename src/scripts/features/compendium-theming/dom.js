/**
 * Apply the compendium themes to the rendered directory and pack windows.
 *
 * Every write is recorded before it happens, so `resetTheming` restores the core
 * appearance without re-rendering the directory: the scroll position, the
 * focused element and the expanded folders survive a theme change.
 * @module
 */

/** @import { Theme, ThemeMap, ThemeOptions } from "../../types.js" */

import { MODULE_ID } from "../../constants.js";
import { BANNER_CORE, BANNER_NONE } from "./folder-theme.js";
import { isPackId } from "./pack-id.js";

/** Class toggled on a directory root to enable the compact layout. */
export const MINIMAL_CLASS = `${MODULE_ID}-minimal`;
/** Class toggled on a directory root to hide the pack source footer. */
export const HIDE_SOURCE_CLASS = `${MODULE_ID}-hide-source`;
/** Attribute that marks an element written by this module. */
export const THEMED_ATTRIBUTE = `data-${MODULE_ID}-themed`;

/** Selector matching the elements written by this module. */
const THEMED_SELECTOR = `[${THEMED_ATTRIBUTE}]`;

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

/** Label alignments accepted by the `labelAlignment` setting. */
const ALIGNMENTS = new Set(["start", "center", "end"]);

/** Preferences used before the world settings become readable. */
export const DEFAULT_OPTIONS = Object.freeze({
  bannerHeight: 70,
  labelAlignment: "center",
  hideSource: false,
  removeBanners: true,
  applyMinimalCss: false,
  wrapNames: true,
  autoTheme: true,
});

/** Original values recorded for every element written by this module. */
const SNAPSHOTS = new WeakMap();
const BADGE_CLASS = `${MODULE_ID}-folder-badge`;
const WRAP_ATTRIBUTE = `data-${MODULE_ID}-wrap-names`;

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
 * Record the values of one element before this module overwrites them.
 * @param {Element} element
 * @returns {{styles: Map<string, string>, attributes: Map<string, string | null>}}
 */
function snapshot(element) {
  let record = SNAPSHOTS.get(element);
  if (!record) {
    record = { styles: new Map(), attributes: new Map() };
    SNAPSHOTS.set(element, record);
  }
  return record;
}

/**
 * Mark an element so a later reset can find it again.
 * @param {Element} element
 * @returns {void}
 */
function mark(element) {
  if (!element.hasAttribute?.(THEMED_ATTRIBUTE)) element.setAttribute?.(THEMED_ATTRIBUTE, "");
}

/**
 * Write one inline style property, recording its original value once.
 * @param {HTMLElement} element
 * @param {string} property
 * @param {string} value
 * @returns {void}
 */
function setStyle(element, property, value) {
  const record = snapshot(element);
  if (!record.styles.has(property)) record.styles.set(property, element.style.getPropertyValue(property) ?? "");
  element.style.setProperty(property, value);
  mark(element);
}

/**
 * Write one attribute, recording its original value once.
 * @param {Element} element
 * @param {string} name
 * @param {string} value
 * @returns {void}
 */
function setAttribute(element, name, value) {
  const record = snapshot(element);
  if (!record.attributes.has(name)) record.attributes.set(name, element.getAttribute(name));
  element.setAttribute(name, value);
  mark(element);
}

/**
 * Restore one element to the values it had before this module wrote it.
 * @param {Element} element
 * @returns {void}
 */
function restoreElement(element) {
  const record = SNAPSHOTS.get(element);
  if (record) {
    for (const [property, value] of record.styles) {
      if (value) element.style.setProperty(property, value);
      else element.style.removeProperty(property);
    }
    for (const [name, value] of record.attributes) {
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, value);
    }
    SNAPSHOTS.delete(element);
  }
  element.removeAttribute?.(THEMED_ATTRIBUTE);
}

/**
 * Restore the core appearance of every element written under a root.
 * @param {ParentNode} [root]
 * @returns {void}
 */
export function resetTheming(root = globalThis.document) {
  if (!root) return;
  for (const badge of queryAll(root, `.${BADGE_CLASS}`)) badge.remove();
  const elements = [];
  if (root instanceof Element && root.matches(THEMED_SELECTOR)) elements.push(root);
  elements.push(...queryAll(root, THEMED_SELECTOR));
  for (const element of elements) restoreElement(element);
  for (const directory of findDirectoryRoots(root)) {
    for (const name of [MINIMAL_CLASS, HIDE_SOURCE_CLASS]) directory.classList.remove(name);
  }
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
 * Index the themes by pack reference, keeping the last definition of a pack.
 * @param {ThemeMap} [themes]
 * @returns {Map<string, Theme>}
 */
export function indexThemes(themes = {}) {
  const index = new Map();
  for (const entries of Object.values(themes)) {
    if (!Array.isArray(entries)) continue;
    for (const theme of entries) {
      if (isPackId(theme?.dataPack)) index.set(theme.dataPack, theme);
    }
  }
  return index;
}

/**
 * Apply the color, background and font preferences to one label element.
 * @param {HTMLElement} element
 * @param {Theme} theme
 * @returns {void}
 */
function applyLabelStyle(element, theme) {
  if (theme.colorText) setStyle(element, "color", theme.colorText);
  if (theme.backgroundColorText) setStyle(element, "background", theme.backgroundColorText);
  if (theme.fontFamilyText) setStyle(element, "font-family", theme.fontFamilyText);
}

/**
 * Replace the icon classes of a pack label.
 *
 * An empty `iconText` keeps the icon chosen by the core, which is what the
 * built-in themes expect for the packs that should not be overridden.
 * @param {Element | null} icon
 * @param {Theme} theme
 * @returns {void}
 */
function applyIcon(icon, theme) {
  if (!(icon instanceof Element)) return;
  const classes = theme.iconText?.trim();
  if (!classes) return;
  setAttribute(icon, "class", classes);
}

/**
 * Point a banner element at the theme image.
 *
 * Foundry 13 and 14 render the directory banner as an `<img src>` while older
 * markup exposed a lazy `data-src`, so both containers are supported.
 * @param {Element | null} banner
 * @param {string | undefined} image
 * @returns {void}
 */
function applyBannerImage(banner, image) {
  if (!(banner instanceof HTMLElement) || !image) return;
  if ("src" in banner) setAttribute(banner, "src", image);
  else setAttribute(banner, "data-src", image);
}

/**
 * Align the pack label inside its directory entry.
 *
 * Foundry 13 and 14 position `.compendium-name` over the banner with a centered
 * flex row, so the alignment is a `justify-content` value. Legacy markup aligned
 * the whole entry instead, which stays supported as a fallback.
 * @param {Element} entry
 * @param {string} alignment
 * @returns {void}
 */
function applyLabelAlignment(entry, alignment) {
  const value = ALIGNMENTS.has(alignment) ? alignment : "center";
  const label = entry.querySelector(".compendium-name");
  if (!(label instanceof HTMLElement)) {
    setStyle(entry, "align-items", value);
    return;
  }
  setStyle(label, "justify-content", value);
  const text = label.querySelector("strong");
  if (text instanceof HTMLElement) {
    setStyle(text, "text-align", value === "start" ? "left" : value === "end" ? "right" : "center");
  }
}

/**
 * Resolve the banner of one entry.
 *
 * A folder theme wins over the world setting: `none` removes the background and
 * `core` restores the image shipped with the pack, while a file path shows that
 * image. Without a theme the `removeBanners` setting decides, so a world hides
 * every background by default and each folder can opt back in.
 * @param {Theme | undefined} theme
 * @param {ThemeOptions} options
 * @returns {string} A file path, `BANNER_NONE` or `BANNER_CORE`.
 */
function resolveBanner(theme, options) {
  const value = theme?.bannerImage;
  if (value === BANNER_NONE || value === BANNER_CORE) return value;
  if (value) return value;
  return options.removeBanners ? BANNER_NONE : BANNER_CORE;
}

/**
 * Show, hide or replace the banner image of one entry.
 * @param {Element | null} banner
 * @param {Theme | undefined} theme
 * @param {ThemeOptions} options
 * @returns {void}
 */
function applyBanner(banner, theme, options) {
  if (!(banner instanceof HTMLElement)) return;
  const resolved = resolveBanner(theme, options);
  if (resolved === BANNER_NONE) {
    setStyle(banner, "display", "none");
    return;
  }
  if (resolved !== BANNER_CORE) applyBannerImage(banner, resolved);
}

/**
 * Theme one directory entry.
 * @param {Element} entry
 * @param {Theme | undefined} theme
 * @param {ThemeOptions} options
 * @returns {void}
 */
function themeEntry(entry, theme, options) {
  const banner = entry.querySelector(".compendium-banner");
  if (banner instanceof HTMLElement) {
    applyBanner(banner, theme, options);
  } else if (theme?.bannerImage && theme.bannerImage !== BANNER_NONE && theme.bannerImage !== BANNER_CORE) {
    // Legacy markup without a dedicated banner element: only an explicit image
    // reaches the entry image, so the world setting never hides an unrelated one.
    applyBannerImage(entry.querySelector("img"), theme.bannerImage);
  }
  if (!theme) return;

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
 * Style only the named folders inside the current pack. Nested folders get their own rules.
 * @param {Element} container
 * @param {NonNullable<Theme["packFolders"]>} folders
 * @returns {void}
 */
function applyPackFolders(container, folders) {
  for (const folder of queryAll(container, ".folder[data-folder-id]")) {
    const id = folder.getAttribute("data-folder-id");
    if (!id || !Object.hasOwn(folders, id)) continue;
    const { color, colorText, badge } = folders[id];
    const header = folder.querySelector(":scope > .folder-header");
    const list = folder.querySelector(":scope > .subdirectory");
    if (header instanceof HTMLElement) {
      setStyle(header, "background-color", color);
      if (colorText) {
        setStyle(header, "color", colorText);
        setStyle(header, "text-shadow", "none");
      }
    }
    if (!(list instanceof HTMLElement)) continue;
    setStyle(list, "border-left-color", color);
    if (!badge) continue;
    const title = header?.querySelector(".folder-name")?.textContent?.trim();
    for (const row of queryAll(list, ":scope > .entry[data-entry-id]")) {
      const tag = row.ownerDocument.createElement("span");
      tag.className = BADGE_CLASS;
      tag.textContent = badge;
      tag.title = title || badge;
      if (title) tag.setAttribute("aria-label", title);
      tag.style.backgroundColor = color;
      if (colorText) tag.style.color = colorText;
      row.append(tag);
    }
  }
}

/**
 * Theme the header and internal folders of an opened compendium pack.
 * @param {Element} container
 * @param {Theme | null} theme
 * @param {boolean} [wrapNames] - Allow long names to span multiple lines.
 * @returns {void}
 */
export function applyPackHeader(container, theme, wrapNames = DEFAULT_OPTIONS.wrapNames) {
  if (wrapNames) setAttribute(container, WRAP_ATTRIBUTE, "pack");
  if (!theme) return;
  if (theme.packFolders) applyPackFolders(container, theme.packFolders);
  const banner = container.querySelector(".header-banner");
  const image = theme.bannerImage;
  if (banner instanceof HTMLElement && image && image !== BANNER_NONE && image !== BANNER_CORE) {
    // The core renders the pack banner as an image when the pack declares one,
    // so the theme image replaces it; the background covers packs without one.
    applyBannerImage(banner.querySelector("img"), image);
    setStyle(banner, "background-image", `url('${image}')`);
    setStyle(banner, "background-repeat", "no-repeat");
    setStyle(banner, "background-position", "center");
    setStyle(banner, "background-size", "cover");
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
 * @param {Map<string, Theme>} index
 * @param {ThemeOptions} options
 * @param {Set<Element>} themed - Entries handled here, so the caller skips them.
 * @returns {void}
 */
function themeDirectory(directory, index, options, themed) {
  toggleClass(directory, MINIMAL_CLASS, Boolean(options.applyMinimalCss));
  toggleClass(directory, HIDE_SOURCE_CLASS, Boolean(options.hideSource));

  const alignment = options.applyMinimalCss ? "start" : options.labelAlignment;
  for (const entry of queryAll(directory, "[data-pack]")) {
    if (!(entry instanceof HTMLElement)) continue;
    if (options.wrapNames) setAttribute(entry, WRAP_ATTRIBUTE, "tile");
    if (!options.applyMinimalCss)
      setStyle(entry, options.wrapNames ? "min-height" : "height", `${options.bannerHeight}px`);
    applyLabelAlignment(entry, alignment);
    themed.add(entry);
    // Entries without a theme still go through the banner resolution, because
    // the world setting hides the background of every pack by default.
    themeEntry(entry, index.get(entry.getAttribute("data-pack")), options);
  }
}

/**
 * Apply the layout and theme preferences to every rendered container.
 *
 * The previous application is restored first, so this function is idempotent and
 * a removed theme leaves no inline style behind.
 * @param {ParentNode} [root]
 * @param {{themes?: ThemeMap, options?: ThemeOptions}} [context]
 * @returns {void}
 */
export function applyThemes(root = globalThis.document, { themes = {}, options = DEFAULT_OPTIONS } = {}) {
  if (!root) return;
  resetTheming(root);

  const resolvedOptions = { ...DEFAULT_OPTIONS, ...options };
  const index = indexThemes(themes);
  const themed = new Set();

  for (const directory of findDirectoryRoots(root)) themeDirectory(directory, index, resolvedOptions, themed);

  const containers = [];
  if (root instanceof Element && root.matches("[data-pack]")) containers.push(root);
  containers.push(...queryAll(root, "[data-pack]"));
  for (const container of containers) {
    if (themed.has(container)) continue;
    const theme = index.get(container.getAttribute("data-pack"));
    if (container.querySelector(".header-banner")) applyPackHeader(container, theme ?? null, resolvedOptions.wrapNames);
    else if (theme) themeEntry(container, theme, resolvedOptions);
  }
}
