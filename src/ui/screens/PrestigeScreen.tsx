import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import { xpProgress } from "../../engine/mining/xp";
import { automationViews, PRESTIGE_MIN_LEVEL, prestigePointsForLevel } from "../../engine/prestige";
import { xpFillPercent } from "../../lib/format";

export function PrestigeScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const xp = xpProgress(state.mine.miningXp ?? ZERO);
  const prestige = state.mine.prestige ?? { points: 0, ownedUpgradeIds: [], hasPrestiged: false };
  const eligible = xp.level >= PRESTIGE_MIN_LEVEL;
  const grant = eligible ? prestigePointsForLevel(xp.level) : 0;
  const xpPct = xp.nextLevelXp === null ? 100 : xpFillPercent(xp.intoLevel, xp.nextLevelXp);
  const autoViews = automationViews(state, content);

  return (
    <section className="prestige-screen" aria-label="Prestige">
      <div className="prestige-header panel-face">
        <span className="prestige-header__label">Prestige</span>
        <span className="prestige-header__points">{prestige.points} pt{prestige.points === 1 ? "" : "s"} available</span>
        <span className="prestige-header__level">
          Mining level {xp.level} · {Math.round(xpPct)}% to next
        </span>
        <span className="prestige-header__note">
          Prestige resets mining XP only — your level returns to 1. Pickaxes, shafts,
          research and auto-miners stay.
        </span>
      </div>

      <div className="prestige-body">
        <div className="prestige-cta panel-face">
          <div className="furn-section__head">
            <span className="furn-section__eyebrow eyebrow">Prestige</span>
          </div>
          <button
            type="button"
            className="mine-prestige-btn"
            disabled={!eligible}
            onClick={() => store.dispatch({ type: "prestige" })}
            aria-label={
              eligible
                ? `Prestige — grant ${grant} prestige point${grant === 1 ? "" : "s"}`
                : `Prestige requires Mining level ${PRESTIGE_MIN_LEVEL}`
            }
          >
            {eligible
              ? `Prestige — grant ${grant} point${grant === 1 ? "" : "s"}`
              : `Prestige — requires level ${PRESTIGE_MIN_LEVEL}`}
          </button>
          <p className="prestige-cta__detail">
            {eligible
              ? "Resets XP to level 1 and grants prestige points."
              : `Reach Mining level ${PRESTIGE_MIN_LEVEL} to prestige. You are ${xp.level}.`}
          </p>
        </div>

        <div className="automation-tree" aria-label="Automation tree">
          <div className="automation-tree__head">
            <span className="eyebrow">Automation tree</span>
            <span className="automation-tree__points">{prestige.points} pts</span>
          </div>
          {autoViews[0]?.locked && (
            <p className="automation-tree__locked-note">Prestige to unlock — automation tree unlocks on first prestige.</p>
          )}
          <ul className="automation-tree__list">
            {autoViews.map(({ upgrade, owned, affordable, locked }) => (
              <li
                key={upgrade.id}
                className={`automation-tree__row${owned ? " automation-tree__row--owned" : ""}${locked ? " automation-tree__row--locked" : ""}`}
              >
                <div className="automation-tree__info">
                  <span className="automation-tree__name">{upgrade.displayName}</span>
                  <span className="automation-tree__desc">{upgrade.description}</span>
                </div>
                <span className="automation-tree__cost">
                  {owned ? "Owned" : `${upgrade.cost} pt${upgrade.cost === 1 ? "" : "s"}`}
                </span>
                <button
                  type="button"
                  className="automation-tree__buy"
                  disabled={locked || owned || !affordable}
                  onClick={() => store.dispatch({ type: "buyAutomationUpgrade", upgradeId: upgrade.id })}
                  aria-label={
                    owned
                      ? `${upgrade.displayName} — already owned`
                      : locked
                        ? `${upgrade.displayName} — locked until first prestige`
                        : affordable
                          ? `Buy ${upgrade.displayName} for ${upgrade.cost} prestige point${upgrade.cost === 1 ? "" : "s"}`
                          : `${upgrade.displayName} — need ${upgrade.cost} prestige points`
                  }
                >
                  {owned ? "Owned" : locked ? "Locked" : affordable ? "Buy" : "Need pts"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
