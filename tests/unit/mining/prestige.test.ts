import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import { xpForLevel } from "../../../src/engine/mining/xp";
import {
  automationViews,
  buyAutomationUpgrade,
  prestige,
  prestigePointsForLevel,
} from "../../../src/engine/prestige";
import type { MiningState } from "../../../src/engine/model";

const NOW = 1_700_000_000_000;

function stateAtLevel(level: number): MiningState {
  const base = createInitialMiningState(miningContent, NOW);
  return { ...base, mine: { ...base.mine, miningXp: xpForLevel(level) } };
}

describe("prestigePointsForLevel", () => {
  it("25 → 1, 30 → 2, 50 → 6", () => {
    expect(prestigePointsForLevel(25)).toBe(1);
    expect(prestigePointsForLevel(30)).toBe(2);
    expect(prestigePointsForLevel(50)).toBe(6);
  });
});

describe("prestige", () => {
  it("below 25 rejects same-reference", () => {
    const state = stateAtLevel(24);
    expect(prestige(state)).toBe(state);
  });
  it.each([[25, 1], [30, 2], [50, 6]])("level %s grants %s points and resets to level 1", (level, points) => {
    const state = stateAtLevel(level);
    const next = prestige(state);
    expect(next).not.toBe(state);
    expect(next.mine.miningXp!.eq(d(0))).toBe(true);
    expect(next.mine.prestige!.points).toBe(points);
    expect(next.mine.prestige!.hasPrestiged).toBe(true);
    expect(next.mine.credits).toBe(state.mine.credits);
    expect(next.mine.research).toBe(state.mine.research);
  });
  it("second prestige adds to the pool and keeps hasPrestiged", () => {
    const first = prestige(stateAtLevel(25));
    const second = prestige({ ...first, mine: { ...first.mine, miningXp: xpForLevel(30) } });
    expect(second.mine.prestige!.points).toBe(3);
    expect(second.mine.prestige!.hasPrestiged).toBe(true);
  });
});

describe("buyAutomationUpgrade", () => {
  it("locked before first prestige", () => {
    const state = stateAtLevel(25);
    expect(buyAutomationUpgrade(state, miningContent, "auto-sell")).toBe(state);
  });
  it("auto-sell deducts 1, speed 1, yield 2", () => {
    let state = prestige(stateAtLevel(50)); // 6 points
    state = buyAutomationUpgrade(state, miningContent, "auto-sell");
    expect(state.mine.prestige!.points).toBe(5);
    state = buyAutomationUpgrade(state, miningContent, "speed");
    expect(state.mine.prestige!.points).toBe(4);
    state = buyAutomationUpgrade(state, miningContent, "yield");
    expect(state.mine.prestige!.points).toBe(2);
    expect(state.mine.prestige!.ownedUpgradeIds).toEqual(["auto-sell", "speed", "yield"]);
  });
  it("insufficient points / already owned / unknown reject same-reference", () => {
    const state = prestige(stateAtLevel(25)); // 1 point
    const bought = buyAutomationUpgrade(state, miningContent, "auto-sell");
    expect(buyAutomationUpgrade(bought, miningContent, "auto-sell")).toBe(bought);
    expect(buyAutomationUpgrade(bought, miningContent, "yield")).toBe(bought);
    expect(buyAutomationUpgrade(bought, miningContent, "nope")).toBe(bought);
  });
  it("automationViews reports locked/owned/affordable", () => {
    const locked = automationViews(stateAtLevel(25), miningContent);
    expect(locked.every((v) => v.locked)).toBe(true);
    const unlocked = automationViews(prestige(stateAtLevel(25)), miningContent);
    expect(unlocked.find((v) => v.upgrade.id === "auto-sell")!.affordable).toBe(true);
    expect(unlocked.find((v) => v.upgrade.id === "yield")!.affordable).toBe(false);
  });
});
