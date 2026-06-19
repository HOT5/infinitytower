/**
 * Combat-skill math (pure, Constitution IV). Skill level is derived from elapsed wall-clock
 * time since unlock — no game loop, no stored level, correct offline in O(1). `nowMs` is an
 * input, so the engine reads no clock. All attack output is Decimal (Constitution III).
 *
 * ponytail: level is wall-clock derived (now − unlockedAt). Fine for an idle game; swap to a
 * monotonic source only if clock-setting becomes a cheating vector.
 */
import { Decimal, ZERO, d } from "../lib/decimal";
import { deriveStats } from "./stats";
import type { CombatSkill, GameContent, GameState } from "./model";

const MS_PER_MIN = 60_000;

/** Continuous level of an owned skill: elapsed minutes × refine rate (≥ 0). */
export function skillLevel(unlockedAtMs: number, skill: CombatSkill, nowMs: number): number {
  const minutes = Math.max(0, nowMs - unlockedAtMs) / MS_PER_MIN;
  return minutes * skill.refineRatePerMin;
}

/** Additive attack from one owned skill: level × attackPerLevel (Decimal). */
export function skillBonus(unlockedAtMs: number, skill: CombatSkill, nowMs: number): Decimal {
  return d(skillLevel(unlockedAtMs, skill, nowMs)).mul(skill.attackPerLevel);
}

/** Sum of every owned skill's bonus (FR-007). Unknown ids are ignored. */
export function skillsAttackBonus(state: GameState, content: GameContent, nowMs: number): Decimal {
  let total = ZERO;
  for (const skill of content.skills ?? []) {
    const unlockedAtMs = state.skills[skill.id];
    if (unlockedAtMs !== undefined) {
      total = total.add(skillBonus(unlockedAtMs, skill, nowMs));
    }
  }
  return total;
}

/** Player total attack = base attack (from attributes) + owned skill bonuses (FR-002). */
export function totalAttack(state: GameState, content: GameContent, nowMs: number): Decimal {
  return deriveStats(state.player.attributes, content).attack.add(
    skillsAttackBonus(state, content, nowMs),
  );
}

/**
 * Unlock a skill with Spirit Stones (FR-008/009/010). Validates at the purchase boundary:
 * the skill must exist, be unowned, and be affordable. On success deducts the cost and stamps
 * the unlock time; otherwise returns the input state unchanged (no partial mutation).
 */
export function buySkill(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  const skill = (content.skills ?? []).find((s) => s.id === skillId);
  if (!skill) return state;
  if (state.skills[skillId] !== undefined) return state; // already owned
  if (state.spiritStones.lt(skill.unlockCost)) return state; // can't afford

  return {
    ...state,
    spiritStones: state.spiritStones.sub(skill.unlockCost),
    skills: { ...state.skills, [skillId]: nowMs },
  };
}
