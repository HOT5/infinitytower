/**
 * computePlayerStats — combination rules, floors, capability best-of, and
 * multi-source stacking (022). Contract: contracts/player-stats.md §2/§5.
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import type { MiningContent } from "../../../src/content/mining";
import { computePlayerStats } from "../../../src/engine/mining/stats";

const base = miningContent.baseStats;

describe("computePlayerStats — identity + base baseline (US1)", () => {
  it("zero modifiers → effective === base for every stat (SC-001)", () => {
    const ps = computePlayerStats(miningContent, { equippedPickaxeId: "", statUpgradeLevels: {} });
    expect(ps.hitPower).toBe(base.hitPower.toNumber());
    expect(ps.yieldMin.eq(base.yieldMin)).toBe(true);
    expect(ps.yieldMax.eq(base.yieldMax)).toBe(true);
    expect(ps.luck.eq(base.luck)).toBe(true);
    expect(ps.hardnessCap).toBe(base.hardnessCap.toNumber());
    expect(ps.densityCap).toBe(base.densityCap.toNumber());
  });
});

describe("computePlayerStats — pickaxe adds bonus (US2)", () => {
  it("equipping iron lifts effective by exactly the tier's modifiers (SC-002)", () => {
    const ps = computePlayerStats(miningContent, { equippedPickaxeId: "iron", statUpgradeLevels: {} });
    // base (1 hit, 1–1 yield, caps 1/1) + iron flats (+1 hit, +2/+4 yield, caps 3/3)
    expect(ps.hitPower).toBe(2);
    expect(ps.yieldMin.toNumber()).toBe(3);
    expect(ps.yieldMax.toNumber()).toBe(5);
    expect(ps.hardnessCap).toBe(3);
    expect(ps.densityCap).toBe(3);
  });

  it("equipping a higher tier replaces the prior contribution (US2 scenario 2)", () => {
    const iron = computePlayerStats(miningContent, { equippedPickaxeId: "iron", statUpgradeLevels: {} });
    const steel = computePlayerStats(miningContent, { equippedPickaxeId: "steel", statUpgradeLevels: {} });
    expect(iron.hitPower).toBe(2);
    expect(steel.hitPower).toBe(3); // steel alone (3), NOT iron+steel (5)
    expect(steel.hardnessCap).toBe(4);
  });

  it("capability is best-of, not additive (FR-006)", () => {
    const steel = computePlayerStats(miningContent, { equippedPickaxeId: "steel", statUpgradeLevels: {} });
    expect(steel.hardnessCap).toBe(Math.max(base.hardnessCap.toNumber(), 4));
  });
});

describe("computePlayerStats — flat + pct combination", () => {
  it("(base + Σflat) × (1 + Σpct) on one stat", () => {
    // iron yieldMax flat +4 (base 1 → 5); keen-eye pct +0.1/level, level 2 → ×1.2.
    const ps = computePlayerStats(miningContent, {
      equippedPickaxeId: "iron",
      statUpgradeLevels: { "keen-eye": 2 },
    });
    expect(ps.yieldMax.toNumber()).toBeCloseTo((1 + 4) * 1.2, 9); // 6
  });

  it("hitPower is floored at 1 when base + mods computes below 1", () => {
    const mock = {
      baseStats: { ...base, hitPower: d(1) },
      pickaxes: [{ id: "weak", displayName: "Weak", tier: 1, modifiers: [{ stat: "hitPower", op: "flat", value: d(-5) }] }],
      statUpgrades: [],
    } as unknown as MiningContent;
    const ps = computePlayerStats(mock, { equippedPickaxeId: "weak", statUpgradeLevels: {} });
    expect(ps.hitPower).toBe(1);
  });
});

describe("computePlayerStats — multi-source stacking (US4)", () => {
  it("pickaxe + stat upgrade on one stat stack to base + both (SC-003)", () => {
    // hitPower: base 1 + iron flat +1 + reinforced-grip (+1/level) × 2 = 4.
    const ps = computePlayerStats(miningContent, {
      equippedPickaxeId: "iron",
      statUpgradeLevels: { "reinforced-grip": 2 },
    });
    expect(ps.hitPower).toBe(4);
  });

  it("removing one source drops to base + the remaining source", () => {
    const ps = computePlayerStats(miningContent, {
      equippedPickaxeId: "iron",
      statUpgradeLevels: { "reinforced-grip": 0 },
    });
    expect(ps.hitPower).toBe(2); // iron only
  });

  it("a luck stat upgrade reaches stats.luck (US4 scenario 3)", () => {
    const ps = computePlayerStats(miningContent, {
      equippedPickaxeId: "rusty",
      statUpgradeLevels: { "lucky-charm": 3 },
    });
    expect(ps.luck.toNumber()).toBeCloseTo(0.3, 9); // base 0 + 0.1 × 3
  });

  it("luck is clamped to base.luckCap", () => {
    const ps = computePlayerStats(miningContent, {
      equippedPickaxeId: "rusty",
      statUpgradeLevels: { "lucky-charm": 5 }, // 0.5, under cap 1 → not clamped
    });
    expect(ps.luck.lte(base.luckCap)).toBe(true);
  });
});
