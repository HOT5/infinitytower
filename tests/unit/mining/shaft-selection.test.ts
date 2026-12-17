/**
 * Shaft selection tests — widened by 026 to the 17-shaft GTNH roster.
 * CI-only per owner policy — never run Vitest locally.
 */
import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction, selectShaftSelectorItems } from "../../../src/state/store";

describe("shaft selection", () => {
  it("prevents selecting locked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    // "lignite-coal" is the second authored shaft — locked at fresh start
    // (credits-earned unlock rule, threshold not yet met).
    const next = reduceAction(state, { type: "setActiveShaft", shaftId: "lignite-coal" });
    expect(next.mine.activeShaftId).toBe(content.tuning.starterMineId);
  });

  it("allows selecting unlocked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    const next = reduceAction(
      {
        ...state,
        mine: {
          ...state.mine,
          unlockedShaftIds: [content.tuning.starterMineId, "lignite-coal"],
        },
      },
      { type: "setActiveShaft", shaftId: "lignite-coal" },
    );
    expect(next.mine.activeShaftId).toBe("lignite-coal");
    expect(next.mine.activeMineId).toBe("lignite-coal");
  });

  it("V9: selector lists all 17 shafts in authored content order (quickstart V9, FR-011)", () => {
    const state = createInitialMiningState(content, 1000);
    const items = selectShaftSelectorItems(state);
    expect(items).toHaveLength(17);
    expect(items.map((i) => i.id)).toEqual(content.mines.map((m) => m.id));
    // Fresh game: only the starter shaft is unlocked; the rest render locked
    // with their authored unlock hints (CSS clamps the 232px column).
    expect(items[0].id).toBe(content.tuning.starterMineId);
    expect(items[0].locked).toBe(false);
    for (const item of items.slice(1)) {
      expect(item.locked).toBe(true);
    }
  });
});