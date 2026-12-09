# Changelog

All notable changes to this module are documented in this file. Group entries under `Unreleased` and move them into a dated heading, such as `## [14.0.0] - 2026-12-09`, when a release is prepared.

## [Unreleased]

### Added

- Support for Foundry Virtual Tabletop 13 and 14 through `ApplicationV2` render hooks (`renderCompendiumDirectory` and `renderCompendium`) instead of the removed `renderSidebarTab` hook.
- A public `refresh()` method that re-applies the stored themes to the rendered interface.
- The settings window now lists the registered themes and the number of themed packs.

### Changed

- The project now uses the [Foundry VTT Module Template](https://github.com/p4535992/foundryvtt-module-template) toolchain: Vite 8, ESLint flat config, Prettier, TypeScript declaration checks, TypeDoc, Node's test runner and the template release workflows.
- The module id, title and version are authored only in `src/module.json`, `package.json` and `src/scripts/constants.js`; paths, translation keys and style scoping derive from them.
- Translations moved from `src/languages/*.json` to `src/lang/*.json` and now use the `__MODULE_ID__` root, which the build replaces with the module id.
- Styles moved from `src/styles/compendium-themer.css` to `src/styles/module.scss`, built into `styles/module.css`.
- The banner height, label alignment, source visibility, banner removal and compact layout settings are restricted to the GM, like the other world settings.
- The compact layout, hidden source and hidden banners are applied through marker classes derived from the module id instead of inline styles.
- `addModule` and `removeModule` validate their input and return the stored theme map.
- The reset settings menu opens a `DialogV2` confirmation instead of a `FormApplication` dialog.

### Removed

- The `utils/` scripts, `vite.config.mjs`, the legacy ESLint configuration and the Husky hooks, replaced by `build/` and `.githooks/`.
- The unused Svelte, TyphonJS, Font Awesome, moment, rollup and less dependencies.

### Fixed

- Theme selectors are built only from validated `data-pack` values, so a malformed pack reference can no longer break the directory rendering.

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
