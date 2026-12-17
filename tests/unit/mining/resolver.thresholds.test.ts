/**
 * Resolver threshold tests — 026 V4: the starter progression on the Copper
 * shaft (US3 scenarios 1–2, quickstart V4). The Copper vein's authored
 * materials: chalcopyrite H2/D2 (primary), iron H3/D3 (secondary),
 * pyrite H3/D3 (in-between), copper H2/D2 (sporadic). The rusty starter
 * pickaxe is H2/D2 → it mines chalcopyrite + copper; iron/pyrite stay
 * above threshold. Existing threshold rules unchanged (FR-007).
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { ZERO } from "../../../src/lib/decimal";
import { createInitialMiningState } from "../../../src/engine/state";
import { miningContent } from "../../../src/content/mining";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";

const SWING: MiningAction = {
  kind: "swing",
  equippedPickaxeId: "rusty",
  siteNodeTypeId: "copper-vein",
  mineId: "copper",
};

describe("resolver thresholds", () => {
  it("V4: starter rusty pickaxe mines the Copper shaft's chalcopyrite + copper (H2)", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = "copper-site";
    const positiveChannels = new Set<string>();
    let broke = 0;
    for (let i = 0; i < 80; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      // Above-threshold channels NEVER yield (rusty H2/D2 < iron/pyrite H3/D3).
      expect(result.yields.iron.eq(0)).toBe(true);
      expect(result.yields.pyrite.eq(0)).toBe(true);
      let total = ZERO;
      for (const [oreId, y] of Object.entries(result.yields)) {
        if (y.gt(0)) positiveChannels.add(oreId);
        total = total.add(y);
      }
      if (total.gt(0)) broke++;
      state = {
        ...state,
        rng: result.rng,
        mine: {
          ...state.mine,
          sites: { ...state.mine.sites, [siteId]: result.nextSite },
        },
      };
    }
    expect(broke).toBeGreaterThan(0);
    // Every channel that yielded is rusty-eligible (H2/D2).
    for (const id of positiveChannels) {
      expect(["chalcopyrite", "copper"]).toContain(id);
    }
  });

  it("materials above the equipped pickaxe report missingThresholds (iron, pyrite)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const result = resolve(SWING, state.mine.sites["copper-site"], miningContent, state.rng);
    // Exactly the H3 materials exceed rusty (H2/D2); the gap is 1/1 each.
    expect(Object.keys(result.missingThresholds).sort()).toEqual(["iron", "pyrite"]);
    expect(result.missingThresholds.iron).toEqual({ hardness: 1, density: 1 });
    expect(result.missingThresholds.pyrite).toEqual({ hardness: 1, density: 1 });
  });
});