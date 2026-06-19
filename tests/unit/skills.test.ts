import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { skills as skillData } from "../../src/content/skills";
import { d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import {
  buySkill,
  skillBonus,
  skillLevel,
  skillsAttackBonus,
  totalAttack,
} from "../../src/engine/skills";

const T0 = 1_000_000;
/** Fresh dao: base attack = STR 10 × 2 = 20, no skills, 0 Spirit Stones. */
const base = () => createInitialState(content, T0);
const iron = skillData[0]; // iron-body: +1/level, cost 50, rate 1/min

describe("skill refinement (US3 / FR-011)", () => {
  it("levels at refineRatePerMin per elapsed minute", () => {
    expect(skillLevel(T0, iron, T0)).toBe(0);
    expect(skillLevel(T0, iron, T0 + 60_000)).toBe(1);
    expect(skillLevel(T0, iron, T0 + 600_000)).toBe(10);
  });

  it("never goes negative before the unlock time", () => {
    expect(skillLevel(T0, iron, T0 - 60_000)).toBe(0);
  });

  it("bonus = level × attackPerLevel", () => {
    expect(skillBonus(T0, iron, T0 + 600_000).toNumber()).toBe(10 * iron.attackPerLevel);
  });
});

describe("totalAttack (FR-002 / FR-007)", () => {
  it("equals base attack when no skills are owned", () => {
    expect(totalAttack(base(), content, T0).toNumber()).toBe(20);
  });

  it("adds owned skill bonuses additively", () => {
    const s = { ...base(), skills: { [iron.id]: T0 } };
    // 5 min → level 5 → +5×1; base 20 → 25
    expect(totalAttack(s, content, T0 + 300_000).toNumber()).toBe(25);
  });

  it("ignores unknown skill ids held in state", () => {
    const s = { ...base(), skills: { ghost: T0 } };
    expect(skillsAttackBonus(s, content, T0 + 600_000).toNumber()).toBe(0);
  });
});

describe("buySkill (US2 / FR-008/009/010)", () => {
  it("unlocks when affordable, deducting the exact cost (inclusive)", () => {
    const s = { ...base(), spiritStones: d(iron.unlockCost) };
    const next = buySkill(s, content, iron.id, T0);
    expect(next).not.toBe(s);
    expect(next.spiritStones.toNumber()).toBe(0);
    expect(next.skills[iron.id]).toBe(T0);
  });

  it("rejects when unaffordable — identity, no state change", () => {
    const s = { ...base(), spiritStones: d(iron.unlockCost - 1) };
    expect(buySkill(s, content, iron.id, T0)).toBe(s);
  });

  it("rejects a repeat purchase of an owned skill", () => {
    const s = { ...base(), spiritStones: d(99_999), skills: { [iron.id]: T0 } };
    expect(buySkill(s, content, iron.id, T0 + 999)).toBe(s);
  });

  it("rejects an unknown skill id", () => {
    const s = { ...base(), spiritStones: d(99_999) };
    expect(buySkill(s, content, "ghost", T0)).toBe(s);
  });
});
