import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { tuning } from "../../src/content/tuning";
import type { Combatant, GameContent, RngState } from "../../src/engine/model";
import { resolve } from "../../src/engine/resolver";

// Mirrors tests/unit/combat.test.ts: player Attack 20 / Defence 10 vs the same enemies.
// These assert the composable resolver reproduces today's punch/counter byte-identically
// (spec 009 FR-002, SC-002) across the edge-case matrix.
const content: GameContent = { tuning, archetypes: [], tower: { floors: [] } };
const rng: RngState = { seed: "test", counter: 0 };

const combatant = (id: string, hp: number, attack: number, defence: number): Combatant => ({
  id,
  hp: d(hp),
  attack: { physical: d(attack) },
  defence: { physical: d(defence) },
});

const player = (hp: number) => combatant("player", hp, 20, 10);
const punch = (p: Combatant, e: Combatant) => resolve("punch", { player: p, enemy: e }, content, rng);

describe("resolve('punch') parity with resolvePunch (formulas.md §6)", () => {
  it("a surviving enemy counterattacks exactly once", () => {
    const r = punch(player(100), combatant("e", 100, 4, 2));
    expect(r.damageToEnemy.toNumber()).toBe(20); // damage(20, 2)
    expect(r.enemyHpAfter.toNumber()).toBe(80);
    expect(r.enemyDefeated).toBe(false);
    expect(r.damageToPlayer.toNumber()).toBe(4); // damage(4, 10)
    expect(r.playerHpAfter.toNumber()).toBe(96);
    expect(r.playerDefeated).toBe(false);
  });

  it("a defeated enemy does NOT counterattack", () => {
    const r = punch(player(100), combatant("e", 10, 1000, 2));
    expect(r.enemyHpAfter.toNumber()).toBe(0);
    expect(r.enemyDefeated).toBe(true);
    expect(r.damageToPlayer.toNumber()).toBe(0);
    expect(r.playerHpAfter.toNumber()).toBe(100);
    expect(r.playerDefeated).toBe(false);
  });

  it("flags player defeat when the counterattack reduces HP to 0", () => {
    const r = punch(player(3), combatant("e", 100, 1000, 2));
    expect(r.enemyDefeated).toBe(false);
    expect(r.playerHpAfter.toNumber()).toBe(0);
    expect(r.playerDefeated).toBe(true);
  });

  it("clamps enemy HP at 0 (never negative)", () => {
    const r = punch(player(100), combatant("e", 5, 4, 2));
    expect(r.enemyHpAfter.toNumber()).toBe(0);
    expect(r.enemyDefeated).toBe(true);
  });

  it("never deals below the minimum damage floor of 1 at very high defence", () => {
    const r = punch(combatant("player", 100, 1, 10), combatant("e", 100, 4, 100000));
    expect(r.damageToEnemy.toNumber()).toBe(1); // max(1, …)
  });
});

describe("resolve determinism & purity (FR-008, SC-007)", () => {
  it("same state + seed yields an identical Outcome with rng unchanged (undrawn this slice)", () => {
    const a = punch(player(100), combatant("e", 100, 4, 2));
    const b = punch(player(100), combatant("e", 100, 4, 2));
    expect(a.enemyHpAfter.toNumber()).toBe(b.enemyHpAfter.toNumber());
    expect(a.playerHpAfter.toNumber()).toBe(b.playerHpAfter.toNumber());
    expect(a.rng).toEqual(rng); // counter not advanced — punch draws nothing
  });

  it("does not mutate its input combatants", () => {
    const e = combatant("e", 100, 4, 2);
    punch(player(100), e);
    expect(e.hp.toNumber()).toBe(100);
  });
});
