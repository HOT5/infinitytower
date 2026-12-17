import { useState } from "react";
import { formatInt } from "../../lib/format";
import type { Decimal } from "../../lib/decimal";
import { OreIcon } from "./OreIcon";
import { FALLBACK_COLORS, ORE_COLORS } from "./oreColors";

export interface FloatItem {
  oreId: string;
  name: string;
  value: Decimal;
}

export interface SwingButtonProps {
  depleted: boolean;
  /** Backpack has zero headroom — mining is blocked until ore is sold (023). */
  full?: boolean;
  floats: FloatItem[];
  floatKey: number;
  onSwing: () => void;
  hitsLanded: number;
  hitsRequired: number;
  blockOreName: string | null;
  blockOreId: string | null;
}

export function SwingButton({
  depleted,
  full,
  floats,
  floatKey,
  onSwing,
}: SwingButtonProps) {
  // Remounting the icon span restarts the CSS swing keyframe per click.
  const [swings, setSwings] = useState(0);
  return (
    <div className="mine-swing-wrap">
      {floats.map((f, i) => (
        <span
          key={`${floatKey}:${f.oreId}`}
          className="float-pop"
          aria-hidden="true"
          style={{
            left: `calc(50% + ${(i - (floats.length - 1) / 2) * 180}px)`,
            top: `${-52 - (i % 2) * 16}px`,
          }}
        >
          <OreIcon oreId={f.oreId} size={30} />
          <span className="float-pop__num" style={{ color: (ORE_COLORS[f.oreId] ?? FALLBACK_COLORS)[0] }}>
            +{formatInt(f.value)}
          </span>{" "}
          <span>{f.name.toUpperCase()}</span>
        </span>
      ))}
      <button
        type="button"
        className="mine-swing"
        disabled={depleted || full}
        onClick={() => {
          setSwings((n) => n + 1);
          onSwing();
        }}
        aria-label={depleted ? "Depleted" : full ? "Backpack full" : "Mine"}
      >
        <span key={swings} className={`mine-swing__icon${swings > 0 ? " swinging" : ""}`} aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none">
            <path d="M3 7c5-3.4 13-3.4 18 0" stroke="#06140d" strokeWidth="2.6" strokeLinecap="round"/>
            <path d="M11 6 17 21" stroke="#06140d" strokeWidth="2.6" strokeLinecap="round"/>
          </svg>
        </span>
        <span className={`mine-swing__label${full && !depleted ? " mine-swing__label--small" : ""}`}>
          {depleted ? "Depleted" : full ? "Backpack Full" : "Mine"}
        </span>
      </button>
      {full && !depleted && (
        <p className="ops-hint mine-swing__hint" role="status">Backpack is full — sell ore to free space.</p>
      )}
    </div>
  );
}
