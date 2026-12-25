import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import { fleetViews, minerCount } from "../../engine/power";
import type { FleetView } from "../../engine/power";
import { formatInt } from "../../lib/format";

function oreName(id: string) {
  return content.oreTypes.find((o) => o.id === id)?.displayName ?? id;
}

const STOP_COPY: Record<NonNullable<FleetView["stopReason"]>, string> = {
  starved: "generators starved — no power made",
  unstaffed: "no miner assigned",
  diverted: "power diverted to labs",
  "power-short": "power short — another fleet took the supply first",
};

export function ProductionOverview() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const views = fleetViews(state, content);
  return (
    <section className="machine-card ore-overview" aria-label="Ore channels">
      <h3 className="machine-card__head">Ore channels · {minerCount(state)} miners</h3>
      {views.map((view) => {
        const fleet = content.drills.find((f) => f.digsOreId === view.oreId);
        const stock = state.mine.inventory[view.oreId] ?? ZERO;
        return (
          <div key={view.oreId} className="ore-row">
            <span className="ore-row__name">{oreName(view.oreId)}</span>
            <span className="machine-card__kpi"><span className="eyebrow">Stock</span><b>{formatInt(stock)}</b></span>
            <span className="machine-card__kpi"><span className="eyebrow">Rate/s</span><b>{formatInt(view.digPerSec)}</b></span>
            <span className="ore-row__fleet">×{view.owned} · {view.running} running</span>
            {view.stopped > 0 && view.stopReason && (
              <span className={`machine-card__status machine-card__status--${view.stopReason}`} role="status">
                {view.stopped} stopped — {STOP_COPY[view.stopReason]}
              </span>
            )}
            {fleet && (
              <button
                type="button"
                className="machine-card__buy ore-row__buy"
                disabled={stock.lt(view.nextPrice)}
                onClick={() => store.dispatch({ type: "buyDrill", oreId: view.oreId })}
                aria-label={`Buy ${oreName(view.oreId)} drill for ${formatInt(view.nextPrice)} ${oreName(fleet.priceOreId)}`}
              >
                Buy {oreName(view.oreId)} — {formatInt(view.nextPrice)} {oreName(fleet.priceOreId)}
              </button>
            )}
          </div>
        );
      })}
    </section>
  );
}