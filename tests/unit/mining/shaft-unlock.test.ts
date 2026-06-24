import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { d } from "../../../src/lib/decimal";
import { createInitialMiningState } from "../../../src/engine/state";
import { evaluateShaftUnlocks } from "../../../src/state/store";

describe("shaft unlocks", () => {
  it("starts with only starter unlocked", () => {
    const state = createInitialMiningState(content, 1000);
    expect(state.mine.unlockedShaftIds).toEqual(["abandoned-mine"]);
  });

  it("unlocks by credits and pickaxe in authored order", () => {
    const base = createInitialMiningState(content, 1000);
    const unlocked = evaluateShaftUnlocks({
      ...base,
      mine: {
        ...base.mine,
        credits: d(100),
        equippedPickaxeId: "steel",
      },
    });
    expect(unlocked.mine.unlockedShaftIds).toEqual([
      "abandoned-mine",
      "fractured-depths",
      "molten-chasm",
    ]);
  });
});

