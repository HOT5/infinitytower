import { useEffect, useRef, useState } from "react";
import { formatInt } from "../../lib/format";
import { ZERO as ZERO_DECIMAL } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import { DENSITY_LABELS, HARDNESS_LABELS, type OreType } from "../../content/mining";
import type { MarketState } from "../../engine/model";
import { OreIcon } from "./OreIcon";
import { oreRarity, rarClass } from "./rarity";

/* eslint-disable react-refresh/only-export-components */
export function formatCountdown(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const mm = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const ss = String(totalSec % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export interface MarketPanelProps {
  oreTypes: OreType[];
  market: MarketState;
  tickIntervalMs: number;
  inventory: Record<string, Decimal>;
  payoutTotal: Decimal;
  canSell: boolean;
  onSellAll: () => void;
  onSellOre: (oreId: string) => void;
  onSettle: (nowMs: number) => void;
}

export function MarketPanel({
  oreTypes,
  market,
  tickIntervalMs,
  inventory,
  payoutTotal,
  canSell,
  onSellAll,
  onSellOre,
  onSettle,
}: MarketPanelProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const settleFiredForTickRef = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const now = Date.now();
      setNowMs(now);
      const remaining = market.lastTickMs + tickIntervalMs - now;
      if (remaining <= 0 && settleFiredForTickRef.current !== market.lastTickMs) {
        settleFiredForTickRef.current = market.lastTickMs;
        onSettle(now);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [market.lastTickMs, tickIntervalMs, onSettle]);

  const remainingMs = market.lastTickMs + tickIntervalMs - nowMs;

  return (
    <section className="mkt-screen" aria-label="Market">
      {/* Header */}
      <div className="mkt-header panel-face">
        <span className="mkt-header__label">Market</span>
        <p className="mine-market__countdown" aria-label="Next market update">
          Next update in{" "}
          <span className="mine-market__countdown-time">{formatCountdown(remainingMs)}</span>
        </p>
        <span className="mkt-head-value">
          Haul value <b>{formatInt(payoutTotal)} cr</b>
        </span>
      </div>

      {/* Per-ore rows */}
      <div className="mkt-rows panel-face">
        {/* Column headers for the row grid below — a decorative alignment aid;
            rows carry their full text + tooltips for AT. The trend column is a
            placeholder (always an em-dash, aria-hidden) and the sell column is
            self-explanatory, so those cells stay unlabeled. */}
        <div className="mkt-head" aria-hidden="true">
          <span>Ore</span>
          <span>Price</span>
          <span />
          <span>Value</span>
          <span />
        </div>
        <div className="mkt-scroll">
          {oreTypes.map((ore) => {
            const bal = inventory[ore.id] ?? ZERO_DECIMAL;
            const hasStock = bal.gt(0);
            const price = market.prices[ore.id] ?? ZERO_DECIMAL;
            const est = hasStock ? bal.mul(price) : ZERO_DECIMAL;

            return (
              <div
                key={ore.id}
                className={`mkt-row ${rarClass(oreRarity(ore))}`}
                tabIndex={0}
              >
                {/* Who */}
                <div className="mkt-row__who">
                  <OreIcon oreId={ore.id} size={40} />
                  <div>
                    <span className="mkt-row__name">{ore.displayName}</span>
                    <span className="mkt-row__held">{hasStock ? `${formatInt(bal)} held` : "none held"}</span>
                  </div>
                </div>
                {/* Price */}
                <span className="mkt-row__price">{formatInt(price)} cr</span>
                {/* Trend placeholder */}
                <span className="mkt-row__trend mkt-row__trend--up" aria-hidden="true">—</span>
                {/* Est value */}
                <span className="mkt-row__est">{hasStock ? `${formatInt(est)} cr` : "—"}</span>
                {/* Sell button */}
                <button
                  type="button"
                  className={`mkt-row__sell${hasStock ? "" : " mkt-row__sell--no"}`}
                  onClick={() => onSellOre(ore.id)}
                  disabled={!hasStock}
                  aria-label={`Sell all ${ore.displayName}`}
                >
                  {hasStock ? `Sell · +${formatInt(est)} cr` : "Sell"}
                </button>
                <span className="tip tip--below" role="tooltip">
                  <span className="tip__title">{ore.displayName}</span>
                  <span className="tip__row"><span>Hardness</span><b>{HARDNESS_LABELS[ore.hardnessTier] ?? ore.hardnessTier}</b></span>
                  <span className="tip__row"><span>Density</span><b>{DENSITY_LABELS[ore.densityTier] ?? ore.densityTier}</b></span>
                  <span className="tip__row"><span>Price</span><b>{formatInt(price)} cr</b></span>
                  <span className="tip__row"><span>Held</span><b>{formatInt(bal)}</b></span>
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Sell everything bar */}
      <button
        type="button"
        className="mkt-sellall"
        onClick={onSellAll}
        disabled={!canSell}
        aria-label="Sell all ore"
      >
        {canSell ? `Sell everything · +${formatInt(payoutTotal)} cr` : "Sell everything"}
      </button>
    </section>
  );
}
