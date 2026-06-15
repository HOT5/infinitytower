import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { content as gameContent } from "../../src/content";
import { tuning } from "../../src/content/tuning";
import type { ActiveEnemy, EnemyArchetype, GameContent, PlayerState } from "../../src/engine/model";
import { createInitialState } from "../../src/engine/state";
import {
  activeEnemy,
  enemyEffectiveStats,
  enemyXp,
  resolvePunch,
  stonesDrop,
} from "../../src/engine/combat";

const grunt: EnemyArchetype = { id: "grunt", name: "Grunt" }; // 1/1/1 multipliers
const content: GameContent = { tuning, archetypes: [grunt], tower: { floors: [] } };

describe("enemyEffectiveStats (formulas.md §4, Table E — default grunt)", () => {
  const cases: Array<[number, number, number, number, number, number]> = [
    // floorIndex, zoneIndex(0-based), level, HP, ATK, DEF
    [0, 0, 1, 20, 4, 2],
    [0, 4, 3, 156, 24, 11], // F0 / Z5 / L3
    [1, 0, 4, 120, 22, 10], // F1 / Z1 / L4
  ];

  it.each(cases)(
    "F%i Z%i L%i ⇒ HP %i, ATK %i, DEF %i",
    (floorIndex, zoneIndex, level, hp, atk, def) => {
      const s = enemyEffectiveStats(grunt, floorIndex, zoneIndex, level, content);
      expect(s.maxHp.toNumber()).toBe(hp);
      expect(s.attack.toNumber()).toBe(atk);
      expect(s.defence.toNumber()).toBe(def);
    },
  );

  it("applies archetype multipliers", () => {
    const brute: EnemyArchetype = { id: "brute", name: "Brute", hpMul: 1.6 };
    const s = enemyEffectiveStats(brute, 0, 0, 1, content);
    expect(s.maxHp.toNumber()).toBe(32); // 20 × 1.6
  });
});

describe("rewards (formulas.md §5, Table C)", () => {
  const cases: Array<[number, number, number, number, number]> = [
    // floorIndex, zoneIndex(0-based), level, xp, stones
    [0, 0, 1, 5, 2],
    [0, 2, 2, 16, 6],
    [0, 4, 3, 33, 13],
    [1, 0, 4, 30, 12],
    [2, 3, 8, 152, 61],
    [5, 4, 15, 578, 231],
  ];

  it.each(cases)("F%i Z%i L%i ⇒ XP %i, Stones %i", (f, z, l, xp, stones) => {
    expect(enemyXp(f, z, l, content).toNumber()).toBe(xp);
    expect(stonesDrop(f, z, l, content).toNumber()).toBe(stones);
  });
});

describe("activeEnemy", () => {
  it("uses the generated active-run instance instead of recomputing legacy formulas", () => {
    const base = createInitialState(gameContent, 0);
    const state = {
      ...base,
      activeRun: {
        ...base.activeRun,
        roster: [
          {
            id: "generated",
            enemyType: "dust-wisp",
            name: "Generated Wisp",
            maxHp: d(123),
            attack: d(45),
            defence: d(6),
            xpReward: d(77),
            stonesReward: d(9),
          },
        ],
      },
      enemyHp: d(123),
    };
    const enemy = activeEnemy(state, gameContent);
    expect(enemy?.maxHp.toString()).toBe("123");
    expect(enemy?.xpReward.toString()).toBe("77");
    expect(enemy?.stonesReward.toString()).toBe("9");
  });
});

// --- US1: punch exchange (formulas.md §6) -----------------------------------
const player = (hp: number): PlayerState => ({
  level: d(1),
  xp: d(0),
  attributes: { str: d(10), agi: d(10), int: d(10) }, // Attack 20, Defence 10
  unspentPoints: d(0),
  currentHp: d(hp),
  currentMp: d(10),
});

const enemy = (maxHp: number, attack: number, defence: number): ActiveEnemy => ({
  id: "e",
  name: "E",
  maxHp: d(maxHp),
  attack: d(attack),
  defence: d(defence),
  xpReward: d(5),
  stonesReward: d(2),
});

describe("resolvePunch (formulas.md §6)", () => {
  it("a surviving enemy counterattacks exactly once", () => {
    const r = resolvePunch(player(100), enemy(100, 4, 2), d(100), content);
    expect(r.damageToEnemy.toNumber()).toBe(20); // damage(20, 2)
    expect(r.enemyHpAfter.toNumber()).toBe(80);
    expect(r.enemyDefeated).toBe(false);
    expect(r.damageToPlayer.toNumber()).toBe(4); // damage(4, 10)
    expect(r.playerHpAfter.toNumber()).toBe(96);
    expect(r.playerDefeated).toBe(false);
  });

  it("a defeated enemy does NOT counterattack", () => {
    const r = resolvePunch(player(100), enemy(20, 1000, 2), d(10), content);
    expect(r.enemyHpAfter.toNumber()).toBe(0);
    expect(r.enemyDefeated).toBe(true);
    expect(r.damageToPlayer.toNumber()).toBe(0);
    expect(r.playerHpAfter.toNumber()).toBe(100);
    expect(r.playerDefeated).toBe(false);
  });

  it("flags player defeat when the counterattack reduces HP to 0", () => {
    const r = resolvePunch(player(3), enemy(100, 1000, 2), d(100), content);
    expect(r.enemyDefeated).toBe(false);
    expect(r.playerHpAfter.toNumber()).toBe(0);
    expect(r.playerDefeated).toBe(true);
  });

  it("clamps enemy HP at 0 (never negative)", () => {
    const r = resolvePunch(player(100), enemy(100, 4, 2), d(5), content);
    expect(r.enemyHpAfter.toNumber()).toBe(0);
    expect(r.enemyDefeated).toBe(true);
  });
});
