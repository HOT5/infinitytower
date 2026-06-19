import type { GameState } from "../../engine/model";
import { CombatView } from "../components/CombatView";
import { CompactPlayerStatus } from "../components/CompactPlayerStatus";
import { SkillsPanel } from "../components/SkillsPanel";

interface HomeScreenProps {
  state: GameState;
  onPunch: () => void;
  onBuySkill: (skillId: string) => void;
}

/**
 * Home screen (US1): the main play view — a compact player-status strip beside the mob-fighter
 * (active combat) area, visible without vertical scrolling on a landscape viewport (FR-006,
 * FR-007). When the current position has no enemy, `CombatView` itself prompts the player to
 * choose a zone (FR-008). The Skills panel (combat-skills feature) buys/refines attack skills.
 */
export function HomeScreen({ state, onPunch, onBuySkill }: HomeScreenProps) {
  return (
    <div className="home-screen">
      <CompactPlayerStatus state={state} />
      <CombatView state={state} onPunch={onPunch} />
      <SkillsPanel state={state} onBuySkill={onBuySkill} />
    </div>
  );
}
