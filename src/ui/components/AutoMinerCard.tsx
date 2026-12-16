/** AutoMinerCard — shaft selector + upgrade rows for one owned auto miner (021). */
import { d } from "../../lib/decimal";
import { formatInt } from "../../lib/format";
import type { AutoMinerTier } from "../../content/mining";
import type { MiningState, OwnedMinerState } from "../../engine/model";
import { effectiveSwingIntervalMs, effectiveExtraHits, effectiveYieldMultiplier } from "../../engine/autoMiner";
import { store } from "../../state/store";
import { content } from "../../content";
import { minerRarity, rarClass } from "./rarity";

interface Props {
  miner: OwnedMinerState;
  tier: AutoMinerTier;
  state: MiningState;
}

export function AutoMinerCard({ miner, tier, state }: Props) {
  const intervalMs = effectiveSwingIntervalMs(miner, tier);
  const extraHits = effectiveExtraHits(miner, tier);
  const yieldMul = effectiveYieldMultiplier(miner, tier);
  const unlockedShafts = content.mines.filter((m) => state.mine.unlockedShaftIds.includes(m.id));
  const ladderIdx = content.autoMiners.findIndex((t) => t.id === tier.id);

  return (
    <div className={`eq-miner-card ${rarClass(minerRarity(ladderIdx))}`} tabIndex={0}>
      <div className="eq-miner-card__left">
        <span className="eq-miner-card__name">{tier.displayName}</span>
        <span className="eq-miner-card__interval">
          swing every {(intervalMs / 1000).toFixed(1)}s
          {extraHits > 0 && ` · +${extraHits} hits/swing`}
          {yieldMul.gt(d(1)) && ` · ×${yieldMul.toFixed(2)} yield`}
        </span>

        <label className="eq-slot-label" htmlFor={`miner-shaft-${tier.id}`}>
          Assigned Shaft
        </label>
        <select
          id={`miner-shaft-${tier.id}`}
          className="eq-miner__shaft-select"
          value={miner.assignedShaftId ?? ""}
          onChange={(e) =>
            store.dispatch({
              type: "assignMinerShaft",
              minerTierId: tier.id,
              shaftId: e.target.value || null,
            })
          }
        >
          <option value="">— Unassigned —</option>
          {unlockedShafts.map((shaft) => (
            <option key={shaft.id} value={shaft.id}>
              {shaft.displayName}
            </option>
          ))}
        </select>
      </div>

      <div className="eq-miner-card__right">
        <div className="eq-upgrades">
          {tier.upgrades.map((upg) => {
            const level = miner.upgradeLevels[upg.id] ?? 0;
            const maxed = level >= upg.maxLevel;
            const cost = upg.baseCost.mul(d(Math.pow(upg.costGrowth, level)));
            const canAfford = !maxed && state.mine.credits.gte(cost);
            return (
              <div key={upg.id} className="eq-upgrade-row">
                <span className="eq-upgrade-row__label">{upg.displayName}</span>
                <span className={`eq-upgrade-row__level${maxed ? " eq-upgrade-row__level--maxed" : ""}`}>
                  {maxed ? "MAX" : `Lv ${level}`}
                </span>
                <button
                  type="button"
                  className={`eq-upgrade-row__buy sketch-btn${canAfford ? " sketch-btn--primary" : ""}`}
                  disabled={maxed || !canAfford}
                  onClick={() =>
                    store.dispatch({ type: "buyMinerUpgrade", minerTierId: tier.id, upgradeId: upg.id })
                  }
                  aria-label={maxed ? `${upg.displayName} maxed` : `Buy ${upg.displayName} for ${formatInt(cost)} cr`}
                >
                  {maxed ? "Max" : formatInt(cost) + " cr"}
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <span className="tip" role="tooltip">
        <span className="tip__title">{tier.displayName}</span>
        <span className="tip__row"><span>Swing</span><b>every {(intervalMs / 1000).toFixed(1)}s</b></span>
        <span className="tip__row"><span>Hits / swing</span><b>+{extraHits}</b></span>
        <span className="tip__row"><span>Yield</span><b>×{yieldMul.toFixed(2)}</b></span>
        <span className="tip__row"><span>Upgrades</span><b>{tier.upgrades.length}</b></span>
      </span>
    </div>
  );
}
