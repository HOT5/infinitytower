/**
 * Deterministic simulation (Constitution IV). Time is an input; no clock reads here.
 */
import type { GameContent, GameState } from "./economy";
import { essencePerSecond } from "./economy";

/**
 * Advance the simulation by `dtSeconds`. Pure & deterministic. `dt <= 0` (or NaN)
 * produces no income (guards clock skew). Accrues essence and totalEssenceEarned.
 */
export function tick(state: GameState, dtSeconds: number, content: GameContent): GameState {
  if (!(dtSeconds > 0)) return state;
  const gained = essencePerSecond(state, content).mul(dtSeconds);
  if (gained.lte(0)) return state;
  return {
    ...state,
    essence: state.essence.add(gained),
    stats: {
      ...state.stats,
      totalEssenceEarned: state.stats.totalEssenceEarned.add(gained),
    },
  };
}

/**
 * Loop convenience: compute dt from `nowMs` and `state.lastTick` (clamped to >= 0),
 * call `tick`, and set `lastTick = nowMs`. Still pure (now is an argument).
 */
export function advanceTo(state: GameState, nowMs: number, content: GameContent): GameState {
  const dtMs = nowMs - state.lastTick;
  const dtSeconds = dtMs > 0 ? dtMs / 1000 : 0;
  const advanced = tick(state, dtSeconds, content);
  return { ...advanced, lastTick: nowMs };
}
