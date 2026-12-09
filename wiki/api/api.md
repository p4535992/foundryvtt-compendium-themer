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
- `getStatus()` returns a snapshot with `id`, `title`, `version`, `ready`, `status`, `socketActive`, and `socketProvider`.
- `openSettings()` and its alias `open()` wait for readiness and return a promise for the rendered settings application.

An integration that starts before the module can register a listener for the module-specific ready hook. Foundry passes the initialized API to the callback.

```js
Hooks.once("compendium-themer.ready", (api) => {
    console.log(api.getStatus());
});
```

## Compendium themes

### `getThemes()`

Returns the themes currently registered for this world, grouped by the module id that owns them. The built-in themes are merged with the values stored in the world-scoped `configurations` setting.

```js
const themes = game.modules.get("compendium-themer").api.getThemes();
console.log(Object.keys(themes));
```

### `addModule(moduleId, options)`

Adds or replaces the themes owned by one module and rebuilds the rendered directory.

| Param      | Type               | Description                               |
| ---------- | ------------------ | ----------------------------------------- |
| `moduleId` | `string`           | Key used to group the themes.             |
| `options`  | `Theme \| Theme[]` | One theme definition or an array of them. |

A `Theme` object accepts these optional fields. `dataPack` is required and must look like `module.pack`.

| Field                 | Type     | Description                                                                     |
| --------------------- | -------- | ------------------------------------------------------------------------------- |
| `dataPack`            | `string` | Pack reference, for example `mmm.mmmm`.                                         |
| `colorText`           | `string` | CSS color applied to the pack label, for example `#ff5252`.                     |
| `iconText`            | `string` | Font Awesome classes applied to the pack icon, for example `fa-solid fa-ghost`. |
| `bannerImage`         | `string` | Image path used as the pack banner.                                             |
| `backgroundColorText` | `string` | CSS background applied behind the label, for example `#ece9df`.                 |
| `fontFamilyText`      | `string` | CSS font family applied to the label.                                           |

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

### `removeModule(moduleId)`

Removes the themes owned by one module and rebuilds the rendered directory, so the core look comes back. The stored configuration is a world setting, therefore the core synchronizes it to every client and each of them rebuilds its own directory.

```js
await game.modules.get("compendium-themer").api.removeModule("mmm");
```

### `refresh()`

Re-applies the stored themes to the rendered interface without rebuilding it. Use it after changing a world setting outside the settings window.

```js
game.modules.get("compendium-themer").api.refresh();
```

## Remote calls

After `await api.whenReady`, use `api.socket` for named calls to other clients. The active service is also available at `game.modules.get(MODULE_ID).socket`. The built-in `getStatus` action returns the receiving client's status snapshot.

```js
const gmStatus = await api.socket.executeAsGM("getStatus", {}, { timeout: 5000 });
console.log(gmStatus);
```

- `executeAsGM(action, payload?, options?)` and `executeAsUser(action, userId, payload?, options?)` return a promise for one recipient's result. The GM call requires an active GM.
- `executeForUsers(action, userIds, payload?, options?)`, `executeForEveryone(action, payload?, options?)`, and `executeForOthers(action, payload?, options?)` return a promise for a map keyed by Foundry user, with a fulfilled or rejected result for each recipient.
- The payload defaults to `{}` and accepts a JSON object or array. Set `options.timeout` in milliseconds to limit how long the caller waits. Remote calls require Foundry's `QUERY_USER` permission and the action's authorization.

See the [runtime guide](../runtime.md) for action registration and authorization, and the [socketlib migration guide](../socketlib-migration.md) for the optional `api.socket.compat` interface.
