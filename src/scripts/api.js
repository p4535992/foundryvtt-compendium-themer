/**
 * Expose the client API and track its initialization.
 * @module
 */

/** @import { LifecycleStatus, ModuleStatus, SettingsView, Theme, ThemeMap } from "./types.js" */

import { getModuleVersion, MODULE_ID, MODULE_TITLE } from "./constants.js";
import {
  getFolderTheme as readFolderTheme,
  listFolderThemes as readFolderThemes,
  removeFolderTheme as deleteFolderTheme,
  setFolderTheme as storeFolderTheme,
} from "./features/compendium-theming/folder-theme.js";
import { refreshOpenPackWindows, refreshTheming, resolveTheme } from "./features/compendium-theming/hooks.js";
import {
  addModuleTheme,
  getThemes as readThemes,
  removeModuleTheme,
} from "./features/compendium-theming/theme-store.js";

/**
 * Expose module readiness, configuration and the compendium themes.
 */
export class ModuleApi {
  #status = "initializing";
  #error = null;
  #whenReady;
  #resolveReady;
  #rejectReady;
  #opening = null;
  #openApplication;

  /**
   * Create the lifecycle controller and its readiness promise.
   * @param {{openApplication?: () => Promise<SettingsView>}} [options]
   */
  constructor({ openApplication = openModuleSettings } = {}) {
    this.#openApplication = openApplication;
    this.#whenReady = new Promise((resolve, reject) => {
      this.#resolveReady = resolve;
      this.#rejectReady = reject;
    });
    // Startup reports failures even when no external consumer is waiting yet.
    void this.#whenReady.catch(() => {});
  }

  /**
   * Foundry package identifier.
   * @returns {string}
   */
  get id() {
    return MODULE_ID;
  }

  /**
   * Display title of the installed module.
   * @returns {string}
   */
  get title() {
    return MODULE_TITLE;
  }

  /**
   * Installed manifest version.
   * @returns {string}
   */
  get version() {
    return getModuleVersion();
  }

  /**
   * Whether initialization completed successfully.
   * @returns {boolean}
   */
  get ready() {
    return this.#status === "ready";
  }

  /**
   * Current lifecycle state.
   * @returns {LifecycleStatus}
   */
  get status() {
    return this.#status;
  }

  /**
   * Startup error recorded when initialization failed.
   * @returns {Error | null}
   */
  get error() {
    return this.#error;
  }

  /**
   * Wait for this API instance, or reject with its startup error.
   * @returns {Promise<this>}
   */
  get whenReady() {
    return this.#whenReady;
  }

  /**
   * Read serializable diagnostics for this client.
   * @returns {ModuleStatus}
   */
  getStatus() {
    return {
      id: this.id,
      title: this.title,
      version: this.version,
      ready: this.ready,
      status: this.status,
    };
  }

  /**
   * Render the client settings window, sharing any pending render.
   * @returns {Promise<SettingsView>}
   */
  async open() {
    await this.#whenReady;
    this.#opening ??= Promise.resolve().then(this.#openApplication);
    const operation = this.#opening;
    try {
      return await operation;
    } finally {
      if (this.#opening === operation) this.#opening = null;
    }
  }

  /**
   * Render the client settings window, sharing any pending render.
   * @returns {Promise<SettingsView>}
   */
  openSettings() {
    return this.open();
  }

  /**
   * Render the window that registers a theme on the compendium folders.
   * @returns {Promise<import("./types.js").SettingsView>}
   */
  async openFolderThemes() {
    await this.#whenReady;
    const { openFolderThemes: open } = await import("./applications/folder-themes.js");
    return open();
  }

  /**
   * Read the compendium themes registered for this world.
   * @returns {ThemeMap}
   */
  getThemes() {
    return readThemes();
  }

  /**
   * Resolve the theme applied to one pack.
   *
   * A registered theme always wins; when no module registered the pack, the
   * name-derived automatic theme is returned while the `autoTheme` setting is
   * enabled.
   * @param {string} packId - Pack reference such as `dnd5e.items`.
   * @returns {Theme | null}
   */
  getTheme(packId) {
    return resolveTheme(packId);
  }

  /**
   * Resolve a folder style within a single pack, independently of world folders.
   * @param {string} packId - Fully qualified pack reference.
   * @param {string} folderId - ID of the Folder document inside the pack.
   * @returns {import("./types.js").PackFolderTheme | null}
   */
  getPackFolderTheme(packId, folderId) {
    const folders = this.getTheme(packId)?.packFolders;
    return folders && Object.hasOwn(folders, folderId) ? folders[folderId] : null;
  }

  /**
   * Add or replace the compendium themes owned by another module.
   * @param {string} moduleId - Key used to group the themes.
   * @param {Theme | Theme[]} options - Theme definitions to store.
   * @returns {Promise<ThemeMap>}
   */
  async addModule(moduleId, options) {
    const themes = await addModuleTheme(moduleId, options);
    this.#applyThemes(themes);
    return themes;
  }

  /**
   * Remove the compendium themes owned by another module.
   * @param {string} moduleId - Key used to group the themes.
   * @returns {Promise<ThemeMap>}
   */
  async removeModule(moduleId) {
    const themes = await removeModuleTheme(moduleId);
    this.#applyThemes(themes);
    return themes;
  }

  /**
   * List the compendium folders of this world with the theme they carry.
   * @returns {import("./types.js").FolderThemeEntry[]}
   */
  getFolderThemes() {
    return readFolderThemes();
  }

  /**
   * Read the theme registered on one compendium folder.
   * @param {string} folderId - Folder id.
   * @returns {import("./types.js").FolderTheme | null}
   */
  getFolderTheme(folderId) {
    return readFolderTheme(folderId);
  }

  /**
   * Register the theme of one compendium folder.
   *
   * The theme is stored on the folder document, so it is visible to every
   * client and survives a world export. A blank field is removed, letting the
   * folder fall back to its color or to the package palette.
   * @param {string} folderId - Folder id.
   * @param {import("./types.js").FolderTheme} theme - Fields to store.
   * @returns {Promise<import("./types.js").FolderTheme | null>}
   */
  async setFolderTheme(folderId, theme) {
    const stored = await storeFolderTheme(folderId, theme);
    this.#applyFolderThemes(stored);
    return stored;
  }

  /**
   * Remove the theme registered on one compendium folder.
   * @param {string} folderId - Folder id.
   * @returns {Promise<void>}
   */
  async removeFolderTheme(folderId) {
    await deleteFolderTheme(folderId);
    this.#applyFolderThemes(null);
  }

  /**
   * Re-apply the stored themes to the rendered interface.
   * @returns {void}
   */
  refresh() {
    refreshTheming();
    refreshOpenPackWindows();
  }

  /**
   * Repaint the interface and announce the new folder theme.
   * @internal
   * @param {import("./types.js").FolderTheme | null} theme
   * @returns {void}
   */
  #applyFolderThemes(theme) {
    this.refresh();
    globalThis.Hooks?.callAll?.(`${MODULE_ID}.folderThemesChanged`, theme);
  }

  /**
   * Repaint the interface and announce the new theme set.
   * @internal
   * @param {ThemeMap} themes
   * @returns {void}
   */
  #applyThemes(themes) {
    this.refresh();
    globalThis.Hooks?.callAll?.(`${MODULE_ID}.themesChanged`, themes);
  }

  /**
   * Resolve the readiness promise after initialization completes.
   * @internal
   * @returns {void}
   */
  _markReady() {
    if (this.#status !== "initializing") return;
    this.#status = "ready";
    this.#resolveReady(this);
  }

  /**
   * Reject readiness and retain the startup failure.
   * @internal
   * @param {unknown} error
   * @returns {void}
   */
  _failInitialization(error) {
    if (this.#status !== "initializing") return;
    this.#error = error instanceof Error ? error : new Error(String(error));
    this.#status = "failed";
    this.#rejectReady(this.#error);
  }
}

let settingsApplication;

/**
 * Create or reuse the module settings application.
 * @returns {Promise<SettingsView>}
 */
async function openModuleSettings() {
  if (!settingsApplication) {
    const { ModuleSettingsApplication } = await import("./applications/module-settings.js");
    settingsApplication = new ModuleSettingsApplication();
  }
  await settingsApplication.render({ force: true });
  return settingsApplication;
}

/** Shared API registered on the installed Foundry module. */
export const moduleApi = new ModuleApi();
/**
 * Complete the shared API's startup.
 * @returns {void}
 */
export const markModuleReady = () => moduleApi._markReady();
/**
 * Record a failure in the shared API.
 * @param {unknown} error
 * @returns {void}
 */
export const failModuleInitialization = (error) => moduleApi._failInitialization(error);
