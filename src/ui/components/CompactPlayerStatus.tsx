import { content } from "../../content";
import { deriveStats } from "../../engine/stats";
import type { GameState } from "../../engine/model";
import { formatInt, formatPair } from "../../lib/format";

interface CompactPlayerStatusProps {
  state: GameState;
}

/**
 * Home's compact player strip (US1): level + HP/MP only — a strict subset of the full Stats
 * sheet (FR-006, FR-023). Derived stats are computed from attributes (never stored), so they
 * always match the documented formulas and the Stats screen. Display-only formatting.
 */
export function CompactPlayerStatus({ state }: CompactPlayerStatusProps) {
  const { player } = state;
  const derived = deriveStats(player.attributes, content);

  return (
    <section className="compact-status sketch-card" aria-label="Player status">
      <span className="compact-status__level">Lv {formatInt(player.level)}</span>
      <div className="compact-status__bars">
        <div className="stat-bar stat-bar--hp">
          <span className="stat-bar__label">HP</span>
          <span className="stat-bar__value">{formatPair(player.currentHp, derived.maxHp)}</span>
        </div>
        <div className="stat-bar stat-bar--mp">
          <span className="stat-bar__label">MP</span>
          <span className="stat-bar__value">{formatPair(player.currentMp, derived.maxMp)}</span>
        </div>
      </div>
    </section>
  );
}
