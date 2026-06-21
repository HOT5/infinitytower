/**
 * Inventory — multi-channel inventory rows (design-notes.md §4.2, FR-023).
 *
 * One row per authored `OreType` — display name + current balance. The
 * Sell All button MOVED out of this component into `MarketPanel` (FR-024)
 * so the player sees the live per-channel price next to the click. This
 * component is read-only now.
 *
 * Stateless: takes the per-channel `inventory` map + the authored
 * `OreType[]` (iteration order = authored insertion order = render order).
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";

export interface InventoryProps {
  /** Per-channel inventory keyed by `OreType.id`. Every authored channel
   *  has an entry (zero balances explicit as `d(0)` — channel-key
   *  completeness invariant). */
  inventory: Record<string, Decimal>;
  oreTypes: OreType[];
}

export function Inventory({ inventory, oreTypes }: InventoryProps) {
  return (
    <section className="mine-inventory sketch-card" aria-label="Inventory">
      <h2 className="mine-inventory__title">Inventory</h2>
      <dl className="inventory-channel-list">
        {oreTypes.map((ore) => (
          <div key={ore.id} className="inventory-channel">
            <dt className="inventory-channel__name">{ore.displayName}</dt>
            <dd className={`inventory-channel__bal inventory-channel__bal--${ore.id}`}>
              {formatInt(inventory[ore.id])}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
