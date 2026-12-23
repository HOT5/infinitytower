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
  powerMadePerSec,
  powerUnusedPerSec,
  powerUsedPerSec,
} from "../../engine/power";
import { formatInt } from "../../lib/format";

/**
 * 062 — the coal/power status surface (T010/T013; FR-006/FR-007, T002 gate
 * decisions 1–2): a full-width strip in the Mine action zone, directly above
 * the Mine button — generator count, coal stock + burn rate (the tap-income
 * side reads as the stock + the SwingButton float receipts), power made/s
 * (ZERO when starved — US2 scenario 2), power used/s (an honest 0 with copy
 * that says so; no consumers exist this row), and the STARVED state
 * rendered as a visible, non-silent condition that communicates the fix
 * ("tap Mine to get coal"), and the buy control (T017 — FR-005: the row's
 * only spend sink; disabled while coal < price, affordable AT equality).
 * Read-only presentation: the UI computes no gameplay — every number
 * comes from the power.ts derived helpers + format.ts; the UI never
 * recomputes the price curve. No combat vocabulary (standing smoke regex
 * gate).
 */
export function PowerPanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const gen = content.generators[0]; // THE generator (scalar slice — contract §1)
  const drill = content.drills[0];
  const lab = content.labs[0];
  if (!gen || !drill || !lab) return null; // invalid content — validator-gated; nothing to render

  const oreName = (id: string) => content.oreTypes.find((o) => o.id === id)?.displayName ?? id;
  const fuelName = oreName(gen.fuelOreId);
  const stock = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  const count = state.mine.power?.generatorCount ?? content.tuning.starterGenerators;
  const starved = isGeneratorStarved(state, content);
  const burn = generatorBurnPerSec(state, content);
  const made = powerMadePerSec(state, content);
  const used = powerUsedPerSec(state, content);
  const unused = powerUnusedPerSec(state, content);
  const price = generatorPrice(content, count);
  const canAfford = !stock.lt(price);
  const owned = state.mine.power?.drillCount ?? content.tuning.starterDrills;
  const running = drillsRunning(state, content);
  const stopped = drillsStopped(state, content);
  const reason = drillStopReason(state, content);
  const dug = drillDigPerSec(state, content);
  const drillCost = drillPrice(content, owned);
  const canAffordDrill = !stock.lt(drillCost);
  const labOwned = state.mine.power?.labCount ?? content.tuning.starterLabs;
  const labRunning = labsRunning(state, content);
  const labStopped = labsStopped(state, content);
  const labReason = labStopReason(state, content);
  const labScience = labSciencePerSec(state, content);
  const science = state.mine.power?.science ?? ZERO;
  const labCost = labPrice(content, labOwned);
  const canAffordLab = !stock.lt(labCost);
  const labShare = state.mine.power?.labSharePercent ?? content.tuning.defaultLabSharePercent;

  return (
    <section
      className={`power-strip${starved ? " power-strip--starved" : ""}`}
      aria-label="Power status"
    >
      <span className="power-strip__row">
        <span className="eyebrow">Generators ×{count}</span>
        <span className="power-strip__stat">
          <span className="eyebrow">{fuelName}</span>
          <b className="power-strip__num">{formatInt(stock)}</b>
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Burn/s</span>
          <b className="power-strip__num">{formatInt(burn)}</b>
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Made/s</span>
          <b className="power-strip__num">{formatInt(made)}</b>
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Used/s</span>
          <b className="power-strip__num">{formatInt(used)}</b>
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Unused/s</span>
          <b className="power-strip__num">{formatInt(unused)}</b>
        </span>
        {starved && (
          <span className="power-strip__starved" role="status">
            Starved — tap Mine to get {fuelName}.
          </span>
        )}
        <button
          type="button"
          className="power-strip__buy"
          disabled={!canAfford}
          onClick={() => store.dispatch({ type: "buyGenerator" })}
          aria-label={`Buy a generator for ${formatInt(price)} ${oreName(gen.priceOreId)}`}
        >
          Buy Generator — {formatInt(price)} {oreName(gen.priceOreId)}
        </button>
      </span>
      <span className="power-strip__row">
        <span className="eyebrow">
          {owned > 0 ? `Drills ×${owned} · ${running} running` : `Drills ×${owned}`}
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Dug/s</span>
          <b className="power-strip__num">{formatInt(dug)}</b>
        </span>
        {stopped > 0 && (
          <span
            className={`power-strip__stopped power-strip__stopped--${
              reason === "starved" ? "starved" : reason === "diverted" ? "diverted" : "supply"
            }`}
            role="status"
          >
            {reason === "starved"
              ? `${stopped} stopped — generators starved — no power made.`
              : reason === "diverted"
                ? `${stopped} stopped — power diverted to labs.`
                : `${stopped} stopped — power supply exhausted.`}
          </span>
        )}
        <button
          type="button"
          className="power-strip__buy"
          disabled={!canAffordDrill}
          onClick={() => store.dispatch({ type: "buyDrill" })}
          aria-label={`Buy a drill for ${formatInt(drillCost)} ${oreName(drill.priceOreId)}`}
        >
          Buy Drill — {formatInt(drillCost)} {oreName(drill.priceOreId)}
        </button>
      </span>
      <span className="power-strip__row">
        <span className="eyebrow">
          {labOwned > 0 ? `Labs ×${labOwned} · ${labRunning} running` : `Labs ×${labOwned}`}
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Science/s</span>
          <b className="power-strip__num">{formatInt(labScience)}</b>
        </span>
        <span className="power-strip__stat">
          <span className="eyebrow">Science</span>
          <b className="power-strip__num">{formatInt(science)}</b>
        </span>
        {labStopped > 0 && (
          <span
            className={`power-strip__stopped power-strip__stopped--${
              labReason === "starved" ? "starved" : labReason === "no-allocation" ? "noalloc" : "short"
            }`}
            role="status"
          >
            {labReason === "starved"
              ? `${labStopped} stopped — generators starved — no power made.`
              : labReason === "no-allocation"
                ? `${labStopped} stopped — no power allocated to labs.`
                : `${labStopped} stopped — allocation short of draw.`}
          </span>
        )}
        <button
          type="button"
          className="power-strip__buy"
          disabled={!canAffordLab}
          onClick={() => store.dispatch({ type: "buyLab" })}
          aria-label={`Buy a lab for ${formatInt(labCost)} ${oreName(lab.priceOreId)}`}
        >
          Buy Lab — {formatInt(labCost)} {oreName(lab.priceOreId)}
        </button>
      </span>
      <span className="power-strip__row">
        <span className="eyebrow">Lab power share</span>
        <input
          type="range"
          className="power-strip__range"
          min={0}
          max={100}
          step={1}
          value={labShare}
          onChange={(e) =>
            store.dispatch({ type: "setLabSharePercent", percent: Number(e.target.value) })
          }
          aria-label="Lab power share"
        />
        <b className="power-strip__num">{labShare}%</b>
      </span>
    </section>
  );
}