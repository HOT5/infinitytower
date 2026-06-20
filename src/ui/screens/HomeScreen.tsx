import type { GameState } from "../../engine/model";
import { CombatView } from "../components/CombatView";
import { CompactPlayerStatus } from "../components/CompactPlayerStatus";

interface HomeScreenProps {
  state: GameState;
  onPunch: () => void;
}

/**
 * Home screen (US1): the main play view — a compact player-status strip beside the mob-fighter
 * (active combat) area, visible without vertical scrolling on a landscape viewport (FR-006,
 * FR-007). When the current position has no enemy, `CombatView` itself prompts the player to
 * choose a zone (FR-008). Combat skills now live on their own Skills tab (feature 007).
 */
export function HomeScreen({ state, onPunch }: HomeScreenProps) {
  return (
    <div className="home-screen">
      <CompactPlayerStatus state={state} />
      <CombatView state={state} onPunch={onPunch} />
    </div>
  );
}
