import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction } from "../../../src/state/store";

describe("shaft selection", () => {
  it("prevents selecting locked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    const next = reduceAction(state, { type: "setActiveShaft", shaftId: "fractured-depths" });
    expect(next.mine.activeShaftId).toBe("abandoned-mine");
  });

  it("allows selecting unlocked shafts", () => {
    const state = createInitialMiningState(content, 1000);
    const next = reduceAction(
      {
        ...state,
        mine: { ...state.mine, unlockedShaftIds: ["abandoned-mine", "fractured-depths"] },
      },
      { type: "setActiveShaft", shaftId: "fractured-depths" },
    );
    expect(next.mine.activeShaftId).toBe("fractured-depths");
    expect(next.mine.activeMineId).toBe("fractured-depths");
  });
});

