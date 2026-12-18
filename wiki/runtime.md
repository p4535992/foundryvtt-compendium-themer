# Runtime architecture

The runtime is JavaScript ES modules targeting Foundry VTT 14. Foundry loads the generated `module.js` declared by the manifest. Vite bundles the runtime, compiles Sass, and prepares static resources. The settings application and the compendium theming are ordinary module features; neither needs socketlib or an installed libWrapper module.

## Source layout

| Path                                          | Responsibility                                                                                |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `src/module.json`                             | Package identity, compatibility, resource paths, and source version                           |
| `src/module.js`                               | Stylesheet import and one call to register lifecycle hooks                                    |
| `src/scripts/constants.js`                    | Literal `MODULE_ID`, `MODULE_TITLE`, and `MODULE_VERSION`; derived paths and translation keys |
| `src/scripts/hooks/`                          | Foundry `init`, `setup`, and `ready` handlers                                                 |
| `src/scripts/api.js`                          | `ModuleApi`, readiness, status, and settings-window access                                    |
| `src/scripts/module-registry.js`              | API attachment on the installed module record                                                 |
| `src/scripts/features/`                       | Feature modules; `compendium-theming/` owns the theming                                       |
| `src/scripts/settings.js`                     | Registration and access for the real client debug setting                                     |
| `src/scripts/handlebars-helpers.js`           | Module-scoped template helper registration during init                                        |
| `src/scripts/logger.js`                       | Module diagnostics and user-facing error reporting                                            |
| `src/scripts/applications/module-settings.js` | `ModuleSettingsApplication`                                                                   |
| `src/scripts/applications/folder-themes.js`   | `FolderThemesApplication` and its `openFolderThemes()` launcher                               |
| `src/scripts/applications/icon-picker.js`     | `IconPickerApplication` and its `pickIcon()` launcher                                         |
| `src/scripts/wrappers.js`                     | Optional libWrapper registrations; empty by default                                           |
| `src/scripts/lib/libwrapper-shim.js`          | Attributed, limited libWrapper fallback                                                       |
| `src/lang/`                                   | Translation JSON authored under the `compendium-themer` root                                  |
| `src/templates/module-settings.hbs`           | Settings application template                                                                 |
| `src/templates/folder-themes.hbs`             | Folder theme application template                                                             |
| `src/templates/icon-picker.hbs`               | Icon picker template                                                                          |
| `src/styles/module.scss`                      | Styles scoped using injected `$module-id`                                                     |
| `src/assets/`                                 | Static assets, including the reusable module icon                                             |

Keep feature logic in the component that owns it. Add focused service or feature directories as the module grows. The starter needs no service container or additional event bus.

## Identity and generated resources

Only `src/module.json`, `package.json`, and `src/scripts/constants.js` need manual identity edits. Keep the three versions identical, the package name equal to the module id and `MODULE_ID`, and the manifest title equal to `MODULE_TITLE`. Constants are explicit exported string literals; paths, query names, and localization keys derive from them.

The translation root is `compendium-themer`. Build, watch, and hot mode validate it against the manifest and preserve the original JSON. Sass receives `$module-id` from Vite, so `.#{$module-id}` scopes the generic `.module-settings` styles. Application class names and template filenames remain generic. See [configuration](configuration.md) for the identity contract.

Release packaging preserves the source version and generates release URLs. The API reports the installed package version, with `MODULE_VERSION` as a development fallback.

## Initialization and readiness

| Stage   | Work                                                                                                               |
| ------- | ------------------------------------------------------------------------------------------------------------------ |
| `init`  | Register the client debug setting, attach `ModuleApi`, and register named query handlers on every client           |
| `setup` | Read persisted settings, configure module logging, and register explicitly configured wrappers                     |
| `ready` | Preload the settings template, activate the socket service, expose its runtime alias, and resolve module readiness |

Foundry does not await promises returned by hook callbacks. The API therefore owns a `whenReady` promise. Add new asynchronous startup work to this sequence before marking the module ready.

The API is available after `init` at the public path:

```js
const api = game.modules.get(MODULE_ID).api;
await api.whenReady;
await api.openSettings();
```

Import `MODULE_ID` from the constants module when writing module source. In a browser console, substitute the literal id from your manifest. Integrations initialized before this module should look up the API from their `ready` hook or observe `MODULE_ID + ".ready"`.

| API member              | Contract                                                                  |
| ----------------------- | ------------------------------------------------------------------------- |
| `id`                    | Module id                                                                 |
| `title`                 | Module title                                                              |
| `version`               | Installed package version, with the literal source constant as fallback   |
| `ready`                 | Whether initialization completed successfully                             |
| `status`                | `initializing`, `ready`, or `failed`                                      |
| `error`                 | Preserved initialization error, or `null`                                 |
| `whenReady`             | Promise resolving to the API or rejecting with the initialization failure |
| `open()`                | Wait for readiness and render the settings application                    |
| `openSettings()`        | Alias for `open()`                                                        |
| `getStatus()`           | Read-only status snapshot                                                 |
| `getTheme(packId)`      | Theme resolved for one pack, or `null`                                    |
| `getThemes()`           | Themes registered for this world                                          |
| `addModule(id, themes)` | Store the themes owned by another module and repaint                      |
| `removeModule(id)`      | Remove the themes owned by another module and repaint                     |
| `openFolderThemes()`    | Render the window that registers a theme on the compendium folders        |
| `getFolderThemes()`     | Compendium folders of this world with the theme they carry                |
| `getFolderTheme(id)`    | Theme registered on one folder, or `null`                                 |
| `setFolderTheme(id, t)` | Store the theme on one folder and repaint                                 |
| `removeFolderTheme(id)` | Remove the theme of one folder and repaint                                |
| `refresh()`             | Re-apply the stored themes to the rendered interface                      |

`getStatus()` returns `{ id, title, version, ready, status }`.

Concurrent opening calls share the same in-flight operation and application instance. Rendering failures permit a later opening attempt; initialization failures remain failures for that page session. Startup errors are reported, and the readiness promise retains the original rejection.

## Compendium theming

The theming lives in `src/scripts/features/compendium-theming/`: `hooks.js` registers the render hooks, `dom.js` paints the directory and `theme-store.js` persists the registered themes in a world setting. Theme changes reach every client through that setting, so the module opens no socket channel and registers no remote action.

`auto-theme.js` derives the theme of the packs that no module registered. The color follows this order:

1. the `colorText` of the nearest compendium folder that carries a folder theme, otherwise the color of that folder, walking up the ancestors when the GM set one (`CompendiumCollection#folder`, `Folder#color`);
2. the hue forced by the `autoThemeHue` world setting, when it is not `-1`;
3. the hue assigned to the package of the pack.

The package hues are spread over 24 buckets of fifteen degrees by `assignPackageHues`, which probes the next free bucket when two packages collide, so two systems never share a hue and every client derives the same assignment from the same set of packages. The pack id then shifts the hue by a few degrees and picks one of the lightness steps, while the luminance floor keeps every label at or above 0.25: that is a 4.5:1 contrast against the dark directory background, and it leaves a folder color saturated enough to be recognized instead of washing it out to a pastel tint. The saturation comes from the folder color when it is used and from the `autoThemeSaturation` world setting otherwise. The icon comes from the pack id segment, then from the name rules, then from the document type.

### Compendium folder themes

`folder-theme.js` stores an icon, a color, a banner, a label background and a font family on the `Folder` document itself, under the `compendium-themer.theme` flag. The theme travels with the folder and needs no extra world setting. A folder theme fills only the fields it defines: a folder that sets the icon keeps the color of its own `color` and the derived shades of its packs.

The resolution order of one pack is therefore:

1. the theme registered by a module for that exact pack, which always wins;
2. the theme of the nearest ancestor folder that defines the field;
3. the derived automatic theme, which already follows the folder color.

`asset-library.js` lists the banners available to the window. It reads the three neutral banners shipped in `assets/folders` and the images placed in the world folder `worlds/<world>/compendium-themer/folders`, browsing them with `foundry.applications.apps.FilePicker.implementation` and caching the result until the GM asks for a new scan. The module uploads no file and creates no folder: a custom banner is copied into that world folder, or set as any path with `setFolderTheme()`, and the window only reads it. The folder button beside the list opens the same `FilePicker` in selection mode (`allowUpload: false`, `type: "image"`), so any image the client can already serve — `modules/...`, `worlds/...`, `assets/...` — can be chosen without copying it first; the chosen path joins the select even when it lives outside the scanned folders, and the window still writes nothing to disk. The window names the five fields once, in a legend above the list, so every folder row stays two lines tall: the folder name with the save and clear buttons, then the fields.

`icon-library.js` indexes the Font Awesome icons the client already loaded, and `icon-picker.js` shows them in a searchable grid that writes the chosen classes into the icon field. The index is read from the stylesheets of the page instead of a bundled list or a remote search: Font Awesome 6.5 and later declare one `--fa` custom property per icon, older releases a `content` declaration on the `::before` pseudo-element, and both shapes are collected once and cached, so the picker matches the installed Font Awesome version and works offline. The grid shows the first 240 matches, a search term filters the tiles in place, and the style select (`solid`, `regular`, `brands`) repaints them. The label background pairs its text field with a native color swatch: the swatch writes its hex into the field, and the field moves the swatch whenever it holds a hex color, `#rgb` included, which is expanded to the `#rrggbb` form the input requires. Any other CSS background — `rgba()`, a gradient, a named color — stays in the field and leaves the swatch untouched, because the theme applies the field as it is. The font family field suggests the families of `CONFIG.fontDefinitions`. Every picker writes into the text field, so a class, a CSS color or a font stack outside the offered lists still works.

### Compendium backgrounds

`dom.js` resolves the banner of every directory entry in `resolveBanner`, so the world setting and the folder theme meet in one place:

1. `bannerImage: "none"` hides the background of the packs inside that folder;
2. `bannerImage: "core"` restores the image shipped with the pack, even when the world hides it;
3. any other `bannerImage` value is a file path and replaces the image;
4. without a banner field the `removeBanners` world setting decides, and it defaults to `true`.

The two sentinel values are plain strings, so `normalizeFolderTheme` keeps them and they never collide with an image path. The hidden background is written as a recorded inline `display: none` on the entry banner, which `resetTheming` restores before the next application; the directory root no longer carries a marker class for it, so one entry can keep its banner while the others hide it. `applyPackHeader` skips both sentinels, because the opened pack window already renders the core image and `url('none')` would break it. The compact layout still hides every banner through its own rule, whatever the setting says.

## Settings application, localization, and styles

`ModuleSettingsApplication` uses Foundry's [ApplicationV2](https://foundryvtt.com/api/v14/classes/foundry.applications.api.ApplicationV2.html) with `HandlebarsApplicationMixin`. It renders `templates/module-settings.hbs`, shows the module identity and current debug state, and changes the real debug setting through `game.settings`.

Debug uses client scope and defaults to false. A player changing it changes that client's diagnostics, not shared world behavior or global hook debugging. Setting definitions are registered during init; saved values are read from setup onward.

The application builds localization keys and resource paths from the constants module. It uses Foundry's built-in `localize` helper. Its generic `ModuleSettingsApplication` class, template filename, and `.module-settings` styles remain reusable after an identity change.

### Writing templates and helpers for Foundry 14

Author application parts as HTML in `.hbs` files under `src/templates/`. Give each part a single outer HTML element and list its template path in `static PARTS` on a class extending `HandlebarsApplicationMixin(ApplicationV2)`. Prepare values in `_prepareContext` and use `_preparePartContext` for part-specific data. For an HTML string outside an application, call `foundry.applications.handlebars.renderTemplate(path, data)`. See [Foundry's application guide](https://foundryvtt.com/api/v14/modules/foundry.applications.html) and [core Handlebars helpers](https://foundryvtt.com/api/v14/modules/foundry.applications.handlebars.html).

For a reusable display transformation, add a function to `HandlebarsHelpers.helpers` in `src/scripts/handlebars-helpers.js`. The init hook registers each function as `<module-id>-<name>`. The starter registry is empty. For example, a module named `my-module` can add this entry to the class:

```js
static helpers = {
  uppercase: (text) => typeof text === "string" ? text.toUpperCase() : "",
};
```

Use it as `{{my-module-uppercase label}}`. Regular Handlebars expressions escape returned text. If you rename the module, update its helper names in your templates.

## Optional libWrapper integration

The starter registers no wrappers by default. Add an intentional definition in `src/scripts/wrappers.js` only when a feature needs it, and prefer public hooks or extension points when they fit.

The adapter selects `globalThis.libWrapper` when available. Its attributed fallback supports basic methods and getters/setters through explicit property paths, preserving the wrapped context and result. It does not promise complete libWrapper priorities, conflict handling, or unregistration. Features needing the full library should declare that dependency.

A successful fallback registration logs a warning once and schedules a localized GM notification after Foundry is ready. An unchanged starter has no fallback registration to warn about. Preserve the Rui Pinheiro attribution and the full notices in the distribution.

## Development reloads

CSS can update through Vite hot replacement. Runtime JavaScript, templates, translations, manifest, and asset changes use full-page reloads so registration and readiness restart coherently. There is no custom runtime HMR protocol or automatic rerender of other modules.

## Runtime smoke test

Use a licensed Foundry installation and a disposable world. Record the exact Foundry build and client roles in [verification](verification.md) before setting `compatibility.verified`.

1. Install the built ZIP or link the build, enable the module, and reload. Confirm clean initialization with a GM and player client.
2. Retrieve `game.modules.get(MODULE_ID).api`, await `whenReady`, and check its identity, ready status, and `getStatus()` snapshot.
3. Confirm that the automatic themes paint the compendium directory on both clients, then disable `autoTheme` and confirm the core look returns on both. Color a compendium folder and confirm the packs inside follow its hue while the packs outside keep the package hue, then set `autoThemeHue` and `autoThemeSaturation` and confirm every pack follows them.
4. Register a theme through `addModule` and confirm both clients repaint without re-rendering: the scroll position, the focused element and the expanded folders survive. Check that `getTheme` returns it and that `themesChanged` fires.
5. Call `removeModule` and confirm the core look comes back on both clients.
6. Open the settings window with both public opening methods. Toggle debug, close, reopen, and reload. Confirm persistence for that client, correct localization, and unchanged global hook debugging.
7. Call `Promise.all([api.open(), api.openSettings()])` and confirm a single application instance and no duplicate listeners.
8. Change the ID in a test copy of the manifest, package metadata, constants and translation roots, rebuild, and verify translated keys, style scoping, template paths, and API identity. Test translation/style changes in watch and hot mode.
9. If a feature adds a wrapper, test real libWrapper and each supported fallback scenario explicitly.
10. Confirm that the module opens no socket channel: `game.modules.get(MODULE_ID).socket` stays the manifest boolean and no remote action is registered.

Controlled Node tests do not establish real Foundry rendering, browser behavior, multiplayer synchronization, or installed-package compatibility. Complete those checks on the installed package.
