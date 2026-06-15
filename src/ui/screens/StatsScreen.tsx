import type { AttributeKey, GameState } from "../../engine/model";
import { CharacterPanel } from "../components/CharacterPanel";
import { ResourceSummary } from "../components/ResourceSummary";

interface StatsScreenProps {
  state: GameState;
  onAllocate: (attr: AttributeKey) => void;
  onAutoAllocate: () => void;
}

/**
 * Stats screen (US5): the full character sheet (level, XP, attributes, derived stats, allocation)
 * via the existing `CharacterPanel`, plus a read-only resource summary (FR-021, FR-022, FR-024).
 * Home shows only a compact subset of these values (FR-023).
 */
export function StatsScreen({ state, onAllocate, onAutoAllocate }: StatsScreenProps) {
  return (
    <div className="stats-screen">
      <CharacterPanel state={state} onAllocate={onAllocate} onAutoAllocate={onAutoAllocate} />
      <ResourceSummary state={state} />
    </div>
  );
}
