/**
 * 028 UI enablement predicates — mirrors of the pure economy reducers
 * (contracts/tool-economy.md §1–§2). Presentation only: the reducers stay
 * the source of truth on dispatch. Pure-function module so the component
 * files stay react-refresh clean.
 */
import { ZERO } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import type { OreCost } from "../../content/mining";

/** True when live stock covers every entry of a recipe/repair cost. */
export function coversCost(
  entries: OreCost[],
  inventory: Record<string, Decimal>,
): boolean {
  return entries.every((e) => (inventory[e.oreId] ?? ZERO).gte(e.qty));
}