import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";
import { ZERO } from "../../lib/decimal";

export interface InventoryProps {
  inventory: Record<string, Decimal>;
  oreTypes: OreType[];
}

export function Inventory({ inventory, oreTypes }: InventoryProps) {
  const stash = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).gt(0));
  const undiscovered = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).lte(0));

  return (
    <section className="inv-screen" aria-label="Inventory">
      <h2 className="inv-screen__title">Stash</h2>

      {stash.length === 0 ? (
        <p className="inv-empty-hint">Nothing mined yet — head to the Mine.</p>
      ) : (
        <div className="inv-grid">
          {stash.map((ore) => (
            <div key={ore.id} className={`inv-card inv-card--${ore.id}`}>
              <span className={`inv-card__dot vein-channel__dot vein-channel__dot--${ore.id}`} aria-hidden="true" />
              <span className="inv-card__name">{ore.displayName}</span>
              <span className="inv-card__bal">{formatInt(inventory[ore.id])}</span>
            </div>
          ))}
        </div>
      )}

      {undiscovered.length > 0 && (
        <details className="inv-undiscovered">
          <summary className="inv-undiscovered__toggle">
            {undiscovered.length} ore{undiscovered.length !== 1 ? "s" : ""} not yet found
          </summary>
          <div className="inv-undiscovered__grid">
            {undiscovered.map((ore) => (
              <div key={ore.id} className="inv-undiscovered__row">
                <span className={`vein-channel__dot vein-channel__dot--${ore.id}`} aria-hidden="true" />
                <span>{ore.displayName}</span>
                <span>0</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
