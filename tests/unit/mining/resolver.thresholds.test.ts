import { describe, expect, it } from "vitest";
import { createInitialMiningState } from "../../../src/engine/state";
import { miningContent } from "../../../src/content/mining";
import { resolve } from "../../../src/engine/mining/resolver";
import { computePlayerStats } from "../../../src/engine/mining/stats";

describe("resolver thresholds", () => {
  it("blocks ores above equipped pickaxe hardness/density", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const site = state.mine.sites["fractured-vein"];
    const result = resolve(
      {
        kind: "swing",
        stats: computePlayerStats(miningContent, { equippedPickaxeId: "rusty", statUpgradeLevels: {} }),
        siteNodeTypeId: "deep-ore-vein",
        mineId: "fractured-depths",
      },
      site,
      miningContent,
      state.rng,
    );
    expect(Object.keys(result.missingThresholds).length).toBeGreaterThan(0);
    expect(result.yields["iron-ore"].eq(0)).toBe(true);
  });
});

