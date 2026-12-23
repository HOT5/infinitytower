import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { villageView } from "../../engine/power";
import { formatPair } from "../../lib/format";

export function VillagePanel() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const village = villageView(state, content);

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
    </section>
  );
}