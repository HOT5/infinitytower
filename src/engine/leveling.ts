/**
 * Leveling & attribute allocation (pure, Constitution IV). Implements contracts/formulas.md §2.
 *
 * XP buys levels via xpRequired(L); each level grants pointsPerLevel allocatable points.
 * Allocation raises a primary attribute, which deterministically changes derived stats
 * (computed elsewhere from attributes — never stored).
 */
import { Decimal, ZERO, d } from "../lib/decimal";
import { xpRequired } from "./stats";
import type { AttributeKey, GameContent, PlayerState } from "./model";

/**
 * Add `gained` XP and cross as many level thresholds as it allows (a single award MAY
 * cross multiple levels), banking the remainder toward the next level and awarding
 * `pointsPerLevel` per level gained (FR-009/009a). Returns a new player.
 */
export function applyXp(player: PlayerState, gained: Decimal, content: GameContent): PlayerState {
  if (gained.lte(ZERO)) return player;

  let level = player.level;
  let xp = player.xp.add(gained);
  let unspentPoints = player.unspentPoints;
  const pointsPerLevel = content.tuning.pointsPerLevel;

  // Guard against pathological loops; levels gained per award are tiny in practice.
  let guard = 0;
  let need = xpRequired(level, content);
  while (xp.gte(need)) {
    xp = xp.sub(need);
    level = level.add(1);
    unspentPoints = unspentPoints.add(pointsPerLevel);
    need = xpRequired(level, content);
    if (++guard > 100_000) break;
  }

  return { ...player, level, xp, unspentPoints };
}

/** Spend one unspent point on an attribute (no-op if none available). Returns a new player. */
export function allocatePoint(player: PlayerState, attr: AttributeKey): PlayerState {
  if (player.unspentPoints.lte(ZERO)) return player;
  return {
    ...player,
    unspentPoints: player.unspentPoints.sub(1),
    attributes: {
      ...player.attributes,
      [attr]: player.attributes[attr].add(1),
    },
  };
}

/**
 * Even-split all unspent points across STR/AGI/INT. The integer remainder (points mod 3)
 * favors STR, then AGI (deterministic). Returns a new player with `unspentPoints = 0`.
 */
export function autoAllocate(player: PlayerState): PlayerState {
  const points = player.unspentPoints;
  if (points.lte(ZERO)) return player;

  const per = points.div(3).floor();
  const remainder = points.sub(per.mul(3)); // 0, 1, or 2
  const toStr = per.add(remainder.gte(1) ? 1 : 0);
  const toAgi = per.add(remainder.gte(2) ? 1 : 0);
  const toInt = per;

  return {
    ...player,
    unspentPoints: ZERO,
    attributes: {
      str: player.attributes.str.add(toStr),
      agi: player.attributes.agi.add(toAgi),
      int: player.attributes.int.add(toInt),
    },
  };
}

/** Clamp current HP/MP into their valid ranges given (possibly new) maxima. */
export function clampPools(
  player: PlayerState,
  maxHp: Decimal,
  maxMp: Decimal,
): PlayerState {
  const currentHp = Decimal.min(Decimal.max(player.currentHp, d(0)), maxHp);
  const currentMp = Decimal.min(Decimal.max(player.currentMp, d(0)), maxMp);
  return { ...player, currentHp, currentMp };
}
