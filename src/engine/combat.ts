/**
 * Combat math (pure, Constitution IV). Implements contracts/formulas.md §4–6.
 *
 * Enemy effective stats and rewards derive from (archetype × floor × zone × level) — the
 * data-driven scaling that lets new content be authored without engine changes
 * (Constitution II). No randomness; combat is a deterministic function of state + content.
 */
import { Decimal, d } from "../lib/decimal";
import { deriveStats, damage } from "./stats";
import type {
  ActiveEnemy,
  EnemyArchetype,
  GameContent,
  GameState,
  PlayerState,
} from "./model";

/** Multiplicative depth factor: (1 + factor × step). `step` is 0-based (F, or Z−1). */
function growth(base: number, factor: number, step: number): Decimal {
  return d(base).mul(d(1).add(d(factor).mul(step)));
}

/** Look up an archetype by id (falls back to neutral 1/1/1 if missing — reconciled elsewhere). */
function findArchetype(content: GameContent, id: string): EnemyArchetype | undefined {
  return content.archetypes.find((a) => a.id === id);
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
export function activeEnemy(state: GameState, content: GameContent): ActiveEnemy | undefined {
  const { floorIndex, zoneIndex, enemyIndex } = state.position;
  const floor = content.tower.floors[floorIndex];
  const zone = floor?.zones[zoneIndex];
  const enemy = zone?.enemies[enemyIndex];
  if (!enemy) return undefined;

  const archetype = findArchetype(content, enemy.archetype);
  const stats = enemyEffectiveStats(archetype, floorIndex, zoneIndex, enemy.level, content);
  return {
    id: enemy.id,
    name: enemy.name,
    maxHp: stats.maxHp,
    attack: stats.attack,
    defence: stats.defence,
    xpReward: enemyXp(floorIndex, zoneIndex, enemy.level, content),
    stonesReward: stonesDrop(floorIndex, zoneIndex, enemy.level, content),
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
 */
export function resolvePunch(
  player: PlayerState,
  enemy: ActiveEnemy,
  enemyHp: Decimal,
  content: GameContent,
): PunchResult {
  const derived = deriveStats(player.attributes, content);
  const damageToEnemy = damage(derived.attack, enemy.defence, content);
  const enemyHpAfter = enemyHp.sub(damageToEnemy).max(0);
  const enemyDefeated = enemyHpAfter.lte(0);

  if (enemyDefeated) {
    return {
      enemyHpAfter,
      damageToEnemy,
      enemyDefeated: true,
      damageToPlayer: d(0),
      playerHpAfter: player.currentHp,
      playerDefeated: false,
    };
  }

  const damageToPlayer = damage(enemy.attack, derived.defence, content);
  const playerHpAfter = player.currentHp.sub(damageToPlayer).max(0);
  return {
    enemyHpAfter,
    damageToEnemy,
    enemyDefeated: false,
    damageToPlayer,
    playerHpAfter,
    playerDefeated: playerHpAfter.lte(0),
  };
}

/** Convenience guard used by reducers/UI. */
export function isDefeated(hp: Decimal): boolean {
  return hp.lte(0);
}
