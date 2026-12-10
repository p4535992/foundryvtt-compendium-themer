/**
 * Compile-only example of an integration consuming the generated declarations.
 * @module
 */

/** @import { ModuleApi } from "../../.generated/types/src/scripts/api.js" */

/** Read diagnostics and register a theme once the module is ready.
 * @param {ModuleApi} api - The registered module API.
 */
export async function checkConsumer(api) {
  const ready = await api.whenReady;
  /** @type {boolean} */
  const active = ready.ready;
  /** @type {string} */
  const version = ready.getStatus().version;
  const theme = ready.getTheme("dnd5e.spells");
  await ready.addModule("acme", { dataPack: "dnd5e.spells", colorText: "#c9a6ff" });
  await ready.removeModule("acme");
  ready.refresh();
  // @ts-expect-error A pack reference is a string.
  ready.getTheme(17);
  // @ts-expect-error A theme requires its pack reference.
  await ready.addModule("acme", { colorText: "#c9a6ff" });
  return { active, version, theme };
}
