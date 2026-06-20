/**
 * Display formatting for Decimal values (Constitution III: UI formats for display only).
 *
 * Guarantees a compact, human-readable string for any valid Decimal and NEVER emits
 * "NaN" or "Infinity" (SC-002), even for astronomically large magnitudes (≥ 1e1000).
 */
import { Decimal } from "./decimal";

// Short-scale suffixes for the "standard" range. Index n covers 10^(3n).
const SUFFIXES = ["", "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No"];

/**
 * Format a Decimal for compact display.
 * - |x| < 1000          → plain number (integers exact; fractions to `decimals` places)
 * - 1000 ≤ |x| < 1e33   → short suffix, e.g. "1.5K", "2M", "1T"
 * - |x| ≥ 1e33          → scientific notation, e.g. "1.23e45", "1e1000"
 */
export function formatDecimal(value: Decimal, decimals = 2): string {
  // Defensive: valid economy math never produces non-finite parts, but guard so the
  // UI can never render NaN/Infinity (SC-002).
  if (!Number.isFinite(value.mantissa) || !Number.isFinite(value.exponent)) {
    return "0";
  }

  const sign = value.sign();
  if (sign === 0) return "0";

  const negative = sign < 0;
  const abs = value.abs();
  const text = formatPositive(abs, decimals);
  return negative ? `-${text}` : text;
}

function formatPositive(abs: Decimal, decimals: number): string {
  // Below 1000: standard notation.
  if (abs.lt(1000)) {
    const n = abs.toNumber();
    if (Number.isInteger(n)) return n.toString();
    return trimZeros(n.toFixed(decimals));
  }

  const exp = abs.exponent; // floor(log10(abs)); value = mantissa * 10^exp
  const tier = Math.floor(exp / 3);

  // Suffix range.
  if (tier < SUFFIXES.length) {
    const scaled = abs.div(Decimal.pow(10, tier * 3)).toNumber();
    return `${trimZeros(scaled.toFixed(decimals))}${SUFFIXES[tier]}`;
  }

  // Scientific notation for very large magnitudes.
  return `${trimZeros(abs.mantissa.toFixed(decimals))}e${exp}`;
}

/** "1.50" -> "1.5", "2.00" -> "2". */
function trimZeros(s: string): string {
  return s.includes(".") ? s.replace(/\.?0+$/, "") : s;
}

/**
 * Format a Decimal as a whole-number string for compact display (HP, MP, XP, Spirit
 * Stones). Reuses {@link formatDecimal} with no fractional places so small values render
 * as exact integers ("100", "42") and large ones use suffix/scientific notation. Never
 * emits "NaN"/"Infinity" (SC-002, SC-006).
 */
export function formatInt(value: Decimal): string {
  return formatDecimal(value, 0);
}

/**
 * Format a "current / max" pair for resource bars, e.g. "84 / 100". Both sides use
 * {@link formatInt} so they stay compact and finite at any magnitude.
 */
export function formatPair(current: Decimal, max: Decimal): string {
  return `${formatInt(current)} / ${formatInt(max)}`;
}

/**
 * Fill percentage (0–100) for a progress bar, e.g. XP toward the next level (feature 007).
 * Guards a non-positive max and never overflows past 100. Display-only: converts to a native
 * number for the bar, gameplay math stays Decimal (Constitution III).
 */
export function xpFillPercent(current: Decimal, max: Decimal): number {
  if (max.lte(0)) return 0;
  return Math.min(100, current.div(max).toNumber() * 100);
}
