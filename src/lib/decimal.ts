/**
 * Sole wrapper around break_infinity.js (Constitution III).
 *
 * No other module in the codebase may import `break_infinity.js` directly.
 * The rest of the app imports `Decimal` (the type/class) and `d()` (a builder)
 * from here, so the big-number dependency can be swapped later (e.g. to
 * break_eternity.js) by editing only this file.
 */
import Decimal from "break_infinity.js";

export { Decimal };

/** Anything that can be turned into a Decimal. */
export type DecimalSource = Decimal | number | string;

/** Build a Decimal from a number/string/Decimal. The canonical constructor. */
export function d(value: DecimalSource): Decimal {
  return new Decimal(value);
}

/** Convenience constant. */
export const ZERO: Decimal = d(0);

/** Convenience constant. */
export const ONE: Decimal = d(1);
