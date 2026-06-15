/**
 * Player stat math (pure, Constitution IV). Implements contracts/formulas.md §1–3.
 *
 * Framework-free: no Date.now(), DOM, React, or randomness. All gameplay numbers are
 * Decimal (Constitution III). Constants come from content.tuning (FR-015).
 */
import { Decimal, ONE, d } from "../lib/decimal";
import type { Attributes, DerivedStats, GameContent } from "./model";

/** Derived combat stats from primary attributes (FR-010). */
export function deriveStats(attributes: Attributes, content: GameContent): DerivedStats {
  const { hpPerStr, attackPerStr, defencePerAgi, mpPerInt } = content.tuning;
  return {
    maxHp: attributes.str.mul(hpPerStr),
    attack: attributes.str.mul(attackPerStr),
    defence: attributes.agi.mul(defencePerAgi),
    maxMp: attributes.int.mul(mpPerInt),
  };
}

/** XP required to advance FROM `level` to `level + 1`: round(xpBase × level^xpExponent) (FR-011). */
export function xpRequired(level: Decimal, content: GameContent): Decimal {
  const { xpBase, xpExponent } = content.tuning;
  return d(xpBase).mul(level.pow(xpExponent)).round();
}

/**
 * Single-hit damage: max(1, round(attack × k / (k + defence))) where k = mitigationConstant
 * (FR-013). Percentage mitigation with diminishing returns; never below 1.
 */
export function damage(attack: Decimal, defence: Decimal, content: GameContent): Decimal {
  const k = content.tuning.mitigationConstant;
  return attack.mul(k).div(d(k).add(defence)).round().max(ONE);
}
