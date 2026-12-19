/**
 * Shaft selection tests — 036: the three tier-grouped shafts.
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction, selectShaftSelectorItems } from "../../../src/state/store";

describe("shaft selection (036 tier-grouped)", () => {
  it("prevents selecting locked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    // "tier-2" is the second authored shaft — locked at fresh start
    // (credits-earned unlock rule, threshold 75 not yet met).
    const next = reduceAction(state, { type: "setActiveShaft", shaftId: "tier-2" });
    expect(next.mine.activeShaftId).toBe(content.tuning.starterMineId);
  });

  it("allows selecting unlocked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    const next = reduceAction(
      {
        ...state,
        mine: {
          ...state.mine,
          unlockedShaftIds: [content.tuning.starterMineId, "tier-2"],
        },
      },
      { type: "setActiveShaft", shaftId: "tier-2" },
    );
    expect(next.mine.activeShaftId).toBe("tier-2");
    expect(next.mine.activeMineId).toBe("tier-2");
  });

  it("selector lists exactly 3 shafts in authored order with summaries (SC-001)", () => {
    const state = createInitialMiningState(content, 1000);
    const items = selectShaftSelectorItems(state);
    expect(items).toHaveLength(3);
    expect(items.map((i) => i.id)).toEqual(content.mines.map((m) => m.id));
    // Authored order = unlock ladder: tier-1 starter open, the rest locked
    // with their authored hints.
    expect(items[0].id).toBe(content.tuning.starterMineId);
    expect(items[0].locked).toBe(false);
    for (const item of items.slice(1)) {
      expect(item.locked).toBe(true);
    }
    // Summaries render (richness tier + dominant ores per data-model §2).
    for (const [i, mine] of content.mines.entries()) {
      expect(items[i].displayName, mine.id).toBe(mine.displayName);
      expect(items[i].richnessTier, mine.id).toBe(mine.summary.richnessTier);
      expect(items[i].dominantOreIds, mine.id).toEqual(mine.summary.dominantOreIds);
      if (mine.id !== content.tuning.starterMineId) {
        expect(items[i].unlockHint, mine.id).toBe(mine.summary.unlockHint);
      }
    }
  });
});