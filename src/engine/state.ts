/**
 * GameState construction (pure). createInitialState produces a valid, fresh state
 * at version = CURRENT_SAVE_VERSION.
 */
import { ZERO } from "../lib/decimal";
import type { GameContent, GameState } from "./economy";
import { CURRENT_SAVE_VERSION } from "./save/schema";

/** Build a fresh GameState. `nowMs` is supplied by the caller (no clock read here). */
export function createInitialState(_content: GameContent, nowMs: number): GameState {
  return {
    version: CURRENT_SAVE_VERSION,
    essence: ZERO,
    ownedGenerators: {},
    unlockedSkills: [],
    lastTick: nowMs,
    stats: {
      totalEssenceEarned: ZERO,
      totalClicks: 0,
    },
  };
}
