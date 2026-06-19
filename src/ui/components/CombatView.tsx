import { content } from "../../content";
import { activeEnemy } from "../../engine/combat";
import { totalAttack } from "../../engine/skills";
import type { GameState } from "../../engine/model";
import { formatInt, formatPair } from "../../lib/format";

interface CombatViewProps {
  state: GameState;
  onPunch: () => void;
}

/**
 * The active fight (US1): the current enemy's name, remaining HP, and the Attack action.
 * Attack deals damage from the player's TOTAL attack (base + owned combat skills, FR-002).
 * The enemy's effective stats derive from its floor/zone/level (no per-enemy tuning).
 */
export function CombatView({ state, onPunch }: CombatViewProps) {
  const enemy = activeEnemy(state, content);

  if (!enemy) {
    return (
      <section className="combat-view sketch-card" aria-label="Combat">
        <p className="combat-view__empty">No enemy here. Choose a zone to fight.</p>
      </section>
    );
  }

  const playerAttack = totalAttack(state, content, Date.now());

  return (
    <section className="combat-view sketch-card" aria-label="Combat">
      <header className="combat-view__enemy">
        <span className="combat-view__name">{enemy.name}</span>
        <span className="combat-view__hp">{formatPair(state.enemyHp, enemy.maxHp)} HP</span>
        <span className="combat-view__hp">
          Enemy {state.position.enemyIndex + 1} / {state.activeRun.roster.length}
        </span>
      </header>

      <dl className="combat-view__stats">
        <div>
          <dt>ATK</dt>
          <dd>{formatInt(enemy.attack)}</dd>
        </div>
        <div>
          <dt>DEF</dt>
          <dd>{formatInt(enemy.defence)}</dd>
        </div>
        <div>
          <dt>XP</dt>
          <dd>{formatInt(enemy.xpReward)}</dd>
        </div>
      </dl>

      <p className="combat-view__player-atk">
        Your Attack <strong>{formatInt(playerAttack)}</strong>
      </p>

      <button type="button" className="punch-btn sketch-btn" onClick={onPunch}>
        Attack
      </button>
    </section>
  );
}
