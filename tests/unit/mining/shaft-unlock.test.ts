/**
 * Shaft-unlock tests — 026: the 17-shaft GTNH ladder (credits-earned
 * 10 → 2 500 in authored order, Redstone gated on diamond-pickaxe
 * ownership) + scenario V5 (no dead-end shaft, SC-006 / US3 scenario 3).
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { d, type Decimal } from "../../../src/lib/decimal";
import { createInitialMiningState } from "../../../src/engine/state";
import { evaluateShaftUnlocks } from "../../../src/state/store";

/** Authored content order (data-model §2 unlock ladder). */
const AUTHORED_ORDER = content.mines.map((m) => m.id);
/** Credits-earned milestones in authored order (starter has no rule). */
const CREDITS_LADDER: Decimal[] = content.mines
  .filter((m) => m.unlockRule?.kind === "credits-earned")
  .map((m) => (m.unlockRule as { threshold: Decimal }).threshold);

describe("shaft unlocks", () => {
  it("starts with only starter unlocked", () => {
    const state = createInitialMiningState(content, 1000);
    expect(state.mine.unlockedShaftIds).toEqual([content.tuning.starterMineId]);
  });

  it("V5a: every shaft has ≥ 1 material minable at its band tier (SC-006 no dead-end)", () => {
    // tierBand.minPickaxeTier is authored as the pickaxe tier admitting the
    // primary material — if NO vein material is breakable with that pickaxe,
    // the shaft is a dead-end.
    for (const mine of content.mines) {
      const pickaxe = content.pickaxes.find(
        (p) => p.tier === mine.tierBand.minPickaxeTier,
      );
      expect(
        pickaxe,
        `${mine.id}: no pickaxe at tier ${mine.tierBand.minPickaxeTier}`,
      ).toBeDefined();
      const nodeType = content.nodeTypes.find(
        (n) => n.id === mine.sites[0].nodeTypeId,
      )!;
      const minable = nodeType.veins[0].materials.some((m) => {
        const ore = content.oreTypes.find((o) => o.id === m.oreId)!;
        return (
          pickaxe!.maxHardnessTier >= ore.hardnessTier &&
          pickaxe!.maxDensityTier >= ore.densityTier
        );
      });
      expect(
        minable,
        `${mine.id}: no material minable with the tier-${mine.tierBand.minPickaxeTier} pickaxe`,
      ).toBe(true);
    }
  });

  it("V5b: every credits-earned rule fires exactly at its authored milestone", () => {
    const base = createInitialMiningState(content, 1000);
    const unlockedAt = (credits: number): string[] =>
      evaluateShaftUnlocks({
        ...base,
        mine: { ...base.mine, credits: d(credits) },
      }).mine.unlockedShaftIds;

    // One below the first milestone: starter only.
    expect(unlockedAt(9)).toEqual([content.tuning.starterMineId]);
    // Each milestone adds exactly its shaft, in authored order.
    for (let i = 0; i < CREDITS_LADDER.length; i++) {
      const threshold = CREDITS_LADDER[i];
      const at = unlockedAt(threshold.toNumber());
      const below = unlockedAt(threshold.toNumber() - 1);
      // At the milestone: all shafts up to and including this one are open.
      expect(at).toEqual(AUTHORED_ORDER.slice(0, i + 2));
      // One cr below: this shaft is still locked.
      expect(below).toEqual(AUTHORED_ORDER.slice(0, i + 1));
    }
  });

  it("V5c: Redstone stays locked at 2 500 cr — opens only on diamond ownership", () => {
    const base = createInitialMiningState(content, 1000);
    const rich = evaluateShaftUnlocks({
      ...base,
      mine: { ...base.mine, credits: d(2500) },
    });
    expect(rich.mine.unlockedShaftIds).not.toContain("redstone");

    const withDiamond = evaluateShaftUnlocks({
      ...rich,
      mine: {
        ...rich.mine,
        ownedPickaxeIds: [...(rich.mine.ownedPickaxeIds ?? ["rusty"]), "diamond"],
      },
    });
    expect(withDiamond.mine.unlockedShaftIds).toEqual(AUTHORED_ORDER);
  });
});