import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import { DENSITY_LABELS, HARDNESS_LABELS, type OreType } from "../../content/mining";
import { ZERO } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { getOreBg } from "./oreColors";
import { oreRarity, rarClass } from "./rarity";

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
      <h2 className="inv-screen__title">Inventory · {stash.length} ore type{stash.length !== 1 ? "s" : ""}</h2>

      {stash.length === 0 && undiscovered.length === 0 ? (
        <p className="inv-empty-hint">Nothing mined yet — head to the Mine.</p>
      ) : (
        <div className="inv-grid">
          {stash.map((ore) => {
            const bal = inventory[ore.id];
            const price = prices?.[ore.id];
            const estVal = price ? bal.mul(price) : null;
            return (
              <div
                key={ore.id}
                className={`item-card inv-card ${rarClass(oreRarity(ore))}`}
                tabIndex={0}
              >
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
                <span className="tip tip--below" role="tooltip">
                  <span className="tip__title">{ore.displayName}</span>
                  <span className="tip__row"><span>Hardness</span><b>{HARDNESS_LABELS[ore.hardnessTier] ?? ore.hardnessTier}</b></span>
                  <span className="tip__row"><span>Density</span><b>{DENSITY_LABELS[ore.densityTier] ?? ore.densityTier}</b></span>
                  <span className="tip__row"><span>Held</span><b>{formatInt(bal)}</b></span>
                  {estVal && (
                    <span className="tip__row"><span>Market value</span><b>{formatInt(estVal)} cr</b></span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {undiscovered.length > 0 && (
        <section className="panel-face inv-undiscovered-strip" aria-label="Undiscovered ores">
          <div className="panel-face__body">
            <p className="inv-undiscovered__hint">
              {undiscovered.length} ore type{undiscovered.length !== 1 ? "s" : ""} still undiscovered — deeper shafts and better pickaxes reveal them.
            </p>
            <div className="inv-undiscovered__tiles">
              {undiscovered.map((ore) => (
                <span key={ore.id} className="inv-card inv-card--undiscovered" aria-label="Undiscovered ore">
                  <OreIcon oreId={ore.id} size={22} />
                </span>
              ))}
            </div>
          </div>
        </section>
      )}
    </section>
  );
}