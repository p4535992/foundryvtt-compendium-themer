/**
 * Offer the Font Awesome icons of the client as a searchable grid.
 * @module
 */

/** @import { SettingsApplicationConstructor } from "../types.js" */

import { MODULE_ID, MODULE_PATH, translationKey } from "../constants.js";
import {
  ICON_FAMILIES,
  iconClass,
  listIconNames,
  parseIconClass,
} from "../features/compendium-theming/icon-library.js";

/** @type {{ApplicationV2: SettingsApplicationConstructor, HandlebarsApplicationMixin: (base: SettingsApplicationConstructor) => SettingsApplicationConstructor}} */
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** Tiles shown at once, so a search of one letter stays readable. */
const VISIBLE_TILES = 240;

/** Delay applied before a keystroke filters the grid. */
const SEARCH_DELAY = 120;

/**
 * Read a localized label, falling back outside Foundry.
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
function localize(key, fallback) {
  return globalThis.game?.i18n?.localize?.(translationKey(key)) ?? fallback;
}

/**
 * Format a localized label, falling back outside Foundry.
 * @param {string} key
 * @param {Record<string, unknown>} data
 * @param {string} fallback
 * @returns {string}
 */
function format(key, data, fallback) {
  return globalThis.game?.i18n?.format?.(translationKey(key), data) ?? fallback;
}

/**
 * Choose one Font Awesome icon for a folder theme.
 */
export class IconPickerApplication extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-icon-picker`,
    classes: [MODULE_ID, "icon-picker"],
    tag: "section",
    position: { width: 540, height: 560 },
    window: { title: translationKey("IconPicker.Title"), icon: "fa-solid fa-icons", resizable: true },
    actions: {
      /** Close the window with the icon of the clicked tile. */
      selectIcon: IconPickerApplication.selectIcon,
    },
  };

  static PARTS = {
    content: { template: `${MODULE_PATH}/templates/icon-picker.hbs` },
  };

  /** Icon class already stored on the folder. */
  currentIcon = "";

  /** Search term applied to the grid. */
  _query = "";

  /** Icon style applied to the tiles. */
  _family = "solid";

  /** Resolver of the promise returned by {@link IconPickerApplication#pick}. */
  _resolve = null;

  /** Pending search timer. */
  _searchTimer = null;

  /**
   * Prepare the icon grid, the styles and the localized labels.
   * @param {Record<string, unknown>} options
   * @returns {Promise<Record<string, unknown>>}
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const selection = parseIconClass(this.currentIcon);
    this._family = selection.family;
    return {
      ...context,
      query: this._query,
      icons: listIconNames().map((name) => ({ name, class: iconClass(name, this._family) })),
      families: ICON_FAMILIES.map((family) => ({
        value: family,
        label: localize(`IconPicker.${family.charAt(0).toUpperCase()}${family.slice(1)}`, family),
        selected: family === this._family,
      })),
      labels: {
        search: localize("IconPicker.Search", "Search icons"),
        family: localize("IconPicker.Family", "Icon style"),
        grid: localize("IconPicker.Grid", "Available icons"),
        empty: localize("IconPicker.Empty", "No icon matches the search."),
      },
    };
  }

  /**
   * Filter the grid and keep the search field focused.
   * @param {Record<string, unknown>} context
   * @param {Record<string, unknown>} options
   * @returns {void}
   */
  _onRender(context, options) {
    super._onRender?.(context, options);
    const search = this.element?.querySelector('[name="iconQuery"]');
    if (search) {
      search.addEventListener("input", this._onSearch);
      search.focus();
      search.setSelectionRange(search.value.length, search.value.length);
    }
    this.element?.querySelector('[name="iconFamily"]')?.addEventListener("change", this._onFamily);
    this._applyFilter();
  }

  /**
   * Store the search term and filter the grid once the typing pauses.
   * @param {Event} event
   * @returns {void}
   */
  _onSearch = (event) => {
    const value = event.currentTarget?.value ?? "";
    clearTimeout(this._searchTimer);
    this._searchTimer = setTimeout(() => {
      this._query = value;
      this._applyFilter();
    }, SEARCH_DELAY);
  };

  /**
   * Repaint the tiles with the selected icon style.
   * @param {Event} event
   * @returns {void}
   */
  _onFamily = (event) => {
    const family = event.currentTarget?.value ?? "solid";
    this._family = ICON_FAMILIES.includes(family) ? family : "solid";
    for (const tile of this.element?.querySelectorAll(".icon-picker__tile") ?? []) {
      tile.querySelector("i")?.setAttribute("class", iconClass(tile.dataset.icon, this._family));
    }
  };

  /**
   * Show the tiles matching the search term, up to the visible limit.
   * @returns {void}
   */
  _applyFilter() {
    if (!this.element) return;
    const query = this._query.trim().toLowerCase();
    const current = parseIconClass(this.currentIcon).name;
    let shown = 0;
    let total = 0;
    for (const tile of this.element.querySelectorAll(".icon-picker__tile")) {
      const name = tile.dataset.icon ?? "";
      const matching = !query || name.includes(query);
      if (matching) total += 1;
      const visible = matching && shown < VISIBLE_TILES;
      if (visible) shown += 1;
      tile.hidden = !visible;
      tile.classList.toggle("is-current", Boolean(current) && name === current);
    }
    const counter = this.element.querySelector("[data-icon-count]");
    if (counter) counter.textContent = format("IconPicker.Count", { shown, total }, `${shown} / ${total} icons`);
    const empty = this.element.querySelector(".icon-picker__empty");
    if (empty) empty.hidden = total > 0;
  }

  /**
   * Close the window with the icon of the clicked tile.
   * @param {Event} event
   * @param {HTMLElement} target
   * @returns {void}
   */
  static selectIcon(event, target) {
    const name = target?.dataset?.icon;
    if (!name) return;
    this._settle(iconClass(name, this._family));
    void this.close();
  }

  /**
   * Resolve the pending choice once.
   * @param {string | null} value
   * @returns {void}
   */
  _settle(value) {
    const resolve = this._resolve;
    this._resolve = null;
    resolve?.(value);
  }

  /**
   * Close the window, reporting that no icon was chosen.
   * @returns {Promise<unknown>}
   */
  close = async () => {
    this._settle(null);
    return super.close();
  };

  /**
   * Open the window and wait for the chosen icon.
   * @returns {Promise<string | null>}
   */
  async pick() {
    const choice = new Promise((resolve) => {
      this._resolve = resolve;
    });
    await this.render({ force: true });
    return choice;
  }
}

/**
 * Open the icon picker for one folder theme.
 * @param {{current?: string}} [options]
 * @returns {Promise<string | null>} The chosen icon class, or null when the window is closed.
 */
export async function pickIcon({ current = "" } = {}) {
  const application = new IconPickerApplication({ id: `${MODULE_ID}-icon-picker-${foundry.utils.randomID(8)}` });
  application.currentIcon = current;
  return application.pick();
}
