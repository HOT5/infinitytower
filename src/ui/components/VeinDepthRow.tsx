import { useEffect, useRef, useState, type ReactNode } from "react";
import { layerDrawEntries, layerRequiredLevel } from "../../engine/vein";
import { VEIN_LAYER_COUNT, type VeinContent } from "../../content/veins";
import type { VeinCell } from "../../engine/model";
import { OreSprite } from "./OreSprite";
import { spriteCell } from "./veinAtlas";
import { ZERO } from "../../lib/decimal";

interface VeinDepthRowProps {
  cellIndex: number;
  cell: VeinCell;
  mixName: string;
  equippedTier: number;
  content: VeinContent;
  actionResult: ReactNode;
  onAction: (blockedNote: string | null) => void;
}

export function VeinDepthRow({ cellIndex, cell, mixName, equippedTier, content, actionResult, onAction }: VeinDepthRowProps) {
  const activeLayer = cell.layerIndex;
  const [preview, setPreview] = useState<number | null>(null);
  const previousActive = useRef(activeLayer);
  useEffect(() => {
    const previous = previousActive.current;
    previousActive.current = activeLayer;
    if (previous !== activeLayer && preview !== null && preview === previous) setPreview(activeLayer);
  }, [activeLayer, preview]);
  const shown = preview ?? activeLayer;

  const noteFor = (layer: number): string => {
    if (!cell.remainders[layer].gt(ZERO)) return "Layer depleted.";
    const required = layerRequiredLevel(content, cell.mixId, layer);
    if (equippedTier < required) return `Requires a level-${required} pickaxe.`;
    if (layer !== activeLayer) return `Finish layer ${activeLayer + 1} first.`;
    return "";
  };

  const note = noteFor(shown);
  const mineable = note === "";
  const requirementNote = note.startsWith("Requires");

  const ores: string[] = [];
  for (const entry of layerDrawEntries(content, cell.mixId, shown)) {
    if (!ores.includes(entry.value)) ores.push(entry.value);
  }
  const remain = cell.remainders[shown];
  const blocksText = remain.gt(ZERO) ? `${remain.toString()} blocks left` : "Depleted";
  const mixSprite = spriteCell("mix", cell.mixId);
  const noteId = `mine-vein-${cellIndex}-note`;

  return (
    <article className="vein-depth-row">
      <div className="vein-depth-row__main">
        <div className="vein-depth-row__identity">
          {mixSprite !== null ? <OreSprite cell={mixSprite} /> : null}
          <b>{mixName} vein</b>
        </div>
        <div className="vein-depth-row__info">
          <small className="vein-depth-row__current">Current layer {activeLayer + 1} of {VEIN_LAYER_COUNT}</small>
          <div className="vein-depth-row__contents">
            <small>Layer {shown + 1} · {blocksText}</small>
            <ul className="depth-ores">
              {ores.map((id) => {
                const sprite = spriteCell("material", id);
                return (
                  <li key={id}>
                    {sprite !== null ? <OreSprite cell={sprite} /> : null}
                    <span>{content.materials.find((entry) => entry.id === id)?.displayName ?? id}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <div className="depth-marks" role="group" aria-label={`View layers of ${mixName} vein`}>
          {Array.from({ length: VEIN_LAYER_COUNT }, (_, layer) => {
            const locked = equippedTier < layerRequiredLevel(content, cell.mixId, layer);
            const depleted = !cell.remainders[layer].gt(ZERO);
            const parts = [`Layer ${layer + 1}`];
            if (locked) parts.push(`requires a level-${layerRequiredLevel(content, cell.mixId, layer)} pickaxe`);
            if (depleted) parts.push("depleted");
            if (layer === activeLayer) parts.push("current layer");
            return (
              <button
                key={layer}
                type="button"
                className="depth-mark"
                data-selected={layer === shown}
                data-active={layer === activeLayer}
                data-depleted={depleted}
                aria-pressed={layer === shown}
                aria-current={layer === activeLayer ? "true" : undefined}
                aria-label={parts.join(", ")}
                onClick={() => setPreview(layer === shown ? null : layer)}
              >
                <span className="depth-mark__digit" aria-hidden="true">{layer + 1}</span>
                {locked ? <span className="depth-mark__lock" aria-hidden="true" /> : null}
              </button>
            );
          })}
        </div>
      </div>
      <div className="vein-depth-row__action">
        <button
          type="button"
          className="button"
          id={`mine-vein-${cellIndex}`}
          aria-disabled={!mineable}
          aria-describedby={noteId}
          aria-label="Mine"
          onClick={() => onAction(mineable ? null : note)}
        >
          Mine
        </button>
        {note !== "" ? (
          <p id={noteId} className={requirementNote ? "depth-note depth-note--warn" : "depth-note"}>{note}</p>
        ) : (
          <p id={noteId} className="action-result">{actionResult}</p>
        )}
      </div>
    </article>
  );
}