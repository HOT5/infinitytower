import { useEffect, useRef, useState } from "react";
import { formatInt } from "../../lib/format";
import { ZERO as ZERO_DECIMAL } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";
import type { MarketState } from "../../engine/model";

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
      <div className="mkt-header">
        <p className="mine-market__countdown" aria-label="Next market update">
          Next update in{" "}
          <span className="mine-market__countdown-time">{formatCountdown(remainingMs)}</span>
        </p>
        <button
          type="button"
          className={`mkt-sell-btn sketch-btn${canSell ? " sketch-btn--primary" : ""}`}
          onClick={onSellAll}
          disabled={!canSell}
          aria-label="Sell all ore"
        >
          {canSell ? `Sell All · +${formatInt(payoutTotal)} cr` : "Sell All"}
        </button>
      </div>

      <div className="mkt-grid">
        {oreTypes.map((ore) => {
          const bal = inventory[ore.id];
          const hasStock = bal?.gt(0) ?? false;
          const gain = hasStock ? bal.mul(market.prices[ore.id] ?? ZERO_DECIMAL) : ZERO_DECIMAL;
          return (
            <div key={ore.id} className={`mkt-card${hasStock ? " mkt-card--has-stock" : ""}`}>
              <span className="mkt-card__name">
                <span className={`vein-channel__dot vein-channel__dot--${ore.id}`} aria-hidden="true" />
                {ore.displayName}
              </span>
              <span className="mkt-card__price market-channel__price">
                {formatInt(market.prices[ore.id])} cr
              </span>
              {hasStock && (
                <span className="mkt-card__stock">{formatInt(bal)} in stash</span>
              )}
              <button
                type="button"
                className={`mkt-card__sell sketch-btn${hasStock ? " sketch-btn--primary" : ""}`}
                onClick={() => onSellOre(ore.id)}
                disabled={!hasStock}
                aria-label={`Sell all ${ore.displayName}`}
              >
                {hasStock ? `Sell · +${formatInt(gain)} cr` : "Sell"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
