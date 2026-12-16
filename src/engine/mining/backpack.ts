/**
 * Backpack helpers (023). Deposit-side clamp: every path that adds ore to the
 * inventory routes through `depositUpToCapacity`. Partial headroom → deposit
 * clamps, excess cut. Zero headroom → the swing/tick is BLOCKED upstream
 * (no vein spent, no RNG consumed); see reduceSwing/tickMiner guards.
 *
 * Pure. No Math.random, no Date.now (Constitution IV).
 */
import { ZERO, type Decimal } from "../../lib/decimal";

/** Total ore currently carried (sum across all channels). */
export function backpackUsed(inventory: Record<string, Decimal>): Decimal {
  let used = ZERO;
  for (const amount of Object.values(inventory)) used = used.add(amount);
  return used;
}

/** Free slots left, never negative. */
export function backpackHeadroom(capacity: Decimal, inventory: Record<string, Decimal>): Decimal {
  const headroom = capacity.sub(backpackUsed(inventory));
  return headroom.gt(ZERO) ? headroom : ZERO;
}

/**
 * Add `adds` to `inventory`, clamping the total deposit to remaining headroom.
 * Headroom is allocated across channels in `Object.entries(adds)` insertion
 * order (callers build `adds` in authored `oreTypes` order → deterministic).
 * Excess beyond headroom is cut. Returns a NEW record; inputs are not mutated.
 */
export function depositUpToCapacity(
  inventory: Record<string, Decimal>,
  adds: Record<string, Decimal>,
  capacity: Decimal,
): Record<string, Decimal> {
  const result: Record<string, Decimal> = { ...inventory };
  let headroom = backpackHeadroom(capacity, inventory);
  for (const [oreId, amount] of Object.entries(adds)) {
    const take = amount.lte(headroom) ? amount : headroom;
    if (take.gt(ZERO)) {
      result[oreId] = (result[oreId] ?? ZERO).add(take);
      headroom = headroom.sub(take);
      if (headroom.lte(ZERO)) break;
    }
  }
  return result;
}