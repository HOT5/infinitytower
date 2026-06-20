import type { GameState } from "../../engine/model";
import { SkillsPanel } from "../components/SkillsPanel";

interface SkillsScreenProps {
  state: GameState;
  onBuySkill: (skillId: string) => void;
}

/** Skills screen (feature 007): the combat-skills panel on its own tab, moved off Home. */
export function SkillsScreen({ state, onBuySkill }: SkillsScreenProps) {
  return (
    <div className="skills-screen">
      <SkillsPanel state={state} onBuySkill={onBuySkill} />
    </div>
  );
}
