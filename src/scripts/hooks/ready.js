/**
 * Activate the query service and publish the ready hook.
 * @module
 */

import { markModuleReady, moduleApi } from "../api.js";
import { MODULE_ID, MODULE_PATH } from "../constants.js";
import { refreshTheming } from "../features/compendium-theming/hooks.js";
import { registerModuleSocket } from "../module-registry.js";
import { moduleSocket } from "../socket/module-socket.js";

/**
 * Activate services, theme the rendered directory and announce API readiness.
 * @returns {Promise<void>}
 */
export async function onReady() {
  await foundry.applications.handlebars.loadTemplates([`${MODULE_PATH}/templates/module-settings.hbs`]);
  moduleSocket.activate();
  try {
    registerModuleSocket(moduleSocket);
  } catch (error) {
    moduleSocket.deactivate();
    throw error;
  }
  // The sidebar renders before this hook, so apply the stored themes once here.
  refreshTheming();
  markModuleReady();
  Hooks.callAll(`${MODULE_ID}.ready`, moduleApi);
}
