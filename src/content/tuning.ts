import type { TuningConfig } from "../engine/model";

/**
 * All gameplay balancing constants (Constitution II / FR-015). The engine reads these
 * and never hardcodes a number, so re-balancing is a data edit here — no engine change.
 * Authored as native `number`; the engine lifts them into `Decimal` where math needs it.
 *
 * The *shape* is the contract (contracts/formulas.md); these literals are the starting
 * balance and are expected to be re-tuned during playtest.
 */
export const tuning: TuningConfig = {
  // Starting primary attributes (10/10/10 ⇒ HP 100 / MP 10 / Attack 20 / Defence 10).
  baseStr: 10,
  baseAgi: 10,
  baseInt: 10,

  // Derived-stat coefficients (FR-010).
  hpPerStr: 10,
  attackPerStr: 2,
  defencePerAgi: 1,
  mpPerInt: 1,

  // Level-up award (FR-009a).
  pointsPerLevel: 5,

  // XP curve: XPreq(L) = round(xpBase × L^xpExponent) (FR-011).
  xpBase: 100,
  xpExponent: 1.5,

  // Damage: max(1, round(atk × mitigationConstant / (mitigationConstant + def))) (FR-013).
  mitigationConstant: 100,

  // Enemy effective-stat bases + multiplicative depth growth (FR-014).
  enemyBaseHp: 20,
  enemyBaseAtk: 4,
  enemyBaseDef: 2,
  enemyHpFloorFactor: 0.5,
  enemyHpZoneFactor: 0.4,
  enemyAtkFloorFactor: 0.4,
  enemyAtkZoneFactor: 0.25,
  enemyDefFloorFactor: 0.3,
  enemyDefZoneFactor: 0.2,

  // Reward scaling (FR-012, FR-012a).
  xpRewardBase: 5,
  xpRewardFloorFactor: 0.5,
  xpRewardZoneFactor: 0.3,
  stonesRewardBase: 2,
  stonesFloorFactor: 0.5,
  stonesZoneFactor: 0.3,

  // Skill token market (feature 010): unlock the next chain skill at this level (FR-008).
  skillUnlockLevel: 5,
};
