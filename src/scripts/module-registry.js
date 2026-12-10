/**
 * Attach the runtime API to the installed module record.
 * @module
 */

import { MODULE_ID } from "./constants.js";

/**
 * Resolve the installed module record from Foundry's registry.
 * @returns {{id: string, version: string, api?: typeof import("./api.js").moduleApi}}
 */
function getModule() {
  const module = globalThis.game?.modules?.get(MODULE_ID);
  if (!module) throw new Error(`Foundry did not register the ${MODULE_ID} module.`);
  return module;
}

/**
 * Expose the API on the installed module record.
 * @param {typeof import("./api.js").moduleApi} api
 * @returns {{id: string, version: string, api?: typeof import("./api.js").moduleApi}}
 */
export function registerModuleApi(api) {
  const module = getModule();
  module.api = api;
  return module;
}
