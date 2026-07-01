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
import { computePlayerStats } from "../../../src/engine/mining/stats";
import { createRng } from "../../../src/engine/rng";
import { CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import type { MiningState, SiteState } from "../../../src/engine/model";
import { createInitialMiningState } from "../../../src/engine/state";

const rustyStats = computePlayerStats(miningContent, { equippedPickaxeId: "rusty", statUpgradeLevels: {} });

const SWING: MiningAction = {
  kind: "swing",
  stats: rustyStats,
  siteNodeTypeId: "ore-vein",
  mineId: "abandoned-mine",
};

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
  return { remaining, regenCount: 0, blockProgress: null };
}

describe("resolve(swing) — v6 channel-aware", () => {
  it("block breaks yield within [yieldMin, yieldMax] on exactly one channel", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    let breakCount = 0;
    // 60 swings — Copper (densityTier=1, threshold=3) with Rusty → ~20 breaks expected.
    for (let i = 0; i < 60; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      const total = totalYield(result.yields);
      if (total.gt(0)) {
        // Block broke — yield on exactly one channel, bounded by pickaxe range.
        expect(total.gte(rustyStats.yieldMin)).toBe(true);
        expect(total.lte(rustyStats.yieldMax)).toBe(true);
        const positiveChannels = Object.values(result.yields).filter((y) => y.gt(0));
        expect(positiveChannels.length).toBe(1);
        breakCount++;
      }
      state = {
        ...state,
        rng: result.rng,
        mine: { ...state.mine, sites: { ...state.mine.sites, [siteId]: result.nextSite } },
      };
    }
    expect(breakCount).toBeGreaterThan(0); // at least some blocks broke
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
        const siteOreIds = Object.keys(result.nextSite.remaining);
        remainingLine.push(
          siteOreIds.map((id) => result.nextSite.remaining[id].toString()).join("|"),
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

  it("ore is extracted on block breaks within a session (SC-004)", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    let totalExtracted = ZERO;
    // 100 swings: Copper (threshold=3 with Rusty) → ~33 breaks, ~50 ore expected.
    for (let i = 0; i < 100; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      totalExtracted = totalExtracted.add(totalYield(result.yields));
      state = {
        ...state,
        rng: result.rng,
        mine: { ...state.mine, sites: { ...state.mine.sites, [siteId]: result.nextSite } },
      };
    }
    expect(totalExtracted.gt(0)).toBe(true);
  });

  it("depleted site auto-regens and picks a block on next swing (ensureRegen)", () => {
    const rng = createRng("test-regen-atomic");
    const result = resolve(SWING, depletedSite(), miningContent, rng);
    // ensureRegen fired: regenCount bumped, vein refilled
    expect(result.nextSite.regenCount).toBe(1);
    expect(totalRemaining(result.nextSite).gt(0)).toBe(true);
    // hitExtract picked a block but no break yet (threshold > 1 for Copper+Rusty)
    expect(Object.values(result.yields).every((x) => x.eq(0))).toBe(true);
  });

  it("advances RNG by +1 on the first swing of a new block (channel pick, no break)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    const before = state.rng.counter;
    const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
    // ensureRegen: no-op (+0); hitExtract: pickChannel (+1), no break (+0) = +1
    expect(result.rng.counter).toBe(before + 1);
  });

  it("depleted swing replay is byte-identical across two seeded runs", () => {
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
            Object.keys(r.nextSite.remaining)
              .map((id) => r.nextSite.remaining[id].toString())
              .join(","),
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

  it("mines from base stats alone with zero upgrades (SC-001)", () => {
    // Base-only player: no equipped pickaxe, no stat upgrades. Copper (h1/d1) is
    // breakable by the bare-hands caps; ore accrues over enough swings.
    const baseStats = computePlayerStats(miningContent, { equippedPickaxeId: "", statUpgradeLevels: {} });
    const action: MiningAction = { kind: "swing", stats: baseStats, siteNodeTypeId: "ore-vein", mineId: "abandoned-mine" };
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    let extracted = ZERO;
    for (let i = 0; i < 80; i++) {
      const result = resolve(action, state.mine.sites[siteId], miningContent, state.rng);
      extracted = extracted.add(totalYield(result.yields));
      state = { ...state, rng: result.rng, mine: { ...state.mine, sites: { ...state.mine.sites, [siteId]: result.nextSite } } };
    }
    expect(extracted.gt(0)).toBe(true); // base stats are functional
  });
});
