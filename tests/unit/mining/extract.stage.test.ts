/**
 * extract stage — direct unit tests (Constitution IV purity + clamp behavior).
 *
 * v6 makes the stage channel-aware (Principle XI seam exercised — the fold
 * function never moved). Covers:
 *  - depleted (`Σremaining = 0`) no-op preserves the entire context (incl.
 *    RNG counter — FR-015 defensive guard for direct fixtures that bypass
 *    `ensureRegen`)
 *  - the roll is content-driven from the equipped pickaxe's [yieldMin, yieldMax]
 *  - per-channel clamp on remaining: if the roll exceeds the picked channel's
 *    `remaining`, yield = remaining (the picked channel may land at d(0))
 *  - the stage is pure: same input → same output, no shared state
 *  - exactly +2 RNG draws per non-depleted swing (channel pick + yield roll)
 *
 * Stage-level tests deliberately bypass the resolver so we exercise the seam
 * point that future Tier 1 stages will also plug into.
 */
import { describe, expect, it } from "vitest";
import { Decimal, d, ZERO } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { extract } from "../../../src/engine/mining/stages/extract";
import { computePlayerStats } from "../../../src/engine/mining/stats";
import { createRng } from "../../../src/engine/rng";
import type { ExtractionContext } from "../../../src/engine/mining/extractable";
import type { SiteState } from "../../../src/engine/model";

const nodeType = miningContent.nodeTypes[0]; // "ore-vein"
const rustyStats = computePlayerStats(miningContent, { equippedPickaxeId: "rusty", statUpgradeLevels: {} });

/** Authored channels for the MVP ore-vein (copper, tin, iron-ore). */
const oreIds = miningContent.oreTypes.map((o) => o.id);
const copperId = oreIds[0];

/** Build a SiteState whose `remaining` puts all stock on a single channel. */
function siteWith(remainingOnCopper: Decimal): SiteState {
  const remaining: Record<string, Decimal> = {};
  for (const id of oreIds) remaining[id] = ZERO;
  remaining[copperId] = remainingOnCopper;
  return { remaining, regenCount: 0, blockProgress: null };
}

/** Build a fully-depleted site (every channel at d(0)). */
function depletedSite(): SiteState {
  const remaining: Record<string, Decimal> = {};
  for (const id of oreIds) remaining[id] = ZERO;
  return { remaining, regenCount: 0, blockProgress: null };
}

/** Fresh yields map — one ZERO per authored channel (matches the resolver init). */
function freshYields(): Record<string, Decimal> {
  const y: Record<string, Decimal> = {};
  for (const id of oreIds) y[id] = ZERO;
  return y;
}

function ctxWith(site: SiteState, seed = "stage-test"): ExtractionContext {
  return {
    extractable: { site, nodeType, stats: rustyStats, eligibleOreIds: oreIds, allowAutoRegen: true },
    yields: freshYields(),
    rng: createRng(seed),
  };
}

describe("extract stage (v6 channel-aware)", () => {
  it("is a no-op on a fully-depleted site AND preserves RNG (FR-015)", () => {
    const ctx = ctxWith(depletedSite());
    const next = extract(ctx, miningContent);
    expect(next).toBe(ctx); // exact reference: depleted branch returns ctx unchanged
    expect(next.rng.counter).toBe(ctx.rng.counter);
    for (const id of oreIds) expect(next.yields[id].eq(0)).toBe(true);
  });

  it("treats negative remaining as depleted (defensive clamp)", () => {
    // A single negative channel still has Σ ≤ 0 only if all channels are ≤ 0,
    // so build a site with one negative + zeros elsewhere.
    const remaining: Record<string, Decimal> = {};
    for (const id of oreIds) remaining[id] = ZERO;
    remaining[copperId] = d(-5);
    const ctx = ctxWith({ remaining, regenCount: 0, blockProgress: null });
    const next = extract(ctx, miningContent);
    expect(next).toBe(ctx);
  });

  it("yields a value inside [yieldMin, yieldMax] of the equipped pickaxe (on the picked channel)", () => {
    let ctx = ctxWith(siteWith(d(1000))); // plenty of ore on copper → always picks copper
    for (let i = 0; i < 20; i++) {
      const next = extract(ctx, miningContent);
      const delta = next.yields[copperId].sub(ctx.yields[copperId]);
      expect(delta.gte(rustyStats.yieldMin)).toBe(true);
      expect(delta.lte(rustyStats.yieldMax)).toBe(true);
      ctx = next;
    }
  });

  it("clamps yield to remaining when the channel's remaining is the binding constraint (FR-004)", () => {
    const ctx = ctxWith(siteWith(d(1)));
    const next = extract(ctx, miningContent);
    expect(next.yields[copperId].eq(1)).toBe(true);
    expect(next.extractable.site.remaining[copperId].eq(0)).toBe(true);
  });

  it("advances the RNG counter by exactly +2 per non-depleted call (channel pick + yield roll)", () => {
    const ctx = ctxWith(siteWith(d(100)));
    const next = extract(ctx, miningContent);
    expect(next.rng.counter).toBe(ctx.rng.counter + 2);
  });

  it("is pure — same input, same output", () => {
    const ctx1 = ctxWith(siteWith(d(100)), "purity");
    const ctx2 = ctxWith(siteWith(d(100)), "purity");
    const next1 = extract(ctx1, miningContent);
    const next2 = extract(ctx2, miningContent);
    expect(next1.yields[copperId].toString()).toBe(next2.yields[copperId].toString());
    expect(next1.extractable.site.remaining[copperId].toString()).toBe(
      next2.extractable.site.remaining[copperId].toString(),
    );
    expect(next1.rng.counter).toBe(next2.rng.counter);
  });

  it("decrements remaining by exactly the yielded amount (no leak) on the picked channel", () => {
    const startRemaining = d(50);
    const ctx = ctxWith(siteWith(startRemaining));
    const next = extract(ctx, miningContent);
    const yielded = next.yields[copperId];
    const expected = startRemaining.sub(yielded);
    expect(next.extractable.site.remaining[copperId].toString()).toBe(expected.toString());
    // Other channels untouched (started at 0, stay at 0).
    for (const id of oreIds) {
      if (id === copperId) continue;
      expect(next.extractable.site.remaining[id].eq(0)).toBe(true);
      expect(next.yields[id].eq(0)).toBe(true);
    }
  });

  it("weights the channel pick by remaining proportions (statistical sanity)", () => {
    // 90% copper / 10% tin → over many swings, copper should be picked the
    // overwhelming majority of the time. Strict equality would be flaky; we
    // assert "copper wins ≥ 70%" which is far inside any reasonable bound.
    const remaining: Record<string, Decimal> = {};
    for (const id of oreIds) remaining[id] = ZERO;
    remaining[oreIds[0]] = d(900);
    remaining[oreIds[1]] = d(100);
    let ctx = ctxWith({ remaining, regenCount: 0, blockProgress: null }, "weight-sanity");
    let copperHits = 0;
    let tinHits = 0;
    for (let i = 0; i < 200; i++) {
      const prev = ctx.yields;
      const next = extract(ctx, miningContent);
      if (next.yields[oreIds[0]].gt(prev[oreIds[0]])) copperHits++;
      else if (next.yields[oreIds[1]].gt(prev[oreIds[1]])) tinHits++;
      ctx = next;
      // Refill so we stay in the "plenty of ore" regime + don't hit clamps.
      ctx = {
        ...ctx,
        extractable: {
          ...ctx.extractable,
          site: { remaining: { ...ctx.extractable.site.remaining, [oreIds[0]]: d(900), [oreIds[1]]: d(100) }, regenCount: 0, blockProgress: null },
        },
      };
    }
    expect(copperHits + tinHits).toBe(200);
    expect(copperHits).toBeGreaterThanOrEqual(140); // ≥70% of 200; expected ~180
  });
});
