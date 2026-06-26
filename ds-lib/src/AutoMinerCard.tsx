import type { OwnedMinerData, ShaftItem } from "./types";
import { fmt } from "./format";

export interface AutoMinerCardProps {
  miner: OwnedMinerData;
  unlockedShafts: ShaftItem[];
  onAssignShaft?: (tierId: string, shaftId: string | null) => void;
  onBuyUpgrade?: (tierId: string, upgradeId: string) => void;
}

export function AutoMinerCard({ miner, unlockedShafts, onAssignShaft, onBuyUpgrade }: AutoMinerCardProps) {
  return (
    <div className="eq-miner-card">
      <div className="eq-miner-card__left">
        <span className="eq-miner-card__name">{miner.displayName}</span>
        <span className="eq-miner-card__interval">
          swing every {miner.intervalSec.toFixed(1)}s
          {miner.extraHits > 0 && ` · +${miner.extraHits} hits/swing`}
          {miner.yieldMul > 1 && ` · ×${miner.yieldMul.toFixed(2)} yield`}
        </span>
        <label className="eq-slot-label" htmlFor={`miner-shaft-${miner.tierId}`}>
          Assigned Shaft
        </label>
        <select
          id={`miner-shaft-${miner.tierId}`}
          className="eq-miner__shaft-select"
          value={miner.assignedShaftId ?? ""}
          onChange={(e) => onAssignShaft?.(miner.tierId, e.target.value || null)}
        >
          <option value="">— Unassigned —</option>
          {unlockedShafts.map((s) => (
            <option key={s.id} value={s.id}>{s.displayName}</option>
          ))}
        </select>
      </div>

      <div className="eq-miner-card__right">
        <div className="eq-upgrades">
          {miner.upgrades.map((upg) => (
            <div key={upg.id} className="eq-upgrade-row">
              <span className="eq-upgrade-row__label">{upg.displayName}</span>
              <span className={`eq-upgrade-row__level${upg.level >= upg.maxLevel ? " eq-upgrade-row__level--maxed" : ""}`}>
                {upg.level >= upg.maxLevel ? "MAX" : `Lv ${upg.level}`}
              </span>
              <button
                type="button"
                className={`eq-upgrade-row__buy sketch-btn${upg.canAfford && upg.level < upg.maxLevel ? " sketch-btn--primary" : ""}`}
                disabled={upg.level >= upg.maxLevel || !upg.canAfford}
                onClick={() => onBuyUpgrade?.(miner.tierId, upg.id)}
                aria-label={upg.level >= upg.maxLevel ? `${upg.displayName} maxed` : `Buy ${upg.displayName} for ${upg.costLabel}`}
              >
                {upg.level >= upg.maxLevel ? "Max" : upg.costLabel}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
