import type { CombatSkill } from "../engine/model";

/**
 * The 5 launch skills for the token market (Constitution II / FR-001). The player buys tokens
 * with Spirit Stones and allocates them here; each token grants passive XP that levels the
 * skill, and every level compounds the skill's primary attribute. Skills unlock in array order
 * (skill[i] needs skill[i-1] at `tuning.skillUnlockLevel`, FR-008). Distinct `basePrice` per
 * skill (SC-003). Adding a 6th skill is a data-only change (SC-008).
 *
 * Starting balance (re-tuned in playtest, like tuning.ts): `basePrice` climbs ~5× per tier so
 * deeper skills are gated behind climbing; `priceGrowth` 1.6 makes each extra token in one
 * skill cost more than the last (SC-003); `statGrowth` 1.15 compounds each level's value; the
 * XP curve (`xpBase`/`xpExponent`) gates raw level while `xpPerTokenPerMin` scales it linearly
 * with tokens so passive growth never out-paces the multiplicative tower (SC-005).
 */
export const skills: CombatSkill[] = [
  { id: "iron-body", name: "Iron Body Art", attribute: "str", statAmount: 1, statGrowth: 1.15, basePrice: 50, priceGrowth: 1.6, xpBase: 60, xpExponent: 1.5, xpPerTokenPerMin: 1 },
  { id: "sword-intent", name: "Sword Intent", attribute: "agi", statAmount: 1, statGrowth: 1.15, basePrice: 250, priceGrowth: 1.6, xpBase: 60, xpExponent: 1.5, xpPerTokenPerMin: 1 },
  { id: "thunder-step", name: "Thunder Step", attribute: "agi", statAmount: 2, statGrowth: 1.15, basePrice: 1200, priceGrowth: 1.6, xpBase: 90, xpExponent: 1.5, xpPerTokenPerMin: 1 },
  { id: "spirit-palm", name: "Spirit Palm", attribute: "int", statAmount: 2, statGrowth: 1.15, basePrice: 6000, priceGrowth: 1.6, xpBase: 90, xpExponent: 1.5, xpPerTokenPerMin: 1 },
  { id: "heaven-cleave", name: "Heaven Cleave", attribute: "str", statAmount: 4, statGrowth: 1.15, basePrice: 30000, priceGrowth: 1.6, xpBase: 120, xpExponent: 1.5, xpPerTokenPerMin: 1 },
];
