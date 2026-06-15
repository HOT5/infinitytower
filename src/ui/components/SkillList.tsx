import { content } from "../../content";
import type { GameState } from "../../engine/economy";
import { formatDecimal } from "../../lib/format";

interface SkillListProps {
  state: GameState;
  onUnlock: (id: string) => void;
}

/** Skills: one-time unlocks applying permanent multipliers (US3). */
export function SkillList({ state, onUnlock }: SkillListProps) {
  return (
    <section className="panel">
      <h2 className="panel__title">Skills</h2>
      <ul className="list">
        {content.skills.map((skill) => {
          const unlocked = state.unlockedSkills.includes(skill.id);
          const affordable = state.essence.gte(skill.cost);
          return (
            <li
              key={skill.id}
              className={`list__item sketch-card${unlocked ? " list__item--unlocked" : ""}`}
            >
              <div className="list__info">
                <span className="list__name">{skill.name}</span>
                <span className="list__desc">{skill.description}</span>
              </div>
              {unlocked ? (
                <span className="list__tag">Unlocked</span>
              ) : (
                <button
                  className="list__action sketch-btn"
                  type="button"
                  disabled={!affordable}
                  onClick={() => onUnlock(skill.id)}
                >
                  <span className="list__action-label">Unlock</span>
                  <span className="list__action-cost">{formatDecimal(skill.cost)}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
