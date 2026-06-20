/**
 * The single pure combat resolver (Constitution Principle XI / spec 009 FR-001). One entry
 * point — `resolve` — folds an ordered list of pure effect stages over an immutable
 * `CombatContext`. Punch's pipeline is `[strike, counter]`, reproducing today's two-step
 * exchange byte-identically. New mechanics compose as data + one handler; new damage channels
 * are additive keys. No `Date.now()`, no `Math.random()` — any future variance draws only from
 * the seeded `rng` threaded through state (Constitution IV / FR-008).
 */
import { Decimal, d } from "../lib/decimal";
import { damage } from "./stats";
import type {
  CombatAction,
  Combatant,
  CombatContext,
  CombatMechanic,
  EffectRegistry,
  EffectStage,
  GameContent,
  Outcome,
  RngState,
} from "./model";

/**
 * Sum per-channel damage of `attacker` vs `defender` (a missing defender channel ⇒ 0 defence).
 * With the single "physical" channel this equals `stats.damage(attack, defence)` exactly, so
 * the punch path is byte-identical; a `fire` channel later is an additive key the same loop
 * interprets with zero resolver edits (FR-010/SC-004).
 *
 * ponytail: plain per-channel sum with the `max(1,…)` floor inside `stats.damage` (per channel).
 * Immaterial at one channel; a multi-channel spec fixes the exact aggregate/floor semantics.
 */
export function dealDamage(attacker: Combatant, defender: Combatant, content: GameContent): Decimal {
  let total = d(0);
  for (const [channel, atk] of Object.entries(attacker.attack)) {
    total = total.add(damage(atk, defender.defence[channel] ?? d(0), content));
  }
  return total;
}

/** Player → enemy. Apply damage, clamp enemy HP ≥ 0, accumulate `damageToEnemy`. */
const strike: EffectStage = (ctx, content) => {
  const dmg = dealDamage(ctx.player, ctx.enemy, content);
  return {
    ...ctx,
    enemy: { ...ctx.enemy, hp: ctx.enemy.hp.sub(dmg).max(0) },
    damageToEnemy: ctx.damageToEnemy.add(dmg),
  };
};

/**
 * Enemy → player. Guard: if the enemy is already defeated, return the context unchanged (no
 * counter) — today's early-return, expressed as stage state rather than a resolver special-case.
 * Otherwise apply damage and clamp player HP ≥ 0.
 */
const counter: EffectStage = (ctx, content) => {
  if (ctx.enemy.hp.lte(0)) return ctx;
  const dmg = dealDamage(ctx.enemy, ctx.player, content);
  return {
    ...ctx,
    player: { ...ctx.player, hp: ctx.player.hp.sub(dmg).max(0) },
    damageToPlayer: ctx.damageToPlayer.add(dmg),
  };
};

/** Per-action ordered core stages. A new action adds a key; the resolver is never forked. */
const actionStages: Record<CombatAction, EffectStage[]> = {
  punch: [strike, counter],
};

/**
 * Resolve declared mechanics into stages via the registry (kind → handler). Empty in shipped
 * content this slice ⇒ no extra stages ⇒ outcomes equal User Story 1 (Acceptance US2-4).
 *
 * ponytail: mechanic stages run before the core stages; exact phase/priority ordering is
 * deferred until a real mechanic needs a specific slot.
 */
function mechanicStages(mechanics: CombatMechanic[], registry: EffectRegistry): EffectStage[] {
  return mechanics.map((m) => {
    const handler = registry[m.kind];
    if (!handler) throw new Error(`No combat effect handler for mechanic kind "${m.kind}"`);
    return handler(m);
  });
}

/**
 * The ONE pure resolver entry point (FR-001). Builds the immutable context, selects the
 * action's ordered stage pipeline, folds it, and projects the final context to an `Outcome`.
 * `mechanics`/`registry` default to empty (today's shipped content), so punch ⇒ `[strike, counter]`
 * and the seeded `rng` is threaded through unchanged.
 */
export function resolve(
  action: CombatAction,
  combat: { player: Combatant; enemy: Combatant },
  content: GameContent,
  rng: RngState,
  mechanics: CombatMechanic[] = [],
  registry: EffectRegistry = {},
): Outcome {
  const ctx0: CombatContext = {
    action,
    player: combat.player,
    enemy: combat.enemy,
    rng,
    damageToEnemy: d(0),
    damageToPlayer: d(0),
  };
  const stages: EffectStage[] = [...mechanicStages(mechanics, registry), ...actionStages[action]];
  const ctx = stages.reduce((acc, stage) => stage(acc, content), ctx0);
  return {
    enemyHpAfter: ctx.enemy.hp,
    damageToEnemy: ctx.damageToEnemy,
    enemyDefeated: ctx.enemy.hp.lte(0),
    damageToPlayer: ctx.damageToPlayer,
    playerHpAfter: ctx.player.hp,
    playerDefeated: ctx.player.hp.lte(0),
    rng: ctx.rng,
  };
}
