/**
 * Render the client diagnostics window.
 * @module
 */

/** @import { SettingsContext, SettingsApplicationConstructor } from "../types.js" */

import { getModuleVersion, MODULE_ID, MODULE_PATH, MODULE_TITLE, translationKey } from "../constants.js";
import { countThemedPacks, summarizeThemes } from "../features/compendium-theming/theme-store.js";
import { reportError } from "../logger.js";
import {
  getBannersHidden,
  getDebugEnabled,
  getIssueTrackerUrl,
  setBannersHidden,
  setDebugEnabled,
} from "../settings.js";
import { openFolderThemes as openFolderThemesWindow } from "./folder-themes.js";

/** @type {{ApplicationV2: SettingsApplicationConstructor, HandlebarsApplicationMixin: (base: SettingsApplicationConstructor) => SettingsApplicationConstructor}} */
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Render and update the per-client debug setting.
 */
export class ModuleSettingsApplication extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-settings`,
    classes: [MODULE_ID],
    tag: "section",
    position: { width: 460, height: "auto" },
    window: { title: MODULE_TITLE, icon: "fa-solid fa-gears", resizable: false },
    actions: {
      /** Handle the debug toggle button in the rendered form. */
      toggleDebug: ModuleSettingsApplication.toggleDebug,
      /** Hide or restore the compendium backgrounds of the world. */
      toggleBanners: ModuleSettingsApplication.toggleBanners,
      /** Open the window that registers a theme on the compendium folders. */
      openFolderThemes: ModuleSettingsApplication.openFolderThemes,
    },
  };

  static PARTS = {
    content: { template: `${MODULE_PATH}/templates/module-settings.hbs` },
  };

  /**
   * Prepare the version, labels and debug state for the settings template.
   * @param {Record<string, unknown>} options
   * @returns {Promise<SettingsContext>}
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const enabled = getDebugEnabled();
    const hideBanners = getBannersHidden();
    return {
      ...context,
      moduleTitle: MODULE_TITLE,
      version: getModuleVersion(),
      icon: `${MODULE_PATH}/assets/module-icon.svg`,
      enabled,
      hideBanners,
      issueTrackerUrl: getIssueTrackerUrl(),
      themes: summarizeThemes(),
      themeCount: countThemedPacks(),
      labels: {
        title: translationKey("Application.Title"),
        description: translationKey("Application.Description"),
        setting: translationKey("Application.DebugLabel"),
        status: translationKey(enabled ? "Application.Enabled" : "Application.Disabled"),
        toggle: translationKey(enabled ? "Application.DisableDebug" : "Application.EnableDebug"),
        banners: translationKey("Application.BannersLabel"),
        bannersToggle: translationKey(hideBanners ? "Application.ShowBanners" : "Application.HideBanners"),
        reportIssue: translationKey("Settings.ReportIssue"),
        note: translationKey("Application.Note"),
        themes: translationKey("Application.ThemesLabel"),
        themesEmpty: translationKey("Application.ThemesEmpty"),
        themesCount: translationKey("Application.ThemesCount"),
        folders: translationKey("FolderThemes.Open"),
      },
    };
  }

  /**
   * Toggle debug logging and refresh the settings window.
   * @param {Event} event
   * @param {HTMLButtonElement} target
   * @returns {Promise<void>}
   */
  static async toggleDebug(event, target) {
    event.preventDefault();
    target.disabled = true;
    try {
      await setDebugEnabled(!getDebugEnabled());
      await this.render({ force: false });
    } catch (error) {
      reportError("Updating debug logging", error);
    } finally {
      target.disabled = false;
    }
  }

  /**
   * Hide or restore the compendium backgrounds and refresh the settings window.
   * @param {Event} event
   * @param {HTMLButtonElement} target
   * @returns {Promise<void>}
   */
  static async toggleBanners(event, target) {
    event.preventDefault();
    target.disabled = true;
    try {
      await setBannersHidden(!getBannersHidden());
      await this.render({ force: false });
    } catch (error) {
      reportError("Updating the compendium background setting", error);
    } finally {
      target.disabled = false;
    }
  }

  /**
   * Open the window that registers a theme on the compendium folders.
   * @param {Event} event
   * @returns {Promise<void>}
   */
  static async openFolderThemes(event) {
    event.preventDefault();
    try {
      await openFolderThemesWindow();
    } catch (error) {
      reportError("Opening the folder theme window", error);
    }
  }
}
