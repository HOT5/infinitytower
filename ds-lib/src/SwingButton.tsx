import { fmt } from "./format";

export interface SwingButtonProps {
  depleted?: boolean;
  /** Positive number triggers the float animation. */
  lastYield?: number | null;
  lastChannelName?: string | null;
  /** Increment to replay the float animation. */
  floatKey?: number;
  hitsLanded?: number;
  hitsRequired?: number;
  blockOreName?: string | null;
  blockOreId?: string | null;
  onSwing?: () => void;
}

export function SwingButton({
  depleted = false,
  lastYield = null,
  lastChannelName = null,
  floatKey = 0,
  hitsLanded = 0,
  hitsRequired = 0,
  blockOreName = null,
  blockOreId = null,
  onSwing,
}: SwingButtonProps) {
  return (
    <div className="mine-swing-wrap">
      {lastYield != null && lastYield > 0 && lastChannelName && (
        <span className="float-pop" key={floatKey} aria-hidden="true">
          +{fmt(lastYield)} {lastChannelName.toUpperCase()}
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
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M3 21 L11 13" strokeLinecap="round" />
            <path d="M9 4 C13 6 17 8 20 11 C18 13 15 14 12 13 C10 11 9 8 9 4 Z" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11 13 L12 14" strokeLinecap="round" />
          </svg>
        </span>
        <span className="mine-swing__label">{depleted ? "Depleted" : "Mine"}</span>
      </button>
    </div>
  );
}
