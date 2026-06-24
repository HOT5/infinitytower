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
  /** Ore yielded by the most recent swing; null = no swing yet this session. */
  lastYield: Decimal | null;
  /** Display name of the picked channel for the most recent swing; null
   *  alongside `lastYield: null` (no swing yet OR last swing was a depleted
   *  no-op). Receipt is suppressed when either is null. */
  lastChannelName: string | null;
  /** Monotonically-increasing key bumped on every swing so the float-pop
   *  element remounts and the keyframe replays even if the yield is the
   *  same as the previous swing's. */
  floatKey: number;
  onSwing: () => void;
}

export function SwingButton({
  depleted,
  lastYield,
  lastChannelName,
  floatKey,
  onSwing,
}: SwingButtonProps) {
  return (
    <div className="mine-swing-wrap">
      {lastYield && lastYield.gt(0) && lastChannelName && (
        <span className="float-pop" key={floatKey} aria-hidden="true">
          +{formatInt(lastYield)} {lastChannelName.toUpperCase()}
        </span>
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
