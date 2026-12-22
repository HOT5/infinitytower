/**
 * applyWear (028, contracts/tool-economy.md §3) — pure player-swing wear.
 *
 * Decrements the EQUIPPED tool's durability by its `wearPerBlock`, clamped at
 * 0 (durability ≤ 0 stays minable — the resolver's worn-band penalty is soft,
 * FR-006). An absent map key reads as FULL (`?? durabilityMax`, data-model §2).
 *
 * Called ONLY from the store's player-swing reducer AFTER `resolve`, and ONLY
 * when the result reports `blockBroken` (059: wear follows mined-out blocks,
 * not strikes) — auto-miners never route through it (FR-006: robots ignore
 * durability).
 * Backpack-full swings are already blocked BEFORE resolve (023 headroom
 * guard), so a blocked swing never wears.
 *
 * Already-at-0 → SAME state reference (no-op re-render skip; same reject-path
 * convention as the economy reducers). Pure: no clock, no RNG, no I/O.
 */
import { Decimal, ZERO } from "../../lib/decimal";
import type { MiningState } from "../model";
import type { MiningContent } from "../../content/mining";

export function applyWear(state: MiningState, content: MiningContent): MiningState {
  const tier = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  if (!tier) return state;
  const current = state.mine.pickaxeDurability?.[tier.id] ?? tier.durabilityMax;
  if (current.lte(ZERO)) return state; // floor reached → no-op, same ref
  const next = Decimal.max(ZERO, current.sub(tier.wearPerBlock));
  return {
    ...state,
    mine: {
      ...state.mine,
      pickaxeDurability: { ...state.mine.pickaxeDurability, [tier.id]: next },
    },
  };
}