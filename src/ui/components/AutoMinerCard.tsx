/** AutoMinerCard — shaft selector + upgrade rows for one owned auto miner (021). */
import { d, ZERO } from "../../lib/decimal";
import { formatInt } from "../../lib/format";
import type { AutoMinerTier } from "../../content/mining";
import type { MiningState, OwnedMinerState } from "../../engine/model";
import {
  effectiveSwingIntervalMs,
  effectiveExtraHits,
  effectiveYieldMultiplier,
  effectiveBackpackCapacity,
  minerBackpackValue,
} from "../../engine/autoMiner";
import { backpackUsed } from "../../engine/mining/backpack";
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
  // 024: robot backpack — derived via engine helpers only (FR-014: no
  // gameplay math in components; contracts/ui-states.md §1). Owner override
  // 2026-12-17: Sell replaces Collect — carried ore converts to credits at
  // current market prices; the player backpack is never involved.
  const carried = backpackUsed(miner.inventory);
  const capacity = effectiveBackpackCapacity(miner, tier);
  const sellValue = minerBackpackValue(state, content, tier.id);
  const fillPct = Math.min(100, (carried.toNumber() / capacity.toNumber()) * 100);
  const isFull = carried.gte(capacity);
  const canSell = sellValue.gt(ZERO);
  // 043 (F-07): one shared payout gate feeds face + hint so they agree at
  // every instant — below 1 cr the CTA promises no number (never "+0");
  // canSell stays gt(ZERO): selling is never blocked.
  const showPayout = sellValue.gte(1);
  const sellHint = carried.lte(0)
    ? "Robot backpack is empty"
    : isFull
      ? "Backpack full — sell to resume the robot"
      : showPayout
        ? `Sell ${tier.displayName}'s ore for ${formatInt(sellValue)} cr`
        : `Sell ${tier.displayName}'s ore`;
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

        <div className="eq-miner-pack">
          <span className="eq-miner-pack__readout">
            Backpack {formatInt(carried)} / {formatInt(capacity)}
          </span>
          <button
            type="button"
            className="sketch-btn eq-miner-pack__sell"
            disabled={!canSell}
            title={sellHint}
            aria-label={sellHint}
            onClick={() => store.dispatch({ type: "sellMiner", minerTierId: tier.id })}
          >
            {canSell && showPayout ? `Sell · +${formatInt(sellValue)} cr` : "Sell"}
          </button>
        </div>
        <div
          className="bar"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={capacity.toNumber()}
          aria-valuenow={carried.toNumber()}
          aria-label={`${tier.displayName} backpack ${isFull ? "full" : `${formatInt(carried)} of ${formatInt(capacity)}`}`}
        >
          <span className="bar-fill" style={{ width: `${fillPct}%` }} />
        </div>
        {isFull && (
          <span className="eq-miner-pack__hint">Backpack full — robot paused. Sell to resume.</span>
        )}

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
        <span className="tip__row"><span>Backpack</span><b>{formatInt(carried)} / {formatInt(capacity)}</b></span>
        <span className="tip__row"><span>Upgrades</span><b>{tier.upgrades.length}</b></span>
      </span>
    </div>
  );
}
