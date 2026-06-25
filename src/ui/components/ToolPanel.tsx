/**
 * ToolPanel — vertical list of every pickaxe tier (design-notes.md §4.4).
 *
 * Stateless: takes the full pickaxe ladder, the currently-equipped id, the
 * player's credit balance, and `onBuy()`. Per-row state (equipped / next-up /
 * locked) is derived inline as a pure predicate over props — no separate
 * selector module (Principle X ponytail, rung 3).
 *
 * 019 polish: rank badge, Δ line on the next-up row, human-readable threshold
 * words, cost-progress rule under the disabled Buy button, and a distinct
 * locked treatment (dashed + lock glyph). Engine/store/save untouched.
 */
import type { CSSProperties } from "react";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import { HARDNESS_LABELS, DENSITY_LABELS, type PickaxeTier } from "../../content/mining";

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

function deltaLine(equipped: PickaxeTier, next: PickaxeTier): string | null {
  const dyMin = next.yieldMin.minus(equipped.yieldMin).toNumber();
  const dyMax = next.yieldMax.minus(equipped.yieldMax).toNumber();
  const dh = next.maxHardnessTier !== equipped.maxHardnessTier;
  const dd = next.maxDensityTier !== equipped.maxDensityTier;
  const parts: string[] = [];
  if (dyMin !== 0 || dyMax !== 0) {
    const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);
    parts.push(`${sign(dyMin)}–${sign(dyMax)}/swing`);
  }
  if (dh) parts.push(`H${equipped.maxHardnessTier}→H${next.maxHardnessTier}`);
  if (dd) parts.push(`D${equipped.maxDensityTier}→D${next.maxDensityTier}`);
  if (parts.length === 0) return null;
  return `Δ ${parts.join(" · ")}`;
}

export function ToolPanel({ pickaxes, equippedPickaxeId, credits, onBuy }: ToolPanelProps) {
  const equipped = pickaxes.find((t) => t.id === equippedPickaxeId);
  const nextTier = pickaxes.find((t) => t.prereqTierId === equippedPickaxeId);

  return (
    <section className="mine-tools sketch-card" aria-label="Equipment">
      <h2 className="mine-tools__title">Equipment</h2>
      {equipped && (
        <p className="mine-tools__summary">
          Equipped cap: {HARDNESS_LABELS[equipped.maxHardnessTier] ?? `H${equipped.maxHardnessTier}`} ·{" "}
          {DENSITY_LABELS[equipped.maxDensityTier] ?? `D${equipped.maxDensityTier}`}
          {nextTier ? ` · Next: ${nextTier.displayName}` : " · Max tier"}
        </p>
      )}
      <ul className="mine-tools__list">
        {pickaxes.map((tier) => {
          const tierEquipped = tier.id === equippedPickaxeId;
          const isNextUp =
            !tierEquipped && tier.prereqTierId === equippedPickaxeId && tier.upgradeCost !== undefined;
          const locked = !tierEquipped && !isNextUp;
          const buyable = isNextUp && credits.gte(tier.upgradeCost!);
          const itemClass =
            "mine-tools__item" +
            (tierEquipped ? " mine-tools__item--equipped" : locked ? " mine-tools__item--locked" : "");
          const delta = isNextUp && equipped ? deltaLine(equipped, tier) : null;
          const ratio =
            isNextUp && !buyable
              ? Math.min(1, Math.max(0, credits.div(tier.upgradeCost!).toNumber()))
              : null;

          return (
            <li key={tier.id} className={itemClass}>
              <div className="mine-tools__info">
                <span className="mine-tools__rank" aria-label={`Tier ${tier.tier}`}>
                  {tier.tier}
                </span>
                <div className="mine-tools__info-body">
                  <span className="mine-tools__name">{tier.displayName}</span>
                  <span className="mine-tools__meta">
                    <span className="mine-tools__yield">
                      {formatInt(tier.yieldMin)}–{formatInt(tier.yieldMax)}/swing
                    </span>
                    <span className="mine-tools__thresholds">
                      {HARDNESS_LABELS[tier.maxHardnessTier] ?? `H${tier.maxHardnessTier}`} ·{" "}
                      {DENSITY_LABELS[tier.maxDensityTier] ?? `D${tier.maxDensityTier}`}
                      <sub>
                        H{tier.maxHardnessTier}/D{tier.maxDensityTier}
                      </sub>
                    </span>
                  </span>
                  {delta && <p className="mine-tools__delta">{delta}</p>}
                </div>
              </div>
              {tierEquipped ? (
                <span className="mine-tools__equipped-tag">Equipped</span>
              ) : locked ? (
                <span className="mine-tools__lock" aria-label="Locked">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M8 11 V8 a4 4 0 0 1 8 0 v3 M6 11 h12 v9 H6 z" />
                  </svg>
                </span>
              ) : tier.upgradeCost ? (
                <button
                  type="button"
                  className={`mine-tools__buy sketch-btn${buyable ? " sketch-btn--primary" : ""}`}
                  onClick={onBuy}
                  disabled={!buyable}
                  aria-label={`Buy ${tier.displayName}`}
                  style={ratio !== null ? ({ ["--progress" as string]: ratio.toFixed(3) } as CSSProperties) : undefined}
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
