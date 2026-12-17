import { describe, expect, it } from "vitest";
import { createInitialMiningState } from "../../../src/engine/state";
import { miningContent } from "../../../src/content/mining";
import { resolve } from "../../../src/engine/mining/resolver";

describe("resolver thresholds", () => {
  it("blocks ores above equipped pickaxe hardness/density", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const site = state.mine.sites["fractured-vein"];
    const result = resolve(
      { kind: "swing", equippedPickaxeId: "rusty", siteNodeTypeId: "deep-ore-vein", mineId: "fractured-depths" },
      site,
      miningContent,
      state.rng,
    );
    // Iron is now tier-1 (rusty-mineable); silver (H4/D3) stays above rusty (H2/D2).
    expect(Object.keys(result.missingThresholds).length).toBeGreaterThan(0);
    expect(result.missingThresholds.silver).toBeDefined();
    expect(result.yields.silver.eq(0)).toBe(true);
  });
});

