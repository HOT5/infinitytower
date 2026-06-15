import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { tuning } from "../../src/content/tuning";
import type { GameContent } from "../../src/engine/model";
import { damage, deriveStats, xpRequired } from "../../src/engine/stats";

// Minimal content: stats math only needs tuning (no tower/archetypes).
const content: GameContent = { tuning, archetypes: [], tower: { floors: [] } };

const attrs = (str: number, agi: number, int: number) => ({
  str: d(str),
  agi: d(agi),
  int: d(int),
});

describe("deriveStats (formulas.md §1, Table A)", () => {
  const cases: Array<[number, number, number, number, number, number, number]> = [
    // STR, AGI, INT, maxHp, attack, defence, maxMp
    [10, 10, 10, 100, 20, 10, 10],
    [20, 8, 6, 200, 40, 8, 6],
    [10, 22, 6, 100, 20, 22, 6],
    [8, 8, 22, 80, 16, 8, 22],
    [16, 16, 6, 160, 32, 16, 6],
  ];

  it.each(cases)(
    "STR %i / AGI %i / INT %i ⇒ HP %i, Attack %i, Defence %i, MP %i",
    (str, agi, int, maxHp, attack, defence, maxMp) => {
      const s = deriveStats(attrs(str, agi, int), content);
      expect(s.maxHp.toNumber()).toBe(maxHp);
      expect(s.attack.toNumber()).toBe(attack);
      expect(s.defence.toNumber()).toBe(defence);
      expect(s.maxMp.toNumber()).toBe(maxMp);
    },
  );
});

describe("xpRequired (formulas.md §2, Table B)", () => {
  const cases: Array<[number, number]> = [
    [1, 100],
    [2, 283],
    [3, 520],
    [4, 800],
    [5, 1118],
    [10, 3162],
    [20, 8944],
    [50, 35355],
    [100, 100000],
    [1000, 3162278],
  ];

  it.each(cases)("XPreq(%i) = %i", (level, expected) => {
    expect(xpRequired(d(level), content).toNumber()).toBe(expected);
  });

  it("stays finite for very deep levels (SC-006)", () => {
    const value = xpRequired(d("1e6"), content);
    expect(Number.isFinite(value.mantissa)).toBe(true);
    expect(value.gt(0)).toBe(true);
  });
});

describe("damage (formulas.md §3, Table D)", () => {
  const cases: Array<[number, number, number]> = [
    // attack, defence, damage (attacker Attack = 20)
    [20, 2, 20],
    [20, 10, 18],
    [20, 50, 13],
    [20, 100, 10],
    [20, 300, 5],
  ];

  it.each(cases)("damage(%i, %i) = %i", (atk, def, expected) => {
    expect(damage(d(atk), d(def), content).toNumber()).toBe(expected);
  });

  it("never drops below 1 (floor)", () => {
    expect(damage(d(1), d(100000), content).toNumber()).toBe(1);
    expect(damage(d(0), d(0), content).toNumber()).toBe(1);
  });
});
