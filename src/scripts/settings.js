/**
 * Manage client diagnostics and the world theme configuration.
 * @module
 */

import { MODULE_ID, translationKey } from "./constants.js";
import { scheduleRefresh, scheduleThemeReload } from "./features/compendium-theming/hooks.js";
import { THEME_SETTING_KEY } from "./features/compendium-theming/theme-store.js";
import { configureLogging, reportError } from "./logger.js";

/** Module-scoped settings keys. */
export const SETTING_KEYS = Object.freeze({
  debug: "debug",
  configurations: THEME_SETTING_KEY,
  removeBanners: "removeBanners",
  bannerHeight: "bannerHeight",
  hideSource: "hideSource",
  labelAlignment: "labelAlignment",
  applyMinimalCss: "applyMinimalCss",
  wrapNames: "wrapNames",
  autoTheme: "autoTheme",
  autoThemeHue: "autoThemeHue",
  autoThemeSaturation: "autoThemeSaturation",
});

/**
 * Read the issue tracker from the installed module's manifest.
 * @returns {string | null}
 */
export function getIssueTrackerUrl() {
  const url = URL.parse(game.modules.get(MODULE_ID)?.bugs ?? "");
  return url?.protocol === "https:" || url?.protocol === "http:" ? url.href : null;
}

/**
 * Add a read-only link beside this module's registered settings.
 * @param {unknown} _app
 * @param {HTMLElement} element
 * @returns {void}
 */
function addIssueTrackerLink(_app, element) {
  const settings =
    element.querySelector(`[name="${MODULE_ID}.${SETTING_KEYS.debug}"]`)?.closest(".form-group")?.parentElement ??
    element.querySelector(`.tab[data-tab="${MODULE_ID}"]`);
  if (!settings || settings.querySelector(`[id="${MODULE_ID}-issue-tracker"]`)) return;

  const href = getIssueTrackerUrl();
  if (!href) return;

  const link = document.createElement("a");
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = game.i18n.localize(translationKey("Settings.ReportIssue"));

  const row = document.createElement("div");
  row.id = `${MODULE_ID}-issue-tracker`;
  row.className = "form-group";
  row.append(link);
  settings.append(row);
}

/**
 * Delete every stored world setting owned by this module.
 * @returns {Promise<number>}
 */
async function resetWorldSettings() {
  const storage = game.settings.storage?.get("world");
  const owned = [...(storage ?? [])].filter((setting) => String(setting.key).startsWith(`${MODULE_ID}.`));
  for (const setting of owned) await setting.delete();
  scheduleRefresh();
  return owned.length;
}

/**
 * Ask for confirmation and reset the stored world settings.
 * @param {typeof foundry.applications.api.DialogV2} DialogV2
 * @returns {Promise<void>}
 */
async function confirmReset(DialogV2) {
  const confirmed = await DialogV2.confirm({
    window: { title: game.i18n.localize(translationKey("Dialogs.ResetSettings.Title")) },
    content: `<p>${game.i18n.localize(translationKey("Dialogs.ResetSettings.Content"))}</p>`,
    modal: true,
    rejectClose: false,
    yes: { label: game.i18n.localize(translationKey("Dialogs.ResetSettings.Confirm")), icon: "fa-solid fa-check" },
    no: { label: game.i18n.localize(translationKey("Dialogs.ResetSettings.Cancel")), icon: "fa-solid fa-times" },
  });
  if (!confirmed) return;
  try {
    await resetWorldSettings();
    ui.notifications?.info(game.i18n.localize(translationKey("Dialogs.ResetSettings.Done")));
  } catch (error) {
    reportError("Resetting the module settings", error);
  }
}

/**
 * Create the settings menu launcher for the running Foundry build.
 *
 * The menu type must be an `ApplicationV2` subclass, so the base class is
 * resolved when the settings are registered instead of at module load. The
 * launcher opens a confirmation dialog instead of rendering its own window.
 * @returns {new () => {render: () => unknown}}
 */
function createResetSettingsMenu() {
  const { ApplicationV2, DialogV2 } = foundry.applications.api;
  return class ResetSettingsMenu extends ApplicationV2 {
    static DEFAULT_OPTIONS = { id: `${MODULE_ID}-reset-settings` };

    /**
     * Open the confirmation dialog instead of rendering a window.
     * @returns {this}
     */
    render() {
      void confirmReset(DialogV2);
      return this;
    }
  };
}

/**
 * Build the menu entry that opens the settings window.
 *
 * The window lives in its own chunk, so the launcher imports it on demand
 * instead of pulling the applications into the settings module.
 * @returns {new () => {render: () => unknown}}
 */
function createSettingsWindowMenu() {
  const { ApplicationV2 } = foundry.applications.api;
  return class SettingsWindowMenu extends ApplicationV2 {
    static DEFAULT_OPTIONS = { id: `${MODULE_ID}-settings-launcher` };

    /**
     * Render the settings window instead of the launcher.
     * @returns {this}
     */
    render() {
      void import("./applications/module-settings.js").then(({ ModuleSettingsApplication }) => {
        const application = new ModuleSettingsApplication();
        return application.render({ force: true });
      });
      return this;
    }
  };
}

/**
 * Register the module settings, the settings window menu, the reset menu and the issue tracker link.
 * @returns {void}
 */
export function registerSettings() {
  game.settings.registerMenu(MODULE_ID, "settingsWindow", {
    name: translationKey("Menus.Settings.Name"),
    label: translationKey("Menus.Settings.Label"),
    hint: translationKey("Menus.Settings.Hint"),
    icon: "fa-solid fa-palette",
    type: createSettingsWindowMenu(),
    restricted: true,
  });

  game.settings.registerMenu(MODULE_ID, "resetAllSettings", {
    name: translationKey("Menus.Reset.Name"),
    label: translationKey("Menus.Reset.Label"),
    hint: translationKey("Menus.Reset.Hint"),
    icon: "fa-solid fa-coins",
    type: createResetSettingsMenu(),
    restricted: true,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.configurations, {
    name: translationKey("Settings.Configurations.Name"),
    hint: translationKey("Settings.Configurations.Hint"),
    scope: "world",
    config: false,
    type: Object,
    default: {},
    onChange: scheduleThemeReload,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.removeBanners, {
    name: translationKey("Settings.RemoveBanners.Name"),
    hint: translationKey("Settings.RemoveBanners.Hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.bannerHeight, {
    name: translationKey("Settings.BannerHeight.Name"),
    hint: translationKey("Settings.BannerHeight.Hint"),
    scope: "world",
    config: true,
    type: Number,
    range: { min: 24, max: 100, step: 5 },
    default: 70,
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.hideSource, {
    name: translationKey("Settings.HideSource.Name"),
    hint: translationKey("Settings.HideSource.Hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.labelAlignment, {
    name: translationKey("Settings.LabelAlignment.Name"),
    hint: translationKey("Settings.LabelAlignment.Hint"),
    scope: "world",
    config: true,
    type: String,
    choices: {
      start: translationKey("Settings.LabelAlignment.Choices.Start"),
      center: translationKey("Settings.LabelAlignment.Choices.Center"),
      end: translationKey("Settings.LabelAlignment.Choices.End"),
    },
    default: "center",
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.applyMinimalCss, {
    name: translationKey("Settings.ApplyMinimalCss.Name"),
    hint: translationKey("Settings.ApplyMinimalCss.Hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: false,
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.wrapNames, {
    name: translationKey("Settings.WrapNames.Name"),
    hint: translationKey("Settings.WrapNames.Hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    restricted: true,
    onChange: scheduleRefresh,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.autoTheme, {
    name: translationKey("Settings.AutoTheme.Name"),
    hint: translationKey("Settings.AutoTheme.Hint"),
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
    restricted: true,
    onChange: scheduleThemeReload,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.autoThemeHue, {
    name: translationKey("Settings.AutoThemeHue.Name"),
    hint: translationKey("Settings.AutoThemeHue.Hint"),
    scope: "world",
    config: true,
    type: Number,
    range: { min: -1, max: 360, step: 1 },
    default: -1,
    restricted: true,
    onChange: scheduleThemeReload,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.autoThemeSaturation, {
    name: translationKey("Settings.AutoThemeSaturation.Name"),
    hint: translationKey("Settings.AutoThemeSaturation.Hint"),
    scope: "world",
    config: true,
    type: Number,
    range: { min: 0, max: 100, step: 5 },
    default: 60,
    restricted: true,
    onChange: scheduleThemeReload,
  });

  game.settings.register(MODULE_ID, SETTING_KEYS.debug, {
    name: translationKey("Settings.Debug.Name"),
    hint: translationKey("Settings.Debug.Hint"),
    scope: "client",
    config: true,
    type: Boolean,
    default: false,
    /**
     * Update the client logger after a settings change.
     * @param {boolean} debug
     * @returns {void}
     */
    onChange: (debug) => configureLogging({ debug }),
  });

  Hooks.on("renderSettingsConfig", addIssueTrackerLink);
}

/**
 * Apply the saved logging preference during setup.
 * @returns {void}
 */
export function initializeSettings() {
  // Stored settings become readable during setup, after registration in init.
  configureLogging({ debug: game.settings.get(MODULE_ID, SETTING_KEYS.debug) });
}

/**
 * Read this client's debug setting.
 * @returns {boolean}
 */
export function getDebugEnabled() {
  return game.settings.get(MODULE_ID, SETTING_KEYS.debug);
}

/**
 * Read whether the world hides the compendium backgrounds by default.
 * @returns {boolean}
 */
export function getBannersHidden() {
  return game.settings.get(MODULE_ID, SETTING_KEYS.removeBanners);
}

/**
 * Hide or restore the compendium backgrounds of the whole world.
 * @param {boolean} hidden
 * @returns {Promise<boolean>}
 */
export async function setBannersHidden(hidden) {
  if (typeof hidden !== "boolean") throw new TypeError("The banner setting must be a boolean.");
  return game.settings.set(MODULE_ID, SETTING_KEYS.removeBanners, hidden);
}

/**
 * Persist the client's debug preference.
 * @param {boolean} enabled
 * @returns {Promise<boolean>}
 */
export async function setDebugEnabled(enabled) {
  if (typeof enabled !== "boolean") throw new TypeError("The debug setting must be a boolean.");
  return game.settings.set(MODULE_ID, SETTING_KEYS.debug, enabled);
}
