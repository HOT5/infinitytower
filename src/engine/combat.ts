/**
 * Combat math (pure, Constitution IV). Implements contracts/formulas.md §4–6.
 *
 * Legacy formula helpers remain for tests/backward compatibility. Active combat reads resolved
 * generated enemy instances from GameState so dynamic rewards never reroll on defeat/reload.
 */
import { Decimal, d } from "../lib/decimal";
import { currentGeneratedEnemy } from "./encounters";
import { resolve } from "./resolver";
import { deriveStats } from "./stats";
import type {
  ActiveEnemy,
  Combatant,
  EnemyArchetype,
  GameContent,
  GameState,
  PlayerState,
  RngState,
} from "./model";

/** Multiplicative depth factor: (1 + factor × step). `step` is 0-based (F, or Z−1). */
function growth(base: number, factor: number, step: number): Decimal {
  return d(base).mul(d(1).add(d(factor).mul(step)));
}

/**
 * Effective enemy stats at floor `F` (0-based), zone `Z` (1-based via zoneIndex+1), and
 * enemy level `Le` (FR-014). Archetype multipliers default to 1.
 */
export function enemyEffectiveStats(
  archetype: EnemyArchetype | undefined,
  floorIndex: number,
  zoneIndex: number,
  level: number,
  content: GameContent,
): { maxHp: Decimal; attack: Decimal; defence: Decimal } {
  const t = content.tuning;
  const F = floorIndex;
  const Z1 = zoneIndex; // (Z − 1), since zoneIndex is 0-based
  const Le = d(level);
  const hpMul = archetype?.hpMul ?? 1;
  const atkMul = archetype?.attackMul ?? 1;
  const defMul = archetype?.defenceMul ?? 1;

  const maxHp = d(t.enemyBaseHp)
    .mul(hpMul)
    .mul(d(1).add(d(t.enemyHpFloorFactor).mul(F)))
    .mul(d(1).add(d(t.enemyHpZoneFactor).mul(Z1)))
    .mul(Le)
    .round();
  const attack = d(t.enemyBaseAtk)
    .mul(atkMul)
    .mul(d(1).add(d(t.enemyAtkFloorFactor).mul(F)))
    .mul(d(1).add(d(t.enemyAtkZoneFactor).mul(Z1)))
    .mul(Le)
    .round();
  const defence = d(t.enemyBaseDef)
    .mul(defMul)
    .mul(d(1).add(d(t.enemyDefFloorFactor).mul(F)))
    .mul(d(1).add(d(t.enemyDefZoneFactor).mul(Z1)))
    .mul(Le)
    .round();

  return { maxHp, attack, defence };
}

/** XP awarded for defeating an enemy at (F, Z, Le): round(base × floorF × zoneF × Le) (FR-012). */
export function enemyXp(
  floorIndex: number,
  zoneIndex: number,
  level: number,
  content: GameContent,
): Decimal {
  const t = content.tuning;
  return growth(t.xpRewardBase, t.xpRewardFloorFactor, floorIndex)
    .mul(d(1).add(d(t.xpRewardZoneFactor).mul(zoneIndex)))
    .mul(level)
    .round();
}

/** Spirit Stones dropped for defeating an enemy at (F, Z, Le) (FR-012a). */
export function stonesDrop(
  floorIndex: number,
  zoneIndex: number,
  level: number,
  content: GameContent,
): Decimal {
  const t = content.tuning;
  return growth(t.stonesRewardBase, t.stonesFloorFactor, floorIndex)
    .mul(d(1).add(d(t.stonesZoneFactor).mul(zoneIndex)))
    .mul(level)
    .round();
}

/** Resolve the current enemy (identity + effective stats + rewards). Undefined if position invalid. */
export function activeEnemy(state: GameState, _content: GameContent): ActiveEnemy | undefined {
  const enemy = currentGeneratedEnemy(state);
  if (!enemy) return undefined;

  return {
    id: enemy.id,
    name: enemy.name,
    maxHp: enemy.maxHp,
    attack: enemy.attack,
    defence: enemy.defence,
    xpReward: enemy.xpReward,
    stonesReward: enemy.stonesReward,
  };
}

/** The outcome of one Punch exchange (contracts/formulas.md §6). */
export interface PunchResult {
  enemyHpAfter: Decimal; // clamped ≥ 0
  damageToEnemy: Decimal;
  enemyDefeated: boolean;
  damageToPlayer: Decimal; // 0 if the enemy was defeated (no counterattack)
  playerHpAfter: Decimal; // clamped ≥ 0
  playerDefeated: boolean;
}

/**
 * Resolve a single deterministic Punch exchange against `enemy` with `enemyHp` remaining:
 * the player hits; if the enemy survives it counterattacks exactly once; a defeated enemy
 * does not counterattack (FR-005/006/007). Pure — caller applies rewards/advancement.
 *
 * Shared by the active `punch` intent and reusable by a future idle auto-attack (FR-007).
 * `attackOverride` supplies the player's total attack (base + combat skills); when omitted the
 * base attack from attributes is used (formula tests / legacy callers).
 */
export function resolvePunch(
  player: PlayerState,
  enemy: ActiveEnemy,
  enemyHp: Decimal,
  content: GameContent,
  attackOverride?: Decimal,
): PunchResult {
  const derived = deriveStats(player.attributes, content);
  const playerAttack = attackOverride ?? derived.attack;
  const playerCombatant: Combatant = {
    id: "player",
    hp: player.currentHp,
    attack: { physical: playerAttack },
    defence: { physical: derived.defence },
  };
  const enemyCombatant: Combatant = {
    id: enemy.id,
    hp: enemyHp,
    attack: { physical: enemy.attack },
    defence: { physical: enemy.defence },
  };
  // ponytail: punch draws no rng this slice, so this adapter passes a throwaway seed and drops
  // the (unchanged) rng from the Outcome. When a variance mechanic lands, thread state.rng
  // through applyPunch → resolvePunch instead of synthesizing it here. This function is a thin
  // compatibility adapter onto the single resolver (FR-001) — not a forked resolver branch.
  const placeholderRng: RngState = { seed: "punch", counter: 0 };
  const outcome = resolve(
    "punch",
    { player: playerCombatant, enemy: enemyCombatant },
    content,
    placeholderRng,
  );
  return {
    enemyHpAfter: outcome.enemyHpAfter,
    damageToEnemy: outcome.damageToEnemy,
    enemyDefeated: outcome.enemyDefeated,
    damageToPlayer: outcome.damageToPlayer,
    playerHpAfter: outcome.playerHpAfter,
    playerDefeated: outcome.playerDefeated,
  };
}

/** Convenience guard used by reducers/UI. */
export function isDefeated(hp: Decimal): boolean {
  return hp.lte(0);
}
