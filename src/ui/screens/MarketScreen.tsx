/** MarketScreen — dedicated market view (014-ui-nav-redesign US5).
 *  031: Ores/Bars tab strip. The Ores branch renders MarketPanel with the
 *  exact same props as before (MarketPanel.tsx is never edited — FR-003);
 *  the Bars branch reuses the mkt-row / mkt-sellall idioms with flat prices.
 */
import { useState, useSyncExternalStore } from "react";
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import { formatInt } from "../../lib/format";
import { store } from "../../state/store";
import { IngotIcon } from "../components/IngotIcon";
import { MarketPanel } from "../components/MarketPanel";

// ponytail: stable no-op — App.tsx background ticker owns settlement (FR-016);
// passing a live arrow here would re-trigger MarketPanel's useEffect every render.
const noopSettle = (_nowMs: number) => {};

export function MarketScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  // Transient tab state (contracts/market-bars-ui.md §1) — never dispatched,
  // never persisted.
  const [tab, setTab] = useState<"ores" | "bars">("ores");

  // 062 (T002 gate decision 5 / contracts/fuel-bound-sell.md §6): the market
  // offers the SELLABLE rows only — the fuel-bound channel is HIDDEN at the
  // screen level (MarketPanel.tsx stays byte-identical), and the payout
  // preview excludes fuel-bound channels; `canSell` follows from the
  // filtered total. The muted note explains the absence while the era
  // currency is held.
  const fuelOre = content.oreTypes.find((o) => o.fuelBound);
  const fuelHeld = fuelOre ? (state.mine.inventory[fuelOre.id] ?? ZERO).gt(0) : false;
  const sellableOreTypes = content.oreTypes.filter((o) => !o.fuelBound);

  let payoutTotal = ZERO;
  for (const ore of sellableOreTypes) {
    const bal = state.mine.inventory[ore.id] ?? ZERO;
    const price = state.market.prices[ore.id] ?? ZERO;
    payoutTotal = payoutTotal.add(bal.mul(price));
  }

  // Bars rows: content-driven (one per defined bar type — never hardcoded);
  // flat prices, so no market settlement is involved (FR-007).
  const heldBars = state.mine.bars ?? {};
  const barRows = content.bars.map((bar) => {
    const held = heldBars[bar.id] ?? ZERO;
    return { bar, held, est: held.mul(bar.sellPrice) };
  });
  let barsTotal = ZERO;
  for (const row of barRows) barsTotal = barsTotal.add(row.est);

  return (
    <div className="mkt-market">
      <div className="mkt-tabs" role="group" aria-label="Market view">
        {(["ores", "bars"] as const).map((t) => (
          <button
            key={t}
            type="button"
            className={`mkt-tab${tab === t ? " mkt-tab--active" : ""}`}
            aria-pressed={tab === t}
            onClick={() => setTab(t)}
          >
            {t === "ores" ? "Ores" : "Bars"}
          </button>
        ))}
      </div>

      {tab === "ores" ? (
        <MarketPanel
          oreTypes={sellableOreTypes}
          market={state.market}
          tickIntervalMs={content.marketTuning.tickIntervalMs}
          inventory={state.mine.inventory}
          payoutTotal={payoutTotal}
          canSell={payoutTotal.gt(0)}
          onSellAll={() => store.dispatch({ type: "sellAll" })}
          onSellOre={(oreId) => store.dispatch({ type: "sellOre", oreId })}
          onSettle={noopSettle}
        />
      ) : (
        <section className="mkt-screen mkt-screen--bars" aria-label="Market bars">
          <div className="mkt-rows panel-face mkt-rows--bars">
            {/* Column strip mirrors the rows via the shared --mkt-cols
                override; 4 cells (no trend column — flat prices). */}
            <div className="mkt-head" aria-hidden="true">
              <span>Bar</span>
              <span>Price</span>
              <span>Value</span>
              <span />
            </div>
            <div className="mkt-scroll">
              {barRows.map(({ bar, held, est }) => {
                const hasStock = held.gt(0);
                return (
                  <div key={bar.id} className="mkt-row">
                    <div className="mkt-row__who">
                      <IngotIcon barId={bar.id} size={40} />
                      <div>
                        <span className="mkt-row__name">{bar.displayName}</span>
                        <span className="mkt-row__held">{hasStock ? `${formatInt(held)} held` : "none held"}</span>
                      </div>
                    </div>
                    <span className="mkt-row__price">{formatInt(bar.sellPrice)} cr</span>
                    <span className="mkt-row__est">{hasStock ? `${formatInt(est)} cr` : "—"}</span>
                    <button
                      type="button"
                      className={`mkt-row__sell${hasStock ? "" : " mkt-row__sell--no"}`}
                      onClick={() => store.dispatch({ type: "sellBar", barId: bar.id })}
                      disabled={!hasStock}
                      aria-label={`Sell all ${bar.displayName}`}
                    >
                      {hasStock ? `Sell · +${formatInt(est)} cr` : "Sell"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <button
            type="button"
            className="mkt-sellall"
            onClick={() => store.dispatch({ type: "sellBars" })}
            disabled={barsTotal.lte(0)}
            aria-label="Sell all bars"
          >
            {barsTotal.gt(0) ? `Sell everything · +${formatInt(barsTotal)} cr` : "Sell everything"}
          </button>
        </section>
      )}
      {/* 062 gate decision 5: the fuel-bound note — a bottom footnote of the
          market grid (hidden when no fuel is held, so the layout is
          byte-identical to today otherwise). */}
      {tab === "ores" && fuelOre && fuelHeld && (
        <p className="ops-hint mkt-fuel-note">
          {fuelOre.displayName} is generator fuel — never sold.
        </p>
      )}
    </div>
  );
}