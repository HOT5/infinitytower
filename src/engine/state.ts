import { ZERO } from "../lib/decimal";
import { createRng } from "./rng";
import { CURRENT_SAVE_VERSION } from "./save/schema";
import type { MiningState } from "./model";
import type { MiningContent } from "../content/mining";

export function createInitialMiningState(content: MiningContent, nowMs: number): MiningState {
  const inventory: Record<string, typeof ZERO> = {};
  for (const ore of content.oreTypes) inventory[ore.id] = ZERO;
  inventory[content.tuning.starterCoalGrant.oreId] = content.tuning.starterCoalGrant.qty;
  return {
    version: CURRENT_SAVE_VERSION,
    rng: createRng(`mine-${nowMs}`),
    mine: {
      inventory,
      power: {
        generatorCount: content.tuning.starterGenerators,
        drillCount: content.tuning.starterDrills,
        labCount: content.tuning.starterLabs,
        science: ZERO,
        labSharePercent: content.tuning.defaultLabSharePercent,
        researchedIds: [],
      },
    },
    lastTick: nowMs,
  };
}
