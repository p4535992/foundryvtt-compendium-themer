/**
 * Exercise settings, hooks and client readiness.
 * @module
 */

import { HandlebarsHelpers } from "../src/scripts/handlebars-helpers.js";
import assert from "node:assert/strict";
import test from "node:test";
import { ModuleApi, moduleApi } from "../src/scripts/api.js";
import { onInit } from "../src/scripts/hooks/init.js";
import { onSetup } from "../src/scripts/hooks/setup.js";
import { onReady } from "../src/scripts/hooks/ready.js";
import { MODULE_ID, MODULE_PATH, MODULE_TITLE, translationKey } from "../src/scripts/constants.js";
import { getLibWrapper, LibWrapperFallback } from "../src/scripts/lib/libwrapper-shim.js";
import { configureLogging, reportError } from "../src/scripts/logger.js";
import {
  AUTO_THEME_GROUP,
  assignPackageHues,
  autoThemeFor,
  collectAutoThemes,
  colorForPack,
  folderColorOf,
  paletteForPack,
  parseColor,
  withAutoThemes,
} from "../src/scripts/features/compendium-theming/auto-theme.js";
import { indexThemes } from "../src/scripts/features/compendium-theming/dom.js";
import { normalizeTheme } from "../src/scripts/features/compendium-theming/theme-store.js";
import {
  isImagePath,
  normalizeAssetList,
  userAssetPath,
} from "../src/scripts/features/compendium-theming/asset-library.js";
import {
  BANNER_CORE,
  BANNER_NONE,
  folderThemeChain,
  getFolderTheme,
  listFolderThemes,
  normalizeFolderTheme,
  removeFolderTheme,
  setFolderTheme,
} from "../src/scripts/features/compendium-theming/folder-theme.js";
import {
  FALLBACK_ICON_NAMES,
  iconClass,
  listIconNames,
  parseIconClass,
  searchIcons,
} from "../src/scripts/features/compendium-theming/icon-library.js";

function createApiController(openApplication) {
  const api = new ModuleApi({ openApplication });
  return {
    api,
    markReady: () => api._markReady(),
    fail: (error) => api._failInitialization(error),
  };
}

test("lifecycle exposes the public API after services are ready", async (t) => {
  const previousGame = globalThis.game;
  const previousFoundry = globalThis.foundry;
  const previousHooks = globalThis.Hooks;
  let phase = "init";
  const registered = [];
  const menus = [];
  const reads = [];
  const loadedTemplates = [];
  const emitted = [];
  const source = { version: "14.0.0" };
  const installedModule = { ...source, toObject: () => ({ ...source }), toJSON: () => ({ ...source }) };
  globalThis.game = {
    modules: new Map([[moduleApi.id, installedModule]]),
    settings: {
      register(namespace, key, options) {
        assert.equal(phase, "init");
        registered.push({ namespace, key, options });
      },
      registerMenu(namespace, key, options) {
        assert.equal(phase, "init");
        menus.push({ namespace, key, options });
      },
      get(namespace, key) {
        if (phase === "init") throw new Error("Settings storage is unavailable during init.");
        reads.push({ namespace, key, phase });
        return false;
      },
    },
  };
  class ApplicationV2 {}
  globalThis.foundry = {
    applications: {
      api: { ApplicationV2, DialogV2: { confirm: async () => false } },
      handlebars: { loadTemplates: async (templates) => loadedTemplates.push(...templates) },
    },
  };
  const renderHooks = new Map();
  globalThis.Hooks = {
    on: (name, handler) => renderHooks.set(name, handler),
    callAll: (...args) => emitted.push(args),
  };
  t.after(() => {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousFoundry === undefined) delete globalThis.foundry;
    else globalThis.foundry = previousFoundry;
    if (previousHooks === undefined) delete globalThis.Hooks;
    else globalThis.Hooks = previousHooks;
    configureLogging({ debug: false });
  });

  onInit();
  assert.equal(installedModule.api, moduleApi);
  assert.ok(installedModule.api instanceof ModuleApi);
  assert.deepEqual(
    registered.map((entry) => entry.key),
    [
      "configurations",
      "removeBanners",
      "bannerHeight",
      "hideSource",
      "labelAlignment",
      "applyMinimalCss",
      "wrapNames",
      "autoTheme",
      "autoThemeHue",
      "autoThemeSaturation",
      "debug",
    ],
  );
  assert.ok(registered.every((entry) => entry.namespace === MODULE_ID));
  const wrap = registered.find((entry) => entry.key === "wrapNames").options;
  assert.equal(wrap.type, Boolean);
  assert.equal(wrap.default, true);
  assert.equal(wrap.scope, "world");
  assert.equal(wrap.onChange, registered.find((entry) => entry.key === "applyMinimalCss").options.onChange);
  assert.equal(menus.length, 2);
  assert.deepEqual(
    menus.map((entry) => entry.key),
    ["settingsWindow", "resetAllSettings"],
  );
  for (const menu of menus) {
    assert.equal(typeof menu.options.type, "function");
    assert.ok(menu.options.type.prototype instanceof ApplicationV2);
  }
  assert.equal(typeof renderHooks.get("renderSettingsConfig"), "function");
  assert.equal(typeof renderHooks.get("renderCompendiumDirectory"), "function");
  assert.equal(typeof renderHooks.get("renderCompendium"), "function");
  assert.deepEqual(reads, []);
  assert.equal(moduleApi.ready, false);
  assert.equal(installedModule.socket, undefined);

  phase = "setup";
  onSetup();
  assert.deepEqual(reads, [{ namespace: moduleApi.id, key: "debug", phase: "setup" }]);

  phase = "ready";
  await onReady();
  assert.equal(await moduleApi.whenReady, moduleApi);
  assert.deepEqual(loadedTemplates, [`${MODULE_PATH}/templates/module-settings.hbs`]);
  assert.deepEqual(emitted, [[`${MODULE_ID}.ready`, moduleApi]]);
  assert.deepEqual(moduleApi.getStatus(), {
    id: MODULE_ID,
    title: MODULE_TITLE,
    version: "14.0.0",
    ready: true,
    status: "ready",
  });
});

test("the public API waits for initialization and coalesces simultaneous opens", async () => {
  let openCount = 0;
  let completeOpen;
  let signalStarted;
  const started = new Promise((resolve) => {
    signalStarted = resolve;
  });
  const application = { id: "settings" };
  const controller = createApiController(() => {
    openCount += 1;
    signalStarted();
    return new Promise((resolve) => {
      completeOpen = resolve;
    });
  });

  const first = controller.api.open();
  const second = controller.api.openSettings();
  await Promise.resolve();
  assert.equal(openCount, 0);
  assert.equal(controller.api.ready, false);

  controller.markReady();
  controller.markReady();
  assert.equal(await controller.api.whenReady, controller.api);
  await started;
  assert.equal(openCount, 1);
  completeOpen(application);
  assert.deepEqual(await Promise.all([first, second]), [application, application]);
  assert.equal(controller.api.status, "ready");
});

test("error reporting preserves a startup failure even if UI services are unavailable", (t) => {
  const previousGame = globalThis.game;
  const previousUi = globalThis.ui;
  const previousError = console.error;
  const previousWarn = console.warn;
  const logged = [];
  globalThis.game = {
    i18n: {
      format() {
        throw new Error("Localization is unavailable.");
      },
    },
  };
  globalThis.ui = {
    notifications: {
      error() {
        throw new Error("Notifications are unavailable.");
      },
    },
  };
  console.error = (...values) => {
    logged.push(values);
  };
  console.warn = () => {};
  t.after(() => {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousUi === undefined) delete globalThis.ui;
    else globalThis.ui = previousUi;
    console.error = previousError;
    console.warn = previousWarn;
  });

  const original = new Error("Registration failed.");
  assert.doesNotThrow(() => reportError("Initialization", original));
  assert.equal(logged[0].at(-1), original);
});

test("an initialization failure rejects waiting callers and cannot become ready", async () => {
  let opened = false;
  const controller = createApiController(() => {
    opened = true;
  });
  const expected = new Error("Template loading failed");
  const waitingOpen = assert.rejects(controller.api.open(), (error) => error === expected);
  const waitingReady = assert.rejects(controller.api.whenReady, (error) => error === expected);

  controller.fail(expected);
  controller.markReady();
  await Promise.all([waitingOpen, waitingReady]);
  assert.equal(controller.api.status, "failed");
  assert.equal(controller.api.error, expected);
  assert.equal(opened, false);
});

test("a window-opening failure can be retried without corrupting readiness", async () => {
  let attempts = 0;
  const application = { id: "recovered" };
  const controller = createApiController(() => {
    attempts += 1;
    if (attempts === 1) throw new Error("Rendering failed");
    return application;
  });
  controller.markReady();

  await assert.rejects(controller.api.open(), /Rendering failed/);
  assert.equal(await controller.api.open(), application);
  assert.equal(attempts, 2);
  assert.equal(controller.api.ready, true);
});

test("the public API reports the installed package version", (t) => {
  const previous = globalThis.game;
  const controller = createApiController(() => {});
  globalThis.game = {
    modules: new Map([[controller.api.id, { version: "2.3.4" }]]),
  };
  t.after(() => {
    if (previous === undefined) delete globalThis.game;
    else globalThis.game = previous;
  });
  assert.equal(controller.api.version, "2.3.4");
});

test("the settings application manages the client debug and banner settings", async (t) => {
  const previousGame = globalThis.game;
  const previousFoundry = globalThis.foundry;
  let debug = false;
  let hideBanners = true;
  const writes = [];
  const renders = [];
  class ApplicationV2 {
    async _prepareContext() {
      return { inherited: true };
    }
    async render(options) {
      renders.push(options);
      return this;
    }
  }
  globalThis.foundry = {
    applications: { api: { ApplicationV2, HandlebarsApplicationMixin: (Base) => class extends Base {} } },
  };
  globalThis.game = {
    modules: new Map([[MODULE_ID, { version: "14.0.0", bugs: "https://github.com/example/renamed-module/issues" }]]),
    settings: {
      get(namespace, key) {
        assert.equal(namespace, MODULE_ID);
        if (key === "configurations") return {};
        if (key === "removeBanners") return hideBanners;
        assert.equal(key, "debug");
        return debug;
      },
      async set(namespace, key, value) {
        writes.push({ namespace, key, value });
        if (key === "removeBanners") hideBanners = value;
        else debug = value;
        return value;
      },
    },
  };
  t.after(() => {
    if (previousGame === undefined) delete globalThis.game;
    else globalThis.game = previousGame;
    if (previousFoundry === undefined) delete globalThis.foundry;
    else globalThis.foundry = previousFoundry;
  });

  const { ModuleSettingsApplication } = await import("../src/scripts/applications/module-settings.js");
  const application = new ModuleSettingsApplication();
  const context = await application._prepareContext({});
  assert.equal(context.inherited, true);
  assert.equal(context.moduleTitle, MODULE_TITLE);
  assert.equal(context.enabled, false);
  assert.equal(context.issueTrackerUrl, "https://github.com/example/renamed-module/issues");
  assert.equal(context.labels.reportIssue, translationKey("Settings.ReportIssue"));
  assert.equal(context.labels.toggle, translationKey("Application.EnableDebug"));
  assert.equal(context.hideBanners, true);
  assert.equal(context.labels.banners, translationKey("Application.BannersLabel"));
  assert.equal(context.labels.bannersToggle, translationKey("Application.ShowBanners"));
  assert.equal(ModuleSettingsApplication.DEFAULT_OPTIONS.id, `${MODULE_ID}-settings`);
  assert.equal(ModuleSettingsApplication.PARTS.content.template, `${MODULE_PATH}/templates/module-settings.hbs`);

  let prevented = false;
  const button = { disabled: false };
  await ModuleSettingsApplication.toggleDebug.call(application, { preventDefault: () => (prevented = true) }, button);
  assert.equal(prevented, true);
  assert.equal(button.disabled, false);
  assert.deepEqual(writes, [{ namespace: MODULE_ID, key: "debug", value: true }]);
  assert.deepEqual(renders, [{ force: false }]);
  const refreshed = await application._prepareContext({});
  for (const bugs of [undefined, "invalid", "javascript:void(0)"]) {
    globalThis.game.modules.get(MODULE_ID).bugs = bugs;
    assert.equal((await application._prepareContext({})).issueTrackerUrl, null);
  }
  assert.equal(refreshed.enabled, true);
  assert.equal(refreshed.labels.toggle, translationKey("Application.DisableDebug"));

  const bannerButton = { disabled: false };
  await ModuleSettingsApplication.toggleBanners.call(
    application,
    { preventDefault: () => (prevented = true) },
    bannerButton,
  );
  assert.equal(bannerButton.disabled, false);
  assert.equal(hideBanners, false);
  assert.deepEqual(writes.at(-1), { namespace: MODULE_ID, key: "removeBanners", value: false });
  assert.deepEqual(renders, [{ force: false }, { force: false }]);
  const shown = await application._prepareContext({});
  assert.equal(shown.hideBanners, false);
  assert.equal(shown.labels.bannersToggle, translationKey("Application.HideBanners"));
});

test("the fallback preserves method context, arguments, return values, and an inherited method", (t) => {
  const prototype = {
    multiply(value) {
      return this.factor * value;
    },
  };
  const target = Object.assign(Object.create(prototype), { factor: 3 });
  globalThis.__moduleTemplateTest = target;
  t.after(() => {
    delete globalThis.__moduleTemplateTest;
  });

  LibWrapperFallback.register(
    "test",
    "__moduleTemplateTest.multiply",
    function (wrapped, value) {
      assert.equal(this, target);
      return wrapped(value + 1) + 2;
    },
    "WRAPPER",
  );

  assert.equal(target.multiply(2), 11);
  assert.equal(prototype.multiply.call({ factor: 2 }, 2), 4);
});

test("the fallback handles a quoted getter and setter without altering the other accessor", (t) => {
  const target = {
    value: 2,
    get ["sample.value"]() {
      return this.value;
    },
    set ["sample.value"](value) {
      this.value = value;
    },
  };
  globalThis.__moduleTemplateTest = target;
  t.after(() => {
    delete globalThis.__moduleTemplateTest;
  });

  LibWrapperFallback.register(
    "test",
    "__moduleTemplateTest['sample.value']",
    function (wrapped) {
      return wrapped() * 2;
    },
    "WRAPPER",
  );
  LibWrapperFallback.register(
    "test",
    '__moduleTemplateTest["sample.value"]#set',
    function (wrapped, value) {
      return wrapped(value + 1);
    },
    "WRAPPER",
  );

  target["sample.value"] = 4;
  assert.equal(target.value, 5);
  assert.equal(target["sample.value"], 10);
  assert.throws(() => LibWrapperFallback.register("test", "__moduleTemplateTest.missing", () => {}), /missing/);
});

test("real libWrapper is preferred without creating a fallback registration", (t) => {
  const previous = globalThis.libWrapper;
  const real = { is_fallback: false, register() {} };
  globalThis.libWrapper = real;
  t.after(() => {
    if (previous === undefined) delete globalThis.libWrapper;
    else globalThis.libWrapper = previous;
  });

  assert.equal(getLibWrapper(), real);
  delete globalThis.libWrapper;
  assert.equal(getLibWrapper(), LibWrapperFallback);
});

test("template helpers use the module namespace and preserve existing registrations", (t) => {
  const original = globalThis.Handlebars;
  t.after(() => {
    if (original === undefined) delete globalThis.Handlebars;
    else globalThis.Handlebars = original;
  });
  const core = (text) => text;
  const registry = { localize: core };
  globalThis.Handlebars = { helpers: registry, registerHelper: (helpers) => Object.assign(registry, helpers) };
  HandlebarsHelpers.register();
  assert.deepEqual(registry, { localize: core });

  class CustomHelpers extends HandlebarsHelpers {
    static helpers = { localize: (text) => text.toUpperCase() };
  }
  CustomHelpers.register();
  CustomHelpers.register();
  const key = `${MODULE_ID}-localize`;
  assert.equal(registry[key]("hello"), "HELLO");
  assert.equal(registry.localize, core);

  class ConflictingHelpers extends HandlebarsHelpers {
    static helpers = { fresh: core, localize: core };
  }
  assert.throws(() => ConflictingHelpers.register(), /already registered/);
  assert.equal(registry[key], CustomHelpers.helpers.localize);
  assert.equal(Object.hasOwn(registry, `${MODULE_ID}-fresh`), false);
});

test("automatic themes derive a color from the pack id and an icon from the name", () => {
  assert.equal(autoThemeFor({}), null);
  assert.equal(autoThemeFor({ id: "not a pack" }), null);

  assert.deepEqual(autoThemeFor({ id: "dnd5e.spells", label: "Spells (SRD)", type: "Item" }), {
    dataPack: "dnd5e.spells",
    colorText: colorForPack("dnd5e.spells"),
    iconText: "fa-solid fa-wand-sparkles",
  });
  assert.equal(
    autoThemeFor({ id: "dnd5e.classfeatures", label: "Class & Subclass Features (SRD)", type: "Item" }).iconText,
    "fa-solid fa-star",
  );
  assert.equal(
    autoThemeFor({ id: "dnd5e.subclasses", label: "Subclasses (SRD)", type: "Item" }).iconText,
    "fa-solid fa-sitemap",
  );
  assert.equal(
    autoThemeFor({ id: "dnd5e.classes", label: "Classes (SRD)", type: "Item" }).iconText,
    "fa-solid fa-hat-wizard",
  );
  assert.equal(
    autoThemeFor({ id: "dnd5e.monsters", label: "Monsters (SRD)", type: "Actor" }).iconText,
    "fa-solid fa-dragon",
  );

  const unknown = autoThemeFor({ id: "acme.unknown", label: "Zeta", type: "JournalEntry" });
  assert.equal(unknown.iconText, "fa-solid fa-book");
  assert.match(unknown.colorText, /^#[0-9a-f]{6}$/u);
  assert.equal(unknown.colorText, colorForPack("acme.unknown"));
  assert.equal(colorForPack("acme.unknown"), colorForPack("acme.unknown"));
});

test("the installed packages get distinct hues and their packs keep a shade", () => {
  const packages = [
    "dnd5e",
    "pf2e",
    "black-flag",
    "acme",
    "my-module",
    "CoC7",
    "daggerheart",
    "twodsix",
    "gurps",
    "wfrp4e",
    "projectfu",
    "forbidden-lands",
  ];
  const hues = assignPackageHues(packages);
  assert.equal(hues.size, packages.length);
  // Every package keeps its own hue, so two systems never look the same.
  assert.equal(new Set(hues.values()).size, packages.length);
  // The assignment does not depend on the iteration order or the case.
  assert.deepEqual(assignPackageHues([...packages].reverse().map((packageId) => packageId.toUpperCase())), hues);

  // The packs of one package stay inside its hue...
  const dnd5ePacks = ["dnd5e.spells", "dnd5e.monsters", "dnd5e.items", "dnd5e.classes", "dnd5e.journals"];
  const shades = dnd5ePacks.map((packId) => colorForPack(packId, { hues }));
  for (const shade of shades) {
    assert.ok(hueDistance(hueOf(shade), hues.get("dnd5e")) <= 5, `${shade} left the dnd5e hue`);
  }
  // ...while every pack keeps its own shade.
  assert.equal(new Set(shades).size, dnd5ePacks.length);

  // The same segment in another system belongs to another hue.
  const spells = ["dnd5e.spells", "pf2e.spells", "black-flag.spells"].map((packId) => colorForPack(packId, { hues }));
  assert.equal(new Set(spells).size, 3);

  // Two packages never render the same hue, whatever the pack.
  const packageHues = packages.map((packageId) => hueOf(colorForPack(`${packageId}.items`, { hues })));
  for (let first = 0; first < packageHues.length; first += 1) {
    for (let second = first + 1; second < packageHues.length; second += 1) {
      const distance = hueDistance(packageHues[first], packageHues[second]);
      assert.ok(distance > 6, `${packages[first]} and ${packages[second]} are only ${distance} degrees apart`);
    }
  }
});

test("a colored compendium folder and the hue setting drive the palette", () => {
  const hues = assignPackageHues(["dnd5e", "acme"]);

  // The folder color wins over the package hue and keeps its own saturation.
  const folder = paletteForPack("acme.items", { hues, folderColor: "#c0392b" });
  assert.ok(hueDistance(folder.hue, 6) <= 2, `unexpected folder hue ${folder.hue}`);
  assert.ok(folder.saturation > 0.5);

  // A forced hue wins over the package hue...
  assert.deepEqual(paletteForPack("acme.items", { hues, hue: 210, saturation: 40 }), { hue: 210, saturation: 0.4 });
  // ...but not over a colored folder.
  assert.equal(paletteForPack("acme.items", { hues, hue: 210, folderColor: "#c0392b" }).hue, folder.hue);

  // Without a folder the package hue is used with the configured saturation.
  assert.deepEqual(paletteForPack("acme.items", { hues, saturation: 30 }), {
    hue: hues.get("acme"),
    saturation: 0.3,
  });

  // A grey folder still yields readable shades.
  assert.ok(relativeLuminance(colorForPack("acme.items", { folderColor: "#808080" })) >= 0.25);

  // An unreadable value falls back to the package hue.
  assert.equal(paletteForPack("acme.items", { hues, folderColor: "not-a-color" }).hue, hues.get("acme"));
  assert.deepEqual(parseColor("#fff"), { hue: 0, saturation: 0 });
  assert.equal(parseColor(null), null);
});

test("the automatic themes follow the color of the compendium folder", () => {
  const packs = new Map([
    ["acme.spells", { metadata: { id: "acme.spells", label: "Spells", type: "Item" }, folder: { color: "#1e8449" } }],
    ["acme.monsters", { metadata: { id: "acme.monsters", label: "Monsters", type: "Actor" }, folder: { color: null } }],
  ]);
  const [spells, monsters] = collectAutoThemes({}, packs);
  const folderHue = parseColor("#1e8449").hue;
  assert.ok(hueDistance(hueOf(spells.colorText), folderHue) <= 5, `${spells.colorText} ignored the folder color`);
  assert.ok(hueDistance(hueOf(monsters.colorText), folderHue) > 5, `${monsters.colorText} followed the folder color`);

  // Foundry stores the folder color as a `Color` instance; both forms are read.
  assert.equal(folderColorOf({ folder: { color: "#1e8449" } }), "#1e8449");
  assert.equal(folderColorOf({ folder: { color: { toString: () => "#1e8449" } } }), "#1e8449");
  assert.equal(folderColorOf({ folder: { color: null } }), null);
  assert.equal(folderColorOf({}), null);
  // A nested pack keeps the color of the nearest colored ancestor.
  assert.equal(folderColorOf({ folder: { color: null, folder: { color: "#1e8449" } } }), "#1e8449");
  assert.equal(
    folderColorOf({ folder: { color: "#c0392b", folder: { color: "#1e8449" } } }),
    "#c0392b",
    "The nearest folder wins over its ancestors",
  );
});

test("automatic themes skip the packs that already have a theme", () => {
  const packs = new Map([
    ["acme.spells", { metadata: { id: "acme.spells", label: "Spells", type: "Item" } }],
    ["acme.monsters", { metadata: { id: "acme.monsters", label: "Monsters", type: "Actor" } }],
    ["acme.rules", { metadata: { id: "acme.rules", label: "Rules", type: "JournalEntry" } }],
  ]);
  const explicit = { acme: [{ dataPack: "acme.spells", colorText: "#ff0000" }] };

  assert.deepEqual(
    collectAutoThemes(explicit, packs).map((theme) => theme.dataPack),
    ["acme.monsters", "acme.rules"],
  );
  assert.deepEqual(collectAutoThemes(explicit, null), []);

  assert.equal(withAutoThemes(explicit, { autoTheme: false }, packs), explicit);
  const enabled = withAutoThemes(explicit, { autoTheme: true }, packs);
  assert.equal(enabled.acme, explicit.acme);
  assert.equal(enabled[AUTO_THEME_GROUP].length, 2);

  const byDefault = withAutoThemes(explicit, {}, packs);
  assert.deepEqual(byDefault[AUTO_THEME_GROUP], enabled[AUTO_THEME_GROUP]);

  const empty = {};
  assert.equal(withAutoThemes(empty, { autoTheme: true }, new Map()), empty);
});

/**
 * Compute the WCAG relative luminance of a `#rrggbb` color.
 * @param {string} color
 * @returns {number}
 */
function relativeLuminance(color) {
  const [red, green, blue] = [1, 3, 5]
    .map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16) / 255)
    .map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * Compute the hue of a `#rrggbb` color in degrees.
 * @param {string} color
 * @returns {number}
 */
function hueOf(color) {
  const [red, green, blue] = [1, 3, 5].map((offset) => Number.parseInt(color.slice(offset, offset + 2), 16) / 255);
  const max = Math.max(red, green, blue);
  const delta = max - Math.min(red, green, blue);
  if (delta === 0) return 0;
  const sector =
    max === red ? ((green - blue) / delta) % 6 : max === green ? (blue - red) / delta + 2 : (red - green) / delta + 4;
  return (sector * 60 + 360) % 360;
}

/**
 * Measure the shortest distance between two hues.
 * @param {number} first
 * @param {number} second
 * @returns {number}
 */
function hueDistance(first, second) {
  const difference = Math.abs(first - second) % 360;
  return Math.min(difference, 360 - difference);
}

test("the automatic name rules only match whole words", () => {
  const cases = [
    ["Spells (SRD)", "Item", "fa-solid fa-wand-sparkles"],
    ["Incantesimi (SRD)", "Item", "fa-solid fa-wand-sparkles"],
    ["Magie (SRD)", "Item", "fa-solid fa-wand-sparkles"],
    ["Monsters (SRD)", "Actor", "fa-solid fa-dragon"],
    ["Mostri (SRD)", "Actor", "fa-solid fa-dragon"],
    ["Class & Subclass Features (SRD)", "Item", "fa-solid fa-star"],
    ["Talenti (SRD)", "Item", "fa-solid fa-star"],
    ["Subclasses (SRD)", "Item", "fa-solid fa-sitemap"],
    ["Sottoclassi (SRD)", "Item", "fa-solid fa-sitemap"],
    ["Classes (SRD)", "Item", "fa-solid fa-hat-wizard"],
    ["Classi (SRD)", "Item", "fa-solid fa-hat-wizard"],
    ["Races (SRD)", "Item", "fa-solid fa-dna"],
    ["Specie (SRD)", "Item", "fa-solid fa-dna"],
    ["Backgrounds (SRD)", "Item", "fa-solid fa-scroll"],
    ["Items (SRD)", "Item", "fa-solid fa-suitcase"],
    ["Armi (SRD)", "Item", "fa-solid fa-suitcase"],
    ["Tabelle (SRD)", "RollTable", "fa-solid fa-table-list"],
    ["Regole (SRD)", "JournalEntry", "fa-solid fa-book"],
    ["Effetti (SRD)", "Item", "fa-solid fa-bolt"],
    ["Macros (SRD)", "Macro", "fa-solid fa-code"],
    ["Playlists (SRD)", "Playlist", "fa-solid fa-music"],
    ["Scene (SRD)", "Scene", "fa-solid fa-map"],
    ["Veicoli (SRD)", "Actor", "fa-solid fa-horse"],
    ["Monete (SRD)", "Item", "fa-solid fa-coins"],
  ];
  cases.forEach(([label, type, icon], index) => {
    const theme = autoThemeFor({ id: `acme.pack${index}`, label, type });
    assert.equal(theme.iconText, icon, `${label} should use ${icon}`);
  });

  // A stem inside a longer word is not a rule.
  const feathers = autoThemeFor({ id: "acme.feathers", label: "Feather Tokens", type: "Item" });
  assert.notEqual(feathers.iconText, "fa-solid fa-star");
  assert.equal(
    autoThemeFor({ id: "acme.spelljammer", label: "Spelljammer Items", type: "Item" }).iconText,
    "fa-solid fa-suitcase",
  );
});

test("the automatic palette keeps a readable relative luminance", () => {
  const packages = ["dnd5e", "pf2e", "black-flag", "acme", "my-module"];
  const hues = assignPackageHues(packages);
  const segments = [
    "spells",
    "monsters",
    "items",
    "classes",
    "journals",
    "tables",
    "macros",
    "conditions",
    "vehicles",
    "tradegoods",
  ];
  const colors = new Set();
  for (const packageId of packages) {
    for (const segment of segments) colors.add(colorForPack(`${packageId}.${segment}`, { hues }));
  }
  // A wide id sweep covers the lightness steps the per-pack variation can pick.
  for (let index = 0; index < 60; index += 1) colors.add(colorForPack(`acme.pack${index}`, { hues }));
  // A forced hue, a grey folder and a dark folder keep the same floor.
  colors.add(colorForPack("acme.items", { hue: 250, saturation: 100 }));
  colors.add(colorForPack("acme.items", { folderColor: "#808080" }));
  colors.add(colorForPack("acme.items", { folderColor: "#000080" }));

  for (const color of colors) {
    assert.match(color, /^#[0-9a-f]{6}$/u);
    assert.ok(relativeLuminance(color) >= 0.25, `${color} is too dark for the pack label`);
  }
});

test("the theme index resolves one theme per pack and keeps the last definition", () => {
  const index = indexThemes({
    base: [{ dataPack: "acme.items", colorText: "#111111" }],
    override: [
      { dataPack: "acme.items", colorText: "#222222" },
      { dataPack: "not a pack", colorText: "#333333" },
      null,
      "ignored",
    ],
    broken: "not an array",
  });

  assert.equal(index.size, 1);
  assert.equal(index.get("acme.items").colorText, "#222222");
  assert.equal(index.get("not a pack"), undefined);
  assert.equal(indexThemes().size, 0);

  const folder = { color: " 50c878 ", colorText: "#102416", badge: " 01-02 " };
  const theme = normalizeTheme({ dataPack: "acme.items", packFolders: { levels01: folder } });
  folder.badge = "changed";
  const api = new ModuleApi();
  api.getTheme = (id) => (id === "acme.items" ? theme : null);
  assert.deepEqual(api.getPackFolderTheme("acme.items", "levels01"), {
    color: "#50c878",
    colorText: "#102416",
    badge: "01-02",
  });
  assert.equal(api.getPackFolderTheme("acme.spells", "levels01"), null);
  assert.equal(api.getPackFolderTheme("acme.items", "toString"), null);
  for (const invalid of [{ color: "red" }, { color: "#fff", badge: 1 }, { color: "#fff", colorText: "url(x)" }]) {
    assert.equal(normalizeTheme({ dataPack: "acme.items", packFolders: { levels01: invalid } }), null);
  }
});

test("a folder theme keeps the known fields and drops the blank ones", () => {
  assert.equal(normalizeFolderTheme(null), null);
  assert.equal(normalizeFolderTheme({}), null);
  assert.equal(normalizeFolderTheme({ iconText: "   " }), null);
  assert.equal(normalizeFolderTheme([{ iconText: "fa-solid fa-book" }]), null);
  assert.equal(normalizeFolderTheme({ iconText: 42 }), null);
  assert.deepEqual(normalizeFolderTheme({ iconText: " fa-solid fa-book ", colorText: "", extra: "x" }), {
    iconText: "fa-solid fa-book",
  });
  // The banner sentinels are plain strings, so they survive the normalization
  // and the directory can tell them apart from an image path.
  assert.deepEqual(normalizeFolderTheme({ bannerImage: "none" }), { bannerImage: BANNER_NONE });
  assert.deepEqual(normalizeFolderTheme({ bannerImage: "core" }), { bannerImage: BANNER_CORE });
});

test("a folder theme fills the fields it sets and keeps the derived shades", () => {
  const theme = autoThemeFor({
    id: "acme.spells",
    label: "Spells",
    type: "Item",
    folderColor: "#1e8449",
    folderTheme: {
      iconText: "fa-solid fa-hat-wizard",
      bannerImage: "modules/compendium-themer/assets/folders/green.webp",
      backgroundColorText: "#102030",
      fontFamilyText: "Signika",
    },
  });
  assert.equal(theme.iconText, "fa-solid fa-hat-wizard");
  assert.equal(theme.bannerImage, "modules/compendium-themer/assets/folders/green.webp");
  assert.equal(theme.backgroundColorText, "#102030");
  assert.equal(theme.fontFamilyText, "Signika");
  assert.ok(hueDistance(hueOf(theme.colorText), parseColor("#1e8449").hue) <= 5, `${theme.colorText}`);

  // A folder theme without an icon keeps the icon derived from the pack name.
  const derived = autoThemeFor({ id: "acme.spells", label: "Spells", folderTheme: { bannerImage: "a.webp" } });
  assert.equal(derived.iconText, "fa-solid fa-wand-sparkles");
  assert.equal(derived.bannerImage, "a.webp");
  assert.equal(autoThemeFor({ id: "acme.spells" }).bannerImage, undefined);
});

test("the nearest folder theme and color win over the ancestors", () => {
  const parent = {
    id: "root",
    color: "#1e8449",
    getFlag: (scope, key) => (scope === MODULE_ID && key === "theme" ? { iconText: "fa-solid fa-tree" } : undefined),
  };
  const child = {
    id: "child",
    color: null,
    folder: parent,
    getFlag: () => ({ colorText: "#c0392b", bannerImage: "b.webp" }),
  };
  const chain = folderThemeChain(child);
  assert.equal(chain.theme.bannerImage, "b.webp");
  assert.equal(chain.color, "#c0392b", "The color of the nearest theme wins over a native folder color");
  assert.equal(folderThemeChain(parent).color, "#1e8449");
  assert.deepEqual(folderThemeChain(null), { theme: null, color: null });

  // A malformed chain stops at the documented depth instead of looping.
  const loop = { color: "#000000", getFlag: () => null };
  loop.folder = loop;
  assert.equal(folderThemeChain(loop).color, "#000000");
});

test("the automatic themes use the theme of the containing folder", () => {
  const folder = { color: "#1e8449", getFlag: () => ({ iconText: "fa-solid fa-tree", bannerImage: "c.webp" }) };
  const packs = new Map([
    ["acme.spells", { metadata: { id: "acme.spells", label: "Spells", type: "Item" }, folder }],
    ["acme.monsters", { metadata: { id: "acme.monsters", label: "Monsters", type: "Actor" } }],
  ]);
  const [spells, monsters] = collectAutoThemes({}, packs);
  assert.equal(spells.iconText, "fa-solid fa-tree");
  assert.equal(spells.bannerImage, "c.webp");
  assert.equal(monsters.bannerImage, undefined);
  assert.equal(monsters.iconText, "fa-solid fa-dragon");
});

test("the asset library lists only the images of the browsed folders", () => {
  assert.equal(isImagePath("a/b/cover.webp"), true);
  assert.equal(isImagePath("a/b/cover.PNG"), true);
  assert.equal(isImagePath("a/b/notes.txt"), false);
  assert.equal(isImagePath(null), false);
  assert.deepEqual(normalizeAssetList(["b.png", "a.webp", "c.txt", "a.webp"]), ["a.webp", "b.png"]);
  assert.deepEqual(normalizeAssetList("nope"), []);
  assert.equal(userAssetPath("lab"), "worlds/lab/compendium-themer/folders");
  assert.equal(userAssetPath(""), null);
});

test("the icon library filters the Font Awesome names and keeps the style", () => {
  const names = ["book", "book-open", "dragon", "scroll"];
  assert.deepEqual(searchIcons("book", { names }), { matches: ["book", "book-open"], total: 2 });
  assert.deepEqual(searchIcons("", { names, limit: 2 }), { matches: ["book", "book-open"], total: 4 });
  assert.deepEqual(searchIcons("nope", { names }), { matches: [], total: 0 });

  assert.deepEqual(parseIconClass("fa-solid fa-dragon"), { family: "solid", name: "dragon" });
  assert.deepEqual(parseIconClass("fa-brands fa-github"), { family: "brands", name: "github" });
  assert.deepEqual(parseIconClass(""), { family: "solid", name: "" });

  assert.equal(iconClass("dragon"), "fa-solid fa-dragon");
  assert.equal(iconClass("fa-scroll", "regular"), "fa-regular fa-scroll");
  assert.equal(iconClass("", "solid"), "");

  const fallback = listIconNames();
  assert.deepEqual(fallback, [...FALLBACK_ICON_NAMES]);
  assert.equal(fallback.includes("dragon"), true);
});

test("the folder theme API stores and clears the flag of a folder", async (t) => {
  const previousGame = globalThis.game;
  const flags = new Map();
  const folder = {
    id: "folder1",
    type: "Compendium",
    name: "Spells",
    color: "#1e8449",
    getFlag: (scope, key) => flags.get(`${scope}.${key}`),
    setFlag: async (scope, key, value) => {
      flags.set(`${scope}.${key}`, value);
    },
    unsetFlag: async (scope, key) => {
      flags.delete(`${scope}.${key}`);
    },
  };
  globalThis.game = { folders: new Map([["folder1", folder]]), packs: new Map() };
  t.after(() => {
    globalThis.game = previousGame;
  });

  assert.equal(getFolderTheme("folder1"), null);
  assert.equal(listFolderThemes().length, 1);
  assert.equal(listFolderThemes()[0].color, "#1e8449");

  assert.deepEqual(await setFolderTheme("folder1", { iconText: "fa-solid fa-book", colorText: "" }), {
    iconText: "fa-solid fa-book",
  });
  assert.deepEqual(getFolderTheme("folder1"), { iconText: "fa-solid fa-book" });
  assert.equal(listFolderThemes()[0].theme.iconText, "fa-solid fa-book");

  await removeFolderTheme("folder1");
  assert.equal(getFolderTheme("folder1"), null);
  await assert.rejects(() => setFolderTheme("missing", { iconText: "x" }), TypeError);
});
