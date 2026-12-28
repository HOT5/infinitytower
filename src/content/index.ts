/**
 * Content barrel — re-exports the aggregate `MiningContent` consumed by the
 * engine (`src/engine/{state,economy,mining/*}`) and the UI.
 *
 * `validateMiningContent` runs inline at module load inside `./mining` so a
 * bad authoring change is blocked at dev boot (matches the former
 * `validateTower` pattern). No second indirection layer here.
 */
import { miningContent, type MiningContent } from "./mining";

export const content: MiningContent = miningContent;
export type { MiningContent } from "./mining";
export { steamContent, SMELT_BATCH_SIZE } from "./steam";
export type { SteamContent } from "./steam";
export { veinContent } from "./veins";
export type { VeinContent } from "./veins";
