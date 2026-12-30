import { type ReactNode } from "react";
import { steamContent } from "../../../content";
import { ZERO } from "../../../lib/decimal";
import { PixelIcon } from "../../components/PixelIcon";
import { stockPixels } from "../../components/stockPixels";
import { store } from "../../../state/store";
import { steamResourceName, steamSourceLabel } from "../../../state/steam-selectors";
import { CompactAction } from "./CompactAction";
import { type ScreenTab } from "./shared";

export interface HandPanelProps {
  tab: ScreenTab;
  announce: (owner: string, text: string) => void;
  result: (owner: string, existing?: string) => ReactNode;
}

const NOTHING_LINES: Readonly<Record<string, string>> = {
  "hand-cow": "The cow wanders off — nothing dropped.",
  "hand-pig": "The pig snuffles on — nothing dropped.",
  "hand-sheep": "The sheep bleats — nothing dropped.",
  "hand-chicken": "The chicken squawks — nothing dropped.",
  "hand-slime": "The slime bounces away — nothing dropped.",
  "hand-bat": "The bat flutters by — nothing dropped.",
};

export function HandPanel({ tab, announce, result }: HandPanelProps) {
  const sources = steamContent.sources.filter((source) => source.tab === "Hand");
  const onHit = (sourceId: string): void => {
    const rowId = `gather-${sourceId}`;
    const source = sources.find((entry) => entry.id === sourceId);
    const transition = store.dispatchSteam({ kind: "gather", sourceId });
    if (transition === null) return;
    const parts = (source?.drops ?? [])
      .map((drop) => {
        const amount = transition.gain[drop.resource];
        return amount !== undefined && amount.gt(ZERO)
          ? `+${amount.toNumber()} ${steamResourceName(drop.resource).toLowerCase()}`
          : null;
      })
      .filter((part): part is string => part !== null);
    announce(rowId, parts.length > 0 ? parts.join(" · ") : NOTHING_LINES[sourceId] ?? "Nothing dropped.");
  };
  return (
    <section
      className="compact-worksite"
      id="hand"
      role="tabpanel"
      aria-labelledby="tab-hand"
      data-requirements="M01 M02"
      hidden={tab !== "hand"}
    >
      <h2 className="screen-title">Hand</h2>
      {tab === "hand" ? (
        <div className="scene-surface">
          {sources.map((source) => {
            const animal = source.id.slice("hand-".length);
            return <PixelIcon key={source.id} name={animal} pixels={stockPixels[animal]} />;
          })}
        </div>
      ) : null}
      <div id="hand-actions" className="panel compact-actions" aria-label="Available actions">
        {tab === "hand" ? (
          <section className="compact-group">
            <h3>Friendly animals</h3>
            {sources.map((source) => {
              const animal = source.id.slice("hand-".length);
              const rowId = `gather-${source.id}`;
              const drops = source.drops ?? [];
              const measure =
                drops.length === 0
                  ? "No drops"
                  : drops
                      .map((drop) => {
                        const name = steamResourceName(drop.resource).toLowerCase();
                        const min = drop.min.toNumber();
                        const max = drop.max.toNumber();
                        return min === max ? `${min} ${name}` : `${min}-${max} ${name}`;
                      })
                      .join(" · ");
              return (
                <CompactAction
                  key={source.id}
                  id={rowId}
                  state="ready"
                  icon={<PixelIcon name={animal} pixels={stockPixels[animal]} />}
                  noun={animal.charAt(0).toUpperCase() + animal.slice(1)}
                  measure={measure}
                  stateText=""
                  detail={result(rowId)}
                  action={
                    <button
                      className="button"
                      id={rowId}
                      aria-describedby={`${rowId}-reason`}
                      aria-label={steamSourceLabel(source.id)}
                      onClick={() => onHit(source.id)}
                    >
                      Hit
                    </button>
                  }
                />
              );
            })}
          </section>
        ) : null}
      </div>
    </section>
  );
}