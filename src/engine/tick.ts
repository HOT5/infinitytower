/**
 * Deterministic simulation seam (Constitution IV). Time is an input; no clock reads here.
 *
 * Combat in this feature is ACTIVE (event-driven via the `punch` intent), so the tick
 * currently produces no passive change — it is a pure, inert seam reserved as the home
 * for a future idle **auto-attack** upgrade, which will drive the SAME deterministic
 * combat resolution as a manual punch (Q2 / FR-007). Keeping it here means auto-attack is
 * additive later with no re-architecture.
 */
import type { GameContent, GameState } from "./model";

/**
 * Advance the simulation by `dtSeconds`. Pure & deterministic. No-op today (active
 * combat); a future auto-attack would resolve queued exchanges here based on `dtSeconds`.
 */
export function tick(state: GameState, _dtSeconds: number, _content: GameContent): GameState {
  return state;
}

/**
 * Loop convenience: advance from `state.lastTick` to `nowMs` and stamp `lastTick = nowMs`.
 * Still pure (now is an argument). No income is banked while idle.
 */
export function advanceTo(state: GameState, nowMs: number, _content: GameContent): GameState {
  if (nowMs === state.lastTick) return state;
  return { ...state, lastTick: nowMs };
}
