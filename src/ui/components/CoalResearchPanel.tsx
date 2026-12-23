import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import { coalResearchViews } from "../../engine/power";
import { formatInt } from "../../lib/format";

export function CoalResearchPanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const gen = content.generators[0];
  const drill = content.drills[0];
  if (!gen || !drill) return null;

  const science = state.mine.power?.science ?? ZERO;
  const views = coalResearchViews(state, content);
  const nameOf = (id: string) =>
    content.coalResearch.find((r) => r.id === id)?.displayName ?? id;

  return (
    <section className="coal-research" aria-label="Coal research">
      {views.map((view) => {
        const { item, status, missingPrereqIds } = view;
        const researched = status === "researched";
        const eraGoal = item.effect.kind === "eraGoal";
        const canAfford = !science.lt(item.scienceCost);
        const rowClass = researched
          ? eraGoal
            ? "coal-research__row--era"
            : "coal-research__row--done"
          : "";
        return (
          <span key={item.id} className={`coal-research__row${rowClass ? ` ${rowClass}` : ""}`}>
            <span className="eyebrow">{item.displayName}</span>
            <span className="coal-research__desc">{item.description}</span>
            {!researched && item.effect.kind === "rateOverride" && (
              <span className="coal-research__now">
                currently{" "}
                {formatInt(
                  item.effect.target === "generatorPower" ? gen.powerPerSec : drill.digPerSec,
                )}
              </span>
            )}
            {status === "locked" && (
              <span className="coal-research__req">
                Requires {missingPrereqIds.map(nameOf).join(" + ")}
              </span>
            )}
            {researched ? (
              eraGoal ? (
                <span className="coal-research__era" role="status">
                  Coal era complete
                </span>
              ) : (
                <span className="coal-research__done">Researched</span>
              )
            ) : (
              <button
                type="button"
                className="coal-research__buy"
                disabled={status === "locked" || !canAfford}
                onClick={() => store.dispatch({ type: "buyCoalResearch", itemId: item.id })}
                aria-label={`Research ${item.displayName} for ${formatInt(item.scienceCost)} science`}
              >
                Research — {formatInt(item.scienceCost)} science
              </button>
            )}
          </span>
        );
      })}
    </section>
  );
}