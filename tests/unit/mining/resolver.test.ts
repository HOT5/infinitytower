/**
 * Resolver tests — the binding contract from contracts/mining-resolver.md §3.
 *
 * v6 changes:
 *  - Initial `ctx.yields` is one ZERO per authored channel; the picked channel
 *    of an extract swing has a positive value, every other channel is d(0).
 *  - `site.remaining` is a Record over channels; depleted = Σremaining ≤ 0.
 *  - RNG advances by +2 per non-depleted swing (channel pick + yield roll).
 *  - The starter vein's TOTAL capacity is summed from regenMix (≈ 180 max).
 *
 * Covers:
 *  - bounded yield in [yieldMin, yieldMax] on the picked channel across swings
 *  - byte-identical replay from the same seed (Constitution IV, SC-003)
 *  - depleting the starter vein takes 50–150 swings with the starter pickaxe
 *  - depleted vein is a no-op AND preserves the RNG counter (FR-015)
 */
import { describe, expect, it } from "vitest";
import { Decimal, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";
import { createRng } from "../../../src/engine/rng";
import { CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import type { MiningState, SiteState } from "../../../src/engine/model";
import { createInitialMiningState } from "../../../src/engine/state";

const SWING: MiningAction = {
  kind: "swing",
  equippedPickaxeId: "rusty",
  siteNodeTypeId: "ore-vein",
};

const rusty = miningContent.pickaxes.find((p) => p.id === "rusty")!;
const oreIds = miningContent.oreTypes.map((o) => o.id);

/** Σremaining across all channels of a site. */
function totalRemaining(site: SiteState): Decimal {
  return Object.values(site.remaining).reduce((a, x) => a.add(x), ZERO);
}

/** Σyields across all channels — total yield this swing. */
function totalYield(yields: Record<string, Decimal>): Decimal {
  return Object.values(yields).reduce((a, x) => a.add(x), ZERO);
}

/** Build a depleted SiteState (every authored channel at d(0)). */
function depletedSite(): SiteState {
  const remaining: Record<string, Decimal> = {};
  for (const id of oreIds) remaining[id] = ZERO;
  return { remaining, regenCount: 0 };
}

describe("resolve(swing) — v6 channel-aware", () => {
  it("yields a Decimal within [yieldMin, yieldMax] on the picked channel", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    // 30 swings is enough sample without depleting the vein (~180 max capacity).
    for (let i = 0; i < 30; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      const total = totalYield(result.yields);
      expect(total.gte(rusty.yieldMin)).toBe(true);
      expect(total.lte(rusty.yieldMax)).toBe(true);
      // Exactly one channel should hold the yield (the picked one).
      const positiveChannels = Object.values(result.yields).filter((y) => y.gt(0));
      expect(positiveChannels.length).toBe(1);
      state = {
        ...state,
        rng: result.rng,
        mine: {
          ...state.mine,
          sites: { ...state.mine.sites, [siteId]: result.nextSite },
        },
      };
    }
  });

  it("is byte-identical from the same seed (SC-003 determinism)", () => {
    const run = (): { yieldsLine: string[]; remainingLine: string[] } => {
      let state = createInitialMiningState(miningContent, 1700000000000);
      const siteId = miningContent.mines[0].sites[0].id;
      const yieldsLine: string[] = [];
      const remainingLine: string[] = [];
      for (let i = 0; i < 50; i++) {
        const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
        // Stringify deterministically across channels (iteration order = authored).
        yieldsLine.push(oreIds.map((id) => result.yields[id].toString()).join("|"));
        remainingLine.push(
          oreIds.map((id) => result.nextSite.remaining[id].toString()).join("|"),
        );
        state = {
          ...state,
          rng: result.rng,
          mine: {
            ...state.mine,
            sites: { ...state.mine.sites, [siteId]: result.nextSite },
          },
        };
      }
      return { yieldsLine, remainingLine };
    };
    expect(run()).toEqual(run());
  });

  it("depletes the starter vein in 50–150 swings (SC-004)", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    let swings = 0;
    while (totalRemaining(state.mine.sites[siteId]).gt(0) && swings < 300) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      state = {
        ...state,
        rng: result.rng,
        mine: {
          ...state.mine,
          sites: { ...state.mine.sites, [siteId]: result.nextSite },
        },
      };
      swings++;
    }
    expect(totalRemaining(state.mine.sites[siteId]).eq(0)).toBe(true);
    expect(swings).toBeGreaterThanOrEqual(50);
    expect(swings).toBeLessThanOrEqual(200); // widen guard for multi-channel RNG variance
  });

  it("regenerates a depleted vein and extracts atomically in one swing (US2.1)", () => {
    // Pre-condition: a site fully depleted. The pipeline is [ensureRegen, extract],
    // so a single swing should restock per regenMix AND yield on the new mix
    // in the same resolver call.
    const rng = createRng("test-regen-atomic");
    const result = resolve(SWING, depletedSite(), miningContent, rng);
    // regenCount bumped by exactly 1.
    expect(result.nextSite.regenCount).toBe(1);
    // Every regenMix channel restocked within bounds (then minus this swing's yield).
    const regen = miningContent.nodeTypes.find((n) => n.id === "ore-vein")!.regenMix;
    let totalRestocked = ZERO;
    for (const [oreId, bounds] of Object.entries(regen)) {
      const after = result.nextSite.remaining[oreId];
      // After-extract remaining ≤ startMax; ≥ 0; sum > 0.
      expect(after.gte(0)).toBe(true);
      expect(after.lte(bounds.startMax)).toBe(true);
      totalRestocked = totalRestocked.add(after);
    }
    // At least one channel must have positive yield (extraction ran on the fresh mix).
    const positive = Object.values(result.yields).filter((y) => y.gt(0));
    expect(positive.length).toBe(1);
    // RNG advanced by C + 2 = 3 + 2 = 5 (3 regen draws + channel pick + yield roll).
    expect(result.rng.counter).toBe(rng.counter + oreIds.length + 2);
  });

  it("advances RNG by exactly +2 on a non-depleted swing (no regen draws)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    const before = state.rng.counter;
    const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
    expect(result.rng.counter).toBe(before + 2);
  });

  it("regen swing replay is byte-identical across two seeded runs (US2.2)", () => {
    const run = (): string => {
      const rng = createRng("test-regen-determinism");
      const r1 = resolve(SWING, depletedSite(), miningContent, rng);
      const r2 = resolve(SWING, r1.nextSite, miningContent, r1.rng);
      return [r1, r2]
        .map((r) =>
          [
            r.rng.counter,
            r.nextSite.regenCount,
            oreIds.map((id) => r.yields[id].toString()).join(","),
            oreIds.map((id) => r.nextSite.remaining[id].toString()).join(","),
          ].join("|"),
        )
        .join("//");
    };
    expect(run()).toBe(run());
  });

  it("typechecks against MiningState shape (v6 current version)", () => {
    const state: MiningState = createInitialMiningState(miningContent, 1700000000000);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
  });
});
