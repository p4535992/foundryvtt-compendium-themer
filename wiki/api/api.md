# Module API

Macros and other modules can access the API at `game.modules.get("compendium-themer").api` after Foundry's `init` hook. In a running world, try this in the browser console.

```js
const api = game.modules.get("compendium-themer").api;
await api.whenReady;
console.log(api.getStatus());
await api.openSettings();
```

## Editor support

From a checkout, run `npm ci` and `npm run types`. A JavaScript macro source at the checkout root can use the generated public interface through a JSDoc import.

```js
/** @param {typeof import("./.generated/types/src/scripts/api.js").moduleApi} api */
export async function inspectModule(api) {
    return (await api.whenReady).getStatus();
}
```

## Readiness and status

- `id`, `title`, and `version` identify the running module.
- `status` starts as `"initializing"` and becomes `"ready"` or `"failed"`. The boolean `ready` is true once initialization succeeds.
- `whenReady` resolves to the API instance on success. If initialization fails, it rejects with the same `Error` exposed by `error`. Before a failure, `error` is `null`.
- `getStatus()` returns a snapshot with `id`, `title`, `version`, `ready`, and `status`.
- `openSettings()` and its alias `open()` wait for readiness and return a promise for the rendered settings application.

An integration that starts before the module can register a listener for the module-specific ready hook. Foundry passes the initialized API to the callback.

```js
Hooks.once("compendium-themer.ready", (api) => {
    console.log(api.getStatus());
});
```

## Compendium themes

### `getThemes()`

Returns the themes currently registered for this world, grouped by the module id that owns them. The built-in themes are merged with the values stored in the world-scoped `configurations` setting. The name-derived automatic themes are not part of this map; read them with `getTheme()`.

```js
const themes = game.modules.get("compendium-themer").api.getThemes();
console.log(Object.keys(themes));
```

### `getTheme(packId)`

Resolves the theme applied to one pack, or `null` when the pack has no theme. A registered theme always wins; when no module registered the pack, the automatic theme derived from its name is returned while the `autoTheme` world setting is enabled.

```js
const theme = game.modules.get("compendium-themer").api.getTheme("dnd5e.spells");
console.log(theme?.colorText, theme?.iconText);
```

### `addModule(moduleId, options)`

Adds or replaces the themes owned by one module and repaints the rendered directory.

| Param      | Type               | Description                               |
| ---------- | ------------------ | ----------------------------------------- |
| `moduleId` | `string`           | Key used to group the themes.             |
| `options`  | `Theme \| Theme[]` | One theme definition or an array of them. |

A `Theme` object accepts these optional fields. `dataPack` is required and must look like `module.pack`.

| Field                 | Type     | Description                                                                                 |
| --------------------- | -------- | ------------------------------------------------------------------------------------------- |
| `dataPack`            | `string` | Pack reference, for example `mmm.mmmm`.                                                     |
| `colorText`           | `string` | CSS color applied to the pack label, for example `#ff5252`.                                 |
| `iconText`            | `string` | Font Awesome classes applied to the pack icon, for example `fa-solid fa-ghost`.             |
| `bannerImage`         | `string` | Image path used as the pack banner, or `none` to hide it and `core` to keep the core image. |
| `backgroundColorText` | `string` | CSS background applied behind the label, for example `#ece9df`.                             |
| `fontFamilyText`      | `string` | CSS font family applied to the label.                                                       |

Returns a promise for the stored theme map. Invalid input rejects with a `TypeError`.

```js
await game.modules.get("compendium-themer").api.addModule("mmm", [
    {
        dataPack: "mmm.mmmmi",
        colorText: "#ff5252",
        iconText: "fa-solid fa-skull-crossbones",
        bannerImage: "modules/compendium-themer/assets/mmm/cover.webp",
    },
    {
        dataPack: "mmm.mmmm",
        colorText: "#ff5252",
        bannerImage: "modules/compendium-themer/assets/mmm/cover.webp",
    },
]);
```

### Folders inside a pack

The optional `Theme.packFolders` field maps folder document IDs to styles within the specified pack. Each style requires a hexadecimal `color` for the header, left border and badge. Set `colorText` to change the foreground. An optional `badge` adds plain text to each direct entry. Child folders use their own settings.

A GM can register a theme even when the pack is locked. Themer stores the configuration in the world and leaves the pack documents unchanged. Use `setFolderTheme` for a world folder that groups entire packs.

```js
const api = await game.modules.get("compendium-themer").api.whenReady;
const dataPack = "acme.adventures";
await api.addModule("acme", {
    dataPack,
    packFolders: {
        D5eAdvLevels0102: { color: "#50c878", colorText: "#102416", badge: "01-02" },
        D5eAdvLevels1920: { color: "#5f0100", badge: "19-20" },
    },
});
const style = api.getPackFolderTheme(dataPack, "D5eAdvLevels0102");
```

`getPackFolderTheme(packId, folderId)` returns the style or `null` if the pack has no rule for that folder. Pass all of the module's pack themes in one `addModule` call. Omitting a previously registered folder restores its original appearance.

### `removeModule(moduleId)`

Removes the themes owned by one module and repaints the rendered directory, so the core look comes back. The stored configuration is a world setting, therefore the core synchronizes it to every client and each of them repaints its own directory.

```js
await game.modules.get("compendium-themer").api.removeModule("mmm");
```

### `refresh()`

Re-applies the stored themes to the rendered interface, including the pack windows that are already open, without rebuilding the directory. Use it after changing a world setting outside the settings window.

```js
game.modules.get("compendium-themer").api.refresh();
```

### Theme change hook

`addModule` and `removeModule` announce the new theme set. The callback receives the stored theme map, the same value returned by `getThemes()`.

```js
Hooks.on("compendium-themer.themesChanged", (themes) => {
    console.log(Object.keys(themes));
});
```

Both methods repaint instead of re-rendering: the module records every value it writes and restores it before applying a new theme, so the scroll position, the focused element and the expanded folders survive a theme change.

## Compendium folder themes

A folder theme styles every pack stored inside a compendium folder, subfolders included, and is stored on the `Folder` document itself. A theme registered for one exact pack still wins over the theme of its folder.

### `getFolderThemes()`

Returns the compendium folders of this world with the theme they carry.

```js
const folders = game.modules.get("compendium-themer").api.getFolderThemes();
console.log(folders.map((folder) => [folder.name, folder.packs, folder.theme]));
```

Each entry exposes `id`, `name`, `depth`, the native `color` as `#rrggbb`, the stored `theme` and the number of `packs` stored directly in the folder.

### `getFolderTheme(folderId)`

Returns the theme stored on one folder, or `null` when the folder carries none.

### `setFolderTheme(folderId, theme)`

Stores the theme of one folder and repaints the directory and the opened pack windows. A blank field is removed, so the folder keeps the folder color or the automatic palette for that field.

| Field                 | Type     | Description                                                                                                                      |
| --------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `colorText`           | `string` | Color used as the palette base of the packs inside the folder.                                                                   |
| `iconText`            | `string` | Font Awesome classes applied to the packs inside the folder.                                                                     |
| `bannerImage`         | `string` | Image path used as the banner of the packs inside the folder, or one of the `default`, `none` and `core` values described below. |
| `backgroundColorText` | `string` | CSS background applied behind the labels inside the folder.                                                                      |
| `fontFamilyText`      | `string` | CSS font family applied to the labels inside the folder.                                                                         |

`bannerImage` also accepts two values that are not file paths:

| Value  | Effect                                                                               |
| ------ | ------------------------------------------------------------------------------------ |
| `none` | Hides the background of the packs inside the folder.                                 |
| `core` | Restores the image shipped with the pack, even when the world hides the backgrounds. |

An empty string removes the field, so the folder follows the `removeBanners` world setting, which hides the backgrounds by default; the window labels that state `Default (world setting)`.

```js
const api = game.modules.get("compendium-themer").api;
const [monsters] = api.getFolderThemes().filter((folder) => folder.name === "Monsters");
await api.setFolderTheme(monsters.id, {
    iconText: "fa-solid fa-dragon",
    colorText: "#0f766e",
    backgroundColorText: "#0b2b2a",
    bannerImage: "core",
});
```

### `removeFolderTheme(folderId)`

Removes the theme of one folder and repaints. The packs fall back to the folder color and to the automatic palette.

### `openFolderThemes()`

Renders the window that edits the folder themes and lists the banner images available to them. The window reads the three neutral banners shipped in `assets/folders` and the images placed in `worlds/<world>/compendium-themer/folders`, and rescans them on request. It uploads no file: a custom banner is copied into that world folder, or set as any path with `setFolderTheme()`. The icon field opens a searchable picker over the Font Awesome icons of the client, the label background pairs its text field with a color swatch, and the font family suggests the families installed in the client; every picker writes into the text field, so a value outside the offered lists is still accepted.

### Folder theme change hook

`compendium-themer.folderThemesChanged` receives the stored theme, or `null` after a removal.

```js
Hooks.on("compendium-themer.folderThemesChanged", (theme) => {
    console.log(theme);
});
```

## Remote calls

The module needs no remote call: a theme change is a world setting, so Foundry delivers it to every client and each client repaints its own directory. The module opens no socket channel and registers no action.

See the [runtime guide](../runtime.md) for the theming hooks and the settings application.
