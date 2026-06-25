/** EquipmentScreen — 2-column: hero card (equipped) + upgrade preview. */
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { HARDNESS_LABELS, DENSITY_LABELS } from "../../content/mining";
import { formatInt } from "../../lib/format";
import { PickaxeIcon } from "../components/icons";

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
      <div className="eq-hero">
        <p className="eq-slot-label">Equipped</p>
        <PickaxeIcon size={48} />
        <span className="eq-card__name">{pick.displayName}</span>
        <div className="eq-card__stats">
          <div className="eq-card__stat">
            <span className="eq-card__stat-label">Yield</span>
            <span className="eq-card__stat-value">{formatInt(pick.yieldMin)}–{formatInt(pick.yieldMax)}/swing</span>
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

      {nextPick ? (
        <div className="eq-upgrade-preview">
          <p className="eq-slot-label">Next Upgrade</p>
          <PickaxeIcon size={32} />
          <span className="eq-card__name">{nextPick.displayName}</span>
          <div className="eq-card__stats">
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Yield</span>
              <span className="eq-card__stat-value">{formatInt(nextPick.yieldMin)}–{formatInt(nextPick.yieldMax)}/swing</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Hardness</span>
              <span className="eq-card__stat-value">{HARDNESS_LABELS[nextPick.maxHardnessTier] ?? `H${nextPick.maxHardnessTier}`}</span>
            </div>
            <div className="eq-card__stat">
              <span className="eq-card__stat-label">Density</span>
              <span className="eq-card__stat-value">{DENSITY_LABELS[nextPick.maxDensityTier] ?? `D${nextPick.maxDensityTier}`}</span>
            </div>
          </div>
          <button
            type="button"
            className={`sketch-btn${canAfford ? " sketch-btn--primary" : ""}`}
            onClick={() => store.dispatch({ type: "buyUpgrade" })}
            disabled={!canAfford}
          >
            Buy · {formatInt(nextPick.upgradeCost!)} cr
          </button>
        </div>
      ) : (
        <div className="eq-upgrade-preview eq-upgrade-preview--maxed">
          <p className="eq-slot-label">Upgrades</p>
          <span className="eq-empty">Max tier reached.</span>
        </div>
      )}
    </div>
  );
}
