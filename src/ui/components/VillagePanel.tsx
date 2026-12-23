import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ZERO } from "../../lib/decimal";
import { coalResearchViews, villageView } from "../../engine/power";
import { formatInt, formatPair } from "../../lib/format";

export function VillagePanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const village = villageView(state, content);
  const goalView = coalResearchViews(state, content).find(
    (view) => view.item.effect.kind === "eraGoal",
  );
  if (!goalView) return null;
  const science = state.mine.power?.science ?? ZERO;
  const achieved = goalView.status === "researched";
  const preview = content.eraEndPreview;

  return (
    <section className="village-panel" aria-label="Village">
      <div className="village-panel__row">
        <span className="village-panel__skyline" aria-hidden="true">
          {village.milestones.map((milestone, milestoneIndex) =>
            Array.from({ length: milestone.houses }, (_, houseIndex) => (
              <span
                key={`${milestoneIndex}-${houseIndex}`}
                className={`village-panel__house${milestone.lit ? " village-panel__house--lit" : ""}`}
              />
            )),
          )}
        </span>
        <span className="eyebrow">Village</span>
        {village.nextThreshold !== null ? (
          <span className="village-panel__progress">
            <span className="eyebrow">Next house at</span>
            <b className="village-panel__num">{formatPair(village.totalPower, village.nextThreshold)}</b>
            <span className="village-panel__unit">power</span>
          </span>
        ) : village.milestones.length > 0 ? (
          <span className="village-panel__fully-lit">The village is fully lit.</span>
        ) : null}
      </div>
      <div className="village-panel__row">
        <span className="eyebrow">Era goal</span>
        <strong className="village-panel__goal-name">{goalView.item.displayName}</strong>
        {achieved ? (
          <span className="village-panel__achieved" role="status">
            Era goal achieved
          </span>
        ) : (
          <>
            <span className="village-panel__cost">{formatInt(goalView.item.scienceCost)} science</span>
            <b className="village-panel__num">{formatPair(science, goalView.item.scienceCost)}</b>
          </>
        )}
      </div>
      {achieved ? (
        <div className="village-panel__preview">
          <span className="village-panel__era-name">{preview.eraName}</span>
          {preview.previewLines.map((line, lineIndex) => (
            <span key={lineIndex} className="village-panel__preview-line">
              {line}
            </span>
          ))}
        </div>
      ) : (
        <span className="village-panel__teaser">{preview.teaserLine}</span>
      )}
    </section>
  );
}