import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import { applyClick, buyGenerator, unlockSkill } from "../../src/engine/actions";
import { clickValue, nextCost, ownedOf } from "../../src/engine/economy";

const NOW = 1_700_000_000_000;

describe("applyClick (US1)", () => {
  it("increments essence by clickValue and counts the click", () => {
    const s0 = createInitialState(content, NOW);
    const s1 = applyClick(s0, content);
    expect(s1.essence.eq(d(1))).toBe(true);
    expect(s1.stats.totalClicks).toBe(1);
    expect(s1.stats.totalEssenceEarned.eq(d(1))).toBe(true);
  });

  it("does not mutate the input state", () => {
    const s0 = createInitialState(content, NOW);
    applyClick(s0, content);
    expect(s0.essence.eq(d(0))).toBe(true);
    expect(s0.stats.totalClicks).toBe(0);
  });

  it("reflects the global multiplier in click value", () => {
    const s0 = {
      ...createInitialState(content, NOW),
      unlockedSkills: ["focused-mind", "overcharge"], // click ×2, global ×2
    };
    const s1 = applyClick(s0, content);
    expect(s1.essence.eq(d(4))).toBe(true);
  });

  it("registers many rapid clicks without loss", () => {
    let s = createInitialState(content, NOW);
    for (let i = 0; i < 1000; i++) s = applyClick(s, content);
    expect(s.essence.eq(d(1000))).toBe(true);
    expect(s.stats.totalClicks).toBe(1000);
  });
});

describe("buyGenerator (US2)", () => {
  it("deducts exact cost and increments owned when affordable", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(10) };
    const cost = nextCost(s0, content, "spark-floor"); // 10
    const s1 = buyGenerator(s0, content, "spark-floor");
    expect(s1.essence.eq(s0.essence.sub(cost))).toBe(true);
    expect(s1.essence.eq(d(0))).toBe(true); // exactly enough → balance 0
    expect(ownedOf(s1, "spark-floor").eq(d(1))).toBe(true);
  });

  it("rejects the purchase when unaffordable (identity)", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(5) };
    const s1 = buyGenerator(s0, content, "spark-floor"); // costs 10
    expect(s1).toBe(s0);
  });

  it("raises the next cost along the growth curve after buying", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(1000) };
    const before = nextCost(s0, content, "spark-floor");
    const s1 = buyGenerator(s0, content, "spark-floor");
    const after = nextCost(s1, content, "spark-floor");
    expect(after.gt(before)).toBe(true);
    // nextCost = baseCost × growth^owned → 10 × 1.15^1
    expect(after.eq(d(10).mul(d(1.15)))).toBe(true);
  });

  it("does not mutate the input state", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(10) };
    buyGenerator(s0, content, "spark-floor");
    expect(s0.essence.eq(d(10))).toBe(true);
    expect(ownedOf(s0, "spark-floor").eq(d(0))).toBe(true);
  });
});

describe("unlockSkill (US3)", () => {
  it("deducts cost and unlocks when affordable and locked", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(100) };
    const s1 = unlockSkill(s0, content, "focused-mind"); // cost 100
    expect(s1.essence.eq(d(0))).toBe(true);
    expect(s1.unlockedSkills).toContain("focused-mind");
  });

  it("applies the modifier to the relevant value (click doubles)", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(100) };
    expect(clickValue(s0, content).eq(d(1))).toBe(true);
    const s1 = unlockSkill(s0, content, "focused-mind"); // click ×2
    expect(clickValue(s1, content).eq(d(2))).toBe(true);
  });

  it("rejects when unaffordable (identity)", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(50) };
    const s1 = unlockSkill(s0, content, "focused-mind"); // costs 100
    expect(s1).toBe(s0);
  });

  it("prevents re-purchasing an already-unlocked skill (identity, no double charge)", () => {
    const s0 = {
      ...createInitialState(content, NOW),
      essence: d(1000),
      unlockedSkills: ["focused-mind"],
    };
    const s1 = unlockSkill(s0, content, "focused-mind");
    expect(s1).toBe(s0);
    expect(s1.unlockedSkills.filter((id) => id === "focused-mind")).toHaveLength(1);
  });

  it("does not mutate the input state", () => {
    const s0 = { ...createInitialState(content, NOW), essence: d(100) };
    unlockSkill(s0, content, "focused-mind");
    expect(s0.essence.eq(d(100))).toBe(true);
    expect(s0.unlockedSkills).toHaveLength(0);
  });
});

