import { useState, type ReactNode } from "react";
import { steamContent } from "../../../content";
import { ZERO } from "../../../lib/decimal";
import { PixelIcon } from "../../components/PixelIcon";
import { stockPixels } from "../../components/stockPixels";
import { store } from "../../../state/store";
import { steamResourceName, steamSourceLabel } from "../../../state/steam-selectors";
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

const animals = steamContent.sources
  .filter((source) => source.tab === "Hand")
  .map((source) => {
    const animal = source.id.slice("hand-".length);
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
    return {
      id: source.id,
      name: animal.charAt(0).toUpperCase() + animal.slice(1),
      icon: <PixelIcon name={animal} pixels={stockPixels[animal]} />,
      measure,
      drops,
    };
  });

export function HandPanel({ tab, announce, result }: HandPanelProps) {
  const [selected, setSelected] = useState(animals[0]);
  const onHit = (): void => {
    const sourceId = selected.id;
    const rowId = `gather-${sourceId}`;
    const transition = store.dispatchSteam({ kind: "gather", sourceId });
    if (transition === null) return;
    const parts = selected.drops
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
        <>
          <div className="panel hand-portrait">
            <span>Pinned</span>
            {selected.icon}
            <h3>{selected.name}</h3>
            <span id="hand-drops">{selected.measure}</span>
            <button
              className="button"
              id={`gather-${selected.id}`}
              aria-label={steamSourceLabel(selected.id)}
              aria-describedby="hand-drops"
              onClick={onHit}
            >
              Hit
            </button>
            <div className="hand-result">{result(`gather-${selected.id}`)}</div>
          </div>
          <section id="hand-actions" className="panel compact-group">
            <h3>Friendly animals</h3>
            {animals.map((animal) => (
              <button
                key={animal.id}
                className="compact-row"
                aria-pressed={selected === animal}
                onClick={() => setSelected(animal)}
              >
                <b className="pixel-row-name">{animal.icon}{animal.name}</b>
                <span className="compact-measure">{animal.measure}</span>
              </button>
            ))}
          </section>
        </>
      ) : null}
    </section>
  );
}
