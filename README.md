# Compendium Themer

![Latest Release Download Count](https://img.shields.io/github/downloads/p4535992/foundryvtt-compendium-themer/latest/module.zip?color=2b82fc&label=DOWNLOADS&style=for-the-badge)
[![Forge Installs](https://img.shields.io/badge/dynamic/json?label=Forge%20Installs&query=package.installs&suffix=%25&url=https%3A%2F%2Fforge-vtt.com%2Fapi%2Fbazaar%2Fpackage%2Fcompendium-themer&colorB=006400&style=for-the-badge)](https://forge-vtt.com/bazaar#package=compendium-themer)
![Foundry Core Compatible Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-compendium-themer%2Fmaster%2Fsrc%2Fmodule.json&label=Foundry%20Version&query=$.compatibility.verified&colorB=orange&style=for-the-badge)
![Latest Version](https://img.shields.io/badge/dynamic/json.svg?url=https%3A%2F%2Fraw.githubusercontent.com%2Fp4535992%2Ffoundryvtt-compendium-themer%2Fmaster%2Fsrc%2Fmodule.json&label=Latest%20Release&prefix=v&query=$.version&colorB=red&style=for-the-badge)
[![Foundry Hub Endorsements](https://img.shields.io/endpoint?logoColor=white&url=https%3A%2F%2Fwww.foundryvtt-hub.com%2Fwp-json%2Fhubapi%2Fv1%2Fpackage%2Fcompendium-themer%2Fshield%2Fendorsements&style=for-the-badge)](https://www.foundryvtt-hub.com/package/compendium-themer/)
![GitHub all releases](https://img.shields.io/github/downloads/p4535992/foundryvtt-compendium-themer/total?style=for-the-badge)

[![JavaScript](https://img.shields.io/badge/source-JavaScript-f7df1e)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Foundry VTT](https://img.shields.io/badge/Foundry_VTT-v14_target-orange)](https://foundryvtt.com/api/v14/)
[![Vite](https://img.shields.io/badge/build-Vite-646cff)](https://vite.dev/guide/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

### If you want to buy me a coffee [![alt-text](https://img.shields.io/badge/-Patreon-%23ff424d?style=for-the-badge)](https://www.patreon.com/p4535992)

## Summary

A very little module to add some custom compendium banner images, text color and style to the compendium directory. A small module to help better search for specific module compendiums when they start to be several.

The module is built on the [Foundry VTT Module Template](https://github.com/p4535992/foundryvtt-module-template) toolchain and targets **Foundry VTT 14**. The current module and package version is **14.0.0**.

## Features

- Per-pack banner images, label colors, Font Awesome icons, label backgrounds and font families.
- World settings for banner height, label alignment, source visibility, banner removal and a compact layout.
- Built-in themes for the supported modules listed below.
- A public API that lets other modules register or remove their own themes at runtime.
- A reusable `ModuleSettingsApplication` that reports the registered themes and the client debug setting.
- Native Foundry 14 remote queries through `ModuleSocket`, with an opt-in socketlib-style adapter.
- Optional libWrapper integration with no registered wrappers in a fresh install.
- Reproducible release packaging with `module.json` and `module.zip` assets.

## Installation

It's always easiest to install modules from the in game add-on browser.

To install this module manually:

1. Inside the Foundry "Configuration and Setup" screen, click "Add-on Modules"
2. Click "Install Module"
3. In the "Manifest URL" field, paste the following url:
   `https://raw.githubusercontent.com/p4535992/foundryvtt-compendium-themer/master/src/module.json`
4. Click 'Install' and wait for installation to complete
5. Don't forget to enable the module in game using the "Manage Module" button

## Requirements

- Node.js 24. The build tools require 24.14.1 or later. To launch the Foundry 14 Node distribution, use 24.22.3 or later on the Node 24 line selected by `.nvmrc`.
- npm and the committed `package-lock.json` for reproducible installs.
- A separately installed, licensed Foundry VTT v14 for runtime development and smoke testing.

Foundry runs the generated JavaScript. Node, Vite, Sass, and linting tools are development dependencies.

## Table of supported modules

| Module ID                                                                                                                    | NOTES                                                                                                                                                                                 | IMAGE LICENSE DETAIL                                                                                                                                                                               |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [mmm](https://github.com/theripper93/Maxwell-s-Manual-of-Malicious-Maladies)                                                 | [Maxwell's Manual of Malicious Maladies - A module for all your lingering injuries needs (dnd5e)](https://drive.google.com/file/d/1z_oTJvusofehZoFKp8iDhRdZlMjWVxa_/view?usp=sharing) | [Images](src/assets/mmm/) All images and graphics contained in this material are free use and retrieved from: [pixabay.com](https://pixabay.com/)                                                  |
| compendiums-mythos-workshop-dnd5e                                                                                            | A private compendium module                                                                                                                                                           | [Images](src/assets/compendiums-mythos-workshop-dnd5e/) Image Generated with [bing create](https://www.bing.com/create) under these [term of use](https://www.bing.com/new/termsofuse?FORM=GENTOS) |
| [Broderick's Compendium: Plants and Fungi Across the Realm](https://github.com/marcstraube/foundryvtt-brodericks-compendium) |                                                                                                                                                                                       | Images recover from the module himself                                                                                                                                                             |

ON DEMAND you can ask me to add other modules by open a issue on the github.

## Example

**BEFORE**

![](./wiki/before1.png)

**AFTER (without minimal css enabled)**

![](./wiki/after_without_minimal_css.png)

**AFTER (with minimal css enabled)**

![](./wiki/after_with_minimal_css.png)

## Public API

Macros and other modules reach the API at `game.modules.get("compendium-themer").api` after Foundry's `init` hook.

```js
const api = game.modules.get("compendium-themer").api;
await api.whenReady;
console.log(api.getStatus());
await api.openSettings();
```

The full reference, including `addModule` and `removeModule`, is in the [module API guide](wiki/api/api.md).

## Development commands

Copy `foundryconfig.example.json` to `foundryconfig.json` and set your local paths. Its `dataPath` is Foundry's **Data directory**, containing `modules`, `systems`, and `worlds`.

```sh
npm ci
npm run dev
npm run link
```

The link command connects `dist/compendium-themer/` to `Data/modules/compendium-themer/`. Enable the module in a test world and reload Foundry.

| Command                                                           | Purpose                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev`                                                     | Create one development build with source maps.                            |
| `npm run watch`                                                   | Rebuild while source and copied resources change.                         |
| `npm run hot`                                                     | Start Vite's local proxy to the running Foundry server.                   |
| `npm run stage`                                                   | Create a staging build.                                                   |
| `npm run build`                                                   | Create the production distribution.                                       |
| `npm run clean`                                                   | Clean managed build output while protecting live compendium data.         |
| `npm run link`                                                    | Link the built module into the configured Foundry Data directory.         |
| `npm run foundry -- --version 14`                                 | Launch a configured Foundry installation.                                 |
| `npm run pack`                                                    | Build declared compendiums from source data.                              |
| `npm run unpack`                                                  | Extract declared compendiums back into editable source data.              |
| `npm run rename-module -- --help`                                 | Show the identity-change options.                                         |
| `npm run lint`                                                    | Check JavaScript and JSON/source conventions.                             |
| `npm run format:check`                                            | Check formatting without changing files.                                  |
| `npm run format`                                                  | Format project text files.                                                |
| `npm test`                                                        | Run behavioral tests with Node's built-in test runner.                    |
| `npm run verify:package`                                          | Validate a built module and its manifest paths.                           |
| `npm run check`                                                   | Run lint, formatting, types, docs, tests, build and package verification. |
| `npm run release:prepare -- --tag 14.0.0 --repository OWNER/REPO` | Prepare release assets for the given version.                             |
| `npm run upstream:check`                                          | Manually compare approved upstream files against the recorded baseline.   |

## Source structure

```text
src/
  module.json                 Package metadata and module identity
  module.js                   Styles and lifecycle entry point
  lang/
    en.json                   English strings under __MODULE_ID__
    ja.json                   Japanese strings under __MODULE_ID__
  styles/
    module.scss               Sass styles with injected $module-id
  templates/
    module-settings.hbs       Reusable settings template
  assets/
    module-icon.svg           Module icon
    mmm/cover.webp            Banner artwork for a supported module
    compendiums-mythos-workshop-dnd5e/cover.webp
  scripts/
    constants.js              Literal identity constants and derived paths
    api.js                    ModuleApi class and readiness contract
    module-registry.js        API attachment and guarded runtime socket alias
    settings.js               Settings registration and access
    handlebars-helpers.js     Module-scoped Handlebars helper registry
    logger.js                 Module-scoped diagnostics
    wrappers.js               Optional libWrapper integration
    types.js                  Shared JSDoc typedefs
    features/
      compendium-theming/
        theme-store.js        Built-in and stored themes
        dom.js                Directory and pack-window theming
        hooks.js              Render hooks and refresh scheduling
    socket/
      module-socket.js        ModuleSocket over native Foundry queries
      handlers.js             Named operations and authorization policies
      socketlib-proxy.js      Optional instance-method compatibility adapter
    hooks/                    init, setup, and ready registration
    applications/
      module-settings.js      ModuleSettingsApplication
    lib/
      libwrapper-shim.js      Attributed optional fallback

build/                        Node.js development, build, and release scripts
tests/                        Built-in Node test runner suites
wiki/                         Configuration, development, runtime, and release guides
.github/workflows/            Checks and explicit publication workflows
.github/RELEASE_TEMPLATE.md   English release installation section
CHANGELOG.md                  Unreleased work and dated version history
foundryconfig.example.json    Portable local configuration example
upstream.json                 Template file hashes and workflow action pins
vite.config.js                JavaScript Vite configuration
```

`src/` contains the authored runtime and resources. The package declares `main: "module.js"`; Foundry loads the generated entry listed in `src/module.json.esmodules`.

Only three authored files contain the identity fields that need manual changes:

| File                       | Identity and metadata                                                          |
| -------------------------- | ------------------------------------------------------------------------------ |
| `src/module.json`          | Module id, title, version, author information, compatibility, and project URLs |
| `package.json`             | Matching package name and version, author information, and repository metadata |
| `src/scripts/constants.js` | Literal `MODULE_ID`, `MODULE_TITLE`, and `MODULE_VERSION`                      |

The module id must match the package name and `MODULE_ID`. The title must match `MODULE_TITLE`, and all three version fields must agree exactly. Translation source uses the root key `__MODULE_ID__`; build, watch, and hot mode replace that root structurally with the current id.

### Where the theming lives

`src/scripts/features/compendium-theming/` owns the module behavior:

- `theme-store.js` holds the built-in themes, validates caller definitions and persists them in the world-scoped `configurations` setting.
- `dom.js` applies the themes to the rendered directory and to an opened pack window. It resolves the directory through `#compendium`, `[data-tab="compendium"]`, `.compendium-sidebar` and `[data-application-part="directory"]`, and addresses packs through their stable `data-pack` attribute, so the module tolerates the Foundry 13 and 14 markup.
- `hooks.js` binds `renderCompendiumDirectory` and `renderCompendium`, reads the client preferences and coalesces refreshes after a settings change.

Foundry 13 and 14 render these applications with `ApplicationV2`, so the legacy `renderSidebarTab` hook is not used. The DOM contract is verified by the automated tests only at the function level; a real Foundry smoke test is still required, as described in [verification](wiki/verification.md).

## Distribution and release assets

A build produces the complete module beneath its ID:

```text
dist/
  compendium-themer/
    module.json
    module.js
    styles/
      module.css
    lang/
    templates/
    assets/
    wiki/
    LICENSE
    README.md
    CHANGELOG.md
```

Source code, local configuration, build tools, and development dependencies are not part of the installable package.

The release preparation command builds in a separate staging directory and emits `artifacts/module.json` and `artifacts/module.zip`. The ZIP retains the `compendium-themer/` directory, and the attached `module.json` and the manifest inside the ZIP must be byte-identical.

For a release tagged `14.0.0`, the generated manifest uses:

```json
{
    "version": "14.0.0",
    "manifest": "https://github.com/p4535992/foundryvtt-compendium-themer/releases/latest/download/module.json",
    "download": "https://github.com/p4535992/foundryvtt-compendium-themer/releases/download/14.0.0/module.zip"
}
```

The manual publication workflow requires a complete version input such as `14.0.0` or `14.0.0-rc.1`. The selected version becomes the Git tag and the version of the generated release manifests without rewriting source metadata. See [releasing](wiki/releasing.md) for the workflows, validation gates and draft recovery.

## Verification

Run `npm run check` before a release. The behavioral tests cover initialization, settings registration, theming lookups, optional wrapping, safe local tooling, release manifests, archive layout, and packaging failures.

Build-time checks do not replace a Foundry runtime check. Test the module in a clean v14 world, open the compendium directory and a themed pack, toggle every world setting, check localization and console errors, and verify the installed ZIP rather than only the source tree. The manifest declares `verified: 14`; if that smoke test fails, lower the declared compatibility before publishing.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Issues

Any issues, bugs, or feature requests are always welcome to be reported directly to the [Issue Tracker](https://github.com/p4535992/foundryvtt-compendium-themer/issues), or using the [Bug Reporter Module](https://foundryvtt.com/packages/bug-reporter/).

## License

- Images for the module [mmm](https://github.com/theripper93/Maxwell-s-Manual-of-Malicious-Maladies) with source [Maxwell's Manual of Malicious Maladies - A module for all your lingering injuries needs (dnd5e)](https://drive.google.com/file/d/1z_oTJvusofehZoFKp8iDhRdZlMjWVxa_/view?usp=sharing) in the folder [images](src/assets/mmm/) are free use and retrieved from: [pixabay.com](https://pixabay.com/)
- Images for the module [compendiums-mythos-workshop-dnd5e]() with source a private compendium module in the folder [Images](src/assets/compendiums-mythos-workshop-dnd5e/) are generated with [bing create](https://www.bing.com/create) under these [term of use](https://www.bing.com/new/termsofuse?FORM=GENTOS)
- Images for the module [Broderick's Compendium: Plants and Fungi Across the Realm](https://github.com/marcstraube/foundryvtt-brodericks-compendium) with source recovered from the module himself are under these [term of use](https://foundryvtt.com/article/license/)
- **Project tooling** — the build, test and release scripts derive from the MIT-licensed [Foundry VTT Module Template](https://github.com/p4535992/foundryvtt-module-template). Copyright (c) 2025 Derek Fredrickson.
- **Bundled libWrapper shim** — MIT License. Copyright © 2021 fvtt-lib-wrapper Rui Pinheiro.
- **Optional libWrapper module** — the separately installed library uses the GNU Lesser General Public License, version 3.

This package is under an [MIT license](LICENSE) and the [Foundry Virtual Tabletop Limited License Agreement for module development](https://foundryvtt.com/article/license/).
