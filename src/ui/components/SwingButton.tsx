/**
 * SwingButton — channel-aware receipt (design-notes.md §4.3, FR-025).
 *
 * 012 → 013: the only change is the receipt copy. The button itself + the
 * float-pop animation are unchanged. Receipt swaps `"+N ore"` → `"+N CHANNEL"`
 * where CHANNEL is the picked ore's `displayName.toUpperCase()` (e.g.
 * `"+3 COPPER"`, `"+5 IRON ORE"`). The picked-channel name comes from
 * `<MineScreen>` scanning the last swing's `yields` map for the single
 * positive entry (resolver guarantees exactly one positive channel per
 * non-depleted swing).
 *
 * 013 → 014: label renamed "Swing" → "Mine" (active state); aria-label
 * follows the same rename. `disabled={depleted}` removed — the button is
 * always interactive; clicking "Depleted" dispatches { type: "swing" } and
 * the engine's ensureRegen stage handles vein regeneration automatically
 * (R-004 in research.md; BC-SB1 in contracts/swing-button.md).
 *
 * Stateless: depleted / lastYield / lastChannelName / floatKey come from
 * the parent's swing-delta tracker. A11y label is "Mine" (active) /
 * "Depleted" (depleted) so smoke tests use getByRole("button",{name:"Mine"}).
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";

export interface SwingButtonProps {
  depleted: boolean;
  lastYield: Decimal | null;
  lastChannelName: string | null;
  floatKey: number;
  onSwing: () => void;
  /** Current block's hit progress — 0 when no block is in progress. */
  hitsLanded: number;
  hitsRequired: number;
  /** Display name + ore id of the block being worked; null when no block. */
  blockOreName: string | null;
  blockOreId: string | null;
}

export function SwingButton({
  depleted,
  lastYield,
  lastChannelName,
  floatKey,
  onSwing,
  hitsLanded,
  hitsRequired,
  blockOreName,
  blockOreId,
}: SwingButtonProps) {
  return (
    <div className="mine-swing-wrap">
      {lastYield && lastYield.gt(0) && lastChannelName && (
        <span className="float-pop" key={floatKey} aria-hidden="true">
          +{formatInt(lastYield)} {lastChannelName.toUpperCase()}
        </span>
      )}
      {hitsRequired > 0 && blockOreName && (
        <div className="mine-block-progress">
          <span className={`vein-channel__dot vein-channel__dot--${blockOreId}`} aria-hidden="true" />
          <span className="mine-block-progress__name">{blockOreName}</span>
          <div
            className="mine-block-progress__bar"
            role="progressbar"
            aria-valuenow={hitsLanded}
            aria-valuemax={hitsRequired}
            aria-label={`${hitsLanded} of ${hitsRequired} hits`}
          >
            <div
              className="mine-block-progress__fill"
              style={{ width: `${Math.min((hitsLanded / hitsRequired) * 100, 100)}%` }}
            />
          </div>
          <span className="mine-block-progress__count">{hitsLanded}/{hitsRequired}</span>
        </div>
      )}
      <button
        type="button"
        className="mine-swing sketch-btn sketch-btn--primary"
        onClick={onSwing}
        aria-label={depleted ? "Depleted" : "Mine"}
      >
        <span className="mine-swing__icon" aria-hidden="true">
          {/* Pickaxe glyph — hand-drawn stroke, picks up --sketch-filter on hover */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 21 L11 13" strokeLinecap="round" />
            <path
              d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M11 13 L12 14" strokeLinecap="round" />
          </svg>
        </span>
        <span className="mine-swing__label">{depleted ? "Depleted" : "Mine"}</span>
      </button>
    </div>
  );
}
