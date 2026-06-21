/**
 * Economy reducers (Constitution III + IV — pure, Decimal-only, RNG-free).
 *
 * The two state transitions that turn ore into upgrades:
 *
 *   sellAll(state, content)     ore × sellPrice → credits, ore → 0
 *   buyUpgrade(state, content)  credits ↓ cost,  equippedPickaxeId → nextTier
 *
 * Both reject invalid inputs by returning state unchanged — no throws, no
 * partial application. The UI may still call them on a no-op state; the
 * "did anything happen?" check happens at the store/UI boundary via
 * reference equality (`next === state`).
 *
 * No `Math.random()`, no `Date.now()`, no I/O. Same `(state, content)` →
 * identical output, every time (verified by economy.test.ts).
 */
import { ZERO } from "../lib/decimal";
import type { MiningState } from "./model";
import type { MiningContent, PickaxeTier } from "../content/mining";

/**
 * sellAll: convert every unit of ore into credits at `content.tuning.sellPrice`.
 * Empty-inventory case (FR-011 reject): returns state unchanged.
 */
export function sellAll(state: MiningState, content: MiningContent): MiningState {
  if (state.mine.inventory.ore.lte(0)) return state;
  const gain = state.mine.inventory.ore.mul(content.tuning.sellPrice);
  return {
    ...state,
    mine: {
      ...state.mine,
      inventory: { ...state.mine.inventory, ore: ZERO },
      credits: state.mine.credits.add(gain),
    },
  };
}

/**
 * buyUpgrade: swap the equipped pickaxe for the next one in the chain, spending
 * its `upgradeCost` in credits. Reject paths (all return state unchanged):
 *  - No next tier (current is top-tier) → FR-013 / US2.5
 *  - Insufficient credits → FR-012 / US2.4
 * Exact-cost purchase succeeds (Edge case: `credits.gte(cost)`).
 */
export function buyUpgrade(state: MiningState, content: MiningContent): MiningState {
  const nextTier: PickaxeTier | undefined = content.pickaxes.find(
    (t) => t.prereqTierId === state.mine.equippedPickaxeId,
  );
  if (!nextTier || !nextTier.upgradeCost) return state;
  if (state.mine.credits.lt(nextTier.upgradeCost)) return state;
  return {
    ...state,
    mine: {
      ...state.mine,
      credits: state.mine.credits.sub(nextTier.upgradeCost),
      equippedPickaxeId: nextTier.id,
    },
  };
}
