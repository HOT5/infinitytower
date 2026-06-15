import type { Decimal } from "../../lib/decimal";
import { formatInt } from "../../lib/format";

interface SpiritStonesCounterProps {
  stones: Decimal;
}

/** Spirit Stones balance (US3) — loot currency; no spender ships this feature. */
export function SpiritStonesCounter({ stones }: SpiritStonesCounterProps) {
  return (
    <div className="spirit-stones" aria-label="Spirit Stones">
      <span className="spirit-stones__value">{formatInt(stones)}</span>
      <span className="spirit-stones__label">Spirit Stones</span>
    </div>
  );
}
