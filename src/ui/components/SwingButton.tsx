import { useState } from "react";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";

export interface SwingButtonProps {
  depleted: boolean;
  lastYield: Decimal | null;
  lastChannelName: string | null;
  floatKey: number;
  onSwing: () => void;
  hitsLanded: number;
  hitsRequired: number;
  blockOreName: string | null;
  blockOreId: string | null;
}

export function SwingButton({
  depleted,
  lastYield,
  lastChannelName,
  floatKey,
  onSwing,
}: SwingButtonProps) {
  // Remounting the icon span restarts the CSS swing keyframe per click.
  const [swings, setSwings] = useState(0);
  return (
    <div className="mine-swing-wrap">
      {lastYield && lastYield.gt(0) && lastChannelName && (
        <span className="float-pop" key={floatKey} aria-hidden="true">
          +{formatInt(lastYield)} {lastChannelName.toUpperCase()}
        </span>
      )}
      <button
        type="button"
        className="mine-swing"
        onClick={() => {
          setSwings((n) => n + 1);
          onSwing();
        }}
        aria-label={depleted ? "Depleted" : "Mine"}
      >
        <span key={swings} className={`mine-swing__icon${swings > 0 ? " swinging" : ""}`} aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
            <path d="M3 7c5-3.4 13-3.4 18 0" stroke="#06140d" strokeWidth="2.6" strokeLinecap="round"/>
            <path d="M11 6 17 21" stroke="#06140d" strokeWidth="2.6" strokeLinecap="round"/>
          </svg>
        </span>
        <span className="mine-swing__label">{depleted ? "Depleted" : "Mine"}</span>
      </button>
    </div>
  );
}
