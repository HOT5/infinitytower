import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { HARDNESS_LABELS, DENSITY_LABELS } from "../../content/mining";
import { formatInt } from "../../lib/format";
import { AutoMinerCard } from "../components/AutoMinerCard";

export function EquipmentScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const pick = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  const nextPick = pick ? content.pickaxes.find((p) => p.prereqTierId === pick.id) : undefined;
  const canAfford = nextPick && nextPick.upgradeCost ? state.mine.credits.gte(nextPick.upgradeCost) : false;

  if (!pick) {
    return (
      <div className="eq-screen eq-screen--empty" aria-label="Equipment">
        <p className="eq-empty">No pickaxe equipped.</p>
      </div>
    );
  }

  return (
    <div className="eq-screen" aria-label="Equipment">
      {/* Equipped card */}
      <div className="eq-hero">
        <p className="eq-slot-label">Equipped</p>
        <span className="eq-card__name">{pick.displayName}</span>
        <div className="eq-card__stats">
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Yield</span>
            <span className="eq-card__stat-value">{formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)} ore</span>
          </div>
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Hardness</span>
            <span className="eq-card__stat-value">{HARDNESS_LABELS[pick.maxHardnessTier] ?? `H${pick.maxHardnessTier}`}</span>
          </div>
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Density</span>
            <span className="eq-card__stat-value">{DENSITY_LABELS[pick.maxDensityTier] ?? `D${pick.maxDensityTier}`}</span>
          </div>
        </div>
      </div>

      {/* Next upgrade card */}
      {nextPick ? (
        <div className="eq-upgrade-preview">
          <p className="eq-slot-label">Next Upgrade</p>
          <span className="eq-card__name">{nextPick.displayName}</span>
          <div className="eq-card__stats">
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Yield</span>
              <span className="eq-card__stat-value">{formatInt(nextPick.yieldMin)}–{formatInt(nextPick.yieldMax)} ore</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Hardness</span>
              <span className="eq-card__stat-value">{HARDNESS_LABELS[nextPick.maxHardnessTier] ?? `H${nextPick.maxHardnessTier}`}</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Density</span>
              <span className="eq-card__stat-value">{DENSITY_LABELS[nextPick.maxDensityTier] ?? `D${nextPick.maxDensityTier}`}</span>
            </div>
            <div className="eq-card__stat" style={{ border: "none", paddingBottom: 0 }}>
              <span className="eq-card__stat-label">Cost</span>
              <span className="eq-card__stat-value">{formatInt(nextPick.upgradeCost!)} cr</span>
            </div>
          </div>
          <button
            type="button"
            className={`sketch-btn${canAfford ? " sketch-btn--primary" : ""}`}
            onClick={() => store.dispatch({ type: "buyUpgrade" })}
            disabled={!canAfford}
          >
            {canAfford
              ? `Buy & equip · ${formatInt(nextPick.upgradeCost!)} cr`
              : `Need ${formatInt(nextPick.upgradeCost!.sub(state.mine.credits))} more cr`}
          </button>
        </div>
      ) : (
        <div className="eq-upgrade-preview eq-upgrade-preview--maxed">
          <p className="eq-slot-label">Upgrades</p>
          <span className="eq-card__name" style={{ color: "var(--mut)" }}>Max tier</span>
          <p className="eq-empty">All pickaxe upgrades owned.</p>
        </div>
      )}

      {/* Automation section */}
      {state.mine.ownedMiners.length > 0 && (
        <div className="eq-automation">
          <div className="eq-automation__header">
            <hr className="eq-automation__rule" />
            <span className="eq-automation__label">Automation</span>
            <hr className="eq-automation__rule" />
          </div>
          <div className="eq-automation__grid">
            {state.mine.ownedMiners.map((miner) => {
              const tier = content.autoMiners.find((t) => t.id === miner.tierId);
              if (!tier) return null;
              return <AutoMinerCard key={miner.tierId} miner={miner} tier={tier} state={state} />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}
