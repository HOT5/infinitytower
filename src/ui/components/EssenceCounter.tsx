import type { Decimal } from "../../lib/decimal";
import { formatDecimal } from "../../lib/format";

interface EssenceCounterProps {
  essence: Decimal;
  perSecond: Decimal;
}

/** Displays the current Essence balance + live per-second rate (FR-001, US2). */
export function EssenceCounter({ essence, perSecond }: EssenceCounterProps) {
  return (
    <div className="essence" aria-live="polite">
      <span className="essence__value">{formatDecimal(essence)}</span>
      <span className="essence__label">Essence</span>
      <span className="essence__rate">{formatDecimal(perSecond)}/s</span>
    </div>
  );
}
