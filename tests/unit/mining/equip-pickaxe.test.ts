/**
 * equipPickaxe action + the 036 shaft unlock rules (credits-earned gates —
 * the pickaxe-tier rule was retired with the 17-shaft roster,
 * contracts/shaft-consolidation §1). Unlocks never re-lock (union semantics).
 */
import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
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
    const state = withOwned(base, ["wood", "iron", "steel"]);
    const next = reduceAction(state, { type: "equipPickaxe", pickaxeId: "steel" });
    expect(next.mine.equippedPickaxeId).toBe("steel");
    // No cost: credits untouched, ownership untouched.
    expect(next.mine.credits.eq(state.mine.credits)).toBe(true);
    expect(next.mine.ownedPickaxeIds).toEqual(["wood", "iron", "steel"]);
  });

  it("rejects unowned, unknown, and already-equipped ids (same state reference)", () => {
    const base = createInitialMiningState(content, 1000);
    // "steel" exists but is not owned yet.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "steel" })).toBe(base);
    // Unknown id never equips, even though the reducer is UI-facing.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "not-a-pickaxe" })).toBe(base);
    // Equipping what is already equipped is a no-op.
    expect(reduceAction(base, { type: "equipPickaxe", pickaxeId: "wood" })).toBe(base);
  });

  it("switching to a lower tier does not touch unlocks (they key off ownership)", () => {
    const base = createInitialMiningState(content, 1000);
    const steelEquipped = evaluateShaftUnlocks(
      reduceAction(withOwned(base, ["wood", "iron", "steel"]), {
        type: "equipPickaxe",
        pickaxeId: "steel",
      }),
    );
    const backToIron = reduceAction(steelEquipped, { type: "equipPickaxe", pickaxeId: "iron" });
    expect(backToIron.mine.equippedPickaxeId).toBe("iron");
    expect(backToIron.mine.unlockedShaftIds).toEqual(steelEquipped.mine.unlockedShaftIds);
  });
});

describe("036 shaft unlocks key off credits (no pickaxe-tier rules)", () => {
  // 036 retired the pickaxe-tier shaft gates with the 17-shaft roster
  // (contracts/shaft-consolidation §1 — FR-005 owner decision): tier-1 is the
  // free starter, tier-2 unlocks at credits ≥ d(75), tier-5 at credits ≥
  // d(2500). Pickaxe ownership unlocks nothing; the generic pickaxe-tier
  // rule code stays in isUnlockSatisfied but no authored shaft uses it.

  it("owning diamond unlocks nothing beyond the starter at zero credits", () => {
    const base = createInitialMiningState(content, 1000);
    const state = withOwned(base, ["wood", "iron", "diamond"]);
    // Equipped stays the starter wood — ownership must not matter.
    expect(state.mine.equippedPickaxeId).toBe("wood");
    const next = evaluateShaftUnlocks(state);
    expect(next.mine.unlockedShaftIds).toEqual(["tier-1"]);
  });

  it("credits ≥ 75 unlock tier-2; tier-5 stays locked below 2500", () => {
    const base = createInitialMiningState(content, 1000);
    const state: MiningState = { ...base, mine: { ...base.mine, credits: d(75) } };
    const next = evaluateShaftUnlocks(state);
    expect(next.mine.unlockedShaftIds).toEqual(["tier-1", "tier-2"]);
  });

  it("unlocked shafts never re-lock when the equipped pickaxe changes", () => {
    const base = createInitialMiningState(content, 1000);
    const rich = withOwned({ ...base, mine: { ...base.mine, credits: d(75) } }, [
      "wood",
      "iron",
      "diamond",
    ]);
    const diamondEquipped = reduceAction(rich, { type: "equipPickaxe", pickaxeId: "diamond" });
    const unlocked = evaluateShaftUnlocks(diamondEquipped);
    expect(unlocked.mine.unlockedShaftIds).toContain("tier-2");
    // equipPickaxe never re-evaluates unlocks; union semantics keep them open.
    const backToIron = reduceAction(unlocked, { type: "equipPickaxe", pickaxeId: "iron" });
    expect(backToIron.mine.equippedPickaxeId).toBe("iron");
    expect(backToIron.mine.unlockedShaftIds).toEqual(unlocked.mine.unlockedShaftIds);
  });
});