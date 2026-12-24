import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import {
  drillDigPerSec,
  drillPrice,
  drillStopReason,
  drillsRunning,
  drillsStopped,
  generatorBurnPerSec,
  generatorPrice,
  isGeneratorStarved,
  labPrice,
  labSciencePerSec,
  labStopReason,
  labsRunning,
  labsStopped,
  minerCount,
  powerMadePerSec,
  powerUnusedPerSec,
  powerUsedPerSec,
  researcherCount,
  staffedGenerators,
} from "../../engine/power";
import { formatInt } from "../../lib/format";

function oreName(id: string) {
  return content.oreTypes.find((o) => o.id === id)?.displayName ?? id;
}

export function StarvedBanner() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const gen = content.generators[0];
  if (!gen || !isGeneratorStarved(state, content)) return null;
  return (
    <p className="starved-banner" role="status">
      Starved — tap Mine to get {oreName(gen.fuelOreId)}.
    </p>
  );
}

export function GeneratorCard() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const gen = content.generators[0];
  if (!gen) return null;
  const stock = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  const count = state.mine.power?.generatorCount ?? content.tuning.starterGenerators;
  const starved = isGeneratorStarved(state, content);
  const price = generatorPrice(content, count);
  return (
    <section className="machine-card" aria-label="Generators">
      <h3 className="machine-card__head">Generators ×{count} · {staffedGenerators(state, content)} staffed</h3>
      <div className="machine-card__kpis">
        <span className="machine-card__kpi"><span className="eyebrow">{oreName(gen.fuelOreId)}</span><b>{formatInt(stock)}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Burn/s</span><b>{formatInt(generatorBurnPerSec(state, content))}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Made/s</span><b>{formatInt(powerMadePerSec(state, content))}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Used/s</span><b>{formatInt(powerUsedPerSec(state, content))}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Unused/s</span><b>{formatInt(powerUnusedPerSec(state, content))}</b></span>
      </div>
      {starved && <span className="machine-card__status machine-card__status--starved" role="status">Starved — tap Mine to get {oreName(gen.fuelOreId)}.</span>}
      <button type="button" className="machine-card__buy" disabled={stock.lt(price)} onClick={() => store.dispatch({ type: "buyGenerator" })} aria-label={`Buy a generator for ${formatInt(price)} ${oreName(gen.priceOreId)}`}>
        Buy Generator — {formatInt(price)} {oreName(gen.priceOreId)}
      </button>
    </section>
  );
}

export function DrillCard() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const drill = content.drills[0];
  if (!drill) return null;
  const stock = state.mine.inventory[drill.priceOreId] ?? ZERO;
  const owned = state.mine.power?.drillCount ?? content.tuning.starterDrills;
  const running = drillsRunning(state, content);
  const stopped = drillsStopped(state, content);
  const reason = drillStopReason(state, content);
  const cost = drillPrice(content, owned);
  return (
    <section className="machine-card" aria-label="Drills">
      <h3 className="machine-card__head">{owned > 0 ? `Drills ×${owned} · ${running} running · ${minerCount(state)} staffed` : `Drills ×${owned} · ${minerCount(state)} staffed`}</h3>
      <div className="machine-card__kpis">
        <span className="machine-card__kpi"><span className="eyebrow">Dug/s</span><b>{formatInt(drillDigPerSec(state, content))}</b></span>
      </div>
      {stopped > 0 && (
        <span className={`machine-card__status machine-card__status--${reason === "starved" ? "starved" : reason === "unstaffed" ? "unstaffed" : reason === "diverted" ? "diverted" : "supply"}`} role="status">
          {reason === "starved" ? `${stopped} stopped — generators starved — no power made.` : reason === "unstaffed" ? `${stopped} stopped — no miner assigned.` : reason === "diverted" ? `${stopped} stopped — power diverted to labs.` : `${stopped} stopped — power supply exhausted.`}
        </span>
      )}
      <button type="button" className="machine-card__buy" disabled={stock.lt(cost)} onClick={() => store.dispatch({ type: "buyDrill" })} aria-label={`Buy a drill for ${formatInt(cost)} ${oreName(drill.priceOreId)}`}>
        Buy Drill — {formatInt(cost)} {oreName(drill.priceOreId)}
      </button>
    </section>
  );
}

export function LabCard() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const lab = content.labs[0];
  if (!lab) return null;
  const stock = state.mine.inventory[lab.priceOreId] ?? ZERO;
  const owned = state.mine.power?.labCount ?? content.tuning.starterLabs;
  const running = labsRunning(state, content);
  const stopped = labsStopped(state, content);
  const reason = labStopReason(state, content);
  const cost = labPrice(content, owned);
  return (
    <section className="machine-card" aria-label="Labs">
      <h3 className="machine-card__head">{owned > 0 ? `Labs ×${owned} · ${running} running · ${researcherCount(state)} staffed` : `Labs ×${owned} · ${researcherCount(state)} staffed`}</h3>
      <div className="machine-card__kpis">
        <span className="machine-card__kpi"><span className="eyebrow">Science/s</span><b>{formatInt(labSciencePerSec(state, content))}</b></span>
        <span className="machine-card__kpi"><span className="eyebrow">Science</span><b>{formatInt(state.mine.power?.science ?? ZERO)}</b></span>
      </div>
      {stopped > 0 && (
        <span className={`machine-card__status machine-card__status--${reason === "starved" ? "starved" : reason === "unstaffed" ? "unstaffed" : reason === "no-allocation" ? "noalloc" : "short"}`} role="status">
          {reason === "starved" ? `${stopped} stopped — generators starved — no power made.` : reason === "unstaffed" ? `${stopped} stopped — no researcher assigned.` : reason === "no-allocation" ? `${stopped} stopped — no power allocated to labs.` : `${stopped} stopped — allocation short of draw.`}
        </span>
      )}
      <button type="button" className="machine-card__buy" disabled={stock.lt(cost)} onClick={() => store.dispatch({ type: "buyLab" })} aria-label={`Buy a lab for ${formatInt(cost)} ${oreName(lab.priceOreId)}`}>
        Buy Lab — {formatInt(cost)} {oreName(lab.priceOreId)}
      </button>
    </section>
  );
}

export function PowerSplitCard() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const labShare = state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent;
  return (
    <section className="machine-card power-split" aria-label="Power split">
      <h3 className="machine-card__head">Lab power share</h3>
      <div className="power-split__row">
        <input type="range" className="power-split__range" min={0} max={100} step={1} value={labShare} onChange={(e) => store.dispatch({ type: "setLabSharePercent", percent: Number(e.target.value) })} aria-label="Lab power share" />
        <b className="machine-card__num">{labShare}%</b>
      </div>
    </section>
  );
}
