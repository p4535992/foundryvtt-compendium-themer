/**
 * Types shared by the module API, the settings application and the compendium theming.
 * @module
 */

/**
 * Status of the module lifecycle.
 * @typedef {"initializing" | "ready" | "failed"} LifecycleStatus
 */

/**
 * Diagnostics reported by the module API.
 * @typedef {{id: string, title: string, version: string, ready: boolean, status: LifecycleStatus}} ModuleStatus
 */

/**
 * Values accepted at a JSON boundary.
 * @typedef {null | boolean | number | string | JsonValue[] | {[key: string]: JsonValue}} JsonValue
 */

/**
 * Public operations of the rendered settings window.
 * @typedef {object} SettingsView
 * @property {string} id - Application identifier.
 * @property {boolean} rendered - Whether the window is open.
 * @property {(options?: {force?: boolean}) => Promise<unknown>} render - Render or refresh the application.
 * @property {() => Promise<unknown>} close - Close the application.
 */

/**
 * Data consumed by the settings template.
 * @typedef {{moduleTitle: string, version: string, icon: string, enabled: boolean, issueTrackerUrl: string | null, labels: Record<string, string>}} SettingsContext
 */

/**
 * Settings application constructor returned by the Foundry Handlebars mixin.
 * @typedef {new (options?: Record<string, unknown>) => SettingsView} SettingsApplicationConstructor
 */

/**
 * One compendium pack theme applied by this module.
 * @typedef {object} Theme
 * @property {string} dataPack - Pack reference such as `mmm.mmmm`.
 * @property {string} [colorText] - CSS color applied to the pack label.
 * @property {string} [iconText] - Font Awesome classes applied to the pack icon.
 * @property {string} [bannerImage] - Image path used as the pack banner.
 * @property {string} [backgroundColorText] - CSS background applied behind the label.
 * @property {string} [fontFamilyText] - CSS font family applied to the label.
 */

/**
 * Themes grouped by the module id that owns them.
 * @typedef {Record<string, Theme[]>} ThemeMap
 */

/**
 * Client preferences that control how the directory is themed.
 * @typedef {object} ThemeOptions
 * @property {number} bannerHeight - Rendered height of each directory entry in pixels.
 * @property {string} labelAlignment - Flex alignment applied to each entry.
 * @property {boolean} hideSource - Whether the pack source footer is hidden.
 * @property {boolean} removeBanners - Whether pack banner images are hidden.
 * @property {boolean} applyMinimalCss - Whether the compact directory layout is enabled.
 * @property {boolean} autoTheme - Whether packs without an explicit theme derive one from their id (default true).
 * @property {number} autoThemeHue - Hue forced on every derived color, or -1 to follow the package and the compendium folder (default -1).
 * @property {number} autoThemeSaturation - Saturation of the derived colors as a percentage (default 60).
 */

/**
 * One module entry rendered by the settings window.
 * @typedef {{moduleId: string, packs: number}} ThemeSummary
 */

export {};
