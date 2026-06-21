/**
 * Periodic market settlement (pure; Constitution III + IV + X).
 *
 * Re-rolls per-channel sell prices on a 30-minute real-time grid. Settlement
 * is O(C) in `content.oreTypes.length`, **independent of elapsed wall-clock
 * time** (research §R3) — a player returning after weeks of offline gets a
 * single 3-iteration loop, not 1500 per-tick rolls. The "reseed trick" works
 * because each tick's prices are purely a function of `tickCount` (the
 * ephemeral PRNG is reseeded from `(rngSeed, tickCount, channelId, salt)`
 * and forgets all intermediate state), so the price at tick T+N does not
 * depend on prices at ticks T+1…T+N-1.
 *
 * Three call sites (contracts/market.md §4):
 *   1. `loadGame` (storage.ts) — once on every game load (FR-014.a).
 *   2. `sellAll` dispatch (store.ts) — before economy.sellAll (FR-014.b, R8).
 *   3. `MarketPanel` rAF cross-zero (MarketPanel.tsx) — via a store action
 *      (FR-014.c).
 *
 * Anti-patterns (contracts/market.md §6 — forbidden):
 *   - Looping the elapsed ticks (O(t) instead of O(C); fails SC-011).
 *   - Reading `Date.now()` inside `settleMarket` (violates purity; the
 *     caller passes `nowMs`).
 *   - Setting `lastTickMs = nowMs` instead of `+ ticks × tickInterval`
 *     (violates the tick-grid invariant; cadence drifts over many loads).
 *   - Advancing `state.rng.counter` from settlement (couples market RNG to
 *     extraction RNG; a player returning from offline would have their
 *     next swing's yield shifted by however many ticks elapsed).
 */
import type { Decimal } from "../lib/decimal";
import { createRng, rollDecimal } from "./rng";
import type { MiningState } from "./model";
import type { MiningContent } from "../content/mining";

/**
 * Advance the market past every tick boundary that elapsed between
 * `state.market.lastTickMs` and `nowMs`. Returns the input `state` reference
 * unchanged when `ticks === 0` (so the store's reference-equality check
 * skips the no-op re-render; contracts/market.md §2.6) and when
 * `nowMs < state.market.lastTickMs` (clock regression — FR-016).
 *
 * Behavior is fully specified by contracts/market.md §1–3; this implementation
 * is the binding reference.
 */
export function settleMarket(
  state: MiningState,
  content: MiningContent,
  nowMs: number,
): MiningState {
  const tickInterval = content.marketTuning.tickIntervalMs;
  const elapsed = Math.max(0, nowMs - state.market.lastTickMs);
  const ticks = Math.floor(elapsed / tickInterval);
  if (ticks === 0) return state; // FR-016 / §2.5–2.6 — clock regression OR zero ticks → same reference

  const finalTickCount = state.market.tickCount + ticks;
  const nextPrices: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    // Reseed protocol (§2.2 — BINDING string format; changing it changes
    // every player's price history on the next settlement):
    //   ${rngSeed}|market|${finalTickCount}|${oreId}|${seedSalt}
    const seedStr = `${state.rng.seed}|market|${finalTickCount}|${ore.id}|${content.marketTuning.seedSalt}`;
    const ephRng = createRng(seedStr);
    const draw = rollDecimal(ephRng, ore.sellPriceMin, ore.sellPriceMax);
    nextPrices[ore.id] = draw.value;
  }
  return {
    ...state,
    market: {
      prices: nextPrices,
      tickCount: finalTickCount,
      // §2.4 — tick-grid preservation: NOT `nowMs` (would drift the grid).
      lastTickMs: state.market.lastTickMs + ticks * tickInterval,
    },
  };
}
