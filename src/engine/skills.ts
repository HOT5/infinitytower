/**
 * Skill token market math (pure, Constitution IV). The player allocates Spirit-Stone-bought
 * tokens to a skill; tokens grant passive XP that levels the skill, and each level compounds
 * the skill's primary attribute. Skills fold through the existing attribute → derived-stat
 * pipeline (Constitution XI), so the single Home Attack reflects skills with no separate term.
 * `nowMs` is always an argument — the engine reads no clock (Constitution IV); all gameplay
 * numbers are Decimal (Constitution III).
 *
 * Authoritative formulas: specs/010-skill-token-allocation/contracts/skill-market.md.
 */
import { Decimal, ZERO, ONE, d } from "../lib/decimal";
import { deriveStats } from "./stats";
import type {
  Attributes,
  CombatSkill,
  DerivedStats,
  GameContent,
  GameState,
  SkillProgress,
} from "./model";

const MS_PER_MIN = 60_000;

/** Progress for a skill, defaulting to the never-allocated zero state (absent key = level 0). */
export function skillProgress(state: GameState, skillId: string): SkillProgress {
  return state.skills[skillId] ?? { tokens: 0, level: ZERO, xp: ZERO };
}

/** A skill's earned level (0 if never allocated). */
export function skillLevelOf(state: GameState, skill: CombatSkill): Decimal {
  return state.skills[skill.id]?.level ?? ZERO;
}

/** Spirit Stone price of the NEXT token when `allocated` are already in the skill (FR-006/013). */
export function tokenPrice(skill: CombatSkill, allocated: number): Decimal {
  return d(skill.basePrice).mul(d(skill.priceGrowth).pow(allocated)).round();
}

/** Compounding stat bonus at level L: a × (g_s^L − 1)/(g_s − 1); 0 at L=0 (FR-001). */
export function skillStatBonus(skill: CombatSkill, level: Decimal): Decimal {
  const levels = level.toNumber();
  if (levels <= 0) return ZERO;
  const g = d(skill.statGrowth);
  return d(skill.statAmount).mul(g.pow(levels).sub(ONE)).div(g.sub(ONE));
}

/** Sum every owned skill's stat bonus onto its target attribute (FR-002). Unknown ids ignored. */
export function skillsAttributeBonus(state: GameState, content: GameContent): Attributes {
  let str = ZERO;
  let agi = ZERO;
  let int = ZERO;
  for (const skill of content.skills ?? []) {
    const progress = state.skills[skill.id];
    if (!progress) continue;
    const bonus = skillStatBonus(skill, progress.level);
    if (skill.attribute === "str") str = str.add(bonus);
    else if (skill.attribute === "agi") agi = agi.add(bonus);
    else int = int.add(bonus);
  }
  return { str, agi, int };
}

/** Base attributes plus all skill bonuses — the input to deriveStats (Constitution XI). */
export function effectiveAttributes(state: GameState, content: GameContent): Attributes {
  const base = state.player.attributes;
  const bonus = skillsAttributeBonus(state, content);
  return {
    str: base.str.add(bonus.str),
    agi: base.agi.add(bonus.agi),
    int: base.int.add(bonus.int),
  };
}

/** The player's derived combat stats computed from effective (base + skill) attributes. */
export function playerDerivedStats(state: GameState, content: GameContent): DerivedStats {
  return deriveStats(effectiveAttributes(state, content), content);
}

/** Player total attack from effective attributes (FR-002/003). The single Home Attack. */
export function totalAttack(state: GameState, content: GameContent): Decimal {
  return playerDerivedStats(state, content).attack;
}

/** XP required to advance from level L to L+1: round(xpB × (L+1)^xpE) (FR-011). */
export function skillXpRequired(skill: CombatSkill, level: Decimal): Decimal {
  return d(skill.xpBase).mul(level.add(ONE).pow(skill.xpExponent)).round();
}

/** Passive XP per minute for a skill given its allocated tokens (FR-011/012); 0 at 0 tokens. */
export function skillXpRate(skill: CombatSkill, tokens: number): Decimal {
  return d(skill.xpPerTokenPerMin).mul(tokens);
}

/** Chain index of a skill in content order (−1 if not found). */
function skillIndex(content: GameContent, skillId: string): number {
  return (content.skills ?? []).findIndex((s) => s.id === skillId);
}

/** Unlocked iff first in the chain or the predecessor reached skillUnlockLevel (FR-008). */
export function isSkillUnlocked(state: GameState, content: GameContent, index: number): boolean {
  if (index <= 0) return true;
  const prev = (content.skills ?? [])[index - 1];
  if (!prev) return false;
  return skillLevelOf(state, prev).gte(content.tuning.skillUnlockLevel);
}

/**
 * Bank elapsed passive XP and apply multi-level catch-up for every token-bearing skill, then
 * advance the clock anchor (FR-010/017). Pure and deterministic in `nowMs`. MUST run before any
 * token mutation (rate depends on the pre-change token count) and on load (offline catch-up).
 * Clock model: client wall clock with a forward-only clamp that prevents XP re-grant on
 * clock regression. Backwards clock merely pauses accrual (no loss, no duplication), which
 * is acceptable for a casual idle game. If anti-cheat ever matters, replace `nowMs` with
 * a server-authoritative timestamp at the call sites.
 */
export function settleSkills(state: GameState, content: GameContent, nowMs: number): GameState {
  const elapsedMin = Math.max(0, nowMs - state.lastTick) / MS_PER_MIN;
  const anchor = nowMs > state.lastTick ? nowMs : state.lastTick;

  let changed = false;
  const skills: Record<string, SkillProgress> = { ...state.skills };
  if (elapsedMin > 0) {
    for (const skill of content.skills ?? []) {
      const progress = state.skills[skill.id];
      if (!progress || progress.tokens < 1) continue;
      let xp = progress.xp.add(skillXpRate(skill, progress.tokens).mul(elapsedMin));
      let level = progress.level;
      let required = skillXpRequired(skill, level);
      while (xp.gte(required)) {
        xp = xp.sub(required);
        level = level.add(ONE);
        required = skillXpRequired(skill, level);
      }
      skills[skill.id] = { tokens: progress.tokens, level, xp };
      changed = true;
    }
  }

  if (!changed) return anchor === state.lastTick ? state : { ...state, lastTick: anchor };
  return { ...state, skills, lastTick: anchor };
}

/**
 * Allocate one token to a skill (FR-005/007/008). Settles first (rate depends on pre-change
 * tokens), then validates: the skill exists, is unlocked, and is affordable. Identity on
 * rejection — no partial mutation (mirrors the prior buySkill contract).
 */
export function allocateToken(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  const settled = settleSkills(state, content, nowMs);
  const index = skillIndex(content, skillId);
  if (index < 0) return state;
  const skill = (content.skills ?? [])[index];
  if (!isSkillUnlocked(settled, content, index)) return state;
  const progress = skillProgress(settled, skillId);
  const price = tokenPrice(skill, progress.tokens);
  if (settled.spiritStones.lt(price)) return state;
  return {
    ...settled,
    spiritStones: settled.spiritStones.sub(price),
    skills: {
      ...settled.skills,
      [skillId]: { tokens: progress.tokens + 1, level: progress.level, xp: progress.xp },
    },
  };
}

/**
 * Remove one token from a skill, refunding LIFO (FR-013/014). Settles first, then keeps the
 * skill's level/xp intact (only future XP gain stops since the rate drops). No-op (identity)
 * when the skill has no tokens.
 */
export function removeToken(
  state: GameState,
  content: GameContent,
  skillId: string,
  nowMs: number,
): GameState {
  const settled = settleSkills(state, content, nowMs);
  const index = skillIndex(content, skillId);
  if (index < 0) return state;
  const skill = (content.skills ?? [])[index];
  const progress = settled.skills[skillId];
  if (!progress || progress.tokens < 1) return state;
  const refund = tokenPrice(skill, progress.tokens - 1);
  return {
    ...settled,
    spiritStones: settled.spiritStones.add(refund),
    skills: {
      ...settled.skills,
      [skillId]: { tokens: progress.tokens - 1, level: progress.level, xp: progress.xp },
    },
  };
}
