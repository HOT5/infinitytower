import { content } from "../../content";
import type { GameState } from "../../engine/economy";
import { floorProduction, nextCost, ownedOf } from "../../engine/economy";
import { formatDecimal } from "../../lib/format";

interface FloorListProps {
  state: GameState;
  onBuy: (id: string) => void;
}

/** Tower Floors: buy passive producers; cost scales with owned count (US2). */
export function FloorList({ state, onBuy }: FloorListProps) {
  return (
    <section className="panel">
      <h2 className="panel__title">Tower Floors</h2>
      <ul className="list">
        {content.generators.map((gen) => {
          const cost = nextCost(state, content, gen.id);
          const owned = ownedOf(state, gen.id);
          const perSec = floorProduction(state, content, gen.id);
          const affordable = state.essence.gte(cost);
          return (
            <li key={gen.id} className="list__item sketch-card">
              <div className="list__info">
                <span className="list__name">{gen.name}</span>
                <span className="list__meta">
                  Owned {formatDecimal(owned)} · {formatDecimal(perSec)}/s
                </span>
                <span className="list__desc">{gen.description}</span>
              </div>
              <button
                className="list__action sketch-btn"
                type="button"
                disabled={!affordable}
                onClick={() => onBuy(gen.id)}
              >
                <span className="list__action-label">Buy</span>
                <span className="list__action-cost">{formatDecimal(cost)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
