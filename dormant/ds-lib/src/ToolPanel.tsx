import type { CSSProperties } from "react";
import { fmt } from "./format";
import type { PickaxeItem } from "./types";

export interface ToolPanelProps {
  pickaxes: PickaxeItem[];
  title?: string;
  bare?: boolean;
  onBuy?: () => void;
}

function PickaxeIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 21 L11 13" /><path d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z" /><path d="M11 13 L12 14" />
    </svg>
  );
}

export function ToolPanel({ pickaxes, title = "Equipment", bare = false, onBuy }: ToolPanelProps) {
  return (
    <section className={`mine-tools${bare ? "" : " sketch-card"}`} aria-label="Equipment">
      {!bare && <h2 className="mine-tools__title">{title}</h2>}
      <ul className="mine-tools__list">
        {pickaxes.map((pick, i) => {
          const isEquipped = pick.status === "equipped";
          const isNext = pick.status === "next";
          const isLocked = pick.status === "locked";
          const isAvailable = pick.status === "available";

          return (
            <li
              key={pick.id}
              className={`mine-tools__item${isEquipped ? " mine-tools__item--equipped" : isLocked ? " mine-tools__item--locked" : ""}`}
            >
              <div className="mine-tools__info">
                <span className="mine-tools__rank">{i + 1}</span>
                <div className="mine-tools__info-body">
                  <div className="mine-tools__meta">
                    <span className="mine-tools__name">{pick.displayName}</span>
                    {isEquipped && <span className="mine-tools__equipped-tag">Equipped</span>}
                  </div>
                  <span className="mine-tools__yield">
                    {pick.yieldRange} ore · {pick.hardness} · {pick.density}
                  </span>
                  {isNext && pick.deltaLine && (
                    <span className="mine-tools__delta">{pick.deltaLine}</span>
                  )}
                </div>
              </div>

              {isEquipped && null}
              {isLocked && (
                <span className="mine-tools__lock" aria-label="Locked">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z" />
                  </svg>
                </span>
              )}
              {(isNext || isAvailable) && pick.cost != null && (
                <button
                  type="button"
                  className={`mine-tools__buy sketch-btn${isNext ? " sketch-btn--primary" : ""}`}
                  onClick={onBuy}
                  disabled={isAvailable && !isNext}
                  style={pick.costProgress != null ? ({ "--progress": pick.costProgress.toFixed(3) } as CSSProperties) : undefined}
                  aria-label={`Buy ${pick.displayName} for ${fmt(pick.cost)} cr`}
                >
                  <PickaxeIcon size={16} />
                  {fmt(pick.cost)} cr
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
