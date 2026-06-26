/** ShopScreen — tabbed: Pickaxes | Automation */
import type { CSSProperties } from "react";
import { useState } from "react";
import { useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { ToolPanel } from "../components/ToolPanel";
import { CrawlerDroneIcon, MiningBotIcon, IndustrialRigIcon, QuantumArrayIcon } from "../components/icons";
import { formatInt } from "../../lib/format";
import type { AutoMinerTier } from "../../content/mining";

type ShopTab = "pickaxes" | "automation";

function minerIcon(tier: AutoMinerTier) {
  switch (tier.id) {
    case "crawler":    return <CrawlerDroneIcon />;
    case "mining-bot": return <MiningBotIcon />;
    case "industrial": return <IndustrialRigIcon />;
    case "quantum":    return <QuantumArrayIcon />;
    default:           return null;
  }
}

export function ShopScreen() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const [tab, setTab] = useState<ShopTab>("pickaxes");

  const ownedIds = new Set(state.mine.ownedMiners.map((m) => m.tierId));

  return (
    <div className="shop-screen">
      <nav className="tab-nav shop-tab-nav">
        <ul className="tab-nav__list" role="tablist">
          {(["pickaxes", "automation"] as const).map((t) => (
            <li key={t}>
              <button
                type="button"
                role="tab"
                aria-selected={tab === t}
                className={`tab-nav__item${tab === t ? " tab-nav__item--active" : ""}`}
                onClick={() => setTab(t)}
              >
                {t === "pickaxes" ? "Pickaxes" : "Automation"}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <div className="shop-screen__content">
        {tab === "pickaxes" && (
          <>
            <p className="shop-balance">{formatInt(state.mine.credits)} cr</p>
            <ToolPanel
              bare
              title="Pickaxes"
              pickaxes={content.pickaxes}
              equippedPickaxeId={state.mine.equippedPickaxeId}
              credits={state.mine.credits}
              onBuy={() => store.dispatch({ type: "buyUpgrade" })}
            />
          </>
        )}

        {tab === "automation" && (
          <>
            <p className="shop-balance">{formatInt(state.mine.credits)} cr</p>
            <p className="shop-section-label">Auto Miners — mine ores from an assigned shaft automatically</p>
            <div className="miner-grid">
              {content.autoMiners.map((tier) => {
                const isOwned = ownedIds.has(tier.id);
                const prereqOwned = !tier.prereqTierId || ownedIds.has(tier.prereqTierId);
                const isAvailable = !isOwned && prereqOwned;
                const isLocked = !isOwned && !prereqOwned;
                const canBuy = isAvailable && state.mine.credits.gte(tier.cost);
                const ratio = isAvailable && !canBuy
                  ? Math.min(1, Math.max(0, state.mine.credits.div(tier.cost).toNumber()))
                  : null;

                return (
                  <div
                    key={tier.id}
                    className={`miner-card${isOwned ? " miner-card--owned" : isLocked ? " miner-card--locked" : " miner-card--available"}`}
                  >
                    <span className={`miner-card__icon${isLocked ? " miner-card__icon--locked" : ""}`} aria-hidden="true">
                      {minerIcon(tier)}
                    </span>
                    <span className="miner-card__name">{tier.displayName}</span>
                    <span className="miner-card__rate">swing every {tier.swingIntervalMs / 1000}s</span>
                    {isOwned ? (
                      <span className="mine-tools__equipped-tag">Owned</span>
                    ) : isLocked ? (
                      <span className="miner-card__lock" aria-label="Locked">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
                          <path d="M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z" />
                        </svg>
                        {formatInt(tier.cost)} cr
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`mine-tools__buy sketch-btn${canBuy ? " sketch-btn--primary" : ""}`}
                        onClick={() => store.dispatch({ type: "buyAutoMiner" })}
                        disabled={!canBuy}
                        aria-label={`Buy ${tier.displayName}`}
                        style={ratio !== null ? ({ ["--progress"]: ratio.toFixed(3) } as CSSProperties) : undefined}
                      >
                        Buy · {formatInt(tier.cost)} cr
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
