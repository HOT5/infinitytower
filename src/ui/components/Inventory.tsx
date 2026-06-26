import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";
import { ZERO } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { getOreBg } from "./oreColors";

export interface InventoryProps {
  inventory: Record<string, Decimal>;
  oreTypes: OreType[];
  prices?: Record<string, Decimal>;
}

export function Inventory({ inventory, oreTypes, prices }: InventoryProps) {
  const stash = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).gt(0));
  const undiscovered = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).lte(0));

  return (
    <section className="inv-screen" aria-label="Inventory">
      <h2 className="inv-screen__title">Stash</h2>

      {stash.length === 0 ? (
        <p className="inv-empty-hint">Nothing mined yet — head to the Mine.</p>
      ) : (
        <div className="inv-grid">
          {stash.map((ore) => {
            const bal = inventory[ore.id];
            const price = prices?.[ore.id];
            const estVal = price ? bal.mul(price) : null;
            return (
              <div key={ore.id} className="inv-card">
                <div className="inv-card__top">
                  <span className="inv-card__name">{ore.displayName}</span>
                  <span
                    className="inv-card__ore-icon"
                    style={{ background: getOreBg(ore.id) }}
                    aria-hidden="true"
                  >
                    <OreIcon oreId={ore.id} size={22} />
                  </span>
                </div>
                <span className="inv-card__bal">{formatInt(bal)}</span>
                {estVal && (
                  <span className="inv-card__val">≈ {formatInt(estVal)} cr at market</span>
                )}
              </div>
            );
          })}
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
                <span style={{ fontFamily: "var(--excali)", fontSize: 28, color: "var(--mut)" }}>?</span>
                <span style={{ fontSize: 12, color: "var(--mut)" }}>Undiscovered ore</span>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  );
}
