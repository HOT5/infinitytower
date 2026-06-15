import type { Decimal } from "../../lib/decimal";
import { formatInt } from "../../lib/format";

interface AttributeAllocatorProps {
  unspentPoints: Decimal;
  onAllocate: (attr: "str" | "agi" | "int") => void;
  onAutoAllocate: () => void;
}

/**
 * Spend level-up attribute points (US2). Manual +STR/+AGI/+INT plus a one-tap
 * auto/even-split. Hidden when there is nothing to spend.
 */
export function AttributeAllocator({
  unspentPoints,
  onAllocate,
  onAutoAllocate,
}: AttributeAllocatorProps) {
  const hasPoints = unspentPoints.gt(0);
  if (!hasPoints) return null;

  return (
    <div className="allocator" aria-label="Allocate attribute points">
      <span className="allocator__points">{formatInt(unspentPoints)} points</span>
      <div className="allocator__buttons">
        <button type="button" className="sketch-btn" onClick={() => onAllocate("str")}>
          + STR
        </button>
        <button type="button" className="sketch-btn" onClick={() => onAllocate("agi")}>
          + AGI
        </button>
        <button type="button" className="sketch-btn" onClick={() => onAllocate("int")}>
          + INT
        </button>
        <button type="button" className="sketch-btn allocator__auto" onClick={onAutoAllocate}>
          Auto
        </button>
      </div>
    </div>
  );
}
