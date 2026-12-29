import { fmt } from "./format";
import type { OreMarketRow } from "./types";

export interface MarketPanelProps {
  ores: OreMarketRow[];
  /** Seconds until next price tick. */
  secondsUntilTick?: number;
  payoutTotal?: number;
  canSell?: boolean;
  onSellAll?: () => void;
  onSellOre?: (oreId: string) => void;
}

function padTime(s: number): string {
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(Math.floor(s % 60)).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function MarketPanel({
  ores,
  secondsUntilTick = 0,
  payoutTotal = 0,
  canSell = false,
  onSellAll,
  onSellOre,
}: MarketPanelProps) {
  return (
    <div className="mkt-screen" aria-label="Market">
      <div className="mkt-header">
        <h2 className="inv-screen__title">Market</h2>
        <button
          type="button"
          className={`mkt-sell-btn sketch-btn${canSell ? " sketch-btn--primary" : ""}`}
          disabled={!canSell}
          onClick={onSellAll}
          aria-label={`Sell all for ${fmt(payoutTotal)} cr`}
        >
          Sell All · {fmt(payoutTotal)} cr
        </button>
        {secondsUntilTick > 0 && (
          <span className="mine-market__countdown">
            next tick <span className="mine-market__countdown-time">{padTime(secondsUntilTick)}</span>
          </span>
        )}
      </div>
      <div className="mkt-grid">
        {ores.map((ore) => (
          <button
            key={ore.id}
            type="button"
            className={`mkt-card${ore.stock > 0 ? " mkt-card--has-stock" : ""}`}
            disabled={ore.stock === 0}
            onClick={() => onSellOre?.(ore.id)}
            aria-label={`Sell ${ore.displayName}`}
          >
            <span className="mkt-card__name">
              <span className={`vein-channel__dot vein-channel__dot--${ore.id}`} aria-hidden="true" />
              {ore.displayName}
            </span>
            <span className="mkt-card__price">{fmt(ore.price)}</span>
            {ore.stock > 0 && (
              <span className="mkt-card__stock">{fmt(ore.stock)} in stock</span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}
