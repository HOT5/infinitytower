/**
 * Player intents as pure reducers (Constitution IV): each returns a NEW state and never
 * mutates its input. Combat is deterministic — no randomness, no clock reads.
 */
import { activeEnemy, resolvePunch } from "./combat";
import { allocatePoint, applyXp, autoAllocate, clampPools } from "./leveling";
import { advanceAfterDefeat, ascend, selectZone } from "./progression";
import { buySkill, totalAttack } from "./skills";
import { deriveStats } from "./stats";
import type { AttributeKey, GameContent, GameState } from "./model";

/**
 * Apply one Punch exchange (contracts/formulas.md §6). The player damages the current
 * enemy; on defeat it awards XP (level-aware) + Spirit Stones and advances to the next
 * enemy (clearing/respawning the zone when it was the last). If the enemy survives it
 * counterattacks once; if that defeats the player they heal to full and respawn at the
 * first enemy of the current zone (FR-005/006/007/008a). Returns a new state.
 *
 * Damage uses the player's TOTAL attack — base attack plus owned combat-skill bonuses
 * (FR-002); `nowMs` resolves passive skill refinement and defaults to the last tick so
 * skill-free callers (tests) stay deterministic without a clock.
 */
export function applyPunch(state: GameState, content: GameContent, nowMs = state.lastTick): GameState {
  const enemy = activeEnemy(state, content);
  if (!enemy) return state; // no enemy to punch → identity

  const result = resolvePunch(
    state.player,
    enemy,
    state.enemyHp,
    content,
    totalAttack(state, content, nowMs),
  );
  const stats = { ...state.stats, totalPunches: state.stats.totalPunches + 1 };

  if (result.enemyDefeated) {
    const leveled = applyXp(state.player, enemy.xpReward, content);
    const rewarded: GameState = {
      ...state,
      player: leveled,
      spiritStones: state.spiritStones.add(enemy.stonesReward),
      stats: {
        ...stats,
        totalSpiritStonesEarned: state.stats.totalSpiritStonesEarned.add(enemy.stonesReward),
        totalEnemiesDefeated: state.stats.totalEnemiesDefeated + 1,
      },
    };
    // Advance to the next enemy (or clear + respawn the zone); sets the new enemyHp.
    return advanceAfterDefeat(rewarded, content);
  }

  if (result.playerDefeated) {
    // No progression loss: heal to full and respawn at the first enemy of the zone.
    const derived = deriveStats(state.player.attributes, content);
    const respawned: GameState = {
      ...state,
      player: { ...state.player, currentHp: derived.maxHp, currentMp: derived.maxMp },
      position: { ...state.position, enemyIndex: 0 },
      activeRun: { ...state.activeRun, enemyIndex: 0 },
      stats,
    };
    const firstEnemy = activeEnemy(respawned, content);
    return { ...respawned, enemyHp: firstEnemy ? firstEnemy.maxHp : respawned.enemyHp };
  }

  // Enemy survived; player took the counterattack.
  return {
    ...state,
    player: { ...state.player, currentHp: result.playerHpAfter },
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
  const derived = deriveStats(allocated.attributes, content);
  return { ...state, player: clampPools(allocated, derived.maxHp, derived.maxMp) };
}

/** Even-split all unspent points across STR/AGI/INT; re-clamp pools (FR-009a). */
export function applyAutoAllocate(state: GameState, content: GameContent): GameState {
  const allocated = autoAllocate(state.player);
  if (allocated === state.player) return state; // no points → identity
  const derived = deriveStats(allocated.attributes, content);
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

/** Unlock a combat skill with Spirit Stones (FR-008). Identity if invalid/owned/unaffordable. */
export function applyBuySkill(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  return buySkill(state, content, skillId, nowMs);
}
