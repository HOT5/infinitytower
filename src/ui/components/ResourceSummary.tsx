import type { GameState } from "../../engine/model";
import { formatInt } from "../../lib/format";

interface ResourceSummaryProps {
  state: GameState;
}

/**
 * Read-only resource summary (US5): the player's current Spirit Stones balance and lifetime
 * totals (FR-024). There is no separate Inventory screen — this lives on the Stats screen.
 * Display-only; reads existing state, computes nothing.
 */
export function ResourceSummary({ state }: ResourceSummaryProps) {
  const { spiritStones, stats } = state;
  return (
    <section className="resource-summary sketch-card" aria-label="Resources">
      <h3 className="resource-summary__title">Resources</h3>
      <dl className="resource-summary__list">
        <div>
          <dt>Spirit Stones</dt>
          <dd>{formatInt(spiritStones)}</dd>
        </div>
        <div>
          <dt>Total earned</dt>
          <dd>{formatInt(stats.totalSpiritStonesEarned)}</dd>
        </div>
        <div>
          <dt>Enemies defeated</dt>
          <dd>{stats.totalEnemiesDefeated}</dd>
        </div>
        <div>
          <dt>Punches thrown</dt>
          <dd>{stats.totalPunches}</dd>
        </div>
      </dl>
    </section>
  );
}
