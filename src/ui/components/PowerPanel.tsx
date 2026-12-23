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
  powerMadePerSec,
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
  if (!gen || !drill) return null; // invalid content — validator-gated; nothing to render

  const oreName = (id: string) => content.oreTypes.find((o) => o.id === id)?.displayName ?? id;
  const fuelName = oreName(gen.fuelOreId);
  const stock = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  const count = state.mine.power?.generatorCount ?? content.tuning.starterGenerators;
  const starved = isGeneratorStarved(state, content);
  const burn = generatorBurnPerSec(state, content);
  const made = powerMadePerSec(state, content);
  const used = powerUsedPerSec(state, content);
  const price = generatorPrice(content, count);
  const canAfford = !stock.lt(price);
  const owned = state.mine.power?.drillCount ?? content.tuning.starterDrills;
  const running = drillsRunning(state, content);
  const stopped = drillsStopped(state, content);
  const reason = drillStopReason(state, content);
  const dug = drillDigPerSec(state, content);
  const drillCost = drillPrice(content, owned);
  const canAffordDrill = !stock.lt(drillCost);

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
              reason === "starved" ? "starved" : "supply"
            }`}
            role="status"
          >
            {reason === "starved"
              ? `${stopped} stopped — generators starved — no power made.`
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
    </section>
  );
}