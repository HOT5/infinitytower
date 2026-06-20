import { describe, expect, it } from "vitest";
import { d } from "../../src/lib/decimal";
import { tuning } from "../../src/content/tuning";
import { damage } from "../../src/engine/stats";
import { nextRng } from "../../src/engine/rng";
import type {
  Combatant,
  CombatMechanic,
  EffectHandler,
  EffectRegistry,
  GameContent,
  RngState,
} from "../../src/engine/model";
import { dealDamage, resolve } from "../../src/engine/resolver";

// US2 (spec 009): prove the seam is real. A new damage channel and a new mechanic compose into
// the SAME resolver — `src/engine/resolver.ts` is unchanged by anything in this file (diff = 0).
const content: GameContent = { tuning, archetypes: [], tower: { floors: [] } };
const rng: RngState = { seed: "seam", counter: 0 };

describe("US2: additive damage channel (FR-010, SC-004)", () => {
  it("dealDamage sums every attacker channel against the like-keyed defence", () => {
    const attacker: Combatant = {
      id: "a",
      hp: d(100),
      attack: { physical: d(20), fire: d(30) },
      defence: {},
    };
    const defender: Combatant = {
      id: "b",
      hp: d(100),
      attack: {},
      defence: { physical: d(2), fire: d(5) },
    };
    const expected = damage(d(20), d(2), content).add(damage(d(30), d(5), content));
    expect(dealDamage(attacker, defender, content).toNumber()).toBe(expected.toNumber());
  });

  it("a fire channel adds to enemy damage with ZERO resolver edits", () => {
    const base = resolve(
      "punch",
      {
        player: { id: "player", hp: d(100), attack: { physical: d(20) }, defence: { physical: d(10) } },
        enemy: { id: "e", hp: d(1000), attack: { physical: d(4) }, defence: { physical: d(2) } },
      },
      content,
      rng,
    );
    const withFire = resolve(
      "punch",
      {
        player: {
          id: "player",
          hp: d(100),
          attack: { physical: d(20), fire: d(30) },
          defence: { physical: d(10) },
        },
        enemy: {
          id: "e",
          hp: d(1000),
          attack: { physical: d(4) },
          defence: { physical: d(2), fire: d(5) },
        },
      },
      content,
      rng,
    );
    expect(withFire.damageToEnemy.gt(base.damageToEnemy)).toBe(true);
    // A combatant with only the physical channel resolves identically to User Story 1.
    expect(base.damageToEnemy.toNumber()).toBe(damage(d(20), d(2), content).toNumber());
  });
});

describe("US2: a mechanic is data + one handler, never a resolver edit (FR-011, SC-003)", () => {
  const fight = (mechanics: CombatMechanic[], registry: EffectRegistry, r: RngState = rng) =>
    resolve(
      "punch",
      {
        player: { id: "player", hp: d(100), attack: { physical: d(20) }, defence: { physical: d(10) } },
        enemy: { id: "e", hp: d(1000), attack: { physical: d(4) }, defence: { physical: d(2) } },
      },
      content,
      r,
      mechanics,
      registry,
    );

  it("a declared mechanic + handler composes into the pipeline and changes the Outcome", () => {
    const weaken: EffectHandler = () => (ctx) => ({
      ...ctx,
      enemy: { ...ctx.enemy, hp: ctx.enemy.hp.sub(5).max(0) },
      damageToEnemy: ctx.damageToEnemy.add(5),
    });
    const registry: EffectRegistry = { weaken };
    const mechanic: CombatMechanic = { id: "m1", kind: "weaken" };

    const withMechanic = fight([mechanic], registry);
    const without = fight([], {});
    expect(withMechanic.damageToEnemy.sub(without.damageToEnemy).toNumber()).toBe(5);
  });

  it("with no mechanic data present, outcomes are byte-identical to User Story 1 (US2-4)", () => {
    const a = fight([], {});
    const b = resolve(
      "punch",
      {
        player: { id: "player", hp: d(100), attack: { physical: d(20) }, defence: { physical: d(10) } },
        enemy: { id: "e", hp: d(1000), attack: { physical: d(4) }, defence: { physical: d(2) } },
      },
      content,
      rng,
    );
    expect(a.damageToEnemy.toNumber()).toBe(b.damageToEnemy.toNumber());
    expect(a.damageToPlayer.toNumber()).toBe(b.damageToPlayer.toNumber());
  });

  it("a variance mechanic draws only from the threaded seeded rng (deterministic, FR-008)", () => {
    const crit: EffectHandler = () => (ctx) => {
      const { value, rng: next } = nextRng(ctx.rng);
      const bonus = value > 0.5 ? d(50) : d(0);
      return {
        ...ctx,
        rng: next,
        enemy: { ...ctx.enemy, hp: ctx.enemy.hp.sub(bonus).max(0) },
        damageToEnemy: ctx.damageToEnemy.add(bonus),
      };
    };
    const registry: EffectRegistry = { crit };
    const mechanic: CombatMechanic = { id: "c1", kind: "crit" };

    const first = fight([mechanic], registry);
    const second = fight([mechanic], registry);
    expect(first.damageToEnemy.toNumber()).toBe(second.damageToEnemy.toNumber()); // deterministic
    expect(first.rng.counter).toBe(rng.counter + 1); // drew exactly once from the threaded rng
  });
});
