import { content } from "../../content";
import { skillBonus, skillLevel } from "../../engine/skills";
import type { GameState } from "../../engine/model";
import { formatInt } from "../../lib/format";

interface SkillsPanelProps {
  state: GameState;
  onBuySkill: (skillId: string) => void;
}

/**
 * Combat skills (US2/US3): buy each skill once with Spirit Stones, then it passively refines
 * at 1 level/min and adds to total attack. Owned skills show live level + bonus; unowned show
 * the unlock cost with a Buy button disabled when the player can't afford it (FR-009).
 */
export function SkillsPanel({ state, onBuySkill }: SkillsPanelProps) {
  const now = Date.now();

  return (
    <section className="skills-panel sketch-card" aria-label="Combat skills">
      <h2 className="skills-panel__title">Combat Skills</h2>
      <ul className="skills-panel__list">
        {(content.skills ?? []).map((skill) => {
          const unlockedAt = state.skills[skill.id];
          const owned = unlockedAt !== undefined;
          const affordable = state.spiritStones.gte(skill.unlockCost);

          return (
            <li key={skill.id} className="skills-panel__item">
              <span className="skills-panel__name">{skill.name}</span>
              {owned ? (
                <span className="skills-panel__owned">
                  Lv {Math.floor(skillLevel(unlockedAt, skill, now))} (+
                  {formatInt(skillBonus(unlockedAt, skill, now))} atk)
                </span>
              ) : (
                <button
                  type="button"
                  className="skills-panel__buy sketch-btn"
                  disabled={!affordable}
                  onClick={() => onBuySkill(skill.id)}
                >
                  Buy · {skill.unlockCost.toLocaleString()}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
