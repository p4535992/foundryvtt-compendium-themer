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

Compendium Themer styles the compendium directory so a large library stays readable: every pack can carry a banner image, a label color, a Font Awesome icon, a label background and its own font family.

The module requires **Foundry VTT 14**: the manifest declares `minimum`, `verified` and `maximum` as `"14"`, because the render hooks, the native queries and the socket API are the ones shipped with that generation. The current version is **14.0.0**.

## Screenshots

The screenshots come from a Foundry VTT 14.371 session with the **dnd5e** system. Every section shows the same three phases, left to right:

- **Prima** — the client with no theme: the core directory, or the core pack window.
- **Dopo** — the automatic theme, which the module applies by default: it derives a label color from the pack id and an icon from the pack name.
- **Caso d'uso** — the functionality or the combination of functionalities the section is about.

The first two columns repeat on purpose, so every row can be read on its own; the pack window row uses the same pack at the same size in all three columns.

### Registered themes

Three themes registered through the public API replace the automatic palette: the packs of one module share a color and a banner.

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — three registered themes |
| :--------------------------------: | :--------------------------------: | :--------------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) |   ![](./wiki/v14-directory-themes.png)   |

### Compendium backgrounds

`Hide Compendium Backgrounds` is a world setting, enabled by default, that hides the banner image of every compendium pack: the directory keeps the label, the icon and the source footer, so a large library reads as a list instead of a wall of images.

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — backgrounds restored |
| :--------------------------------: | :--------------------------------: | :-----------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) |    ![](./wiki/v14-banners-on.png)     |

The setting lives in Foundry's **Configure Settings** window, under the module section:

![Compendium backgrounds setting](./wiki/v14-banners-setting.png)

A compendium folder theme overrides the setting for its packs, and the compact layout replaces the banner with a one-line row, so it hides the backgrounds whatever the setting says.

### Compact layout

`applyMinimalCss` replaces the banner with a one-line row.

|        **Prima** — no theme        |     **Dopo** — automatic theme     |    **Caso d'uso** — compact layout    |
| :--------------------------------: | :--------------------------------: | :-----------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) | ![](./wiki/v14-directory-compact.png) |

### Compact layout with the package name hidden

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — compact layout, package name hidden |
| :--------------------------------: | :--------------------------------: | :--------------------------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) |    ![](./wiki/v14-combo-auto-compact-source.png)     |

### Per-folder banner overrides

The third column mixes the three banner states: `D&D Legacy Content` uses `No banner`, `Character Features` and `D&D Modern Content` keep `Default` and follow the world setting, `Items & Spells` shows the `parchment.png` banner and `Monsters` uses `Core banner` to bring the original images back.

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — per-folder overrides |
| :--------------------------------: | :--------------------------------: | :-----------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) | ![](./wiki/v14-banners-overrides.png) |

### Automatic theme with the compact layout

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — automatic theme and compact layout |
| :--------------------------------: | :--------------------------------: | :-------------------------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) |       ![](./wiki/v14-combo-auto-compact.png)        |

### Opened pack window

The pack window follows the theme of its pack: the core header, the automatic one and a theme registered for that pack.

|     **Prima** — core pack window     |      **Dopo** — automatic theme      | **Caso d'uso** — registered theme |
| :----------------------------------: | :----------------------------------: | :-------------------------------: |
| ![](./wiki/v14-pack-window-core.png) | ![](./wiki/v14-pack-window-auto.png) |  ![](./wiki/v14-pack-window.png)  |

### Folder themes window

Foundry has no default counterpart for this window, because the module adds it: the first two columns show where its result lands, the third the window itself. The window registers an icon, a color, a banner, a label background and a font family on a compendium folder. The screenshot shows the `Monsters` folder of the dnd5e world with a dragon icon, a teal palette, a dark label background and the `Core banner` option, while `Items & Spells` shows the `parchment.png` banner: the packs stored in those folders use them, while the packs of the other folders keep their own color. A field left empty keeps the folder color or the automatic palette, and the banner list reads both the images shipped with the module and the ones placed in `worlds/<world>/compendium-themer/folders`, which the window rescans on request; it uploads no file. The folder button next to the list opens the Foundry file picker in selection mode (`allowUpload: false`), so any image the client can already serve — `modules/...`, `worlds/...`, `assets/...` — can be chosen without copying it first, and the chosen path joins the list. The module ships three neutral banners, `slate.png`, `parchment.png` and `ink.png`, so the list is never empty, and the first three entries are not files: `Default (world setting)` follows `Hide Compendium Backgrounds`, `No banner` removes the image and `Core banner` restores the one shipped with the pack. Each folder takes two lines: its name with the save and clear buttons, then the five fields under a single legend. The icon field opens the picker described below, the label background pairs its text field with a color swatch, and the font family suggests the families installed in the client.

|        **Prima** — no theme        |     **Dopo** — automatic theme     | **Caso d'uso** — folder themes window |
| :--------------------------------: | :--------------------------------: | :-----------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) |   ![](./wiki/v14-folder-themes.png)   |

### Icon picker

The icon field opens a picker that searches the Font Awesome icons the client already loaded: the style selector narrows the search, the counter reports how many icons match, and the module bundles no icon font and no icon index.

|        **Prima** — no theme        |     **Dopo** — automatic theme     |  **Caso d'uso** — icon picker   |
| :--------------------------------: | :--------------------------------: | :-----------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) | ![](./wiki/v14-icon-picker.png) |

### Settings window

The settings window lists the registered themes, the compendium backgrounds action it will perform (`Show backgrounds` or `Hide backgrounds`) and the client debug setting, opened from **Configure Settings** → **Compendium Themer settings** or with `openSettings()`.

|        **Prima** — no theme        |     **Dopo** — automatic theme     |  **Caso d'uso** — settings window   |
| :--------------------------------: | :--------------------------------: | :---------------------------------: |
| ![](./wiki/v14-directory-core.png) | ![](./wiki/v14-directory-auto.png) | ![](./wiki/v14-settings-window.png) |

## Features

- Per-pack banner images, label colors, Font Awesome icons, label backgrounds and font families, applied to the directory entry and to the opened pack window.
- Per-folder themes: an icon, a color, a banner, a label background and a font family registered on a compendium folder, applied to every pack inside it, subfolders included. The theme is stored on the folder itself, so it travels with the world; a field left empty keeps the folder color or the automatic palette, and a theme registered for one exact pack still wins.
- A folder theme overrides the world background setting: its banner field offers `Default (world setting)`, `No banner` and `Core banner` besides the image list, so one folder can hide the background, bring the original image back or show its own banner while the rest of the directory follows the world setting.
- A folder theme window that lists the compendium folders and the banner images available to them: the images shipped with the module and the ones placed in `worlds/<world>/compendium-themer/folders`, which the window rescans on request, plus a folder button that opens the Foundry file picker in selection mode (`allowUpload: false`) for any image the client can already serve. The module uploads no file: a custom banner is chosen with the picker, added to that folder, or set with `setFolderTheme()`. The icon field opens a searchable picker over the Font Awesome icons the client already loaded, the label background pairs its text field with a color swatch, and the font family suggests the families installed in the client.
- World settings for banner height, label alignment, source visibility, compendium backgrounds (hidden by default), a compact one-line layout and the automatic palette.
- An automatic theme, enabled by default, that derives the label color from the pack id: every pack of a package shares one hue and each pack keeps its own slightly different shade, while the icon comes from the pack id segment, the pack name or the document type. Nothing is hardcoded per game system: the installed packages are spread over the color wheel, a colored compendium folder drives the hue of the packs it contains, and the `autoThemeHue` and `autoThemeSaturation` world settings tune or force the palette. A registered theme always wins, and disabling it restores the core directory.
- Built-in themes for the supported modules listed below.
- A public API that registers, replaces or removes the themes of another module and repaints the directory without re-rendering it, plus `getTheme(packId)` and a `themesChanged` hook.
- A settings window that lists the registered themes and the client debug setting, opened from **Configure Settings** → **Compendium Themer settings** or with `openSettings()`.
- Optional libWrapper integration with no registered wrappers in a fresh install.

## Installation

It's always easiest to install modules from the in game add-on browser.

To install this module manually:

1. Inside the Foundry "Configuration and Setup" screen, click "Add-on Modules"
2. Click "Install Module"
3. In the "Manifest URL" field, paste the following url:
   `https://raw.githubusercontent.com/p4535992/foundryvtt-compendium-themer/main/src/module.json`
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

## Public API

Macros and other modules reach the API at `game.modules.get("compendium-themer").api` after Foundry's `init` hook.

```js
const api = game.modules.get("compendium-themer").api;
await api.whenReady;
console.log(api.getStatus());
console.log(api.getTheme("dnd5e.spells"));
await api.openSettings();
```

The full reference, including `addModule`, `removeModule` and the `themesChanged` hook, is in the [module API guide](wiki/api/api.md).

## Development

Copy `foundryconfig.example.json` to `foundryconfig.json` and set your local paths. Its `dataPath` is Foundry's **Data directory**, containing `modules`, `systems`, and `worlds`.

```sh
npm ci
npm run dev
npm run link
```

The link command connects `dist/compendium-themer/` to `Data/modules/compendium-themer/`. Enable the module in a test world and reload Foundry.

| Command                                                           | Purpose                                                                   |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run dev` / `npm run watch`                                   | Create one development build, or rebuild while sources change.            |
| `npm run build` / `npm run stage`                                 | Create the production distribution, or a staging build.                   |
| `npm run check`                                                   | Run lint, formatting, types, docs, tests, build and package verification. |
| `npm run release:prepare -- --tag 14.0.0 --repository OWNER/REPO` | Prepare release assets for the given version.                             |

The remaining commands (`clean`, `link`, `foundry`, `pack`, `unpack`, `rename-module`, `lint`, `format`, `test`, `verify:package`, `upstream:check`) are documented in the [development guide](wiki/development.md).

## Verification

Run `npm run check` before a release. Build-time checks do not replace a runtime check: open the directory and a themed pack, toggle every world setting, and confirm the console stays clean, as described in [verification](wiki/verification.md). The manifest declares `verified: 14`; if that check fails, lower the declared compatibility before publishing.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Issues

Any issues, bugs, or feature requests are always welcome to be reported directly to the [Issue Tracker](https://github.com/p4535992/foundryvtt-compendium-themer/issues), or using the [Bug Reporter Module](https://foundryvtt.com/packages/bug-reporter/).

## License

- Images for the module [mmm](https://github.com/theripper93/Maxwell-s-Manual-of-Malicious-Maladies) with source [Maxwell's Manual of Malicious Maladies - A module for all your lingering injuries needs (dnd5e)](https://drive.google.com/file/d/1z_oTJvusofehZoFKp8iDhRdZlMjWVxa_/view?usp=sharing) in the folder [images](src/assets/mmm/) are free use and retrieved from: [pixabay.com](https://pixabay.com/)
- Images for the module [compendiums-mythos-workshop-dnd5e]() with source a private compendium module in the folder [Images](src/assets/compendiums-mythos-workshop-dnd5e/) are generated with [bing create](https://www.bing.com/create) under these [term of use](https://www.bing.com/new/termsofuse?FORM=GENTOS)
- Images for the module [Broderick's Compendium: Plants and Fungi Across the Realm](https://github.com/marcstraube/foundryvtt-brodericks-compendium) with source recovered from the module himself are under these [term of use](https://foundryvtt.com/article/license/)
- **Project tooling** — the build, test and release scripts derive from the MIT-licensed [Foundry VTT Module Template](https://github.com/p4535992/foundryvtt-module-template). Copyright (c) 2025 Derek Fredrickson.
- **Font Awesome icon chooser** — the icon picker is inspired by the MIT-licensed [fa-icon-chooser](https://github.com/FortAwesome/fa-icon-chooser) by Fonticons, Inc. The module bundles neither that package nor its stylesheet: the package queries the Font Awesome search index over the network, while this picker reads the icon names from the Font Awesome stylesheets the client already loaded, so it works offline and matches the installed version.
- **Font Awesome** — Foundry VTT ships Font Awesome **Pro** 7.2.0 under the commercial license held by Foundry Gaming LLC, whose `LICENSE.txt` forbids third-party packages from re-packaging those icons. The module bundles no icon font and no icon index: it lists the class names the client already loaded, and only when no stylesheet is readable it falls back to a short list of Font Awesome Free folder icons.
- **Bundled libWrapper shim** — MIT License. Copyright © 2021 fvtt-lib-wrapper Rui Pinheiro.
- **Optional libWrapper module** — the separately installed library uses the GNU Lesser General Public License, version 3.

This package is under an [MIT license](LICENSE) and the [Foundry Virtual Tabletop Limited License Agreement for module development](https://foundryvtt.com/article/license/).
