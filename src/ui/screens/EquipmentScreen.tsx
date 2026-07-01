import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store, selectPlayerStats, selectBaseStats, selectStatsWithPickaxe } from "../../state/store";
import { formatInt } from "../../lib/format";
import { AutoMinerCard } from "../components/AutoMinerCard";
import { STAT_ROWS, formatStat, statBonus, hasBonus, pickaxeDelta } from "../statDisplay";

export function EquipmentScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const pick = content.pickaxes.find((p) => p.id === state.mine.equippedPickaxeId);
  const nextPick = pick ? content.pickaxes.find((p) => p.prereqTierId === pick.id) : undefined;
  const canAfford = nextPick && nextPick.upgradeCost ? state.mine.credits.gte(nextPick.upgradeCost) : false;

  const base = selectBaseStats();
  const effective = selectPlayerStats(state);
  const wouldBe = nextPick ? selectStatsWithPickaxe(state, nextPick.id) : null;
  const upgradeDelta = wouldBe ? pickaxeDelta(effective, wouldBe) : "";

  return (
    <div className="eq-screen" aria-label="Equipment">
      {/* Stat sheet: base + bonus = effective */}
      <div className="stat-sheet sketch-card">
        <div className="stat-sheet__head">
          <span className="stat-sheet__title">Miner Stats</span>
          <span className="stat-sheet__tool">{pick?.displayName ?? "Bare hands"}</span>
        </div>
        <div className="stat-table" role="table" aria-label="Player stats">
          <div className="stat-table__row stat-table__row--head" role="row">
            <span role="columnheader">Stat</span>
            <span role="columnheader">Base</span>
            <span role="columnheader">Bonus</span>
            <span role="columnheader">Effective</span>
          </div>
          {STAT_ROWS.map(({ key, label }) => {
            const bonus = statBonus(key, base, effective);
            const boosted = hasBonus(key, base, effective);
            return (
              <div className="stat-table__row" role="row" key={key}>
                <span className="stat-table__label" role="cell">{label}</span>
                <span className="stat-table__base" role="cell">{formatStat(key, base)}</span>
                <span className={`stat-table__bonus${boosted ? " stat-table__bonus--on" : ""}`} role="cell">
                  {bonus}
                </span>
                <span className={`stat-table__eff${boosted ? " stat-table__eff--on" : ""}`} role="cell">
                  {formatStat(key, effective)}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Next pickaxe upgrade — previews the stat change before buying */}
      {nextPick && nextPick.upgradeCost ? (
        <div className="eq-upgrade-preview">
          <p className="eq-slot-label">Next Upgrade</p>
          <span className="eq-card__name">{nextPick.displayName}</span>
          {upgradeDelta && <p className="eq-upgrade-delta">Δ {upgradeDelta}</p>}
          <button
            type="button"
            className={`sketch-btn${canAfford ? " sketch-btn--primary" : ""}`}
            onClick={() => store.dispatch({ type: "buyUpgrade" })}
            disabled={!canAfford}
          >
            {canAfford
              ? `Buy & equip · ${formatInt(nextPick.upgradeCost)} cr`
              : `Need ${formatInt(nextPick.upgradeCost.sub(state.mine.credits))} more cr`}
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
