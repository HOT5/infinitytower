/**
 * Resolver threshold tests — 026 V4 (US3 scenarios 1–2, quickstart V4),
 * widened by 036: the starter shaft draws from the tier-1 POOL. Wood-eligible
 * materials across the pool: chalcopyrite/copper/lignite/coal (H2/D2);
 * iron/pyrite (copper-body), vermiculite/cassiterite/alunite (copper-tin-body)
 * are H3/D3 and stay above the wood starter. Threshold rules unchanged
 * (FR-007). CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { ZERO, d, type Decimal } from "../../../src/lib/decimal";
import { createInitialMiningState } from "../../../src/engine/state";
import { miningContent } from "../../../src/content/mining";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";

const SWING: MiningAction = {
  kind: "swing",
  equippedPickaxeId: "wood",
  siteNodeTypeId: "tier-1-veins",
  mineId: "tier-1",
};

/** Every pool material above wood's H2/D2 — must NEVER yield for wood. */
const ABOVE_WOOD = ["iron", "pyrite", "vermiculite", "cassiterite", "alunite"];
/** Wood-eligible pool materials (H2/D2). */
const WOOD_ELIGIBLE = ["chalcopyrite", "copper", "lignite", "coal"];

describe("resolver thresholds (036 tier-1 pool)", () => {
  it("V4: starter wood pickaxe mines only the H2/D2 materials of the pool", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = "tier-1-site";
    const positiveChannels = new Set<string>();
    let broke = 0;
    for (let i = 0; i < 80; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      // Above-threshold channels NEVER yield (wood H2/D2 < H3/D3 materials).
      for (const id of ABOVE_WOOD) {
        expect(result.yields[id].eq(0), `yield on ${id}`).toBe(true);
      }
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
    // Every channel that yielded is wood-eligible (H2/D2).
    for (const id of positiveChannels) {
      expect(WOOD_ELIGIBLE, id).toContain(id);
    }
  });

  it("materials above the equipped pickaxe report missingThresholds (pinned copper-body site)", () => {
    // 036: pinned to a full copper-body composition so the assertion is
    // body-independent (a fresh site draws a random pool body).
    const state = createInitialMiningState(miningContent, 1700000000000);
    const remaining: Record<string, Decimal> = {};
    for (const id of miningContent.oreTypes.map((o) => o.id)) remaining[id] = ZERO;
    remaining.chalcopyrite = d(90);
    remaining.iron = d(38);
    remaining.pyrite = d(21);
    remaining.copper = d(12);
    const site = { remaining, regenCount: 0, blockProgress: null };
    const result = resolve(SWING, site, miningContent, state.rng);
    // missingThresholds covers the FULL pool union (resolver.ts: every
    // tier-1-veins material above wood's H2/D2), not just the pinned
    // remaining — all five are H3/D3, so the gap is 1/1 each. The pinned
    // composition only pins the SWING's extraction.
    const aboveWood = ["alunite", "cassiterite", "iron", "pyrite", "vermiculite"];
    expect(Object.keys(result.missingThresholds).sort()).toEqual(aboveWood);
    for (const id of aboveWood) {
      expect(result.missingThresholds[id]).toEqual({ hardness: 1, density: 1 });
    }
  });
});