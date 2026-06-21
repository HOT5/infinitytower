import { content } from "../../content";
import {
  isSkillUnlocked,
  skillProgress,
  skillStatBonus,
  skillXpRequired,
  tokenPrice,
} from "../../engine/skills";
import type { GameState } from "../../engine/model";
import { formatInt } from "../../lib/format";

interface SkillsPanelProps {
  state: GameState;
  onAllocate: (skillId: string) => void;
  onRemove: (skillId: string) => void;
}

const ATTR_LABEL: Record<string, string> = { str: "STR", agi: "AGI", int: "INT" };

/**
 * Skill token market (feature 010): allocate Spirit-Stone-bought tokens to a skill. Each token
 * grants passive XP that levels the skill, and every level compounds the skill's primary
 * attribute (shown as +bonus). The next-token price climbs per allocation; removing refunds the
 * last token (LIFO) and keeps the earned level. Skills unlock in order once the previous reaches
 * the unlock level — locked skills show the gate (FR-005/006/007/008/013/014).
 */
export function SkillsPanel({ state, onAllocate, onRemove }: SkillsPanelProps) {
  const skills = content.skills ?? [];
  const unlockLevel = content.tuning.skillUnlockLevel;

  return (
    <section className="skills-panel sketch-card" aria-label="Combat skills">
      <h2 className="skills-panel__title">Skill Market</h2>
      <ul className="skills-panel__list">
        {skills.map((skill, index) => {
          const progress = skillProgress(state, skill.id);
          const unlocked = isSkillUnlocked(state, content, index);

          if (!unlocked) {
            const prev = skills[index - 1];
            return (
              <li key={skill.id} className="skills-panel__item skills-panel__item--locked">
                <span className="skills-panel__name">{skill.name}</span>
                <span className="skills-panel__locked">
                  Reach Lv {unlockLevel} in {prev ? prev.name : "the previous skill"}
                </span>
              </li>
            );
          }

          const price = tokenPrice(skill, progress.tokens);
          const refundable = progress.tokens > 0;
          const refund = refundable ? tokenPrice(skill, progress.tokens - 1) : null;
          const affordable = state.spiritStones.gte(price);
          const bonus = skillStatBonus(skill, progress.level);
          const xpNeeded = skillXpRequired(skill, progress.level);

          return (
            <li key={skill.id} className="skills-panel__item">
              <div className="skills-panel__head">
                <span className="skills-panel__name">{skill.name}</span>
                <span className="skills-panel__level">
                  Lv {formatInt(progress.level)} · +{formatInt(bonus)} {ATTR_LABEL[skill.attribute]}
                </span>
              </div>
              <div className="skills-panel__meta">
                <span className="skills-panel__tokens">{progress.tokens} tokens</span>
                <span className="skills-panel__xp">
                  XP {formatInt(progress.xp)} / {formatInt(xpNeeded)}
                </span>
              </div>
              <div className="skills-panel__actions">
                <button
                  type="button"
                  className="skills-panel__alloc sketch-btn"
                  disabled={!affordable}
                  aria-label={`Allocate token for ${formatInt(price)} spirit stones`}
                  onClick={() => onAllocate(skill.id)}
                >
                  + Token · {formatInt(price)}
                </button>
                <button
                  type="button"
                  className="skills-panel__remove sketch-btn"
                  disabled={!refundable}
                  aria-label={
                    refund !== null
                      ? `Remove token, refund ${formatInt(refund)} spirit stones`
                      : "Remove token"
                  }
                  onClick={() => onRemove(skill.id)}
                >
                  − Token{refund !== null ? ` · +${formatInt(refund)}` : ""}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
