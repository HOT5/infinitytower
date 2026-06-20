import type { GameState } from "../../engine/model";
import { SkillsPanel } from "../components/SkillsPanel";

interface SkillsScreenProps {
  state: GameState;
  onAllocate: (skillId: string) => void;
  onRemove: (skillId: string) => void;
}

/** Skills screen (feature 010): the skill token market on its own tab. */
export function SkillsScreen({ state, onAllocate, onRemove }: SkillsScreenProps) {
  return (
    <div className="skills-screen">
      <SkillsPanel state={state} onAllocate={onAllocate} onRemove={onRemove} />
    </div>
  );
}
