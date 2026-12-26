# Changelog

All notable changes to this module are documented in this file. Group entries under `Unreleased` and move them into a dated heading, such as `## [14.0.1] - YYYY-MM-DD`, when a release is prepared.

## [Unreleased]

## [14.0.2] - 2026-12-26

### Added

- Wrap long pack titles and entry names by default in the directory and in open compendiums. A GM can turn off **Wrap long names** for the world.
- Give folders inside a compendium their own colors and optional entry badges through `Theme.packFolders`. Modules can read a folder style with `getPackFolderTheme(packId, folderId)`.

### Fixed

- Keep themes and badges visible in open compendiums when a display setting changes.

## [14.0.1] - 2026-12-19

### Fixed

- Package only runtime files from `src/` and compiled packs. Keep the wiki, tests and repository documents out of the module ZIP.

## [14.0.0] - 2026-12-10

### Added

- Support for Foundry Virtual Tabletop 14 through `ApplicationV2` render hooks (`renderCompendiumDirectory` and `renderCompendium`) instead of the removed `renderSidebarTab` hook.
- A public `refresh()` method that re-applies the stored themes to the rendered interface.
- A public `getTheme(packId)` method that resolves the theme applied to one pack, including the automatic theme derived from its name.
- A `compendium-themer.themesChanged` hook, announced when `addModule` or `removeModule` changes the stored theme set.
- The settings window now lists the registered themes and the number of themed packs.
- The manifest declares `flags.hotReload` for `styles`, `templates` and `lang`, so a Foundry development server reloads those assets.
- An `autoTheme` world setting, enabled by default, that derives the label color from the pack id: every pack of a package shares one hue and each pack keeps its own slightly different shade, while the icon comes from the pack id segment, the pack name or the document type. A registered theme always wins, and disabling it restores the core directory on every client.
- An `autoThemeHue` world setting (`-1` by default) and an `autoThemeSaturation` world setting (`60` by default) that tune the derived palette: `-1` spreads the installed packages over the color wheel, any other value forces that hue on every pack.
- Per-folder themes: an icon, a color, a banner, a label background and a font family registered on a compendium folder and applied to every pack inside it, subfolders included. The theme is stored on the `Folder` document under the `compendium-themer.theme` flag, so it travels with the world; a blank field keeps the folder color or the automatic palette, and a theme registered for one exact pack still wins.
- A folder theme window, opened from the settings window or with `openFolderThemes()`, that lists the compendium folders and the banner images available to them: the three neutral banners shipped in `assets/folders` and the ones placed in `worlds/<world>/compendium-themer/folders`, which the window rescans on request. The window uploads no file: a custom banner is chosen with the file picker, added to that folder, or set with `setFolderTheme()`, and each folder takes two lines: its name with the save and clear buttons, then the five fields under a single legend.
- The public `getFolderThemes()`, `getFolderTheme(folderId)`, `setFolderTheme(folderId, theme)` and `removeFolderTheme(folderId)` methods, plus a `compendium-themer.folderThemesChanged` hook.
- A `Hide Compendium Backgrounds` world setting, enabled by default, that hides the banner image of every compendium pack while keeping the label, the icon and the source footer, plus a `Show backgrounds` / `Hide backgrounds` toggle in the settings window.
- Three banner values that a compendium folder theme can store instead of an image path: `Default (world setting)` follows the world setting, `No banner` removes the background and `Core banner` restores the image shipped with the pack, so a single folder can override the world default.
- An Italian translation of the settings, the settings window and the reset dialog.
- An icon picker in the folder theme window: it searches the Font Awesome icons the client already loaded, so it needs no network call, no extra dependency and no stylesheet of its own, and it writes the chosen classes into the `iconText` field. The tiles follow the style select (`solid`, `regular`, `brands`), the stored icon is highlighted, and the row icon follows the field while it is edited.
- A color swatch beside the label background field, and the font families installed in the client as suggestions for the font family field.
- A folder button beside the banner list of every folder row: it opens the Foundry file picker in selection mode (`allowUpload: false`), so any image the client can already serve is chosen without copying it into the world folder, and the chosen path joins the list.

### Changed

- The manifest now requires Foundry 14 (`minimum`, `verified` and `maximum` are `"14"`), so the module no longer loads on Foundry 13.
- The project now uses the [Foundry VTT Module Template](https://github.com/p4535992/foundryvtt-module-template) toolchain: Vite 8, ESLint flat config, Prettier, TypeScript declaration checks, TypeDoc, Node's test runner and the template release workflows.
- The module id, title and version are authored only in `src/module.json`, `package.json` and `src/scripts/constants.js`; paths, translation keys and style scoping derive from them.
- Translations moved from `src/languages/*.json` to `src/lang/*.json` with a shared translation root.
- Styles moved from `src/styles/compendium-themer.css` to `src/styles/module.scss`, built into `styles/module.css`.
- The banner height, label alignment, source visibility, background visibility and compact layout settings are restricted to the GM, like the other world settings.
- The compendium backgrounds are hidden by default: the `removeBanners` setting now starts enabled, so a fresh world reads as a list and each compendium folder can bring the original banner back with `Core banner` or show its own image.
- The hidden backgrounds are applied per directory entry with the recorded inline style, instead of a marker class on the directory root, so one entry can keep its banner while the others hide it.
- `addModule` and `removeModule` validate their input and return the stored theme map.
- The reset settings menu opens a `DialogV2` confirmation instead of a `FormApplication` dialog.
- The README is now a concise feature overview with Foundry 14 screenshots of the `dnd5e` directory, instead of the template source and distribution guides.
- A theme is now applied to a directory that is already rendered: the module records every value it writes and restores it before the next application, so a theme change no longer re-renders the directory and keeps the scroll position, the focused element and the expanded folders.
- The theme application resolves the packs once per render instead of running one DOM query per registered theme, and the pack reference validation lives in a single `pack-id` module.
- The automatic name rules match whole words, so a pack that merely contains a stem ("Feather Tokens", "Spelljammer Items") is no longer mistaken for a feature or a spell pack. The Italian stems now cover `specie`, `retaggio`, `archetipi`, `talenti`, `libr*`, `brani` and `denaro`.
- The automatic color now comes from the pack id instead of the pack name, so the packs listed under one package read as shades of one color instead of unrelated colors, and the `dnd5e`, `pf2e` and `black-flag` systems no longer share one color per category.
- The automatic palette no longer hardcodes a color per game system: the installed packages are spread over 24 hue buckets with deterministic collision probing, so two systems never share a hue, and a colored compendium folder now drives the hue of the packs it contains.
- A themed label background no longer lowers the opacity of the label, so the pack name keeps its contrast over a dark banner.
- The folder theme window keeps every field editable by hand: the pickers write into the text fields, so a class, a CSS color or a font stack outside the offered lists still works.
- The label background swatch follows a hex color typed in the field, `#rgb` included, and leaves the swatch untouched for any other CSS background.

### Removed

- The `utils/` scripts, `vite.config.mjs`, the legacy ESLint configuration and the Husky hooks, replaced by `build/` and `.githooks/`.
- The unused Svelte, TyphonJS, Font Awesome, moment, rollup and less dependencies.
- The whole socket layer inherited from the template: `ModuleSocket`, the socketlib-style `SocketlibProxy` adapter, the `getStatus` remote action, the `api.socket` accessor, the `socket` flag in the manifest and the socketlib migration guide. A theme change is a world setting that Foundry already delivers to every client, so the module needs no socket channel and no remote action.

### Fixed

- Theme selectors are built only from validated `data-pack` values, so a malformed pack reference can no longer break the directory rendering.
- The directory banner now replaces the image `src` rendered by Foundry 14 instead of the legacy lazy `data-src`, so a theme banner is actually visible.
- The opened pack window is themed from its rendered collection, because Foundry 14 does not expose the pack reference as a `data-pack` attribute on the window element.
- Label alignment now sets the `justify-content` of the pack label, which is the element Foundry 14 positions over the banner; the previous `align-items` value had no effect on that markup.
- An empty `iconText` keeps the icon chosen by the core instead of removing it.
- Adding or removing a theme repaints the compendium directory on every client, including the player sessions that receive the world setting, and a removed theme leaves no inline style behind.
- A theme change now also repaints the pack windows that are already open, which the directory pass cannot reach.
- The documented luminance floor of the automatic palette matches the measured colors: every entry stays at or above 0.25, which keeps a 4.5:1 contrast against the dark directory background and leaves a folder color saturated enough to be recognized.

## [12.0.0]

- Add Japanese translation, thanks to @ryotai-trpg for the pull request https://github.com/p4535992/foundryvtt-compendium-themer/pull/1
- Add setting for text alignment, thanks to @ryotai-trpg for the pull request https://github.com/p4535992/foundryvtt-compendium-themer/pull/1

## [1.0.6]

- Add compatibility with Foundry VTT 12

## [1.0.5]

- Add a font family text option to the module and the API
- Add support for the module [Broderick's Compendium: Plants and Fungi Across the Realm](https://github.com/marcstraube/foundryvtt-brodericks-compendium)

## [1.0.4]

- Better code and API documentation

## [1.0.1]

- First release
