/**
 * SwingButton — the hero affordance (design-notes.md §5).
 *
 * Stateless: takes `depleted`, `lastYield` + `floatKey` (so each new swing
 * remounts the float-pop element and re-runs the keyframe), and an `onSwing`
 * callback. The store binding happens in `<MineScreen>`.
 *
 * A11y: `aria-label="Swing"` so the smoke test can click by role+name; the
 * label text inside the button changes to "Depleted" when the vein is empty
 * so screen readers + sighted users get the same signal.
 */
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";

export interface SwingButtonProps {
  depleted: boolean;
  /** Ore yielded by the most recent swing; null = no swing yet this session. */
  lastYield: Decimal | null;
  /**
   * Monotonically-increasing key bumped on every swing so the float-pop
   * element remounts and the keyframe replays even if the yield is the same
   * (e.g. two consecutive 2s). React's key-based remount is the cleanest way
   * to retrigger a CSS animation without imperative DOM access.
   */
  floatKey: number;
  onSwing: () => void;
}

export function SwingButton({ depleted, lastYield, floatKey, onSwing }: SwingButtonProps) {
  return (
    <div className="mine-swing-wrap">
      {lastYield && lastYield.gt(0) && (
        <span className="float-pop" key={floatKey} aria-hidden="true">
          +{formatInt(lastYield)} ore
        </span>
      )}
      <button
        type="button"
        className="mine-swing sketch-btn"
        onClick={onSwing}
        disabled={depleted}
        aria-label="Swing"
        aria-disabled={depleted}
      >
        <span className="mine-swing__icon" aria-hidden="true">
          {/* Pickaxe glyph — hand-drawn stroke, picks up --sketch-filter on hover */}
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path
              d="M3 21 L11 13"
              strokeLinecap="round"
            />
            <path
              d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M11 13 L12 14"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="mine-swing__label">{depleted ? "Depleted" : "Swing"}</span>
      </button>
    </div>
  );
}
