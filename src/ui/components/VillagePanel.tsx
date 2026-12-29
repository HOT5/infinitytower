import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { held } from "../../state/steam-selectors";
import { ZERO } from "../../lib/decimal";
import { coalResearchViews, villageView, type VillageJob } from "../../engine/power";
import { formatInt, formatPair } from "../../lib/format";

const JOBS: { job: VillageJob; label: string; field: "stokers" | "miners" | "researchers" }[] = [
  { job: "stoker", label: "Stoker", field: "stokers" },
  { job: "miner", label: "Miner", field: "miners" },
  { job: "researcher", label: "Researcher", field: "researchers" },
];

export function VillagePanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const village = villageView(state, content);
  const goalView = coalResearchViews(state, content).find((view) => view.item.effect.kind === "eraGoal");
  const stock = held(state.mine, content.village.housePriceOreId);
  const atCap = village.nextHousePrice === null;
  const affordable = village.nextHousePrice !== null && !stock.lt(village.nextHousePrice);
  const science = state.mine.power?.science ?? ZERO;
  const preview = content.eraEndPreview;
  return (
    <section className="machine-card village-panel" aria-label="Village">
      <h3 className="machine-card__head">Village</h3>
      <div className="machine-card__kpis">
        <span className="machine-card__kpi"><span className="eyebrow">Population</span><b>{village.population} / {village.beds}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Houses</span><b>{village.houses} / {village.maxHouses}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Lit</span><b>{village.litHouses}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Idle</span><b>{village.idle}</b></span>
      </div>
      {JOBS.map(({ job, label, field }) => (
        <div key={job} className="village-panel__job">
          <span className="eyebrow">{label}</span>
          <b className="machine-card__num">{village[field]}</b>
          <button type="button" className="village-panel__step" aria-label={`Remove a ${label.toLowerCase()}`} onClick={() => store.dispatch({ type: "assign", job, delta: -1 })}>−</button>
          <button type="button" className="village-panel__step" aria-label={`Assign a ${label.toLowerCase()}`} onClick={() => store.dispatch({ type: "assign", job, delta: 1 })}>+</button>
        </div>
      ))}
      {atCap ? (
        <span className="village-panel__cap">All {village.maxHouses} houses built.</span>
      ) : (
        <button type="button" className="machine-card__buy" disabled={!affordable} aria-label={`Buy a house for ${formatInt(village.nextHousePrice!)} Coal`} onClick={() => store.dispatch({ type: "buyHouse" })}>
          Buy House — {formatInt(village.nextHousePrice!)} Coal
        </button>
      )}
      <p className="village-panel__credit">Village art: Ishtar Pixels (CC0) · mauriku (CC-BY 3.0) · Spring Spring (CC0) · marceles/LandOfPixels (CC-BY 4.0)</p>
      {goalView && (
        <div className="village-panel__goal">
          <div className="machine-card__row">
            <span className="eyebrow">Era goal</span>
            <strong className="village-status__goal-name">{goalView.item.displayName}</strong>
            {goalView.status === "researched" ? (
              <span className="village-status__achieved" role="status">Era goal achieved</span>
            ) : (
              <>
                <span className="village-status__cost">{formatInt(goalView.item.scienceCost)} science</span>
                <b className="machine-card__num">{formatPair(science, goalView.item.scienceCost)}</b>
              </>
            )}
          </div>
          {goalView.status === "researched" ? (
            <div className="village-status__preview">
              <span className="village-status__era-name">{preview.eraName}</span>
              {preview.previewLines.map((line, i) => <span key={i} className="village-status__preview-line">{line}</span>)}
            </div>
          ) : (
            <span className="village-status__teaser">{preview.teaserLine}</span>
          )}
        </div>
      )}
    </section>
  );
}
