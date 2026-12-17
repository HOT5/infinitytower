/**
 * equipPickaxe action + the ownership-based pickaxe-tier shaft unlock rule
 * (owner decision 2026-12-16: unlocks key off EVER-OWNED, not equipped).
 */
import { describe, expect, it } from "vitest";
import { content } from "../../../src/content";
import { createInitialMiningState } from "../../../src/engine/state";
import type { MiningState } from "../../../src/engine/model";
import { evaluateShaftUnlocks, reduceAction } from "../../../src/state/store";

function withOwned(state: MiningState, ids: string[]): MiningState {
  return { ...state, mine: { ...state.mine, ownedPickaxeIds: ids } };
}

describe("equipPickaxe action", () => {
  it("equips an owned pickaxe for free", () => {
    const base = createInitialMiningState(content, 1000);
    const state = withOwned(base, ["rusty", "iron", "steel"]);
    const next = reduceAction(state, { type: "equipPickaxe", pickaxeId: "steel" });
    expect(next.mine.equippedPickaxeId).toBe("steel");
    // No cost: credits untouched, ownership untouched.
    expect(next.mine.credits.eq(state.mine.credits)).toBe(true);
    expect(next.mine.ownedPickaxeIds).toEqual(["rusty", "iron", "steel"]);
  });

  it("rejects unowned, unknown, and already-equipped ids (same state reference)", () => {
    const base = createInitialMiningState(content, 1000);
    // "steel" exists but is not owned yet.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "steel" })).toBe(base);
    // Unknown id never equips, even though the reducer is UI-facing.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "not-a-pickaxe" })).toBe(base);
    // Equipping what is already equipped is a no-op.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "rusty" })).toBe(base);
  });

  it("switching to a lower tier does not touch unlocks (they key off ownership)", () => {
    const base = createInitialMiningState(content, 1000);
    const steelEquipped = evaluateShaftUnlocks(
      reduceAction(withOwned(base, ["rusty", "iron", "steel"]), {
        type: "equipPickaxe",
        pickaxeId: "steel",
      }),
    );
    const backToIron = reduceAction(steelEquipped, { type: "equipPickaxe", pickaxeId: "iron" });
    expect(backToIron.mine.equippedPickaxeId).toBe("iron");
    expect(backToIron.mine.unlockedShaftIds).toEqual(steelEquipped.mine.unlockedShaftIds);
  });
});

describe("pickaxe-tier shaft unlock keys off ever-owned", () => {
  // Redstone is the diamond-gated shaft in the 026 content roster.
  it("unlocks redstone when diamond is owned but NOT equipped", () => {
    const base = createInitialMiningState(content, 1000);
    const state = withOwned(base, ["rusty", "iron", "diamond"]);
    // Equipped stays the starter rusty — ownership alone must unlock.
    expect(state.mine.equippedPickaxeId).toBe("rusty");
    const next = evaluateShaftUnlocks(state);
    expect(next.mine.unlockedShaftIds).toContain("redstone");
  });

  it("keeps the shaft unlocked after equipping a lower tier (sticks once owned)", () => {
    const base = createInitialMiningState(content, 1000);
    const diamondEquipped = reduceAction(withOwned(base, ["rusty", "iron", "diamond"]), {
      type: "equipPickaxe",
      pickaxeId: "diamond",
    });
    const unlocked = evaluateShaftUnlocks(diamondEquipped);
    const backToIron = reduceAction(unlocked, { type: "equipPickaxe", pickaxeId: "iron" });
    expect(backToIron.mine.unlockedShaftIds).toContain("redstone");
  });

  it("does not unlock while the threshold pickaxe is neither owned nor equipped", () => {
    const base = createInitialMiningState(content, 1000);
    expect(evaluateShaftUnlocks(base).mine.unlockedShaftIds).not.toContain("redstone");
  });

  it("still unlocks when the threshold pickaxe is equipped but missing from ownedPickaxeIds (legacy-save fallback)", () => {
    const base = createInitialMiningState(content, 1000);
    const state: MiningState = {
      ...base,
      mine: { ...base.mine, equippedPickaxeId: "diamond", ownedPickaxeIds: ["rusty"] },
    };
    expect(evaluateShaftUnlocks(state).mine.unlockedShaftIds).toContain("redstone");
  });
});