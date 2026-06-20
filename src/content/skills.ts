import type { CombatSkill } from "../engine/model";

/**
 * The 5 launch attack skills (Constitution II / FR-006). Each is a one-time unlock bought
 * with Spirit Stones, then passively refines at `refineRatePerMin` (1/min) with each level
 * adding `attackPerLevel` to total attack. Adding a 6th skill is a data-only change (SC-007).
 *
 * Starting balance (re-tuned in playtest, like tuning.ts): bonus doubles per tier while cost
 * grows ~5×, so the first skill is affordable in ~the first minute and later skills are gated
 * behind climbing (where stones/kill is higher). Passive attack grows linearly while enemy
 * difficulty grows multiplicatively with depth, so idling never out-scales the tower (SC-005).
 */
export const skills: CombatSkill[] = [
  { id: "iron-body", name: "Iron Body Art", attackPerLevel: 1, unlockCost: 50, refineRatePerMin: 1 },
  { id: "sword-intent", name: "Sword Intent", attackPerLevel: 2, unlockCost: 250, refineRatePerMin: 1 },
  { id: "thunder-step", name: "Thunder Step", attackPerLevel: 4, unlockCost: 1200, refineRatePerMin: 1 },
  { id: "spirit-palm", name: "Spirit Palm", attackPerLevel: 8, unlockCost: 6000, refineRatePerMin: 1 },
  { id: "heaven-cleave", name: "Heaven Cleave", attackPerLevel: 16, unlockCost: 30000, refineRatePerMin: 1 },
];
