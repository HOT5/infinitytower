import { AutoMinerCard } from "./AutoMinerCard";
import { fmt } from "./format";
import type { OwnedMinerData, ShaftItem } from "./types";

export interface EquippedPickaxeData {
  displayName: string;
  yieldRange: string;
  hardness: string;
  density: string;
}

export interface NextPickaxeData extends EquippedPickaxeData {
  cost: number;
  canAfford: boolean;
}

export interface EquipmentScreenProps {
  equipped: EquippedPickaxeData | null;
  next?: NextPickaxeData | null;
  ownedMiners?: OwnedMinerData[];
  unlockedShafts?: ShaftItem[];
  onBuyUpgrade?: () => void;
  onAssignShaft?: (tierId: string, shaftId: string | null) => void;
  onBuyMinerUpgrade?: (tierId: string, upgradeId: string) => void;
}

function PickaxeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21 L11 13" /><path d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z" /><path d="M11 13 L12 14" />
    </svg>
  );
}

function StatBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="eq-card__stat">
      <span className="eq-card__stat-label">{label}</span>
      <span className="eq-card__stat-value">{value}</span>
    </div>
  );
}

export function EquipmentScreen({
  equipped,
  next = null,
  ownedMiners = [],
  unlockedShafts = [],
  onBuyUpgrade,
  onAssignShaft,
  onBuyMinerUpgrade,
}: EquipmentScreenProps) {
  if (!equipped) {
    return (
      <div className="eq-screen eq-screen--empty" aria-label="Equipment">
        <p className="eq-empty">No pickaxe equipped.</p>
      </div>
    );
  }

  return (
    <div className="eq-screen" aria-label="Equipment">
      <div className="eq-hero">
        <p className="eq-slot-label">Equipped</p>
        <PickaxeIcon size={48} />
        <span className="eq-card__name">{equipped.displayName}</span>
        <div className="eq-card__stats">
          <StatBlock label="Yield" value={equipped.yieldRange} />
          <StatBlock label="Hardness" value={equipped.hardness} />
          <StatBlock label="Density" value={equipped.density} />
        </div>
      </div>

      {next ? (
        <div className="eq-upgrade-preview">
          <p className="eq-slot-label">Next Upgrade</p>
          <PickaxeIcon size={32} />
          <span className="eq-card__name">{next.displayName}</span>
          <div className="eq-card__stats">
            <StatBlock label="Yield" value={next.yieldRange} />
            <StatBlock label="Hardness" value={next.hardness} />
            <StatBlock label="Density" value={next.density} />
          </div>
          <button
            type="button"
            className={`sketch-btn${next.canAfford ? " sketch-btn--primary" : ""}`}
            onClick={onBuyUpgrade}
            disabled={!next.canAfford}
          >
            Buy · {fmt(next.cost)} cr
          </button>
        </div>
      ) : (
        <div className="eq-upgrade-preview eq-upgrade-preview--maxed">
          <p className="eq-slot-label">Upgrades</p>
          <span className="eq-empty">Max tier reached.</span>
        </div>
      )}

      {ownedMiners.length > 0 && (
        <div className="eq-automation">
          <div className="eq-automation__header">
            <hr className="eq-automation__rule" />
            <span className="eq-automation__label">Automation</span>
            <hr className="eq-automation__rule" />
          </div>
          {ownedMiners.map((miner) => (
            <AutoMinerCard
              key={miner.tierId}
              miner={miner}
              unlockedShafts={unlockedShafts}
              onAssignShaft={onAssignShaft}
              onBuyUpgrade={onBuyMinerUpgrade}
            />
          ))}
        </div>
      )}
    </div>
  );
}
