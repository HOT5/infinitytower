/**
 * hitExtract stage tests — spec 020 T007.
 * Covers: depleted guard, block pick (RNG +1), no-break advance, threshold break,
 * yield bounds, vein clamp, determinism (SC-003), blockProgress state machine.
 */
import { describe, expect, it } from "vitest";
import { ZERO, d } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { hitExtract } from "../../../src/engine/mining/stages/hitExtract";
import { createRng } from "../../../src/engine/rng";
import type { ExtractionContext } from "../../../src/engine/mining/extractable";
import type { SiteState } from "../../../src/engine/model";

const nodeType = miningContent.nodeTypes.find((n) => n.id === "tier-1-veins")!;
const wood = miningContent.pickaxes.find((p) => p.id === "wood")!;       // hitsPerSwing=1
const iron = miningContent.pickaxes.find((p) => p.id === "iron")!;       // hitsPerSwing=2
const copper = miningContent.oreTypes.find((o) => o.id === "copper")!;   // densityTier=2
const pyrite = miningContent.oreTypes.find((o) => o.id === "pyrite")!;   // densityTier=3
const oreIds = miningContent.oreTypes.map((o) => o.id);

function site(remaining: Record<string, Decimal>, blockProgress: SiteState["blockProgress"] = null): SiteState {
  return { remaining, regenCount: 0, blockProgress };
}

function ctx(
  s: SiteState,
  pickaxe = wood,
  seed = "hitextract-test",
  effectiveHitsPerSwing = pickaxe.hitsPerSwing, // healthy durability by default
): ExtractionContext {
  const yields: Record<string, Decimal> = {};
  for (const id of oreIds) yields[id] = ZERO;
  const eligible = Object.entries(s.remaining)
    .filter(([, v]) => v.gt(0))
    .map(([id]) => id);
  return {
    extractable: {
      site: s,
      nodeType,
      pickaxe,
      effectiveHitsPerSwing,
      eligibleOreIds: eligible,
      allowAutoRegen: true,
      researchYieldFactor: d(1),
    },
    yields,
    rng: createRng(seed),
  };
}

function copperOnly(amount: Decimal): SiteState {
  const r: Record<string, Decimal> = {};
  for (const id of oreIds) r[id] = ZERO;
  r["copper"] = amount;
  return site(r);
}

describe("hitExtract — block state machine", () => {
  it("depleted site (Σremaining=0) is a no-op (RNG preserved, ctx same ref)", () => {
    const depleted: Record<string, Decimal> = {};
    for (const id of oreIds) depleted[id] = ZERO;
    const c = ctx(site(depleted));
    const out = hitExtract(c, miningContent);
    expect(out).toBe(c);
    expect(out.rng.counter).toBe(c.rng.counter);
  });

  it("null blockProgress → picks channel (+1 RNG draw), starts hitsLanded", () => {
    const c = ctx(copperOnly(d(100)));
    const before = c.rng.counter;
    const out = hitExtract(c, miningContent);
    // no break yet (threshold=6 for D2 copper with wood hitsPerSwing=1)
    expect(out.extractable.site.blockProgress).not.toBeNull();
    expect(out.extractable.site.blockProgress!.hitsLanded).toBe(wood.hitsPerSwing);
    expect(out.rng.counter).toBe(before + 1); // +1 for pickChannel
    expect(Object.values(out.yields).every((y) => y.eq(0))).toBe(true);
  });

  it("existing block continues accumulating hits (RNG NOT advanced)", () => {
    const c = ctx(copperOnly(d(100)), wood, "hitextract-continue");
    // pre-set blockProgress at hitsLanded=1
    const withBlock = { ...c, extractable: { ...c.extractable, site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: 1 } } } };
    const before = withBlock.rng.counter;
    const out = hitExtract(withBlock, miningContent);
    expect(out.extractable.site.blockProgress!.hitsLanded).toBe(1 + wood.hitsPerSwing);
    expect(out.rng.counter).toBe(before); // no RNG draw
    expect(Object.values(out.yields).every((y) => y.eq(0))).toBe(true);
  });

  it("hitsLanded >= threshold → block breaks, yield in [yieldMin, yieldMax], blockProgress=null", () => {
    // Copper densityTier=2, threshold=2×3=6. Wood hitsPerSwing=1, so pre-set hitsLanded=5.
    const threshold = copper.densityTier * miningContent.tuning.hitsPerDensityTier; // 3
    const c = ctx(copperOnly(d(100)), wood, "hitextract-break");
    const withBlock = {
      ...c,
      extractable: {
        ...c.extractable,
        site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: threshold - wood.hitsPerSwing } },
      },
    };
    const out = hitExtract(withBlock, miningContent);
    expect(out.extractable.site.blockProgress).toBeNull();
    const total = Object.values(out.yields).reduce((a, x) => a.add(x), ZERO);
    expect(total.gte(wood.yieldMin)).toBe(true);
    expect(total.lte(wood.yieldMax)).toBe(true);
    // exactly one channel has yield
    const positiveChannels = Object.entries(out.yields).filter(([, y]) => y.gt(0));
    expect(positiveChannels.length).toBe(1);
    expect(positiveChannels[0][0]).toBe("copper");
  });

  it("yield is clamped to remaining (cannot extract more than vein holds)", () => {
    const tiny = d(0.5);
    const c = ctx(copperOnly(tiny), wood, "hitextract-clamp");
    const threshold = copper.densityTier * miningContent.tuning.hitsPerDensityTier;
    const withBlock = {
      ...c,
      extractable: {
        ...c.extractable,
        site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: threshold - wood.hitsPerSwing } },
      },
    };
    const out = hitExtract(withBlock, miningContent);
    const yielded = out.yields["copper"] ?? ZERO;
    expect(yielded.lte(tiny)).toBe(true);
  });

  it("Iron pickaxe (hitsPerSwing=2) breaks Copper (D2, threshold 6) in 3 swings from null", () => {
    // Swing 1: 0+2=2 < 6 → no break
    const c1 = ctx(copperOnly(d(100)), iron, "hitextract-iron-1");
    const out1 = hitExtract(c1, miningContent);
    expect(out1.extractable.site.blockProgress!.hitsLanded).toBe(2);
    expect(Object.values(out1.yields).every((y) => y.eq(0))).toBe(true);

    // Swing 2: 2+2=4 < 6 → no break
    const c2 = { ...c1, extractable: { ...c1.extractable, site: out1.extractable.site }, rng: out1.rng };
    const out2 = hitExtract(c2, miningContent);
    expect(out2.extractable.site.blockProgress!.hitsLanded).toBe(4);
    expect(Object.values(out2.yields).every((y) => y.eq(0))).toBe(true);

    // Swing 3: 4+2=6 ≥ 6 → break
    const c3 = { ...c2, extractable: { ...c2.extractable, site: out2.extractable.site }, rng: out2.rng };
    const out3 = hitExtract(c3, miningContent);
    expect(out3.extractable.site.blockProgress).toBeNull();
    const total3 = Object.values(out3.yields).reduce((a, x) => a.add(x), ZERO);
    expect(total3.gte(iron.yieldMin)).toBe(true);
    expect(total3.lte(iron.yieldMax)).toBe(true);
  });

  it("Pyrite (densityTier=3, threshold=9) takes 9 Wood swings to break", () => {
    const r: Record<string, Decimal> = {};
    for (const id of oreIds) r[id] = ZERO;
    r["pyrite"] = d(100);
    const threshold = pyrite.densityTier * miningContent.tuning.hitsPerDensityTier; // 9
    expect(threshold).toBe(9);

    let c = ctx(site(r, null), wood, "hitextract-tin");
    for (let sw = 0; sw < threshold - 1; sw++) {
      c = { ...c, extractable: { ...c.extractable, site: hitExtract(c, miningContent).extractable.site }, rng: hitExtract(c, miningContent).rng };
      // re-run just for site+rng (two calls in loop body is a bit wasteful but fine for a unit test)
    }
    // Actually, run properly:
    let state = ctx(site(r, null), wood, "hitextract-tin-clean");
    let lastOut = hitExtract(state, miningContent);
    for (let sw = 1; sw < threshold; sw++) {
      state = { ...state, extractable: { ...state.extractable, site: lastOut.extractable.site }, rng: lastOut.rng };
      lastOut = hitExtract(state, miningContent);
    }
    // After `threshold` swings, block should have broken
    expect(lastOut.extractable.site.blockProgress).toBeNull();
    const total = Object.values(lastOut.yields).reduce((a, x) => a.add(x), ZERO);
    expect(total.gt(0)).toBe(true);
  });

  it("replay from same seed is byte-identical (SC-003 determinism)", () => {
    const run = () => {
      let state = ctx(copperOnly(d(100)));
      const snapshots: string[] = [];
      for (let i = 0; i < 10; i++) {
        const out = hitExtract(state, miningContent);
        snapshots.push([
          out.rng.counter,
          JSON.stringify(out.extractable.site.blockProgress),
          Object.values(out.yields).map((y) => y.toString()).join(","),
        ].join("|"));
        state = { ...state, extractable: { ...state.extractable, site: out.extractable.site }, rng: out.rng };
      }
      return snapshots.join("//");
    };
    expect(run()).toBe(run());
  });
});

describe("hitExtract — blockBroken outcome flag (059, contracts/durability-drain-timing.md §1)", () => {
  const copperThreshold = copper.densityTier * miningContent.tuning.hitsPerDensityTier; // 6

  it("break branch (hitsLanded >= threshold) sets blockBroken: true", () => {
    const c = ctx(copperOnly(d(100)), wood, "flag-break");
    const withBlock = {
      ...c,
      extractable: {
        ...c.extractable,
        site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: copperThreshold - wood.hitsPerSwing } },
      },
    };
    const out = hitExtract(withBlock, miningContent);
    expect(out.extractable.site.blockProgress).toBeNull();
    expect(out.blockBroken).toBe(true);
  });

  it("clamped-yield break STILL sets blockBroken: true (block was mined out)", () => {
    const c = ctx(copperOnly(d(0.5)), wood, "flag-clamp"); // vein holds less than the roll
    const withBlock = {
      ...c,
      extractable: {
        ...c.extractable,
        site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: copperThreshold - wood.hitsPerSwing } },
      },
    };
    const out = hitExtract(withBlock, miningContent);
    expect(out.blockBroken).toBe(true);
  });

  it("partial-advance branches leave blockBroken UNSET (FR-002)", () => {
    // Fresh block: pick + 1 hit < 6 → partial advance.
    const c = ctx(copperOnly(d(100)), wood, "flag-partial");
    const out1 = hitExtract(c, miningContent);
    expect(out1.extractable.site.blockProgress).not.toBeNull();
    expect(out1.blockBroken).toBeUndefined();
    // Continuing block: 1+1 < 6 → partial advance.
    const withBlock = {
      ...c,
      extractable: { ...c.extractable, site: { ...c.extractable.site, blockProgress: { oreId: "copper", hitsLanded: 1 } } },
    };
    const out2 = hitExtract(withBlock, miningContent);
    expect(out2.blockBroken).toBeUndefined();
  });

  it("depleted guard and unknown-oreId guard leave blockBroken UNSET (FR-002/FR-005)", () => {
    const depleted: Record<string, Decimal> = {};
    for (const id of oreIds) depleted[id] = ZERO;
    const cd = ctx(site(depleted));
    expect(hitExtract(cd, miningContent).blockBroken).toBeUndefined();

    const c = ctx(copperOnly(d(100)), wood, "flag-ghost");
    const withGhost = {
      ...c,
      extractable: { ...c.extractable, site: { ...c.extractable.site, blockProgress: { oreId: "ghost-ore", hitsLanded: 5 } } },
    };
    expect(hitExtract(withGhost, miningContent).blockBroken).toBeUndefined();
  });
});

describe("hitExtract — wear band (028, contracts/tool-economy.md §4)", () => {
  it("effectiveHitsPerSwing = hitsPerSwing × wornHitsFactor — blocks still break, just slower (FR-006)", () => {
    const factor = miningContent.tuning.wornHitsFactor;
    const threshold = copper.densityTier * miningContent.tuning.hitsPerDensityTier; // 6
    // Worn iron (2 hits/swing → 1) breaks the D2 copper block in 6 swings;
    // healthy iron takes 3 (covered above).
    let state = ctx(copperOnly(d(100)), iron, "hitextract-worn", iron.hitsPerSwing * factor);
    let out = hitExtract(state, miningContent);
    expect(out.extractable.site.blockProgress!.hitsLanded).toBe(iron.hitsPerSwing * factor);
    for (let sw = 1; sw < threshold; sw++) {
      state = { ...state, extractable: { ...state.extractable, site: out.extractable.site }, rng: out.rng };
      out = hitExtract(state, miningContent);
    }
    expect(out.extractable.site.blockProgress).toBeNull();
    const total = Object.values(out.yields).reduce((a, x) => a.add(x), ZERO);
    expect(total.gte(iron.yieldMin)).toBe(true);
    expect(total.lte(iron.yieldMax)).toBe(true);
  });
});
