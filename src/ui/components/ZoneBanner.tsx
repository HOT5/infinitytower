import { content } from "../../content";
import type { GameState } from "../../engine/model";

interface ZoneBannerProps {
  state: GameState;
}

/**
 * Center-top banner (feature 007, US3): the current zone's name and how many enemies remain in
 * the active roster (current enemy included). Hidden when no zone/enemy is in progress so it
 * never shows stale data. Display-only — pure reads of existing state.
 */
export function ZoneBanner({ state }: ZoneBannerProps) {
  const { floorIndex, zoneIndex, enemyIndex } = state.position;
  const zone = content.tower.floors[floorIndex]?.zones[zoneIndex];
  const left = state.activeRun.roster.length - enemyIndex;

  if (!zone || left <= 0) return null;

  return (
    <div className="zone-banner sketch-card" aria-label="Current zone">
      <span className="zone-banner__name">{zone.name}</span>
      <span className="zone-banner__left">
        {left} {left === 1 ? "enemy" : "enemies"} left
      </span>
    </div>
  );
}
