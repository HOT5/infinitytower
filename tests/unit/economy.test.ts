import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import type { GameContent } from "../../src/engine/economy";
import {
  clickValue,
  essencePerSecond,
  floorProduction,
  multiplierFor,
  nextCost,
  ownedOf,
} from "../../src/engine/economy";

const NOW = 1_700_000_000_000;

describe("economy", () => {
  it("nextCost follows baseCost × growth^owned", () => {
    const state = createInitialState(content, NOW);
    const gen = content.generators[0]; // spark-floor: baseCost 10, growth 1.15

    // owned 0 -> baseCost
    expect(nextCost(state, content, gen.id).eq(gen.baseCost)).toBe(true);

    // owned 3 -> baseCost × growth^3
    const owned3 = { ...state, ownedGenerators: { [gen.id]: d(3) } };
    const expected = gen.baseCost.mul(d(gen.costGrowth).pow(3));
    expect(nextCost(owned3, content, gen.id).eq(expected)).toBe(true);
  });

  it("ownedOf returns 0 when absent", () => {
    const state = createInitialState(content, NOW);
    expect(ownedOf(state, "spark-floor").eq(d(0))).toBe(true);
  });

  it("aggregates multiplicative modifiers as ∏ multiply", () => {
    const state = { ...createInitialState(content, NOW), unlockedSkills: ["focused-mind"] };
    // focused-mind: click × 2
    expect(multiplierFor(state, content, "click").eq(d(2))).toBe(true);
  });

  it("aggregates additive modifiers as (1 + Σ add)", () => {
    const custom: GameContent = {
      baseClick: d(1),
      generators: [],
      skills: [
        {
          id: "a",
          name: "A",
          description: "",
          cost: d(1),
          modifiers: [{ target: "click", op: "add", value: d("0.5") }],
        },
        {
          id: "b",
          name: "B",
          description: "",
          cost: d(1),
          modifiers: [{ target: "click", op: "add", value: d("0.25") }],
        },
      ],
    };
    const state = { ...createInitialState(custom, NOW), unlockedSkills: ["a", "b"] };
    // (∏ multiply = 1) × (1 + 0.5 + 0.25) = 1.75
    expect(multiplierFor(state, custom, "click").eq(d("1.75"))).toBe(true);
  });

  it("clickValue includes both click and global multipliers", () => {
    const base = createInitialState(content, NOW);
    expect(clickValue(base, content).eq(d(1))).toBe(true);

    const withClick = { ...base, unlockedSkills: ["focused-mind"] }; // click ×2
    expect(clickValue(withClick, content).eq(d(2))).toBe(true);

    const withGlobal = { ...base, unlockedSkills: ["focused-mind", "overcharge"] }; // ×2 ×2
    expect(clickValue(withGlobal, content).eq(d(4))).toBe(true);
  });

  it("floor production and eps reflect owned counts and multipliers", () => {
    const base = createInitialState(content, NOW);
    const owned = { ...base, ownedGenerators: { "spark-floor": d(10) } }; // 10 × 0.1 = 1/s
    expect(floorProduction(owned, content, "spark-floor").eq(d(1))).toBe(true);
    expect(essencePerSecond(owned, content).eq(d(1))).toBe(true);

    const boosted = { ...owned, unlockedSkills: ["resonance"] }; // floor-production ×1.5
    expect(floorProduction(boosted, content, "spark-floor").eq(d("1.5"))).toBe(true);
  });

  it("handles huge numbers without overflow to Infinity", () => {
    const huge = d("1e308").mul(d("1e308")); // ~1e616
    expect(Number.isFinite(huge.mantissa)).toBe(true);
    expect(huge.toString()).not.toContain("Infinity");
    expect(huge.gt(d("1e600"))).toBe(true);

    const ownedHuge = {
      ...createInitialState(content, NOW),
      ownedGenerators: { "spark-floor": d("1e1000") },
    };
    expect(essencePerSecond(ownedHuge, content).gt(d("1e990"))).toBe(true);
  });
});
