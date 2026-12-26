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
 * Theme for a folder inside one pack, indexed by its Foundry document ID.
 * @typedef {object} PackFolderTheme
 * @property {string} color - Hex background for the folder header, border and badge.
 * @property {string} [colorText] - Hex foreground for the header and badge.
 * @property {string} [badge] - Short plain text shown next to each direct entry.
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
 * @property {Record<string, PackFolderTheme>} [packFolders] - Styles keyed by folder ID within this pack.
 */

/**
 * Themes grouped by the module id that owns them.
 * @typedef {Record<string, Theme[]>} ThemeMap
 */

/**
 * Theme registered on a compendium folder.
 *
 * Every field is optional: a folder may set only the icon and keep the color of
 * the folder or of the package for the other fields.
 * @typedef {object} FolderTheme
 * @property {string} [colorText] - CSS color used as the palette base of the packs inside the folder.
 * @property {string} [iconText] - Font Awesome classes applied to the packs inside the folder.
 * @property {string} [bannerImage] - Image path used as the banner of the packs inside the folder.
 * @property {string} [backgroundColorText] - CSS background applied behind the labels inside the folder.
 * @property {string} [fontFamilyText] - CSS font family applied to the labels inside the folder.
 */

/**
 * One compendium folder rendered by the folder theme window.
 * @typedef {object} FolderThemeEntry
 * @property {string} id - Folder id.
 * @property {string} name - Folder name.
 * @property {number} depth - Nesting depth, starting at 1.
 * @property {string} color - Native folder color as `#rrggbb`, or an empty string.
 * @property {FolderTheme} theme - Theme registered on the folder.
 * @property {number} packs - Number of packs stored directly in the folder.
 */

/**
 * Banner images available to the folder themes.
 * @typedef {object} FolderAssetIndex
 * @property {string[]} bundled - Images shipped with the module.
 * @property {string[]} user - Images placed in the world folder.
 */

/**
 * Client preferences that control how the directory is themed.
 * @typedef {object} ThemeOptions
 * @property {number} bannerHeight - Rendered height of each directory entry in pixels.
 * @property {string} labelAlignment - Flex alignment applied to each entry.
 * @property {boolean} hideSource - Whether the pack source footer is hidden.
 * @property {boolean} removeBanners - Whether pack banner images are hidden.
 * @property {boolean} applyMinimalCss - Whether the compact directory layout is enabled.
 * @property {boolean} wrapNames - Whether long pack titles and entry names can span multiple lines.
 * @property {boolean} autoTheme - Whether packs without an explicit theme derive one from their id (default true).
 * @property {number} autoThemeHue - Hue forced on every derived color, or -1 to follow the package and the compendium folder (default -1).
 * @property {number} autoThemeSaturation - Saturation of the derived colors as a percentage (default 60).
 */

/**
 * One module entry rendered by the settings window.
 * @typedef {{moduleId: string, packs: number}} ThemeSummary
 */

export {};
