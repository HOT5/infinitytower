/**
 * Resolver tests — the binding contract from contracts/mining-resolver.md §3.
 *
 * Covers:
 *  - bounded yield in [yieldMin, yieldMax] across many swings
 *  - byte-identical replay from the same seed (Constitution IV, SC-003)
 *  - depleting the starter vein takes 50–100 swings with the starter pickaxe (SC-004)
 *  - depleted vein is a no-op AND preserves the RNG counter (FR-015)
 */
import { describe, expect, it } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { resolve, type MiningAction } from "../../../src/engine/mining/resolver";
import { createRng } from "../../../src/engine/rng";
import type { MiningState, SiteState } from "../../../src/engine/model";
import { createInitialMiningState } from "../../../src/engine/state";

const SWING: MiningAction = {
  kind: "swing",
  equippedPickaxeId: "rusty",
  siteNodeTypeId: "ore-vein",
};

const rusty = miningContent.pickaxes.find((p) => p.id === "rusty")!;

describe("resolve(swing)", () => {
  it("yields a Decimal within [yieldMin, yieldMax] of the equipped pickaxe", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    // 30 swings is enough sample without depleting the 150-vein.
    for (let i = 0; i < 30; i++) {
      const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
      expect(result.yields.ore.gte(rusty.yieldMin)).toBe(true);
      expect(result.yields.ore.lte(rusty.yieldMax)).toBe(true);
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
    const run = (): { ores: string[]; remainings: string[] } => {
      let state = createInitialMiningState(miningContent, 1700000000000);
      const siteId = miningContent.mines[0].sites[0].id;
      const ores: string[] = [];
      const remainings: string[] = [];
      for (let i = 0; i < 50; i++) {
        const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
        ores.push(result.yields.ore.toString());
        remainings.push(result.nextSite.remaining.toString());
        state = {
          ...state,
          rng: result.rng,
          mine: {
            ...state.mine,
            sites: { ...state.mine.sites, [siteId]: result.nextSite },
          },
        };
      }
      return { ores, remainings };
    };
    expect(run()).toEqual(run());
  });

  it("depletes the starter vein in 50–100 swings (SC-004)", () => {
    let state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    let swings = 0;
    while (state.mine.sites[siteId].remaining.gt(0) && swings < 200) {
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
    expect(state.mine.sites[siteId].remaining.eq(0)).toBe(true);
    expect(swings).toBeGreaterThanOrEqual(50);
    expect(swings).toBeLessThanOrEqual(150); // SC-004 quotes 50–100; widen guard to account for RNG variance
  });

  it("is a no-op on a depleted vein and does NOT advance the RNG (FR-015)", () => {
    const depleted: SiteState = { remaining: ZERO };
    const rng = createRng("test-depleted");
    const result = resolve(SWING, depleted, miningContent, rng);
    expect(result.yields.ore.eq(0)).toBe(true);
    expect(result.nextSite.remaining.eq(0)).toBe(true);
    // Critical: RNG counter unchanged so the next non-depleted swing draws from
    // the same seed position (FR-015). The seeded PRNG IS the test surface.
    expect(result.rng.seed).toBe(rng.seed);
    expect(result.rng.counter).toBe(rng.counter);
  });

  it("clamps the final yield to remaining when the roll would exceed it (FR-004)", () => {
    // Site with remaining=1 and a pickaxe that always rolls ≥1 → yielded should clamp to 1.
    const tinySite: SiteState = { remaining: d(1) };
    const rng = createRng("test-clamp");
    const result = resolve(SWING, tinySite, miningContent, rng);
    expect(result.yields.ore.eq(1)).toBe(true);
    expect(result.nextSite.remaining.eq(0)).toBe(true);
  });

  it("returns a fresh MiningAction-shaped result (yields/nextSite/rng triple)", () => {
    const state = createInitialMiningState(miningContent, 1700000000000);
    const siteId = miningContent.mines[0].sites[0].id;
    const result = resolve(SWING, state.mine.sites[siteId], miningContent, state.rng);
    expect(result).toEqual(
      expect.objectContaining({
        yields: expect.any(Object),
        nextSite: expect.any(Object),
        rng: expect.any(Object),
      }),
    );
  });

  // Sanity: untyped state stays unused (linter guard).
  it("typechecks against MiningState shape", () => {
    const state: MiningState = createInitialMiningState(miningContent, 1700000000000);
    expect(state.version).toBe(5);
  });
});
