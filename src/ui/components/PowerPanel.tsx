import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import { isGeneratorStarved } from "../../engine/power";
import { formatInt } from "../../lib/format";

/**
 * 062 — the coal/power status surface (T010; FR-006/FR-007, T002 gate
 * decision 1): a full-width strip in the Mine action zone, directly above
 * the Mine button — coal stock, generator count, and the STARVED state
 * rendered as a visible, non-silent condition that communicates the fix
 * ("tap Mine to get coal"). The rate cells (T013) and the buy control
 * (T017) extend this strip. Read-only presentation: the UI computes no
 * gameplay — every number comes from the power.ts derived helpers +
 * format.ts. No combat vocabulary (standing smoke regex gate).
 */
export function PowerPanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const gen = content.generators[0]; // THE generator (scalar slice — contract §1)
  if (!gen) return null; // invalid content — validator-gated; nothing to render

  const fuelName =
    content.oreTypes.find((o) => o.id === gen.fuelOreId)?.displayName ?? gen.fuelOreId;
  const stock = state.mine.inventory[gen.fuelOreId] ?? ZERO;
  const count = state.mine.power?.generatorCount ?? content.tuning.starterGenerators;
  const starved = isGeneratorStarved(state, content);

  return (
    <section
      className={`power-strip${starved ? " power-strip--starved" : ""}`}
      aria-label="Power status"
    >
      <span className="eyebrow">Generators ×{count}</span>
      <span className="power-strip__stat">
        <span className="eyebrow">{fuelName}</span>
        <b className="power-strip__num">{formatInt(stock)}</b>
      </span>
      {starved && (
        <span className="power-strip__starved" role="status">
          Starved — tap Mine to get {fuelName}.
        </span>
      )}
    </section>
  );
}