/**
 * Player intents as pure reducers (Constitution IV): each returns a NEW state and never
 * mutates its input. Combat is deterministic — no randomness, no clock reads.
 */
import { activeEnemy, resolvePunch } from "./combat";
import { allocatePoint, applyXp, autoAllocate, clampPools } from "./leveling";
import { advanceAfterDefeat, ascend, selectZone } from "./progression";
import {
  allocateToken,
  effectiveAttributes,
  playerDerivedStats,
  removeToken,
  settleSkills,
} from "./skills";
import type { AttributeKey, GameContent, GameState } from "./model";

/**
 * Apply one Punch exchange (contracts/formulas.md §6). Settles passive skill XP first (FR-010),
 * then the player damages the current enemy using EFFECTIVE attributes (base + skill bonuses,
 * FR-002/003); on defeat it awards XP (level-aware) + Spirit Stones and advances to the next
 * enemy (clearing/respawning the zone when it was the last). If the enemy survives it
 * counterattacks once; if that defeats the player they heal to full and respawn at the first
 * enemy of the current zone (FR-005/006/007/008a). Returns a new state.
 *
 * `nowMs` resolves passive skill leveling and defaults to the last tick so skill-free callers
 * (tests) stay deterministic without a clock.
 */
export function applyPunch(state: GameState, content: GameContent, nowMs = state.lastTick): GameState {
  const settled = settleSkills(state, content, nowMs);
  const enemy = activeEnemy(settled, content);
  if (!enemy) return settled; // no enemy to punch → settled (identity when no time passed)

  // Effective attributes fold skill bonuses through the derived-stat pipeline (Constitution XI),
  // so attack AND defence reflect skills via the single resolver path — no separate attack term.
  const effectivePlayer = { ...settled.player, attributes: effectiveAttributes(settled, content) };
  const result = resolvePunch(effectivePlayer, enemy, settled.enemyHp, content);
  const stats = { ...settled.stats, totalPunches: settled.stats.totalPunches + 1 };

  if (result.enemyDefeated) {
    const leveled = applyXp(settled.player, enemy.xpReward, content);
    const rewarded: GameState = {
      ...settled,
      player: leveled,
      spiritStones: settled.spiritStones.add(enemy.stonesReward),
      stats: {
        ...stats,
        totalSpiritStonesEarned: settled.stats.totalSpiritStonesEarned.add(enemy.stonesReward),
        totalEnemiesDefeated: settled.stats.totalEnemiesDefeated + 1,
      },
    };
    // Advance to the next enemy (or clear + respawn the zone); sets the new enemyHp.
    return advanceAfterDefeat(rewarded, content);
  }

  if (result.playerDefeated) {
    // No progression loss: heal to full (effective maxima) and respawn at the first enemy.
    const derived = playerDerivedStats(settled, content);
    const respawned: GameState = {
      ...settled,
      player: { ...settled.player, currentHp: derived.maxHp, currentMp: derived.maxMp },
      position: { ...settled.position, enemyIndex: 0 },
      activeRun: { ...settled.activeRun, enemyIndex: 0 },
      stats,
    };
    const firstEnemy = activeEnemy(respawned, content);
    return { ...respawned, enemyHp: firstEnemy ? firstEnemy.maxHp : respawned.enemyHp };
  }

  // Enemy survived; player took the counterattack.
  return {
    ...settled,
    player: { ...settled.player, currentHp: result.playerHpAfter },
    enemyHp: result.enemyHpAfter,
    stats,
  };
}

/** Spend one unspent point on an attribute; re-clamp pools to the new maxima (FR-009a). */
export function applyAllocate(
  state: GameState,
  content: GameContent,
  attr: AttributeKey,
): GameState {
  const allocated = allocatePoint(state.player, attr);
  if (allocated === state.player) return state; // no points → identity
  const derived = playerDerivedStats({ ...state, player: allocated }, content);
  return { ...state, player: clampPools(allocated, derived.maxHp, derived.maxMp) };
}

/** Even-split all unspent points across STR/AGI/INT; re-clamp pools (FR-009a). */
export function applyAutoAllocate(state: GameState, content: GameContent): GameState {
  const allocated = autoAllocate(state.player);
  if (allocated === state.player) return state; // no points → identity
  const derived = playerDerivedStats({ ...state, player: allocated }, content);
  return { ...state, player: clampPools(allocated, derived.maxHp, derived.maxMp) };
}

/** Move to any unlocked zone at its first enemy (FR-024b). Identity if locked/invalid. */
export function applySelectZone(
  state: GameState,
  content: GameContent,
  floorIndex: number,
  zoneIndex: number,
): GameState {
  return selectZone(state, content, floorIndex, zoneIndex);
}

/** Ascend to Zone 1 of the next floor if unlocked (FR-024). Identity otherwise. */
export function applyAscend(state: GameState, content: GameContent): GameState {
  return ascend(state, content);
}

/** Bank passive skill XP up to `nowMs` (FR-010). Identity when nothing changed. */
export function applyTick(state: GameState, content: GameContent, nowMs: number): GameState {
  return settleSkills(state, content, nowMs);
}

/**
 * Allocate one Spirit-Stone-bought token to a skill (FR-005/007/008). Identity if the skill is
 * unknown, locked, or unaffordable.
 */
export function applyAllocateToken(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  return allocateToken(state, content, skillId, nowMs);
}

/** Remove one token from a skill, refunding LIFO (FR-013/014). Identity if none allocated. */
export function applyRemoveToken(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  return removeToken(state, content, skillId, nowMs);
}
