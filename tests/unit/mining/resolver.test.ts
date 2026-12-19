/**
 * Resolver tests — the binding contract from contracts/mining-resolver.md §3.
 *
 * v6 changes:
 *  - Initial `ctx.yields` is one ZERO per authored channel; the picked channel
 *    of an extract swing has a positive value, every other channel is d(0).
 *  - `site.remaining` is a Record over channels; depleted = Σremaining ≤ 0.
 *  - RNG advances by +2 per non-depleted swing (channel pick + yield roll).
 *  - 025/026/036: the starter shaft's TOTAL deposit is drawn by the seeded
 *    `selectVein` from the tier-1 POOL (4 bodies, R2 weights) through the
 *    existing vein model; regenMix is gone.
 *
 * Covers:
 *  - bounded yield in [yieldMin, yieldMax] on the picked channel across swings
 *  - byte-identical replay from the same seed (Constitution IV, SC-003)
 *  - depleting the starter vein takes 50–150 swings with the starter pickaxe
 *  - depleted vein is a no-op AND preserves the RNG counter (FR-015)
 */
import { describe, expect, it } from "vitest";
import { d, Decimal, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";
import { createRng } from "../../../src/engine/rng";
import { veinMaterialIds } from "../../../src/engine/mining/veins";
import { CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import type { MiningState, SiteState } from "../../../src/engine/model";
import { createInitialMiningState } from "../../../src/engine/state";

const SWING: MiningAction = {
  kind: "swing",
  equippedPickaxeId: "wood",
  siteNodeTypeId: "tier-1-veins",
  mineId: "tier-1",
};

const wood = miningContent.pickaxes.find((p) => p.id === "wood")!;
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
    // 60 swings — Copper vein (chalcopyrite/copper H2/D2 ≤ wood 2/2;
    // threshold = hitsPerDensityTier 3 × D2 = 6 hits) → ~10 breaks expected.
    for (let i = 0; i < 60; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      const total = totalYield(result.yields);
      if (total.gt(0)) {
        // Block broke — yield on exactly one channel, bounded by pickaxe range.
        expect(total.gte(wood.yieldMin)).toBe(true);
        expect(total.lte(wood.yieldMax)).toBe(true);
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
    // 100 swings: Copper vein (threshold 6 with Wood on H2/D2) → ~16 breaks expected.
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
    // hitExtract picked a block but no break yet (chalcopyrite D2 needs 6 hits)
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

  it("pickaxe that cannot mine any material of the shaft's veins → no eligible channels (026 / US3 scenario 3)", () => {
    // tier-5 is a paid shaft (percent-of-value → allowAutoRegen=false) and
    // EVERY material of its pool (gold/redstone H6, ruby H4, cinnabar H3)
    // exceeds wood's hardness/density tier 2, so eligibleOreIds = ∅.
    const redstoneNodeType = miningContent.nodeTypes.find((n) => n.id === "tier-5-veins")!;
    const remaining: Record<string, Decimal> = {};
    for (const id of oreIds) remaining[id] = ZERO;
    remaining.redstone = d(50);
    const site: SiteState = { remaining, regenCount: 0, blockProgress: null };
    const rng = createRng("test-no-eligible");
    const result = resolve(
      {
        kind: "swing",
        equippedPickaxeId: "wood",
        siteNodeTypeId: "tier-5-veins",
        mineId: "tier-5",
      },
      site,
      miningContent,
      rng,
    );
    // No stage fires: no regen (paid mine), no extraction (Σeligible = 0) —
    // existing "no eligible ore" behavior unchanged: RNG preserved, site untouched.
    expect(result.rng.counter).toBe(rng.counter);
    expect(Object.values(result.yields).every((y) => y.eq(0))).toBe(true);
    expect(result.nextSite).toEqual(site);
    // Every material of the redstone vein is reported as missing-threshold.
    const redstoneIds = [...new Set(veinMaterialIds(redstoneNodeType.veins))];
    expect(Object.keys(result.missingThresholds).sort()).toEqual(redstoneIds.sort());
  });
});

describe("resolve(swing) — 028 durability seam (contracts/tool-economy.md §4)", () => {
  const wornFactor = miningContent.tuning.wornHitsFactor;

  /**
   * 036: the starter site draws from the tier-1 POOL, so these seam tests pin
   * a synthetic single-body site (chalcopyrite D2, threshold 6) — the seam
   * semantics under test are body-independent.
   */
  function chalcopyriteSite(): SiteState {
    const remaining: Record<string, Decimal> = {};
    for (const id of oreIds) remaining[id] = ZERO;
    remaining.chalcopyrite = d(1000);
    return { remaining, regenCount: 0, blockProgress: null };
  }

  it("worn band (durability < threshold × max) lands factor × hitsPerSwing; RNG draws unchanged", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const worn: MiningAction = { ...SWING, toolDurability: wood.durabilityMax.mul(0.2) }; // 40 < 50 → worn
    const before = state.rng.counter;
    const result = resolve(worn, chalcopyriteSite(), miningContent, state.rng);
    expect(result.nextSite.blockProgress!.hitsLanded).toBe(wood.hitsPerSwing * wornFactor);
    // NO new RNG draws — the penalty is purely arithmetic (§4).
    expect(result.rng.counter).toBe(before + 1); // channel pick only
  });

  it("durability 0 still lands hits and breaks blocks — soft penalty, never hard-blocked (FR-006)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    let site = chalcopyriteSite();
    let rng = state.rng;
    let breaks = 0;
    // 12 swings at 0.5 hits → exactly 6 hits on the 12th → one D2 break.
    for (let i = 0; i < 12; i++) {
      const result = resolve({ ...SWING, toolDurability: ZERO }, site, miningContent, rng);
      site = result.nextSite;
      rng = result.rng;
      if (totalYield(result.yields).gt(0)) breaks++;
    }
    expect(breaks).toBe(1);
  });

  it("healthy durability (≥ threshold, or undefined) lands full hits — boundary is strict <", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    const healthy = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
    const atMax = resolve(
      { ...SWING, toolDurability: wood.durabilityMax },
      state.mine.sites[siteId],
      miningContent,
      state.rng,
    );
    // Exactly AT the threshold (0.25 × max) → NOT worn (strict <).
    const atThreshold = resolve(
      { ...SWING, toolDurability: wood.durabilityMax.mul(miningContent.tuning.wornThresholdFraction) },
      state.mine.sites[siteId],
      miningContent,
      state.rng,
    );
    expect(atMax.nextSite.blockProgress!.hitsLanded).toBe(healthy.nextSite.blockProgress!.hitsLanded);
    expect(atThreshold.nextSite.blockProgress!.hitsLanded).toBe(healthy.nextSite.blockProgress!.hitsLanded);
  });
});
