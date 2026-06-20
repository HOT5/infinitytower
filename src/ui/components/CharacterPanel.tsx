import { content } from "../../content";
import { xpRequired } from "../../engine/stats";
import { playerDerivedStats } from "../../engine/skills";
import type { GameState } from "../../engine/model";
import { formatInt, formatPair } from "../../lib/format";
import { AttributeAllocator } from "./AttributeAllocator";

interface CharacterPanelProps {
  state: GameState;
  onAllocate: (attr: "str" | "agi" | "int") => void;
  onAutoAllocate: () => void;
}

/**
 * Read-only character sheet (US1/US2): level, HP/MP, derived combat stats, primary
 * attributes, and XP progress. Derived stats are computed from attributes (never stored),
 * so they always match the documented formulas. Hosts the attribute allocator (US2).
 */
export function CharacterPanel({ state, onAllocate, onAutoAllocate }: CharacterPanelProps) {
  const { player } = state;
  const derived = playerDerivedStats(state, content);
  const xpNeeded = xpRequired(player.level, content);

  return (
    <section className="character-panel sketch-card" aria-label="Character">
      <header className="character-panel__header">
        <span className="character-panel__level">Lv {formatInt(player.level)}</span>
        <span className="character-panel__xp">
          XP {formatInt(player.xp)} / {formatInt(xpNeeded)}
        </span>
      </header>

      <div className="stat-bars">
        <div className="stat-bar stat-bar--hp">
          <span className="stat-bar__label">HP</span>
          <span className="stat-bar__value">{formatPair(player.currentHp, derived.maxHp)}</span>
        </div>
        <div className="stat-bar stat-bar--mp">
          <span className="stat-bar__label">MP</span>
          <span className="stat-bar__value">{formatPair(player.currentMp, derived.maxMp)}</span>
        </div>
      </div>

      <dl className="derived-stats">
        <div>
          <dt>Attack</dt>
          <dd>{formatInt(derived.attack)}</dd>
        </div>
        <div>
          <dt>Defence</dt>
          <dd>{formatInt(derived.defence)}</dd>
        </div>
      </dl>

      <dl className="attributes">
        <div>
          <dt>STR</dt>
          <dd>{formatInt(player.attributes.str)}</dd>
        </div>
        <div>
          <dt>AGI</dt>
          <dd>{formatInt(player.attributes.agi)}</dd>
        </div>
        <div>
          <dt>INT</dt>
          <dd>{formatInt(player.attributes.int)}</dd>
        </div>
      </dl>

      <AttributeAllocator
        unspentPoints={player.unspentPoints}
        onAllocate={onAllocate}
        onAutoAllocate={onAutoAllocate}
      />
    </section>
  );
}
