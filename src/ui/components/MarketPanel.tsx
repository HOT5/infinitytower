/**
 * MarketPanel — periodic-market UI (design-notes.md §4.4, FR-024 / FR-014.c).
 *
 * Three responsibilities (binding):
 *   1. Render one row per authored OreType with current price (Decimal,
 *      formatted via the shared `formatInt` helper — FR-027).
 *   2. Show a live `MM:SS` countdown to the next market tick.
 *   3. Host the Sell All CTA (moved out of `<Inventory>` per design notes
 *      §4.4 so the click sits next to the price).
 *
 * TODO(spec-013-accounting): T026 + T038 collapsed into a single ship. The slice plan splits
 * them (T026 = static placeholder, T038 = live rAF) but two-step authoring
 * would land more code total (~3 lines of static → throw away → ~25 lines
 * of rAF) than one-shot (~25 lines of rAF that works for both P1 collapsed
 * prices AND P3 widened prices). Under P1 the cross-zero re-roll produces
 * identical prices so the rAF is observably a no-op — US1 ships unchanged
 * in behaviour. Marked here so the spec-task accounting stays honest.
 *
 * Colocated `formatCountdown(ms)` helper — display-only, ~3 lines, no new
 * dependency (Principle X rung 5). Clamps negatives to "00:00" so the
 * cross-zero frame shows "00:00" for one frame before the dispatch fires.
 */
import { useEffect, useRef, useState } from "react";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { OreType } from "../../content/mining";
import type { MarketState } from "../../engine/model";

/* eslint-disable react-refresh/only-export-components */
/** Format milliseconds → "MM:SS"; clamps negative input to "00:00". */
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
  /** Σ inventory[c] × prices[c] — what Sell All would yield right now. */
  payoutTotal: Decimal;
  /** True when at least one channel has positive inventory. */
  canSell: boolean;
  onSellAll: () => void;
  /** Dispatched on cross-zero countdown (T038 wires this to the store's
   *  `settleMarket` action). Until T038 lands the callback is unused. */
  onSettle: (nowMs: number) => void;
}

export function MarketPanel({
  oreTypes,
  market,
  tickIntervalMs,
  payoutTotal,
  canSell,
  onSellAll,
  onSettle,
}: MarketPanelProps) {
  // Local frame-driven "now" so the countdown ticks each animation frame
  // (T038). State updates remount only the <span> holding the time string;
  // the rest of the panel structurally shares.
  const [nowMs, setNowMs] = useState(() => Date.now());
  const settleFiredForTickRef = useRef<number | null>(null);

  useEffect(() => {
    let raf = 0;
    const loop = () => {
      const now = Date.now();
      setNowMs(now);
      const remaining = market.lastTickMs + tickIntervalMs - now;
      // Fire `settleMarket` exactly ONCE per crossing. The ref tracks the
      // `lastTickMs` we already fired for; on a real settlement React rerenders
      // with a new `market.lastTickMs` (the effect re-runs in the next render
      // cycle), reseating the ref's value via the deps array below.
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
    <section className="mine-market sketch-card" aria-label="Market">
      <h2 className="mine-market__title">Market</h2>
      <dl className="market-channel-list">
        {oreTypes.map((ore) => (
          <div key={ore.id} className="market-channel">
            <dt className="market-channel__name">{ore.displayName}</dt>
            <dd className={`market-channel__price market-channel__price--${ore.id}`}>
              {formatInt(market.prices[ore.id])} cr
            </dd>
          </div>
        ))}
      </dl>
      <p className="mine-market__countdown" aria-label="Next market update">
        Next update in{" "}
        <span className="mine-market__countdown-time">{formatCountdown(remainingMs)}</span>
      </p>
      <button
        type="button"
        className={`mine-market__sell sketch-btn${canSell ? " sketch-btn--primary" : ""}`}
        onClick={onSellAll}
        disabled={!canSell}
        aria-label="Sell all ore"
      >
        <span className="sketch-btn__icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M12 7 V17" />
            <path d="M14.2 9.4 a2.6 2.2 0 0 0 -2.6 -1.1 c-2.2 0 -2.6 2.3 -0.4 2.8 c2.2 0.5 2.6 2.8 0.4 3.2 a2.6 2.2 0 0 1 -2.6 -1.1" />
          </svg>
        </span>
        {canSell ? `Sell All · +${formatInt(payoutTotal)} cr` : "Sell All"}
      </button>
    </section>
  );
}
