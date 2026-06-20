/**
 * Progression & navigation (pure, Constitution IV). Implements contracts/formulas.md §7.
 *
 * Unlocking is sequential: a zone unlocks when its previous zone is cleared; a floor
 * unlocks when all lower floors are cleared. The cleared-zone set is the persisted unlock
 * frontier; unlock state is DERIVED from it (never stored), keeping it consistent as
 * content changes.
 */
import { activeEnemy } from "./combat";
import { withGeneratedRun } from "./encounters";
import type { GameContent, GameState } from "./model";

/** True if the zone id is in the cleared set. */
export function zoneCleared(state: GameState, zoneId: string): boolean {
  return state.clearedZones.includes(zoneId);
}

/** True if every zone on floor F is cleared (false if the floor doesn't exist). */
export function floorCleared(state: GameState, floorIndex: number, content: GameContent): boolean {
  const floor = content.tower.floors[floorIndex];
  if (!floor || floor.zones.length === 0) return false;
  return floor.zones.every((z) => zoneCleared(state, z.id));
}

/** Floor 0 is always unlocked; floor F unlocks once all floors below it are cleared. */
export function floorUnlocked(state: GameState, floorIndex: number, content: GameContent): boolean {
  if (floorIndex <= 0) return true;
  for (let f = 0; f < floorIndex; f++) {
    if (!floorCleared(state, f, content)) return false;
  }
  return true;
}

/** A zone unlocks when its floor is unlocked AND it's the first zone or its predecessor is cleared. */
export function zoneUnlocked(
  state: GameState,
  floorIndex: number,
  zoneIndex: number,
  content: GameContent,
): boolean {
  const floor = content.tower.floors[floorIndex];
  const zone = floor?.zones[zoneIndex];
  if (!zone) return false;
  if (!floorUnlocked(state, floorIndex, content)) return false;
  if (zoneIndex === 0) return true;
  const prev = floor.zones[zoneIndex - 1];
  return zoneCleared(state, prev.id);
}

/** Add a zone id to the cleared set (deduped). Returns a new array. */
function withCleared(clearedZones: string[], zoneId: string): string[] {
  return clearedZones.includes(zoneId) ? clearedZones : [...clearedZones, zoneId];
}

/**
 * Advance after defeating the current enemy (FR-022/023). If more enemies remain in the
 * zone, move to the next one. If it was the last enemy, mark the zone cleared and RESPAWN
 * the zone (enemyIndex → 0) so the player can keep grinding (FR-025); the next zone/floor
 * becomes selectable but advancing there is player-confirmed (selectZone/ascend).
 * Resets `enemyHp` to the new current enemy's max. Returns a new state.
 */
export function advanceAfterDefeat(state: GameState, content: GameContent): GameState {
  const { floorIndex, zoneIndex, enemyIndex } = state.position;
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  if (!zone) return state;

  const total = state.activeRun.roster.length;
  const isLast = enemyIndex >= total - 1;

  if (isLast) {
    const clearedZones = withCleared(state.clearedZones, zone.id);
    return withGeneratedRun({ ...state, clearedZones }, content, floorIndex, zoneIndex);
  }

  const nextEnemyIndex = enemyIndex + 1;

  const next: GameState = {
    ...state,
    position: { floorIndex, zoneIndex, enemyIndex: nextEnemyIndex },
    activeRun: { ...state.activeRun, enemyIndex: nextEnemyIndex },
  };
  const enemy = activeEnemy(next, content);
  return { ...next, enemyHp: enemy ? enemy.maxHp : next.enemyHp };
}

/**
 * Move to any UNLOCKED zone at its first enemy (FR-024b). Returns the SAME state if the
 * target is locked or out of range. Player HP/MP are preserved; `enemyHp` resets to the
 * target enemy's max.
 */
export function selectZone(
  state: GameState,
  content: GameContent,
  floorIndex: number,
  zoneIndex: number,
): GameState {
  if (!zoneUnlocked(state, floorIndex, zoneIndex, content)) return state;
  return withGeneratedRun(state, content, floorIndex, zoneIndex);
}

/** Ascend to Zone 1 of the next floor if it is unlocked; otherwise the SAME state (FR-024). */
export function ascend(state: GameState, content: GameContent): GameState {
  return selectZone(state, content, state.position.floorIndex + 1, 0);
}
