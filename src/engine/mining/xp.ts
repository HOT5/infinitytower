/**
 * Mining XP curve (036 — pure gameplay math, Constitution IV).
 *
 * RuneScape level curve (FR-010): `xpForLevel(L) = floor((1/4) ×
 * Σ_{l=1..L-1} floor(l + 300 × 2^(l/7)))`. Thresholds are precomputed ONCE
 * at module load into a frozen native-number table (index = level; every
 * partial sum ≪ 2^53, so the accumulation is exact; the double-based floor
 * matches the published formula's own arithmetic — research R5). Checkpoints
 * pinned by tests (contracts/mining-xp.md §3): level 1 = 0, level 2 = 83,
 * level 99 = 13,034,431.
 *
 * PURE: no `Math.random`, no `Date.now`, no state mutation — deterministic by
 * construction. The display level is a native number ONLY as the bounded 1–99
 * display value (repo bounded-ratio exemption precedent: `hitsLanded`,
 * `rareFreq`, `tierBand`); XP math itself stays Decimal (Constitution III).
 * Level is derived at display time and NEVER persisted (FR-013).
 */
import { d, type Decimal } from "../../lib/decimal";

/** Display-level cap (RS convention); XP keeps accumulating beyond for
 *  virtual-level headroom (spec Assumptions). */
export const MAX_LEVEL = 99;

/** Frozen cumulative-XP threshold table; index = level (1–99; entry 0 unused). */
export const LEVEL_XP: readonly number[] = (() => {
  const table: number[] = new Array<number>(MAX_LEVEL + 1).fill(0);
  let sum = 0;
  table[1] = 0; // empty sum
  for (let l = 1; l < MAX_LEVEL; l++) {
    sum += Math.floor(l + 300 * Math.pow(2, l / 7));
    table[l + 1] = Math.floor(sum / 4);
  }
  return Object.freeze(table);
})();

/** Total XP required to REACH `level` (clamped to the 1–99 display range). */
export function xpForLevel(level: number): Decimal {
  const clamped = Math.min(Math.max(Math.trunc(level), 1), MAX_LEVEL);
  return d(LEVEL_XP[clamped]);
}

/** Largest level L ∈ [1, 99] with `xp ≥ xpForLevel(L)` — frozen-table scan
 *  (≤ 99 Decimal comparisons); XP above the level-99 threshold keeps level 99. */
export function miningLevelFromXp(xp: Decimal): number {
  for (let l = MAX_LEVEL; l >= 2; l--) {
    if (xp.gte(d(LEVEL_XP[l]))) return l;
  }
  return 1;
}

export interface XpProgress {
  /** Derived display level, 1–99. */
  level: number;
  /** XP earned INTO the current level (`xp − xpForLevel(level)`). */
  intoLevel: Decimal;
  /** Threshold of the next level; `null` at 99 → UI shows MAX (RS convention). */
  nextLevelXp: Decimal | null;
}

/** Display helper for the mine screen's XP bar (research R8): current-level
 *  progress + the next threshold. Pure; no engine state involved. */
export function xpProgress(xp: Decimal): XpProgress {
  const level = miningLevelFromXp(xp);
  return {
    level,
    intoLevel: xp.sub(xpForLevel(level)),
    nextLevelXp: level < MAX_LEVEL ? xpForLevel(level + 1) : null,
  };
}