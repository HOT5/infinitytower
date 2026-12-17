/**
 * Content validator invariants for the 028 tool ladder (FR-012, replacing the
 * old upgradeCost/monotonic-ratio invariants — data-model §4, research R9).
 *
 * Two layers:
 *  1. the AUTHORED ladder + tuning pass `validateMiningContent` clean and
 *     satisfy every FR-012 invariant structurally;
 *  2. corrupted copies of the content make the validator report each FR-012
 *     branch (starter-with-recipe, missing recipe, unknown channel, qty ≤ 0,
 *     durability bounds, knob range) — the load-time gate stays armed.
 *
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  miningContent,
  validateMiningContent,
  type MiningContent,
  type PickaxeTier,
} from "../../../src/content/mining";

describe("mining content — 028 FR-012 validator invariants", () => {
  it("the authored ladder passes validation with zero problems", () => {
    expect(validateMiningContent(miningContent)).toEqual([]);
  });

  it("starter carries no recipe; every non-starter has one", () => {
    const starter = miningContent.pickaxes.find((p) => !p.prereqTierId);
    expect(starter).toBeDefined();
    expect(starter!.id).toBe(miningContent.tuning.starterPickaxeId);
    expect(starter!.recipe).toBeUndefined();
    for (const tier of miningContent.pickaxes) {
      if (tier.prereqTierId) {
        expect(tier.recipe?.length ?? 0, `${tier.id} recipe`).toBeGreaterThanOrEqual(1);
      }
    }
  });

  it("every recipe/repairCost entry references a known ore channel with qty > 0", () => {
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const tier of miningContent.pickaxes) {
      for (const entry of [...(tier.recipe ?? []), ...tier.repairCost]) {
        expect(oreIds.has(entry.oreId), `${tier.id}: ${entry.oreId}`).toBe(true);
        expect(entry.qty.gt(0), `${tier.id}.${entry.oreId}.qty`).toBe(true);
      }
    }
  });

  it("durability bounds hold and the penalty knobs are within (0, 1]", () => {
    for (const tier of miningContent.pickaxes) {
      expect(tier.durabilityMax.gt(0), `${tier.id}.durabilityMax`).toBe(true);
      expect(tier.wearPerSwing.gt(0), `${tier.id}.wearPerSwing`).toBe(true);
    }
    const { wornThresholdFraction, wornHitsFactor } = miningContent.tuning;
    expect(wornThresholdFraction).toBeGreaterThan(0);
    expect(wornThresholdFraction).toBeLessThanOrEqual(1);
    expect(wornHitsFactor).toBeGreaterThan(0);
    expect(wornHitsFactor).toBeLessThanOrEqual(1);
  });

  it("the validator rejects corrupted copies on every FR-012 branch", () => {
    const withPickaxes = (mutate: (tiers: PickaxeTier[]) => void): MiningContent => {
      const pickaxes: PickaxeTier[] = miningContent.pickaxes.map((t) => ({
        ...t,
        recipe: t.recipe?.map((e) => ({ ...e })),
        repairCost: t.repairCost.map((e) => ({ ...e })),
      }));
      mutate(pickaxes);
      return { ...miningContent, pickaxes };
    };
    const starterId = miningContent.tuning.starterPickaxeId;

    // (1) starter declares a recipe.
    let problems = validateMiningContent(
      withPickaxes((ts) => {
        ts.find((t) => t.id === starterId)!.recipe = [{ oreId: "coal", qty: d(1) }];
      }),
    );
    expect(problems.some((p) => p.includes("starter tier must not declare a recipe"))).toBe(true);

    // (2) non-starter without a recipe.
    problems = validateMiningContent(
      withPickaxes((ts) => {
        ts.find((t) => t.id === "iron")!.recipe = undefined;
      }),
    );
    expect(problems.some((p) => p.includes("non-starter tier requires a recipe"))).toBe(true);

    // (3) unknown ore channel / qty ≤ 0.
    problems = validateMiningContent(
      withPickaxes((ts) => {
        ts.find((t) => t.id === "iron")!.recipe = [{ oreId: "ghost-ore", qty: d(5) }];
      }),
    );
    expect(problems.some((p) => p.includes('oreId "ghost-ore"'))).toBe(true);
    problems = validateMiningContent(
      withPickaxes((ts) => {
        ts.find((t) => t.id === "iron")!.recipe = [{ oreId: "coal", qty: d(0) }];
      }),
    );
    expect(problems.some((p) => p.includes("qty must be > 0"))).toBe(true);

    // (4) durability bounds.
    problems = validateMiningContent(
      withPickaxes((ts) => {
        const iron = ts.find((t) => t.id === "iron")!;
        iron.durabilityMax = d(0);
        iron.wearPerSwing = d(0);
      }),
    );
    expect(problems.some((p) => p.includes("durabilityMax must be > 0"))).toBe(true);
    expect(problems.some((p) => p.includes("wearPerSwing must be > 0"))).toBe(true);

    // (5) penalty knobs outside (0, 1].
    problems = validateMiningContent({
      ...miningContent,
      tuning: {
        ...miningContent.tuning,
        wornThresholdFraction: 1.5,
        wornHitsFactor: 0,
      },
    });
    expect(problems.some((p) => p.includes("wornThresholdFraction"))).toBe(true);
    expect(problems.some((p) => p.includes("wornHitsFactor"))).toBe(true);
  });
});