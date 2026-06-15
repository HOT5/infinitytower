import { content } from "../../content";
import {
  floorUnlocked,
  zoneCleared,
  zoneUnlocked,
} from "../../engine/progression";
import type { GameState } from "../../engine/model";

interface TowerMapProps {
  state: GameState;
  onSelectZone: (floorIndex: number, zoneIndex: number) => void;
  onAscend: () => void;
}

/**
 * Tower navigation (US3): pick any unlocked zone to grind or progress. Zones/floors unlock
 * sequentially; cleared/current/locked states are shown. Ascension is player-confirmed.
 */
export function TowerMap({ state, onSelectZone, onAscend }: TowerMapProps) {
  const { floorIndex: curFloor, zoneIndex: curZone } = state.position;
  const nextFloorUnlocked = floorUnlocked(state, curFloor + 1, content);

  return (
    <section className="tower-map sketch-card" aria-label="Tower map">
      <header className="tower-map__header">
        <h2 className="tower-map__title">Tower</h2>
        <button
          type="button"
          className="sketch-btn tower-map__ascend"
          onClick={onAscend}
          disabled={!nextFloorUnlocked}
          title={nextFloorUnlocked ? "Ascend to the next floor" : "Clear this floor to ascend"}
        >
          Ascend
        </button>
      </header>

      <ol className="tower-map__floors">
        {content.tower.floors.map((floor, fi) => {
          const unlocked = floorUnlocked(state, fi, content);
          return (
            <li
              key={floor.id}
              className={`tower-map__floor${unlocked ? "" : " tower-map__floor--locked"}`}
            >
              <span className="tower-map__floor-name">
                {floor.name} {unlocked ? "" : "🔒"}
              </span>
              <ul className="tower-map__zones">
                {floor.zones.map((zone, zi) => {
                  const isCurrent = fi === curFloor && zi === curZone;
                  const unlockedZone = zoneUnlocked(state, fi, zi, content);
                  const cleared = zoneCleared(state, zone.id);
                  const cls = [
                    "tower-map__zone",
                    "sketch-btn",
                    isCurrent ? "tower-map__zone--current" : "",
                    cleared ? "tower-map__zone--cleared" : "",
                  ]
                    .filter(Boolean)
                    .join(" ");
                  return (
                    <li key={zone.id}>
                      <button
                        type="button"
                        className={cls}
                        onClick={() => onSelectZone(fi, zi)}
                        disabled={!unlockedZone}
                        aria-current={isCurrent ? "true" : undefined}
                      >
                        {zone.name}
                        {cleared ? " ✓" : ""}
                      </button>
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
