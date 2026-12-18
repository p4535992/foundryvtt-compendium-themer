# Verification

## Version 14.0.0

Version 14.0.0 adds the ModuleApi readiness and settings contract, explicit identity constants, and the compendium theming with its automatic themes. Development dependencies are pinned in package.json and resolved in the committed package-lock.json; use npm ci for reproducible installations.

The validation gates for this release include:

- ESLint for JavaScript and a source-contract check for JSON, the three identity files, literal constants, version equality, and translation roots matching the manifest ID.
- Prettier formatting checks using the repository's configuration.
- Behavioral tests with the built-in Node test runner for API readiness, settings registration, the theming hooks, the theme store, the automatic themes, and targeted identity changes.
- Release tests for tag creation, stable and prerelease policies, interrupted uploads, draft recovery, and publication guards.
- A production Vite build and distribution validation, including structural language namespaces, injected Sass identity, and reusable settings resources.
- An isolated release build, exact-tag manifest validation, ZIP layout and checksum checks, and byte-for-byte comparison of both manifest copies.

Publication uses the explicit version entered in the Create Release workflow and requires its exact dated changelog entry. Source manifest, package, and literal MODULE_VERSION remain synchronized for development builds; release packaging stamps the selected version only into generated artifacts. Tags use strict, unprefixed SemVer. The stable channel rejects prerelease suffixes; the prerelease channel requires one.

Run `npm run check` before preparing a release. It builds the module, compiles declared source packs in a temporary directory, and verifies the combined distribution. The check leaves development compendiums in place. The GitHub Check workflow uses the same command. The Create Release workflow repeats these checks for both channels and verifies the uploaded module.json and module.zip before publishing the release.

## Published releases

The tags in this repository are `1.0.0` to `1.0.6` and `12.0.0`, all unprefixed; no 14.x release existed when the 14.0.0 artifacts were prepared. The checks above therefore describe that first Foundry 14 build, and they do not verify the older 12.0.0 artifact.

The 14.0.0 artifacts use the Node.js 24 line and npm 11.9.0 declared in package.json. Confirm the published tags with `git ls-remote --tags origin` before documenting a release as published.

## Build tools on Foundry 14.371

On 2026-12-02, the build tools were checked with the official Foundry 14.371 Node distribution and Node 24.22.3. On a clean checkout with a declared Scene pack, `npm run check` passed before any development pack existed. The Foundry CLI compiled and extracted a Scene with an embedded Level, preserving both document IDs. The `BaseModule` schema from 14.371 validated the release manifest. The LevelDB driver bundled with that build opened the database from the release ZIP and read both records.

The launcher selected the configured Node entry point and user data directory. Foundry reported generation 14, build 371 and requested a license signature. The test environment blocked the local listening socket, so the session ended before a world or browser client could connect.

## Foundry runtime validation

On 2026-12-02, the production build loaded in a licensed Foundry 14.371 world running D&D5e 6.1.2 with separate GM and player browser sessions. Both clients reached API readiness. The loaded manifest reported `minimum`, `verified` and `maximum` as `"14"`.

The player opened and closed the settings window and read the module status from the API. The module opened no socket channel and registered no remote action, because a theme change is a world setting that Foundry delivers to every client. No uncaught browser errors were observed during these checks.

Repeat the [runtime smoke tests](runtime.md) after changing the template in a derived module. The runtime result above covers the named scenarios on build 14.371.

## Compendium theming on Foundry 14.371

On 2026-12-10, the production build was validated in the licensed Foundry 14.371 laboratory world running D&D5e 6.1.2, with separate Gamemaster and PLAYER browser sessions. `npm run check` passed first: 113 behavioral tests, the TypeScript declaration consumer, TypeDoc, and 37 verified distribution files.

The eight laboratory scenarios then passed in one run, in about 115 seconds, with `status: passed` and no page errors:

- The automatic theme is registered with a `true` default, a world scope, `config: true` and GM restriction; disabling it restores the core directory and enabling it derives a color from the pack id and an icon from the pack name. The `autoThemeHue` and `autoThemeSaturation` settings are registered with the `-1` and `60` defaults, a colored compendium folder drives the hue of the packs it contains without touching the packs outside it, and a forced hue applies to every pack outside a colored folder.
- The palette is generic: every pack of one package shares a hue, two packages never share one, a colored folder wins over the package hue, and every derived label keeps the 0.25 luminance floor. The scenario passed on the D&D5e, Pathfinder Second Edition and Forbidden Lands laboratory worlds after the floor was lowered from 0.40 to 0.25; the earlier ten-world run (D&D5e, Pathfinder Second Edition, Black Flag, Call of Cthulhu 7th Edition, Forbidden Lands, Daggerheart, Fabula Ultima, Twodsix, GURPS, Delta Green) used the previous 0.40 floor.
- The module opens no socket channel: the manifest flag stays `false`, the API exposes no `socket` member and `getStatus()` reports no socket field.
- A theme registered through the public API wins over the derived one, the derived color is stable across `refresh()`, and the setting is restored to its previous value.
- A registered theme restyles the directory entry and the pack window header; changing it and then removing it repaints the captured entry and the still-open window without replacing the DOM node, and the entry returns to its previous color, banner and icon.
- `getTheme` resolves the registered theme, returns `null` for an unknown pack and for an invalid reference, and stops resolving a removed theme; `compendium-themer.themesChanged` announces both the addition and the removal.
- The layout settings, the settings window and the reset menu behave as documented, and a PLAYER client follows a world theme change without a manual re-render.

The compendium folder themes were then checked by hand in the same laboratory world, because the scenario suite predates them. The window rendered the five compendium folders of the dnd5e world with their native colors. Saving a theme on the `Monsters` folder (dragon icon, `#0f766e` color, `#0b2b2a` label background, the `slate.png` banner) stored the flag on the folder document, the two packs inside it repainted with the derived teal shades, the registered icon and the banner, and a pack with a similar name outside that folder kept its previous color. The banner list reported the three banners shipped with the module and the world folder, and the selected banner replaced the pack images of the two packs. The theme survived a server restart, and removing it restored the folder color, the automatic icon and the original pack images. No browser errors were observed. This is a manual check, not an automated scenario.

The compendium background setting and its per-folder overrides were checked by hand on the same build, after the `removeBanners` default was flipped to enabled. With the twenty-four packs of the dnd5e directory expanded, the setting hid all twenty-four banners and kept the label, the icon and the source footer, and the `Show backgrounds` button of the settings window restored them. A folder theme then overrode the world setting in four different ways in one directory: `D&D Legacy Content` with `No banner` stayed hidden, `Character Features` and `D&D Modern Content` with `Default` followed the world setting, `Items & Spells` with `parchment.png` showed the module banner and `Monsters` with `Core banner` brought the two original images back, for four visible and twenty hidden banners. The opened pack window of a `No banner` folder kept the core header image instead of a broken `url('none')`, and the one of the `parchment.png` folder replaced both the header background and the image. The automatic theme combined with the compact layout rendered the one-line rows, and adding `Hide Compendium Source` removed the package name. No browser errors were observed. This is a manual check, not an automated scenario.

The folder theme window was checked on the same build after it was made compact and the upload control was removed. Each of the five folders rendered in a seventy-eight pixel row: the folder name with its packs and the two icon buttons, then the five fields aligned under a single legend. The window measured 700 by 680 pixels instead of the previous 620 by 1240, the banner column showed the whole `Default (world setting)` label beside its folder button, and no `openAssetFolder` button was rendered. Saving an icon on `Character Features` stored `{"iconText": "fa-solid fa-book-open"}` and enabled its clear button, clearing it stored an empty theme again, and `Rescan images` re-rendered the list with the three bundled banners and zero world banners. No browser errors were observed. This is a manual check, not an automated scenario.

The icon picker and the two smaller pickers were checked on the same build. The icon button of a row opened a 540 by 560 window that indexed 3400 Font Awesome names from the loaded stylesheets, showed the first 240 with the counter `240 of 3400 icons`, and left the cursor in the search field. Typing `dragon` filtered the grid to the one matching tile, and clicking it closed the window, wrote `fa-solid fa-dragon` into the icon field and repainted the row icon. Typing `book` showed `25 of 25 icons` and the tiles rendered the glyphs of the loaded Font Awesome 7.2.0 Pro fonts. The label background swatch wrote its hex value into the text field, a hex typed by hand moved the swatch, and the font family field offered the twelve families of `CONFIG.fontDefinitions`. No remote request was issued and no browser errors were observed. This is a manual check, not an automated scenario.

The banner picker was checked on the same build. The folder button of a row opened the Foundry `Image Browser` with `canUpload: false`: the upload tab and its button were absent, and the three bundled banners were listed. Choosing `slate.png` closed the window and selected that path in the banner list of the row. Browsing to `systems/dnd5e/icons/svg/abilities` and choosing `charisma.svg` added a seventh option labelled with the full path and selected it, so a banner outside the scanned folders is usable without being copied first. Submitting the picker with a directory row selected logged `You must select a file to proceed.`, which is the Foundry guard for that misuse and not a module error. No other browser errors were observed. This is a manual check, not an automated scenario.

These results cover the named scenarios on that build. The palette scenario also ran on the ten laboratory worlds listed above; the other scenarios, the folder theme check and the optional modules named by the built-in themes are not certified on those systems, and no other Foundry build is covered.

## Maintaining the verification record

Keep release-specific test results separate from compatibility claims. Adding a dependency, integration, compendium, or permission-sensitive feature may require additional focused checks. Record the exact Foundry build and client roles used when completing runtime validation.
