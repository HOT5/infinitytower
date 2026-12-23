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
import { d, type Decimal } from "../../../src/lib/decimal";
import {
  miningContent,
  validateMiningContent,
  type BarDef,
  type FurnaceLevelDef,
  type MiningContent,
  type PickaxeTier,
  type ResearchNodeDef,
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
      expect(tier.wearPerBlock.gt(0), `${tier.id}.wearPerBlock`).toBe(true);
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
        iron.wearPerBlock = d(0);
      }),
    );
    expect(problems.some((p) => p.includes("durabilityMax must be > 0"))).toBe(true);
    expect(problems.some((p) => p.includes("wearPerBlock must be > 0"))).toBe(true);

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

describe("mining content — 029 smelting validator invariants (data-model §4)", () => {
  const oreById = new Map(miningContent.oreTypes.map((o) => [o.id, o]));

  it("authored bars: unique kebab ids, sellPrice > 0", () => {
    expect(miningContent.bars.length).toBeGreaterThanOrEqual(1);
    const ids = new Set(miningContent.bars.map((b) => b.id));
    expect(ids.size).toBe(miningContent.bars.length);
    for (const bar of miningContent.bars) {
      expect(bar.id, `bar id ${bar.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(bar.sellPrice.gt(0), `${bar.id}.sellPrice`).toBe(true);
    }
  });

  it("authored recipes: known refs, qty > 0, finite duration, SC-003 margin at ore band MAX", () => {
    const barIds = new Set(miningContent.bars.map((b) => b.id));
    expect(miningContent.smeltRecipes.length).toBeGreaterThanOrEqual(1);
    for (const recipe of miningContent.smeltRecipes) {
      // 033 (SC-002/FR-005): display names are bare ore names — no "Smelt" prefix.
      expect(recipe.displayName.startsWith("Smelt"), `${recipe.id}.displayName`).toBe(false);
      expect(oreById.has(recipe.inputOreId), `${recipe.id}.inputOreId`).toBe(true);
      expect(barIds.has(recipe.outputBarId), `${recipe.id}.outputBarId`).toBe(true);
      expect(recipe.inputQty.gt(0), `${recipe.id}.inputQty`).toBe(true);
      expect(recipe.outputQty.gt(0), `${recipe.id}.outputQty`).toBe(true);
      expect(Number.isFinite(recipe.durationMs) && recipe.durationMs > 0, `${recipe.id}.durationMs`).toBe(true);
      // SC-003: bar value at output qty strictly above input ore value at band max.
      const bar = miningContent.bars.find((b) => b.id === recipe.outputBarId)!;
      const ore = oreById.get(recipe.inputOreId)!;
      expect(
        bar.sellPrice.mul(recipe.outputQty).gt(recipe.inputQty.mul(ore.sellPriceMax)),
        `${recipe.id} SC-003 margin`,
      ).toBe(true);
    }
  });

  it("authored furnace levels: first cost 0, later > 0 ascending, capacity int ≥ 1, speed ∈ (0, 1]", () => {
    expect(miningContent.furnaceLevels.length).toBeGreaterThanOrEqual(1);
    for (const [i, rung] of miningContent.furnaceLevels.entries()) {
      expect(rung.upgradeCost.gte(0), `${rung.id}.upgradeCost`).toBe(true);
      if (i === 0) {
        expect(rung.upgradeCost.eq(0), `${rung.id} first-rung cost`).toBe(true);
      } else {
        expect(rung.upgradeCost.gt(0), `${rung.id} cost`).toBe(true);
        expect(rung.upgradeCost.gt(miningContent.furnaceLevels[i - 1].upgradeCost), `${rung.id} ascending`).toBe(true);
      }
      expect(Number.isInteger(rung.queueCapacity) && rung.queueCapacity >= 1, `${rung.id}.queueCapacity`).toBe(true);
      expect(rung.speedFactor.gt(0) && rung.speedFactor.lte(1), `${rung.id}.speedFactor`).toBe(true);
    }
  });

  it("the validator rejects corrupted smelting copies on every 029 branch", () => {
    // (1) bar sellPrice ≤ 0.
    let problems = validateMiningContent({
      ...miningContent,
      bars: miningContent.bars.map((b) => ({ ...b, sellPrice: b.id === "copper-bars" ? d(0) : b.sellPrice })),
    });
    expect(problems.some((p) => p.includes("copper-bars") && p.includes("sellPrice"))).toBe(true);

    // (2) recipe referencing an unknown bar.
    problems = validateMiningContent({
      ...miningContent,
      smeltRecipes: miningContent.smeltRecipes.map((r) =>
        r.id === "smelt-copper" ? { ...r, outputBarId: "ghost-bars" } : { ...r },
      ),
    });
    expect(problems.some((p) => p.includes('outputBarId "ghost-bars"'))).toBe(true);

    // (3) recipe qty ≤ 0.
    problems = validateMiningContent({
      ...miningContent,
      smeltRecipes: miningContent.smeltRecipes.map((r) =>
        r.id === "smelt-copper" ? { ...r, inputQty: d(0) } : { ...r },
      ),
    });
    expect(problems.some((p) => p.includes("smelt-copper") && p.includes("inputQty"))).toBe(true);

    // (4) SC-003 margin violation — bar priced at 1 cr vs 10 copper (max 2 cr each).
    problems = validateMiningContent({
      ...miningContent,
      bars: miningContent.bars.map((b) => ({ ...b, sellPrice: b.id === "copper-bars" ? d(1) : b.sellPrice })),
    });
    expect(problems.some((p) => p.includes("smelt-copper") && p.includes("SC-003"))).toBe(true);

    // (5) furnace ladder violations: first rung paid, later rung flat, bad speed.
    problems = validateMiningContent({
      ...miningContent,
      furnaceLevels: miningContent.furnaceLevels.map((l) => ({ ...l })) as FurnaceLevelDef[],
    });
    expect(problems).toEqual([]); // control: unmutated ladder is clean

    const mutateLevels = (mutate: (levels: FurnaceLevelDef[]) => void): MiningContent => {
      const levels: FurnaceLevelDef[] = miningContent.furnaceLevels.map((l) => ({ ...l }));
      mutate(levels);
      return { ...miningContent, furnaceLevels: levels };
    };
    problems = validateMiningContent(
      mutateLevels((ls) => {
        ls[0].upgradeCost = d(10);
      }),
    );
    expect(problems.some((p) => p.includes("furnaceLevels[0].upgradeCost must be 0"))).toBe(true);

    problems = validateMiningContent(
      mutateLevels((ls) => {
        ls[1].upgradeCost = d(500);
        ls[2].upgradeCost = d(100); // descending below the previous rung
      }),
    );
    expect(problems.some((p) => p.includes("must ascend"))).toBe(true);

    problems = validateMiningContent(
      mutateLevels((ls) => {
        ls[0].speedFactor = d(1.5);
        ls[0].queueCapacity = 0;
      }),
    );
    expect(problems.some((p) => p.includes("speedFactor must be in (0, 1]"))).toBe(true);
    expect(problems.some((p) => p.includes("queueCapacity must be an integer"))).toBe(true);

    // (6) bar with a non-kebab id.
    problems = validateMiningContent({
      ...miningContent,
      bars: miningContent.bars.map((b) => ({ ...b, id: b.id === "copper-bars" ? "CopperBars" : b.id })) as BarDef[],
    });
    expect(problems.some((p) => p.includes("must be lowercase kebab"))).toBe(true);
  });
});

describe("mining content — 030 research validator invariants (data-model §1.4)", () => {
  const withNodes = (mutate: (nodes: ResearchNodeDef[]) => void): MiningContent => {
    const researchNodes: ResearchNodeDef[] = miningContent.researchNodes.map((n) => ({
      ...n,
      prereqNodeIds: [...n.prereqNodeIds],
      effect: { ...n.effect },
    }));
    mutate(researchNodes);
    return { ...miningContent, researchNodes };
  };

  it("the authored 5-node set passes validation clean and satisfies §1.4 structurally", () => {
    expect(miningContent.researchNodes.length).toBe(5);
    expect(validateMiningContent(miningContent)).toEqual([]);
    const nodeIds = new Set(miningContent.researchNodes.map((n) => n.id));
    expect(nodeIds.size).toBe(5);
    for (const node of miningContent.researchNodes) {
      expect(node.id, `node id ${node.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(node.cost.gt(0), `${node.id}.cost`).toBe(true);
      for (const prereqId of node.prereqNodeIds) {
        expect(nodeIds.has(prereqId), `${node.id} prereq ${prereqId}`).toBe(true);
      }
      if (node.effect.kind === "extractionBonus") {
        expect(node.effect.multiplier.gt(0), `${node.id}.multiplier`).toBe(true);
      }
    }
    const bundle = miningContent.tuning.researchConversion;
    expect(bundle.creditsCost.gt(0)).toBe(true);
    expect(bundle.pointsGain.gt(0)).toBe(true);
  });

  it("§1.4 invariant 8 re-checks: linear ladder with the appended tier, FR-011 capacity, SC-003 margins", () => {
    // (a) linear chain — exactly one starter, neutronium appended at the tail.
    const starters = miningContent.pickaxes.filter((t) => !t.prereqTierId);
    expect(starters.length).toBe(1);
    const neutronium = miningContent.pickaxes.find((t) => t.id === "neutronium")!;
    expect(neutronium.prereqTierId).toBe("quantum");
    expect(miningContent.pickaxes[miningContent.pickaxes.length - 1].id).toBe("neutronium");
    // (b) FR-011: top-tier yieldMax ≤ max achievable backpack capacity
    //     (mirrors validator (17): starter capacity + Σ delta × maxLevel).
    const topYieldMax = miningContent.pickaxes.reduce((m, p) => (p.yieldMax.gt(m) ? p.yieldMax : m), d(0));
    const maxCapacity = miningContent.backpackUpgrades.reduce(
      (cap, u) => cap.add(u.capacityDelta.mul(u.maxLevel)),
      miningContent.tuning.backpackStarterCapacity,
    );
    expect(topYieldMax.lte(maxCapacity)).toBe(true);
    // (c) SC-003: the two new recipes keep the bar-margin invariant.
    const oreById = new Map(miningContent.oreTypes.map((o) => [o.id, o]));
    for (const recipeId of ["smelt-gold", "smelt-redstone"]) {
      const recipe = miningContent.smeltRecipes.find((r) => r.id === recipeId)!;
      const bar = miningContent.bars.find((b) => b.id === recipe.outputBarId)!;
      const ore = oreById.get(recipe.inputOreId)!;
      expect(
        bar.sellPrice.mul(recipe.outputQty).gt(recipe.inputQty.mul(ore.sellPriceMax)),
        `${recipeId} SC-003 margin`,
      ).toBe(true);
    }
  });

  it("the validator rejects corrupted research copies on every §1.4 branch", () => {
    // (1) prereq ref to a missing id.
    let problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "deep-drilling")!.prereqNodeIds.push("ghost-node");
      }),
    );
    expect(problems.some((p) => p.includes('"ghost-node"') && p.includes("not a declared node"))).toBe(true);

    // (2) prerequisite cycle (deep-drilling ↔ gold-smelting).
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "gold-smelting")!.prereqNodeIds.push("deep-drilling");
        ns.find((n) => n.id === "deep-drilling")!.prereqNodeIds.push("gold-smelting");
      }),
    );
    expect(problems.some((p) => p.includes("cycle"))).toBe(true);

    // (3) self-prerequisite.
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "efficient-mining")!.prereqNodeIds.push("efficient-mining");
      }),
    );
    expect(problems.some((p) => p.includes("must not list itself"))).toBe(true);

    // (4) cost ≤ 0.
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "efficient-mining")!.cost = d(0);
      }),
    );
    expect(problems.some((p) => p.includes("efficient-mining") && p.includes("cost must be > 0"))).toBe(true);

    // (5) extractionBonus multiplier ≤ 0.
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "efficient-mining")!.effect = { kind: "extractionBonus", multiplier: d(0) };
      }),
    );
    expect(problems.some((p) => p.includes("multiplier must be > 0"))).toBe(true);

    // (6) conversion bundle values ≤ 0.
    problems = validateMiningContent({
      ...miningContent,
      tuning: {
        ...miningContent.tuning,
        researchConversion: { creditsCost: d(0), pointsGain: d(25) },
      },
    });
    expect(problems.some((p) => p.includes("creditsCost must be > 0"))).toBe(true);
    problems = validateMiningContent({
      ...miningContent,
      tuning: {
        ...miningContent.tuning,
        researchConversion: { creditsCost: d(10_000), pointsGain: d(0) },
      },
    });
    expect(problems.some((p) => p.includes("pointsGain must be > 0"))).toBe(true);

    // (7) duplicate + non-kebab ids.
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.push({ ...ns[0], prereqNodeIds: [] });
      }),
    );
    expect(problems.some((p) => p.includes("duplicate ids"))).toBe(true);
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "efficient-mining")!.id = "EfficientMining";
      }),
    );
    expect(problems.some((p) => p.includes("must be lowercase kebab"))).toBe(true);

    // (8) effect refs to unknown tool tier / recipe.
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "neutronium-forging")!.effect = { kind: "unlockToolTier", tierId: "ghost-pickaxe" };
      }),
    );
    expect(problems.some((p) => p.includes('"ghost-pickaxe"') && p.includes("not in pickaxes"))).toBe(true);
    problems = validateMiningContent(
      withNodes((ns) => {
        ns.find((n) => n.id === "gold-smelting")!.effect = { kind: "unlockRecipe", recipeId: "ghost-recipe" };
      }),
    );
    expect(problems.some((p) => p.includes('"ghost-recipe"') && p.includes("not in smeltRecipes"))).toBe(true);
  });
});

describe("mining content — 036 tier-grouped shafts + XP knob (FR-007, contracts/shaft-consolidation.md §4–5)", () => {
  const POOL_SIZES: Record<string, number> = {
    "tier-1-veins": 4,
    "tier-2-veins": 11,
    "tier-5-veins": 2,
  };

  it("the reshaped 3-shaft content validates clean; pools host the R2 ladder bodies", () => {
    expect(validateMiningContent(miningContent)).toEqual([]);
    // FR-004: ore channels moved untouched — still exactly 49.
    expect(miningContent.oreTypes).toHaveLength(49);
    expect(miningContent.mines).toHaveLength(3);
    expect(miningContent.nodeTypes).toHaveLength(3);
    for (const node of miningContent.nodeTypes) {
      expect(node.veins, node.id).toHaveLength(POOL_SIZES[node.id]);
      const ids = new Set(node.veins.map((v) => v.id));
      expect(ids.size, `${node.id}: unique vein ids`).toBe(node.veins.length);
      for (const vein of node.veins) {
        expect(vein.spawnWeight, `${vein.id}`).toBeGreaterThan(0);
        expect(vein.materials.some((m) => m.slot === "primary"), `${vein.id}: ≥ 1 primary`).toBe(true);
        for (const mat of vein.materials) {
          if (mat.slot === "primary") {
            expect(mat.presenceChance, `${vein.id}.${mat.oreId} primary`).toBeUndefined();
          } else if (mat.slot === "secondary") {
            expect(mat.presenceChance, `${vein.id}.${mat.oreId}`).toBe(90);
          } else if (mat.slot === "in-between") {
            expect(mat.presenceChance, `${vein.id}.${mat.oreId}`).toBe(70);
          } else {
            expect(mat.presenceChance, `${vein.id}.${mat.oreId}`).toBeGreaterThan(0);
            expect(mat.presenceChance, `${vein.id}.${mat.oreId}`).toBeLessThanOrEqual(25);
            expect([15, 20, 25], `${vein.id}.${mat.oreId} sporadic carried-over`).toContain(mat.presenceChance);
          }
        }
      }
    }
  });

  it("authored mine table: starter free, tier-2 @ 75 cr, tier-5 @ 2500 cr (data-model §2)", () => {
    expect(miningContent.tuning.starterMineId).toBe("tier-1");
    const byId = new Map(miningContent.mines.map((m) => [m.id, m]));
    const tier1 = byId.get("tier-1")!;
    expect(tier1.refreshPolicy).toBe("free-unlimited");
    expect(tier1.unlockRule).toBeUndefined(); // starter convention
    expect(byId.get("tier-2")!.unlockRule?.kind).toBe("credits-earned");
    const tier2Threshold = (byId.get("tier-2")!.unlockRule as { threshold: Decimal }).threshold;
    expect(tier2Threshold.eq(d(75))).toBe(true);
    expect(byId.get("tier-5")!.unlockRule?.kind).toBe("credits-earned");
    const tier5Threshold = (byId.get("tier-5")!.unlockRule as { threshold: Decimal }).threshold;
    expect(tier5Threshold.eq(d(2500))).toBe(true);
    // tierBand well-formed + authored unions; refresh percents inside [0.25, 0.30].
    const bands: Array<[string, number, number]> = [
      ["tier-1", 1, 2],
      ["tier-2", 2, 4],
      ["tier-5", 2, 6],
    ];
    for (const [id, min, max] of bands) {
      const mine = byId.get(id)!;
      expect(mine.tierBand.minPickaxeTier, `${id}.min`).toBe(min);
      expect(mine.tierBand.maxPickaxeTier, `${id}.max`).toBe(max);
      expect(mine.tierBand.maxPickaxeTier).toBeGreaterThanOrEqual(mine.tierBand.minPickaxeTier);
      if (mine.refreshPolicy === "percent-of-value") {
        expect(mine.refreshPercent, `${id}.refreshPercent`).toBeDefined();
        expect(mine.refreshPercent!.gte(0.25), `${id}.refreshPercent ≥ 0.25`).toBe(true);
        expect(mine.refreshPercent!.lte(0.3), `${id}.refreshPercent ≤ 0.30`).toBe(true);
      }
    }
    // non-starter mines declare an unlockRule (validator branch stays armed).
    for (const mine of miningContent.mines) {
      if (mine.id !== miningContent.tuning.starterMineId) {
        expect(mine.unlockRule, `${mine.id}`).toBeDefined();
      }
    }
  });

  it("the XP scale knob is authored positive and the validator guards it (T012)", () => {
    expect(miningContent.tuning.miningXpPerUnit.gt(0)).toBe(true);
    const problems = validateMiningContent({
      ...miningContent,
      tuning: { ...miningContent.tuning, miningXpPerUnit: d(0) },
    });
    expect(problems.some((p) => p.includes("miningXpPerUnit"))).toBe(true);
  });
});

describe("056 validation — research gates + automation tree", () => {
  it("pinned gate values pass validation", () => {
    const gates = Object.fromEntries(
      miningContent.researchNodes.map((n) => [n.id, n.minMiningLevel ?? null]),
    );
    expect(gates).toEqual({
      "efficient-mining": null,
      "gold-smelting": 8,
      "deep-drilling": 10,
      "redstone-smelting": 15,
      "neutronium-forging": 20,
    });
    expect(validateMiningContent(miningContent)).toEqual([]);
  });
  it("minMiningLevel rejects 0, 100, non-integer; absence is ungated", () => {
    for (const bad of [0, 100, 1.5]) {
      const nodes = miningContent.researchNodes.map((n) =>
        n.id === "gold-smelting" ? { ...n, minMiningLevel: bad } : n,
      );
      expect(validateMiningContent({ ...miningContent, researchNodes: nodes }).some((p) => p.includes("minMiningLevel"))).toBe(true);
    }
  });
  it("automationUpgrades: pinned costs/effects validate; bad entries flagged", () => {
    expect(miningContent.automationUpgrades).toHaveLength(3);
    const bad: MiningContent = {
      ...miningContent,
      automationUpgrades: [
        { id: "auto-sell", displayName: "Auto-Sell", description: "", cost: 0, effect: { kind: "auto-sell" } },
        { id: "speed", displayName: "Speed", description: "", cost: 1, effect: { kind: "speed", intervalFactor: 2 } },
        { id: "yield", displayName: "Yield", description: "", cost: 2, effect: { kind: "yield", multiplier: d(1) } },
      ],
    };
    const problems = validateMiningContent(bad);
    expect(problems.some((p) => p.includes("cost"))).toBe(true);
    expect(problems.some((p) => p.includes("intervalFactor"))).toBe(true);
    expect(problems.some((p) => p.includes("multiplier"))).toBe(true);
  });
});

describe("mining content — 062 generators + coal tuning validator invariants", () => {
  it("authored generators satisfy every branch: ≥ 1 entry, unique kebab ids, known ore refs, positive rates, price curve > 1", () => {
    expect(miningContent.generators.length).toBeGreaterThanOrEqual(1);
    const ids = new Set(miningContent.generators.map((g) => g.id));
    expect(ids.size).toBe(miningContent.generators.length);
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const gen of miningContent.generators) {
      expect(gen.id, `generator id ${gen.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(oreIds.has(gen.fuelOreId), `${gen.id}.fuelOreId`).toBe(true);
      expect(oreIds.has(gen.priceOreId), `${gen.id}.priceOreId`).toBe(true);
      expect(gen.burnPerSec.gt(0), `${gen.id}.burnPerSec`).toBe(true);
      expect(gen.powerPerSec.gt(0), `${gen.id}.powerPerSec`).toBe(true);
      expect(gen.basePrice.gt(0), `${gen.id}.basePrice`).toBe(true);
      expect(gen.priceGrowth, `${gen.id}.priceGrowth`).toBeGreaterThan(1);
    }
  });

  it("authored tuning knobs: known ore refs, qty > 0 on both, starterGenerators integer ≥ 1", () => {
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const knob of [miningContent.tuning.tapYield, miningContent.tuning.starterCoalGrant]) {
      expect(oreIds.has(knob.oreId), `knob ${knob.oreId}`).toBe(true);
      expect(knob.qty.gt(0), `knob ${knob.oreId}.qty`).toBe(true);
    }
    expect(Number.isInteger(miningContent.tuning.starterGenerators)).toBe(true);
    expect(miningContent.tuning.starterGenerators).toBeGreaterThanOrEqual(1);
  });

  it("fuelBound is authored on coal ONLY — exactly one channel flagged", () => {
    const flagged = miningContent.oreTypes.filter((o) => o.fuelBound === true);
    expect(flagged).toHaveLength(1);
    expect(flagged[0].id).toBe("coal");
  });

  it("the validator rejects corrupted generator/knob copies on every 062 branch", () => {
    expect(validateMiningContent({ ...miningContent, generators: [] }).some((p) => p.includes("generators must contain ≥ 1 entry"))).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        generators: [
          { ...miningContent.generators[0], id: "Coal Generator" },
          { ...miningContent.generators[0] },
          { ...miningContent.generators[0] },
        ],
      }).some((p) => p.includes("must be lowercase kebab")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        generators: [
          { ...miningContent.generators[0], id: "Coal Generator" },
          { ...miningContent.generators[0] },
          { ...miningContent.generators[0] },
        ],
      }).some((p) => p.includes("duplicate id")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        generators: miningContent.generators.map((g) => ({ ...g, fuelOreId: "ghost-fuel", priceOreId: "ghost-price" })),
      }).some((p) => p.includes('fuelOreId "ghost-fuel"')),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        generators: miningContent.generators.map((g) => ({ ...g, fuelOreId: "ghost-fuel", priceOreId: "ghost-price" })),
      }).some((p) => p.includes('priceOreId "ghost-price"')),
    ).toBe(true);

    const numericProblems = validateMiningContent({
      ...miningContent,
      generators: miningContent.generators.map((g) => ({
        ...g,
        burnPerSec: d(0),
        powerPerSec: d(0),
        basePrice: d(0),
        priceGrowth: 1,
      })),
    });
    expect(numericProblems.some((p) => p.includes("burnPerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("powerPerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("basePrice must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("priceGrowth must be > 1"))).toBe(true);

    const knobProblems = validateMiningContent({
      ...miningContent,
      tuning: {
        ...miningContent.tuning,
        tapYield: { oreId: "ghost-tap", qty: d(0) },
        starterCoalGrant: { oreId: "coal", qty: d(-1) },
      },
    });
    expect(knobProblems.some((p) => p.includes('oreId "ghost-tap"'))).toBe(true);
    expect(knobProblems.some((p) => p.includes('tuning knob "coal" qty must be > 0'))).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterGenerators: 0 },
      }).some((p) => p.includes("starterGenerators must be an integer >= 1")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterGenerators: 1.5 },
      }).some((p) => p.includes("starterGenerators must be an integer >= 1")),
    ).toBe(true);

    expect(validateMiningContent(miningContent)).toEqual([]);
  });
});

describe("mining content — 063 drills + starterDrills validator invariants", () => {
  it("authored drills satisfy every branch: ≥ 1 entry, unique kebab ids, known ore refs, positive rates, price curve > 1", () => {
    expect(miningContent.drills.length).toBeGreaterThanOrEqual(1);
    const ids = new Set(miningContent.drills.map((x) => x.id));
    expect(ids.size).toBe(miningContent.drills.length);
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const drill of miningContent.drills) {
      expect(drill.id, `drill id ${drill.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(oreIds.has(drill.digsOreId), `${drill.id}.digsOreId`).toBe(true);
      expect(oreIds.has(drill.priceOreId), `${drill.id}.priceOreId`).toBe(true);
      expect(drill.powerDrawPerSec.gt(0), `${drill.id}.powerDrawPerSec`).toBe(true);
      expect(drill.digPerSec.gt(0), `${drill.id}.digPerSec`).toBe(true);
      expect(drill.basePrice.gt(0), `${drill.id}.basePrice`).toBe(true);
      expect(drill.priceGrowth, `${drill.id}.priceGrowth`).toBeGreaterThan(1);
    }
  });

  it("authored starterDrills is an integer >= 0 (the generator knob's >= 1 bound does NOT transfer)", () => {
    expect(Number.isInteger(miningContent.tuning.starterDrills)).toBe(true);
    expect(miningContent.tuning.starterDrills).toBeGreaterThanOrEqual(0);
  });

  it("the validator rejects corrupted drill/knob copies on every 063 branch", () => {
    expect(
      validateMiningContent({ ...miningContent, drills: [] }).some((p) =>
        p.includes("drills must contain ≥ 1 entry"),
      ),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        drills: [
          { ...miningContent.drills[0], id: "Coal Drill" },
          { ...miningContent.drills[0] },
          { ...miningContent.drills[0] },
        ],
      }).some((p) => p.includes("must be lowercase kebab")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        drills: [
          { ...miningContent.drills[0], id: "Coal Drill" },
          { ...miningContent.drills[0] },
          { ...miningContent.drills[0] },
        ],
      }).some((p) => p.includes("duplicate id")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        drills: miningContent.drills.map((x) => ({
          ...x,
          digsOreId: "ghost-digs",
          priceOreId: "ghost-price",
        })),
      }).some((p) => p.includes('digsOreId "ghost-digs"')),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        drills: miningContent.drills.map((x) => ({
          ...x,
          digsOreId: "ghost-digs",
          priceOreId: "ghost-price",
        })),
      }).some((p) => p.includes('priceOreId "ghost-price"')),
    ).toBe(true);

    const numericProblems = validateMiningContent({
      ...miningContent,
      drills: miningContent.drills.map((x) => ({
        ...x,
        powerDrawPerSec: d(0),
        digPerSec: d(0),
        basePrice: d(0),
        priceGrowth: 1,
      })),
    });
    expect(numericProblems.some((p) => p.includes("powerDrawPerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("digPerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("basePrice must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("priceGrowth must be > 1"))).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterDrills: -1 },
      }).some((p) => p.includes("starterDrills must be an integer >= 0")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterDrills: 1.5 },
      }).some((p) => p.includes("starterDrills must be an integer >= 0")),
    ).toBe(true);

    expect(validateMiningContent(miningContent)).toEqual([]);
  });
});

describe("mining content — 064 labs + starterLabs/defaultLabSharePercent validator invariants", () => {
  it("authored labs satisfy every branch: ≥ 1 entry, unique kebab ids, known ore refs, positive rates, price curve > 1", () => {
    expect(miningContent.labs.length).toBeGreaterThanOrEqual(1);
    const ids = new Set(miningContent.labs.map((x) => x.id));
    expect(ids.size).toBe(miningContent.labs.length);
    const oreIds = new Set(miningContent.oreTypes.map((o) => o.id));
    for (const lab of miningContent.labs) {
      expect(lab.id, `lab id ${lab.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(oreIds.has(lab.priceOreId), `${lab.id}.priceOreId`).toBe(true);
      expect(lab.powerDrawPerSec.gt(0), `${lab.id}.powerDrawPerSec`).toBe(true);
      expect(lab.sciencePerSec.gt(0), `${lab.id}.sciencePerSec`).toBe(true);
      expect(lab.basePrice.gt(0), `${lab.id}.basePrice`).toBe(true);
      expect(lab.priceGrowth, `${lab.id}.priceGrowth`).toBeGreaterThan(1);
    }
  });

  it("authored knobs: starterLabs is an integer >= 0; defaultLabSharePercent is an integer in [0, 100]", () => {
    expect(Number.isInteger(miningContent.tuning.starterLabs)).toBe(true);
    expect(miningContent.tuning.starterLabs).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(miningContent.tuning.defaultLabSharePercent)).toBe(true);
    expect(miningContent.tuning.defaultLabSharePercent).toBeGreaterThanOrEqual(0);
    expect(miningContent.tuning.defaultLabSharePercent).toBeLessThanOrEqual(100);
  });

  it("the validator rejects corrupted lab/knob copies on every 064 branch", () => {
    expect(
      validateMiningContent({ ...miningContent, labs: [] }).some((p) =>
        p.includes("labs must contain ≥ 1 entry"),
      ),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        labs: [
          { ...miningContent.labs[0], id: "Coal Lab" },
          { ...miningContent.labs[0] },
          { ...miningContent.labs[0] },
        ],
      }).some((p) => p.includes("must be lowercase kebab")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        labs: [
          { ...miningContent.labs[0], id: "Coal Lab" },
          { ...miningContent.labs[0] },
          { ...miningContent.labs[0] },
        ],
      }).some((p) => p.includes("duplicate id")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        labs: miningContent.labs.map((x) => ({ ...x, priceOreId: "ghost-price" })),
      }).some((p) => p.includes('priceOreId "ghost-price"')),
    ).toBe(true);

    const numericProblems = validateMiningContent({
      ...miningContent,
      labs: miningContent.labs.map((x) => ({
        ...x,
        powerDrawPerSec: d(0),
        sciencePerSec: d(0),
        basePrice: d(0),
        priceGrowth: 1,
      })),
    });
    expect(numericProblems.some((p) => p.includes("powerDrawPerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("sciencePerSec must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("basePrice must be > 0"))).toBe(true);
    expect(numericProblems.some((p) => p.includes("priceGrowth must be > 1"))).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterLabs: -1 },
      }).some((p) => p.includes("tuning.starterLabs must be an integer >= 0")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        tuning: { ...miningContent.tuning, starterLabs: 1.5 },
      }).some((p) => p.includes("tuning.starterLabs must be an integer >= 0")),
    ).toBe(true);

    for (const bad of [-1, 101, 1.5]) {
      expect(
        validateMiningContent({
          ...miningContent,
          tuning: { ...miningContent.tuning, defaultLabSharePercent: bad },
        }).some((p) =>
          p.includes("tuning.defaultLabSharePercent must be an integer in [0, 100]"),
        ),
      ).toBe(true);
    }

    expect(validateMiningContent(miningContent)).toEqual([]);
  });
});

describe("mining content — 065 coalResearch validator invariants", () => {
  it("authored coalResearch satisfies every branch: ≥ 1 entry, unique kebab ids, positive costs, resolvable prereqs, exactly one eraGoal", () => {
    expect(miningContent.coalResearch.length).toBeGreaterThanOrEqual(1);
    const ids = new Set(miningContent.coalResearch.map((x) => x.id));
    expect(ids.size).toBe(miningContent.coalResearch.length);
    for (const item of miningContent.coalResearch) {
      expect(item.id, `coalResearch id ${item.id}`).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(item.scienceCost.gt(0), `${item.id}.scienceCost`).toBe(true);
      for (const prereqId of item.prereqIds) {
        expect(ids.has(prereqId), `${item.id}.prereqIds "${prereqId}"`).toBe(true);
        expect(prereqId).not.toBe(item.id);
      }
      if (item.effect.kind === "rateOverride") {
        expect(item.effect.value.gt(0), `${item.id}.effect.value`).toBe(true);
        expect(["generatorPower", "drillDig"]).toContain(item.effect.target);
      }
    }
    expect(
      miningContent.coalResearch.filter((x) => x.effect.kind === "eraGoal"),
    ).toHaveLength(1);
  });

  it("the validator rejects corrupted coalResearch copies on every 065 branch", () => {
    expect(
      validateMiningContent({ ...miningContent, coalResearch: [] }).some((p) =>
        p.includes("coalResearch must contain ≥ 1 entry"),
      ),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: [
          { ...miningContent.coalResearch[0], id: "Better Engine" },
          { ...miningContent.coalResearch[0] },
          { ...miningContent.coalResearch[0] },
        ],
      }).some((p) => p.includes("must be lowercase kebab")),
    ).toBe(true);
    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: [
          { ...miningContent.coalResearch[0], id: "Better Engine" },
          { ...miningContent.coalResearch[0] },
          { ...miningContent.coalResearch[0] },
        ],
      }).some((p) => p.includes("coalResearch contains duplicate ids")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.map((x) => ({ ...x, scienceCost: d(0) })),
      }).some((p) => p.includes("scienceCost must be > 0")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.map((x) => ({
          ...x,
          prereqIds: ["ghost-research"],
        })),
      }).some((p) => p.includes('prereqIds "ghost-research" not a declared item')),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.map((x) => ({ ...x, prereqIds: [x.id] })),
      }).some((p) => p.includes("must not list itself as a prerequisite")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.map((x) =>
          x.effect.kind === "rateOverride"
            ? { ...x, effect: { ...x.effect, value: d(0) } }
            : x,
        ),
      }).some((p) => p.includes("effect.value must be > 0")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.map((x) =>
          x.effect.kind === "rateOverride"
            ? {
                ...x,
                effect: {
                  kind: "rateOverride",
                  target: "generatorDig" as unknown as typeof x.effect.target,
                  value: x.effect.value,
                },
              }
            : x,
        ),
      }).some((p) => p.includes("effect.target must be generatorPower or drillDig")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: miningContent.coalResearch.filter((x) => x.effect.kind !== "eraGoal"),
      }).some((p) => p.includes("coalResearch must contain exactly one eraGoal item")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        coalResearch: [
          ...miningContent.coalResearch,
          { ...miningContent.coalResearch[2], id: "steelworks-2" },
        ],
      }).some((p) => p.includes("coalResearch must contain exactly one eraGoal item")),
    ).toBe(true);

    expect(validateMiningContent(miningContent)).toEqual([]);
  });
});

describe("mining content — 066 villageMilestones + eraEndPreview validator invariants", () => {
  it("the authored village content satisfies every branch: ≥ 1 ascending positive threshold, integer houses ≥ 1, non-empty preview copy", () => {
    expect(miningContent.villageMilestones.length).toBeGreaterThanOrEqual(1);
    for (let i = 0; i < miningContent.villageMilestones.length; i++) {
      const milestone = miningContent.villageMilestones[i];
      expect(milestone.totalPowerThreshold.gt(0), `villageMilestones[${i}].totalPowerThreshold`).toBe(true);
      if (i > 0) {
        expect(
          milestone.totalPowerThreshold.gt(miningContent.villageMilestones[i - 1].totalPowerThreshold),
          `villageMilestones[${i}].totalPowerThreshold ascending`,
        ).toBe(true);
      }
      expect(
        Number.isInteger(milestone.houses) && milestone.houses >= 1,
        `villageMilestones[${i}].houses`,
      ).toBe(true);
    }
    expect(miningContent.eraEndPreview.eraName.length).toBeGreaterThan(0);
    expect(miningContent.eraEndPreview.teaserLine.length).toBeGreaterThan(0);
    expect(miningContent.eraEndPreview.previewLines.length).toBeGreaterThanOrEqual(1);
    for (const line of miningContent.eraEndPreview.previewLines) {
      expect(line.length).toBeGreaterThan(0);
    }
    expect(validateMiningContent(miningContent)).toEqual([]);
  });

  it("the validator rejects corrupted village copies on every 066 branch", () => {
    expect(
      validateMiningContent({ ...miningContent, villageMilestones: [] }).some((p) =>
        p.includes("villageMilestones must contain ≥ 1 entry"),
      ),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        villageMilestones: miningContent.villageMilestones.map((m) => ({
          ...m,
          totalPowerThreshold: d(0),
        })),
      }).some((p) => p.includes("totalPowerThreshold must be > 0")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        villageMilestones: miningContent.villageMilestones.map((m) => ({
          ...m,
          totalPowerThreshold: d(25),
        })),
      }).some((p) => p.includes("totalPowerThreshold must be strictly ascending")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        villageMilestones: [
          { totalPowerThreshold: d(50), houses: 1 },
          { totalPowerThreshold: d(25), houses: 1 },
        ],
      }).some((p) => p.includes("totalPowerThreshold must be strictly ascending")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        villageMilestones: miningContent.villageMilestones.map((m) => ({ ...m, houses: 0 })),
      }).some((p) => p.includes("houses must be an integer >= 1")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        villageMilestones: miningContent.villageMilestones.map((m) => ({ ...m, houses: 1.5 })),
      }).some((p) => p.includes("houses must be an integer >= 1")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        eraEndPreview: { ...miningContent.eraEndPreview, eraName: "" },
      }).some((p) => p.includes("eraEndPreview.eraName must be non-empty")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        eraEndPreview: { ...miningContent.eraEndPreview, teaserLine: "" },
      }).some((p) => p.includes("eraEndPreview.teaserLine must be non-empty")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        eraEndPreview: { ...miningContent.eraEndPreview, previewLines: [] },
      }).some((p) => p.includes("eraEndPreview.previewLines must contain ≥ 1 line")),
    ).toBe(true);

    expect(
      validateMiningContent({
        ...miningContent,
        eraEndPreview: { ...miningContent.eraEndPreview, previewLines: [""] },
      }).some((p) => p.includes("eraEndPreview.previewLines[0] must be non-empty")),
    ).toBe(true);

    expect(validateMiningContent(miningContent)).toEqual([]);
  });
});
