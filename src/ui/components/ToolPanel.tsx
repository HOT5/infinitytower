/**
 * ToolPanel — vertical list of every pickaxe tier (design-notes.md §4.4).
 *
 * Stateless: takes the full pickaxe ladder, the currently-equipped id, the
 * player's credit balance, and `onBuy(pickaxeId)`. Per-row state (equipped /
 * buyable / locked) is derived inline as a pure predicate over props — no
 * separate selector module (Principle X ponytail, rung 3).
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import type { PickaxeTier } from "../../content/mining";

export interface ToolPanelProps {
  pickaxes: PickaxeTier[];
  equippedPickaxeId: string;
  credits: Decimal;
  /**
   * Triggered when the player taps an enabled "Buy" button. The engine
   * derives the actual tier-to-buy from `state.mine.equippedPickaxeId` via
   * the prereq chain (contracts/economy.md §2), so the panel does not need
   * to pass the tier id — only the buy intent.
   */
  onBuy: () => void;
}

export function ToolPanel({ pickaxes, equippedPickaxeId, credits, onBuy }: ToolPanelProps) {
  const equipped = pickaxes.find((t) => t.id === equippedPickaxeId);
  const nextTier = pickaxes.find((t) => t.prereqTierId === equippedPickaxeId);
  const isBuyable = (tier: PickaxeTier): boolean => {
    if (!tier.upgradeCost) return false; // starter has no cost; never "buyable"
    if (tier.prereqTierId !== equippedPickaxeId) return false; // chain must be next-up
    return credits.gte(tier.upgradeCost);
  };

  return (
    <section className="mine-tools sketch-card" aria-label="Equipment">
      <h2 className="mine-tools__title">Equipment</h2>
      {equipped && (
        <p className="mine-tools__summary">
          Equipped cap: H{equipped.maxHardnessTier}/D{equipped.maxDensityTier}
          {nextTier ? ` · Next: ${nextTier.displayName}` : " · Max tier"}
        </p>
      )}
      <ul className="mine-tools__list">
        {pickaxes.map((tier) => {
          const tierEquipped = tier.id === equippedPickaxeId;
          const buyable = isBuyable(tier);
          const itemClass =
            "mine-tools__item" +
            (tierEquipped
              ? " mine-tools__item--equipped"
              : buyable
                ? ""
                : " mine-tools__item--locked");
          return (
            <li key={tier.id} className={itemClass}>
              <div className="mine-tools__info">
                <span className="mine-tools__name">{tier.displayName}</span>
                <span className="mine-tools__meta">
                  <span className="mine-tools__yield">
                    {formatInt(tier.yieldMin)}–{formatInt(tier.yieldMax)}/swing
                  </span>
                  <span className="mine-tools__thresholds">
                    H{tier.maxHardnessTier}/D{tier.maxDensityTier}
                  </span>
                </span>
              </div>
              {tierEquipped ? (
                <span className="mine-tools__equipped-tag">Equipped</span>
              ) : tier.upgradeCost ? (
                <button
                  type="button"
                  className={`mine-tools__buy sketch-btn${buyable ? " sketch-btn--primary" : ""}`}
                  onClick={onBuy}
                  disabled={!buyable}
                  aria-label={`Buy ${tier.displayName}`}
                >
                  <span className="sketch-btn__icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 14 L12 8 L18 14" />
                    </svg>
                  </span>
                  Buy · {formatInt(tier.upgradeCost)} cr
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
