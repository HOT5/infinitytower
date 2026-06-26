import { useState } from "react";
import type { CSSProperties } from "react";
import { ToolPanel } from "./ToolPanel";
import { fmt } from "./format";
import type { PickaxeItem, MinerTierItem } from "./types";

type ShopTab = "pickaxes" | "automation";

function MinerIcon({ tierId }: { tierId: string }) {
  // Simple SVG placeholders matching the game's icon style
  switch (tierId) {
    case "crawler":
      return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="10" r="4"/><path d="M6 20 L8 14 M18 20 L16 14 M12 14 v6"/></svg>;
    case "mining-bot":
      return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="7" y="6" width="10" height="8" rx="1"/><path d="M9 6 V4 M15 6 V4 M5 14 h14 M8 18 v-4 M16 18 v-4 M10 9 h4"/></svg>;
    case "industrial":
      return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="10" width="16" height="8" rx="1"/><path d="M4 14 h16 M8 10 V6 M12 10 V4 M16 10 V6 M7 18 v2 M17 18 v2"/></svg>;
    default:
      return <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M8 12 h8 M12 8 v8"/></svg>;
  }
}

export interface ShopScreenProps {
  credits: number;
  pickaxes: PickaxeItem[];
  miners: MinerTierItem[];
  onBuyPickaxe?: () => void;
  onBuyMiner?: (tierId: string) => void;
}

export function ShopScreen({ credits, pickaxes, miners, onBuyPickaxe, onBuyMiner }: ShopScreenProps) {
  const [tab, setTab] = useState<ShopTab>("pickaxes");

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
            <p className="shop-balance">{fmt(credits)} cr</p>
            <ToolPanel bare pickaxes={pickaxes} onBuy={onBuyPickaxe} />
          </>
        )}

        {tab === "automation" && (
          <>
            <p className="shop-balance">{fmt(credits)} cr</p>
            <p className="shop-section-label">Auto Miners — mine ores from an assigned shaft automatically</p>
            <div className="miner-grid">
              {miners.map((tier) => {
                const isOwned = tier.status === "owned";
                const isLocked = tier.status === "locked";
                const isAvailable = tier.status === "available";
                const canBuy = isAvailable; // affordability already baked into status for display

                return (
                  <div
                    key={tier.id}
                    className={`miner-card${isOwned ? " miner-card--owned" : isLocked ? " miner-card--locked" : ""}`}
                  >
                    <span className={`miner-card__icon${isLocked ? " miner-card__icon--locked" : ""}`} aria-hidden="true">
                      <MinerIcon tierId={tier.id} />
                    </span>
                    <span className="miner-card__name">{tier.displayName}</span>
                    <span className="miner-card__rate">swing every {tier.swingIntervalSec}s</span>
                    {isOwned ? (
                      <span className="mine-tools__equipped-tag">Owned</span>
                    ) : isLocked ? (
                      <span className="miner-card__lock" aria-label="Locked">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" width="18" height="18">
                          <path d="M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z" />
                        </svg>
                        {fmt(tier.cost)} cr
                      </span>
                    ) : (
                      <button
                        type="button"
                        className={`mine-tools__buy sketch-btn${canBuy ? " sketch-btn--primary" : ""}`}
                        onClick={() => onBuyMiner?.(tier.id)}
                        disabled={!canBuy}
                        aria-label={`Buy ${tier.displayName}`}
                        style={tier.costProgress != null ? ({ "--progress": tier.costProgress.toFixed(3) } as CSSProperties) : undefined}
                      >
                        Buy · {fmt(tier.cost)} cr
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
