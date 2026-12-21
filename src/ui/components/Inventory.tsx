import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import { DENSITY_LABELS, HARDNESS_LABELS, type OreType } from "../../content/mining";
import { ZERO } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { oreRarity, rarClass } from "./rarity";

/** One purchasable backpack-capacity upgrade row (023). */
export interface BackpackUpgradeView {
  id: string;
  displayName: string;
  level: number;
  maxLevel: number;
  cost: Decimal;
  affordable: boolean;
}

/** One carried ore channel on a robot backpack. */
export interface RobotCarriedView {
  oreId: string;
  displayName: string;
  amount: Decimal;
}

/** One owned robot's backpack contents (024 — owner request: show "my robots' inventories"). */
export interface RobotBackpackView {
  tierId: string;
  displayName: string;
  used: Decimal;
  capacity: Decimal;
  /** False → the robot is idle (no shaft assigned); explains an empty backpack. */
  assigned: boolean;
  carried: RobotCarriedView[];
}

export interface InventoryProps {
  inventory: Record<string, Decimal>;
  oreTypes: OreType[];
  prices?: Record<string, Decimal>;
  /** Total ore carried (023). */
  used?: Decimal;
  /** Backpack capacity (023). */
  capacity?: Decimal;
  upgradeViews?: BackpackUpgradeView[];
  onBuyUpgrade?: (upgradeId: string) => void;
  /** Owned robots' backpacks (024). Omitted/empty → section hidden. */
  robotViews?: RobotBackpackView[];
  /** Held bars (031), pre-filtered to amount > 0 by the screen. Empty → hidden. */
  bars?: { id: string; displayName: string; amount: Decimal }[];
}

export function Inventory({
  inventory,
  oreTypes,
  prices,
  used,
  capacity,
  upgradeViews,
  onBuyUpgrade,
  robotViews,
  bars,
}: InventoryProps) {
  const stash = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).gt(0));
  const undiscovered = oreTypes.filter((ore) => (inventory[ore.id] ?? ZERO).lte(0));
  const hasMeter = used !== undefined && capacity !== undefined && capacity.gt(ZERO);
  const fillPct = hasMeter ? Math.min(100, (used!.toNumber() / capacity!.toNumber()) * 100) : 0;
  // Legacy saves can load over capacity (lossless v12 migration) — say "over
  // capacity" rather than the misleading "full" when that happens.
  const isOver = hasMeter && used!.gt(capacity!);
  const isFull = hasMeter && used!.gte(capacity!);

  return (
    <section className="inv-screen" aria-label="Inventory">
      <h2 className="inv-screen__title">Inventory · {stash.length} ore type{stash.length !== 1 ? "s" : ""}</h2>

      {hasMeter && (
        <section className="panel-face inv-undiscovered-strip" aria-label="Backpack capacity">
          <div className="panel-face__body">
            <div className="inv-capacity__row">
              <p className="inv-undiscovered__hint">
                Carried {formatInt(used!)} / {formatInt(capacity!)}
                {isOver && " — over capacity, sell ore to mine again"}
                {!isOver && isFull && " — backpack full, sell ore to mine again"}
              </p>
              {upgradeViews && upgradeViews.length > 0 && onBuyUpgrade && (
                <div className="inv-capacity__buys">
                  {upgradeViews.map((u) => (
                    <span key={u.id} className="inv-capacity__buy">
                      <span className="inv-capacity__name">{u.displayName}</span>
                      <span className="inv-capacity__level">
                        {u.level >= u.maxLevel ? `Lv ${u.level} · maxed` : `Lv ${u.level}/${u.maxLevel}`}
                      </span>
                      {u.level >= u.maxLevel ? (
                        <span className="shop-row__buy shop-row__buy--owned">Maxed</span>
                      ) : (
                        <button
                          type="button"
                          className={`shop-row__buy ${u.affordable ? "shop-row__buy--ok" : "shop-row__buy--no"}`}
                          onClick={() => onBuyUpgrade(u.id)}
                          disabled={!u.affordable}
                          aria-label={`Buy ${u.displayName} level ${u.level + 1} for ${formatInt(u.cost)} credits`}
                        >
                          {formatInt(u.cost)} cr
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(fillPct)} aria-label="Backpack fill">
              <span className="bar-fill" style={{ width: `${fillPct}%` }} />
            </div>
          </div>
        </section>
      )}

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
                  <OreIcon oreId={ore.id} size={56} />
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

      {/* 031: held-bars strip after the ore grid — chips reuse the robot
          backpack idiom; no OreIcon / rarity / market-value line (bars have
          no ore iconography and flat prices live in the Market). Capacity
          math stays ore-only (FR-002). */}
      {bars && bars.length > 0 && (
        <section className="inv-bars" aria-label="Bars held">
          <span className="eyebrow">Bars</span>
          <div className="inv-robot__chips">
            {bars.map((b) => (
              <span key={b.id} className="inv-robot__chip">
                <span>{b.displayName}</span>
                <b>{formatInt(b.amount)}</b>
              </span>
            ))}
          </div>
        </section>
      )}

      {robotViews && robotViews.length > 0 && (
        <section className="inv-robots" aria-label="Robot backpacks">
          <span className="eyebrow">Robot backpacks</span>
          {robotViews.map((r) => {
            const fillPct = r.capacity.gt(ZERO)
              ? Math.min(100, (r.used.toNumber() / r.capacity.toNumber()) * 100)
              : 0;
            const isFull = r.used.gte(r.capacity);
            return (
              <section key={r.tierId} className="panel-face inv-robot" aria-label={`${r.displayName} backpack`}>
                <div className="panel-face__body">
                  <div className="inv-capacity__row">
                    <p className="inv-undiscovered__hint">
                      <span className="inv-capacity__name">{r.displayName}</span>
                      {` — carried ${formatInt(r.used)} / ${formatInt(r.capacity)}`}
                      {isFull && " — full, sell to resume mining"}
                      {!r.assigned && " — idle, assign a shaft on Equipment"}
                    </p>
                  </div>
                  <div
                    className="bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(fillPct)}
                    aria-label={`${r.displayName} backpack fill`}
                  >
                    <span className="bar-fill" style={{ width: `${fillPct}%` }} />
                  </div>
                  {r.carried.length === 0 ? (
                    <p className="inv-undiscovered__hint inv-robot__empty">
                      Backpack empty — it fills as the robot mines.
                    </p>
                  ) : (
                    <div className="inv-robot__chips">
                      {r.carried.map((c) => (
                        <span key={c.oreId} className="inv-robot__chip">
                          <OreIcon oreId={c.oreId} size={28} />
                          <span>{c.displayName}</span>
                          <b>{formatInt(c.amount)}</b>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </section>
      )}

      {undiscovered.length > 0 && (
        <section className="panel-face inv-undiscovered-strip" aria-label="Undiscovered ores">
          <div className="panel-face__body">
            <p className="inv-undiscovered__hint">
              {undiscovered.length} ore type{undiscovered.length !== 1 ? "s" : ""} still undiscovered — deeper shafts and better pickaxes reveal them.
            </p>
            <div className="inv-undiscovered__tiles">
              {undiscovered.map((ore) => (
                <span key={ore.id} className="inv-card inv-card--undiscovered" role="img" aria-label="Undiscovered ore">
                  <OreIcon oreId={ore.id} size={36} />
                </span>
              ))}
            </div>
          </div>
        </section>
      )}
    </section>
  );
}