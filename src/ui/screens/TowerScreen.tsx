import { useState } from "react";
import { content } from "../../content";
import { zonePreview, zoneProgress } from "../../engine/preview";
import { floorUnlocked, zoneCleared, zoneUnlocked } from "../../engine/progression";
import type { GameState } from "../../engine/model";
import { ZonePreview } from "../components/ZonePreview";

interface TowerScreenProps {
  state: GameState;
  onSelectZone: (floorIndex: number, zoneIndex: number) => void;
  onAscend: () => void;
}

/**
 * Tower screen (US3/US4): browse floors → zones with locked/current/cleared states and per-zone
 * defeated/remaining counts (FR-013, FR-014). Hovering, focusing, or tapping a zone shows a
 * preview popover with recommended stats, average drop, and the enemy roster (FR-017, FR-020).
 * Selecting an unlocked zone moves the fight there; locked zones are non-selectable but still
 * previewable (FR-015). All numbers come from pure selectors (no UI math).
 */
export function TowerScreen({ state, onSelectZone, onAscend }: TowerScreenProps) {
  const { floorIndex: curFloor, zoneIndex: curZone } = state.position;
  const nextFloorUnlocked = floorUnlocked(state, curFloor + 1, content);
  const [activeZone, setActiveZone] = useState<{ fi: number; zi: number } | null>(null);

  const show = (fi: number, zi: number) => setActiveZone({ fi, zi });
  const hide = (fi: number, zi: number) =>
    setActiveZone((cur) => (cur && cur.fi === fi && cur.zi === zi ? null : cur));

  return (
    <section className="tower-screen sketch-card" aria-label="Tower map">
      <header className="tower-screen__header">
        <h2 className="tower-screen__title">Tower</h2>
        <button
          type="button"
          className="sketch-btn tower-screen__ascend"
          onClick={onAscend}
          disabled={!nextFloorUnlocked}
          title={nextFloorUnlocked ? "Ascend to the next floor" : "Clear this floor to ascend"}
        >
          Ascend
        </button>
      </header>

      <ol className="tower-screen__floors">
        {content.tower.floors.map((floor, fi) => {
          const unlocked = floorUnlocked(state, fi, content);
          return (
            <li
              key={floor.id}
              className={`tower-screen__floor${unlocked ? "" : " tower-screen__floor--locked"}`}
            >
              <span className="tower-screen__floor-name">
                {floor.name} {unlocked ? "" : "🔒"}
              </span>
              <ul className="tower-screen__zones">
                {floor.zones.map((zone, zi) => {
                  const isCurrent = fi === curFloor && zi === curZone;
                  const unlockedZone = zoneUnlocked(state, fi, zi, content);
                  const cleared = zoneCleared(state, zone.id);
                  const progress = zoneProgress(state, fi, zi, content);
                  const quantity = zone.encounter?.quantity;
                  const possibleCount =
                    quantity && quantity.min !== quantity.max
                      ? `${quantity.min}–${quantity.max} possible`
                      : `${progress.remaining} left`;
                  const isActive = activeZone?.fi === fi && activeZone?.zi === zi;
                  const previewId = `zone-preview-${zone.id}`;
                  const cls = [
                    "tower-screen__zone",
                    "sketch-btn",
                    isCurrent ? "tower-screen__zone--current" : "",
                    cleared ? "tower-screen__zone--cleared" : "",
                    unlockedZone ? "" : "tower-screen__zone--locked",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <li
                      key={zone.id}
                      className="tower-screen__zone-item"
                      onMouseEnter={() => show(fi, zi)}
                      onMouseLeave={() => hide(fi, zi)}
                    >
                      <button
                        type="button"
                        className={cls}
                        aria-disabled={unlockedZone ? undefined : true}
                        aria-current={isCurrent ? "true" : undefined}
                        aria-describedby={isActive ? previewId : undefined}
                        onClick={() => {
                          if (unlockedZone) onSelectZone(fi, zi);
                        }}
                        onFocus={() => show(fi, zi)}
                        onBlur={() => hide(fi, zi)}
                      >
                        <span className="tower-screen__zone-name">
                          {zone.name}
                          {cleared ? " ✓" : ""}
                        </span>
                        <span className="tower-screen__zone-count">
                          {progress.cleared
                            ? `${progress.total}/${progress.total} cleared`
                            : `${progress.defeated} defeated · ${isCurrent ? `${progress.remaining} left` : possibleCount}`}
                        </span>
                      </button>
                      {isActive && (
                        <ZonePreview
                          id={previewId}
                          zoneName={zone.name}
                          preview={zonePreview(state, fi, zi, content)}
                        />
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
