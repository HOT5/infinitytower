/**
 * Player-stat display helpers (022) — presentation-only formatting shared by the
 * Equipment stat table and the pickaxe delta previews. No gameplay math here;
 * effective values come from `computePlayerStats` via the store selectors.
 */
import type { PlayerStats } from "../engine/mining/stats";
import { HARDNESS_LABELS, DENSITY_LABELS } from "../content/mining";
import { formatInt } from "../lib/format";

/** Rows of the stat table, in display order. */
export const STAT_ROWS = [
  { key: "hitPower", label: "Hit Power" },
  { key: "yield", label: "Yield" },
  { key: "luck", label: "Luck" },
  { key: "hardnessCap", label: "Hardness" },
  { key: "densityCap", label: "Density" },
] as const;

export type StatRowKey = (typeof STAT_ROWS)[number]["key"];

const sign = (n: number): string => (n >= 0 ? `+${n}` : `${n}`);

/** Format one stat's value for the Base / Effective columns. */
export function formatStat(key: StatRowKey, ps: PlayerStats): string {
  switch (key) {
    case "hitPower":
      return `${ps.hitPower}`;
    case "yield":
      return `${formatInt(ps.yieldMin)}–${formatInt(ps.yieldMax)}`;
    case "luck":
      return ps.luck.toNumber().toFixed(1);
    case "hardnessCap":
      return HARDNESS_LABELS[ps.hardnessCap] ?? `H${ps.hardnessCap}`;
    case "densityCap":
      return DENSITY_LABELS[ps.densityCap] ?? `D${ps.densityCap}`;
  }
}

/** Bonus label for one stat row (base → effective). "—" when unchanged. */
export function statBonus(key: StatRowKey, base: PlayerStats, eff: PlayerStats): string {
  switch (key) {
    case "hitPower": {
      const d = eff.hitPower - base.hitPower;
      return d === 0 ? "—" : sign(d);
    }
    case "yield": {
      const dMin = eff.yieldMin.sub(base.yieldMin).toNumber();
      const dMax = eff.yieldMax.sub(base.yieldMax).toNumber();
      if (dMin === 0 && dMax === 0) return "—";
      return dMin === dMax ? sign(dMin) : `${sign(dMin)}–${sign(dMax)}`;
    }
    case "luck": {
      const d = eff.luck.sub(base.luck).toNumber();
      return d === 0 ? "—" : `+${d.toFixed(1)}`;
    }
    case "hardnessCap":
      return eff.hardnessCap > base.hardnessCap
        ? `→ ${HARDNESS_LABELS[eff.hardnessCap] ?? `H${eff.hardnessCap}`}`
        : "—";
    case "densityCap":
      return eff.densityCap > base.densityCap
        ? `→ ${DENSITY_LABELS[eff.densityCap] ?? `D${eff.densityCap}`}`
        : "—";
  }
}

export function hasBonus(key: StatRowKey, base: PlayerStats, eff: PlayerStats): boolean {
  return statBonus(key, base, eff) !== "—";
}

/**
 * Compact "what changes if I equip this" line comparing two effective-stat
 * snapshots (current vs would-be). Empty string when nothing changes.
 */
export function pickaxeDelta(from: PlayerStats, to: PlayerStats): string {
  const parts: string[] = [];
  const dHit = to.hitPower - from.hitPower;
  if (dHit !== 0) parts.push(`${sign(dHit)} hit`);
  const dMin = to.yieldMin.sub(from.yieldMin).toNumber();
  const dMax = to.yieldMax.sub(from.yieldMax).toNumber();
  if (dMin !== 0 || dMax !== 0) {
    parts.push(dMin === dMax ? `${sign(dMin)} ore` : `${sign(dMin)}–${sign(dMax)} ore`);
  }
  const dLuck = to.luck.sub(from.luck).toNumber();
  if (dLuck !== 0) parts.push(`${sign(dLuck)} luck`);
  if (to.hardnessCap !== from.hardnessCap) parts.push(`H${from.hardnessCap}→H${to.hardnessCap}`);
  if (to.densityCap !== from.densityCap) parts.push(`D${from.densityCap}→D${to.densityCap}`);
  return parts.join(" · ");
}
