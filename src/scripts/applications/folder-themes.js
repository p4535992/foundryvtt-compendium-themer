/**
 * Render the window that registers a theme on the compendium folders.
 * @module
 */

/** @import { FolderAssetIndex, FolderTheme, FolderThemeEntry, SettingsApplicationConstructor } from "../types.js" */

import { MODULE_ID, MODULE_PATH, translationKey } from "../constants.js";
import { listFolderAssets, clearAssetCache, isImagePath } from "../features/compendium-theming/asset-library.js";
import {
  listFolderThemes,
  removeFolderTheme,
  setFolderTheme,
  BANNER_CORE,
  BANNER_NONE,
} from "../features/compendium-theming/folder-theme.js";
import { refreshOpenPackWindows, refreshTheming } from "../features/compendium-theming/hooks.js";
import { reportError } from "../logger.js";

/** @type {{ApplicationV2: SettingsApplicationConstructor, HandlebarsApplicationMixin: (base: SettingsApplicationConstructor) => SettingsApplicationConstructor}} */
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Icon shown for a folder without a registered icon. */
const DEFAULT_FOLDER_ICON = "fa-solid fa-folder";

/** Color shown for a folder without a native or registered color. */
const DEFAULT_FOLDER_COLOR = "#7a7974";

/** Background shown by the color picker when the field holds no hex color. */
const DEFAULT_BACKGROUND_COLOR = "#ece9df";

/** Font families offered when Foundry publishes no font definition. */
const FALLBACK_FONTS = Object.freeze([
  "Signika",
  "Modesto Condensed",
  "Roboto",
  "Times New Roman",
  "Arial",
  "Courier New",
]);

/**
 * Read the font families installed in the client.
 * @returns {string[]}
 */
function fontFamilies() {
  const definitions = globalThis.CONFIG?.fontDefinitions ?? globalThis.game?.fonts;
  const names = definitions ? [...(definitions.keys?.() ?? Object.keys(definitions))] : [];
  return (names.length ? names : [...FALLBACK_FONTS]).sort((left, right) => left.localeCompare(right));
}

/**
 * Expand a hex color to the `#rrggbb` form the native color input requires.
 *
 * The label background accepts any CSS background, so a value the input cannot
 * display returns an empty string and leaves the swatch untouched.
 * @param {string} value
 * @returns {string}
 */
function hexColor(value) {
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(value ?? "");
  if (short) return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  return /^#[0-9a-f]{6}$/i.test(value ?? "") ? value : "";
}

/**
 * Read the hex color the picker shows for one background value.
 * @param {string} value
 * @returns {string}
 */
function backgroundColor(value) {
  return hexColor(value) || DEFAULT_BACKGROUND_COLOR;
}

/**
 * Read the file name of an asset path.
 * @param {string} path
 * @returns {string}
 */
function baseName(path) {
  return String(path).split("/").pop() ?? path;
}

/**
 * Build the banner options of one folder.
 *
 * The first three entries are not file paths: `default` follows the world
 * setting, `none` removes the background and `core` restores the image shipped
 * with the pack. The bundled images and the ones placed in the world folder
 * follow, so a folder can pick one exact banner instead.
 * @param {FolderThemeEntry} entry
 * @param {FolderAssetIndex} assets
 * @param {{default: string, none: string, core: string}} labels
 * @returns {{value: string, label: string, selected: boolean}[]}
 */
function bannerOptions(entry, assets, labels) {
  const current = entry.theme.bannerImage ?? "";
  const paths = [...assets.bundled, ...assets.user];
  const options = [
    { value: "", label: labels.default, selected: !current },
    { value: BANNER_NONE, label: labels.none, selected: current === BANNER_NONE },
    { value: BANNER_CORE, label: labels.core, selected: current === BANNER_CORE },
  ];
  for (const path of paths) {
    options.push({ value: path, label: baseName(path), selected: path === current });
  }
  const isSentinel = current === BANNER_NONE || current === BANNER_CORE;
  if (current && !isSentinel && !paths.includes(current))
    options.push({ value: current, label: current, selected: true });
  return options;
}

/**
 * Register the icon, the color and the banner of every compendium folder.
 */
export class FolderThemesApplication extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-folder-themes`,
    classes: [MODULE_ID, "folder-themes"],
    tag: "section",
    position: { width: 700, height: "auto" },
    window: { title: translationKey("FolderThemes.Title"), icon: "fa-solid fa-folder-tree", resizable: true },
    actions: {
      /** Store the values of one folder row. */
      saveFolderTheme: FolderThemesApplication.saveFolderTheme,
      /** Remove the theme of one folder row. */
      clearFolderTheme: FolderThemesApplication.clearFolderTheme,
      /** Browse the folders again. */
      rescanAssets: FolderThemesApplication.rescanAssets,
      /** Choose the icon of one folder row. */
      pickIcon: FolderThemesApplication.pickIcon,
      /** Choose the banner of one folder row among the files of the world. */
      browseBanner: FolderThemesApplication.browseBanner,
    },
  };

  static PARTS = {
    content: { template: `${MODULE_PATH}/templates/folder-themes.hbs` },
  };

  /**
   * Prepare the folders, the banner images and the localized labels.
   * @param {Record<string, unknown>} options
   * @returns {Promise<Record<string, unknown>>}
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const assets = await listFolderAssets();
    /**
     * Localize one folder theme label, falling back outside Foundry.
     * @param {string} key
     * @param {string} fallback
     * @returns {string}
     */
    const localize = (key, fallback) => globalThis.game?.i18n?.localize?.(translationKey(key)) ?? fallback;
    const bannerLabels = {
      default: localize("FolderThemes.DefaultBanner", "Default"),
      none: localize("FolderThemes.NoBanner", "None"),
      core: localize("FolderThemes.CoreBanner", "Core banner"),
    };
    const folders = listFolderThemes().map((entry) => ({
      ...entry,
      icon: entry.theme.iconText || DEFAULT_FOLDER_ICON,
      colorValue: entry.theme.colorText || entry.color || DEFAULT_FOLDER_COLOR,
      backgroundValue: backgroundColor(entry.theme.backgroundColorText),
      overrideColor: Boolean(entry.theme.colorText),
      hasTheme: Object.keys(entry.theme).length > 0,
      banners: bannerOptions(entry, assets, bannerLabels),
    }));
    return {
      ...context,
      folders,
      fonts: fontFamilies(),
      assets: { bundled: assets.bundled.length, user: assets.user.length },
      labels: {
        hint: translationKey("FolderThemes.Hint"),
        empty: translationKey("FolderThemes.Empty"),
        icon: translationKey("FolderThemes.Icon"),
        color: translationKey("FolderThemes.Color"),
        overrideColor: translationKey("FolderThemes.OverrideColor"),
        banner: translationKey("FolderThemes.Banner"),
        bannerHint: translationKey("FolderThemes.BannerHint"),
        background: translationKey("FolderThemes.Background"),
        font: translationKey("FolderThemes.Font"),
        pickIcon: translationKey("FolderThemes.PickIcon"),
        pickColor: translationKey("FolderThemes.PickColor"),
        browse: translationKey("FolderThemes.Browse"),
        save: translationKey("FolderThemes.Save"),
        clear: translationKey("FolderThemes.Clear"),
        rescan: translationKey("FolderThemes.Rescan"),
        assets: translationKey("FolderThemes.Assets"),
        packs: translationKey("FolderThemes.Packs"),
        saved: translationKey("FolderThemes.Saved"),
        cleared: translationKey("FolderThemes.Cleared"),
      },
    };
  }

  /**
   * Read the inputs of one folder row.
   * @param {HTMLElement} target - Element that triggered the action.
   * @returns {{folderId: string, theme: FolderTheme} | null}
   */
  static readRow(target) {
    const row = target?.closest?.("[data-folder-id]");
    const folderId = row?.dataset?.folderId;
    if (!row || !folderId) return null;
    const read = (name) => row.querySelector(`[name="${name}"]`)?.value ?? "";
    const override = Boolean(row.querySelector('[name="overrideColor"]')?.checked);
    return {
      folderId,
      theme: {
        iconText: read("iconText"),
        colorText: override ? read("colorText") : "",
        bannerImage: read("bannerImage"),
        backgroundColorText: read("backgroundColorText"),
        fontFamilyText: read("fontFamilyText"),
      },
    };
  }

  /**
   * Repaint the directory and the opened pack windows.
   * @returns {void}
   */
  static repaint() {
    refreshTheming();
    refreshOpenPackWindows();
  }

  /**
   * Keep the background color picker, its text field and the row icon in step.
   * @param {Record<string, unknown>} context
   * @param {Record<string, unknown>} options
   * @returns {void}
   */
  _onRender(context, options) {
    super._onRender?.(context, options);
    for (const row of this.element?.querySelectorAll("[data-folder-id]") ?? []) {
      const picker = row.querySelector('[name="backgroundColorPicker"]');
      const field = row.querySelector('[name="backgroundColorText"]');
      if (picker && field) {
        picker.addEventListener("input", () => {
          field.value = picker.value;
        });
        field.addEventListener("input", () => {
          const hex = hexColor(field.value);
          if (hex) picker.value = hex;
        });
      }
      const iconField = row.querySelector('[name="iconText"]');
      const preview = row.querySelector(".folder-themes__header i");
      if (iconField && preview) {
        iconField.addEventListener("input", () => {
          preview.className = iconField.value.trim() || DEFAULT_FOLDER_ICON;
        });
      }
    }
  }

  /**
   * Choose the icon of one folder row from the Font Awesome icons of the client.
   * @param {Event} event
   * @param {HTMLElement} target
   * @returns {Promise<void>}
   */
  static async pickIcon(event, target) {
    event.preventDefault();
    const field = target?.closest?.("[data-folder-id]")?.querySelector?.('[name="iconText"]');
    if (!field) return;
    const { pickIcon } = await import("./icon-picker.js");
    const icon = await pickIcon({ current: field.value });
    if (!icon) return;
    field.value = icon;
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }

  /**
   * Choose the banner of one folder row among the files of the world.
   *
   * The picker runs in selection mode: it lists the files of the `data` source
   * and refuses to upload, so the module still writes no file. The chosen path
   * joins the banner list even when it lives outside the scanned folders.
   * @param {Event} event
   * @param {HTMLElement} target
   * @returns {Promise<void>}
   */
  static async browseBanner(event, target) {
    event.preventDefault();
    const select = target?.closest?.("[data-folder-id]")?.querySelector?.('[name="bannerImage"]');
    const FilePicker = globalThis.foundry?.applications?.apps?.FilePicker?.implementation;
    if (!select || typeof FilePicker !== "function") return;
    const picker = new FilePicker({
      type: "image",
      current: isImagePath(select.value) ? select.value : "",
      allowUpload: false,
      callback: (path) => FolderThemesApplication.applyBannerPath(select, path),
    });
    await picker.render({ force: true });
  }

  /**
   * Select one banner path, adding it to the list when it comes from elsewhere.
   * @param {HTMLSelectElement} select
   * @param {string} path
   * @returns {void}
   */
  static applyBannerPath(select, path) {
    if (!select || !path) return;
    if (![...select.options].some((option) => option.value === path)) select.append(new Option(path, path));
    select.value = path;
  }

  /**
   * Store the values of one folder row.
   * @param {Event} event
   * @param {HTMLElement} target
   * @returns {Promise<void>}
   */
  static async saveFolderTheme(event, target) {
    event.preventDefault();
    const row = FolderThemesApplication.readRow(target);
    if (!row) return;
    target.disabled = true;
    try {
      await setFolderTheme(row.folderId, row.theme);
      FolderThemesApplication.repaint();
      ui.notifications?.info(game.i18n.localize(translationKey("FolderThemes.Saved")));
      await this.render({ force: true });
    } catch (error) {
      reportError("Saving the theme of a compendium folder", error);
    } finally {
      target.disabled = false;
    }
  }

  /**
   * Remove the theme of one folder row.
   * @param {Event} event
   * @param {HTMLElement} target
   * @returns {Promise<void>}
   */
  static async clearFolderTheme(event, target) {
    event.preventDefault();
    const folderId = target?.closest?.("[data-folder-id]")?.dataset?.folderId;
    if (!folderId) return;
    target.disabled = true;
    try {
      await removeFolderTheme(folderId);
      FolderThemesApplication.repaint();
      ui.notifications?.info(game.i18n.localize(translationKey("FolderThemes.Cleared")));
      await this.render({ force: true });
    } catch (error) {
      reportError("Removing the theme of a compendium folder", error);
    } finally {
      target.disabled = false;
    }
  }

  /**
   * Browse the banner folders again.
   * @param {Event} event
   * @returns {Promise<void>}
   */
  static async rescanAssets(event) {
    event.preventDefault();
    clearAssetCache();
    await this.render({ force: true });
  }
}

/** Window reused across openings, so the scroll position survives a close. */
let folderThemesApplication;

/**
 * Render the folder theme window, reusing the previous instance.
 * @returns {Promise<FolderThemesApplication>}
 */
export async function openFolderThemes() {
  folderThemesApplication ??= new FolderThemesApplication();
  await folderThemesApplication.render({ force: true });
  return folderThemesApplication;
}
