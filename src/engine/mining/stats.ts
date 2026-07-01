/**
 * Pure player-stat computation (022) — Principle IV (deterministic, no RNG,
 * no clock) and XI (the extraction seam reads *effective* stats, not a tool's
 * raw fields).
 *
 * `computePlayerStats(content, sources)` folds the player's authored `baseStats`
 * with all active modifiers (equipped pickaxe + leveled stat upgrades) into a
 * `PlayerStats` read-view the resolver/stages consume. Order-independent; same
 * inputs → identical output on every machine.
 *
 * Combination (contracts/player-stats.md §2):
 *  - additive stats (hitPower, yieldMin, yieldMax, luck):
 *      effective = (base + Σflat) × (1 + Σpct)
 *      · hitPower floored at 1 (bounded counter → number)
 *      · luck clamped to [0, baseStats.luckCap]
 *      · yieldMax lifted to ≥ yieldMin
 *  - capability stats (hardnessCap, densityCap): best-of(base, active `cap` mods)
 *  - zero modifiers → effective == base exactly (identity).
 */
import { Decimal, ZERO, d } from "../../lib/decimal";
import type { MiningContent, StatKey, StatModifier } from "../../content/mining";

export interface PlayerStats {
  /** Hits landed per swing; bounded counter → number (R9). ≥ 1. */
  hitPower: number;
  yieldMin: Decimal;
  yieldMax: Decimal;
  /** Yield-roll bias in [0, baseStats.luckCap]. */
  luck: Decimal;
  /** Best-of ore hardness capacity (tier int). */
  hardnessCap: number;
  /** Best-of ore density capacity (tier int). */
  densityCap: number;
}

export interface StatSources {
  equippedPickaxeId: string;
  statUpgradeLevels: Record<string, number>;
}

/** Active modifiers: equipped pickaxe + each stat upgrade at level > 0. */
function gatherModifiers(content: MiningContent, sources: StatSources): StatModifier[] {
  const mods: StatModifier[] = [];
  const pickaxe = content.pickaxes.find((p) => p.id === sources.equippedPickaxeId);
  if (pickaxe) mods.push(...pickaxe.modifiers);
  for (const up of content.statUpgrades) {
    const raw = sources.statUpgradeLevels[up.id] ?? 0;
    const level = Math.max(0, Math.min(up.maxLevel, Math.floor(raw)));
    if (level > 0) mods.push({ stat: up.stat, op: up.op, value: up.valuePerLevel.mul(level) });
  }
  return mods;
}

/** (base + Σflat) × (1 + Σpct) for one additive stat. */
function additive(base: Decimal, stat: StatKey, mods: StatModifier[]): Decimal {
  let flat = ZERO;
  let pct = ZERO;
  for (const m of mods) {
    if (m.stat !== stat) continue;
    if (m.op === "flat") flat = flat.add(m.value);
    else if (m.op === "pct") pct = pct.add(m.value);
  }
  return base.add(flat).mul(d(1).add(pct));
}

/** max(base, best active `cap` modifier) for one capability stat. */
function capability(base: Decimal, stat: StatKey, mods: StatModifier[]): number {
  let best = base;
  for (const m of mods) {
    if (m.stat === stat && m.op === "cap" && m.value.gt(best)) best = m.value;
  }
  return best.toNumber();
}

export function computePlayerStats(content: MiningContent, sources: StatSources): PlayerStats {
  const base = content.baseStats;
  const mods = gatherModifiers(content, sources);

  const hitPower = Math.max(1, additive(base.hitPower, "hitPower", mods).round().toNumber());
  const yieldMin = additive(base.yieldMin, "yieldMin", mods);
  const yieldMax = Decimal.max(yieldMin, additive(base.yieldMax, "yieldMax", mods));
  const luck = Decimal.max(ZERO, Decimal.min(base.luckCap, additive(base.luck, "luck", mods)));

  return {
    hitPower,
    yieldMin,
    yieldMax,
    luck,
    hardnessCap: capability(base.hardnessCap, "hardnessCap", mods),
    densityCap: capability(base.densityCap, "densityCap", mods),
  };
}
