import { content } from "../../content";
import { xpRequired } from "../../engine/stats";
import { playerDerivedStats } from "../../engine/skills";
import type { GameState } from "../../engine/model";
import { formatInt, formatPair, xpFillPercent } from "../../lib/format";

interface CompactPlayerStatusProps {
  state: GameState;
}

/**
 * Home's player panel (feature 007/010): level, an XP progress bar, HP/MP, and the player's
 * derived combat stats. Derived stats compute from EFFECTIVE attributes (base + skill bonuses),
 * so the single Attack already reflects combat skills (FR-003) — there is no separate total.
 * Numeric values reserve fixed width (CSS) so ticking HP/XP never reflows the panel. Display-only.
 */
export function CompactPlayerStatus({ state }: CompactPlayerStatusProps) {
  const { player } = state;
  const derived = playerDerivedStats(state, content);
  const xpNeeded = xpRequired(player.level, content);

  return (
    <section className="compact-status sketch-card" aria-label="Player status">
      <span className="compact-status__level">Lv {formatInt(player.level)}</span>

      <div className="xp-meter">
        <div className="xp-meter__head">
          <span className="xp-meter__label">XP</span>
          <span className="xp-meter__value">{formatPair(player.xp, xpNeeded)}</span>
        </div>
        <progress
          className="xp-bar"
          value={xpFillPercent(player.xp, xpNeeded)}
          max={100}
          aria-label="Experience to next level"
        />
      </div>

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
    </section>
  );
}
