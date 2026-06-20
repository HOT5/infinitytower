import { describe, expect, it } from "vitest";
import { content } from "../../src/content";
import { skills as skillData } from "../../src/content/skills";
import { ZERO, d } from "../../src/lib/decimal";
import { createInitialState } from "../../src/engine/state";
import type { CombatSkill, GameContent, GameState, SkillProgress } from "../../src/engine/model";
import {
  allocateToken,
  effectiveAttributes,
  isSkillUnlocked,
  playerDerivedStats,
  removeToken,
  settleSkills,
  skillLevelOf,
  skillProgress,
  skillStatBonus,
  skillXpRate,
  skillXpRequired,
  skillsAttributeBonus,
  tokenPrice,
  totalAttack,
} from "../../src/engine/skills";

const T0 = 1_000_000;
const MIN = 60_000;
/** Fresh dao: STR/AGI/INT 10/10/10 ⇒ attack 20, maxHp 100, defence 10, maxMp 10; 0 stones. */
const base = (): GameState => createInitialState(content, T0);
const iron = skillData[0]; // iron-body: str, +1/L, g 1.15, price 50×1.6^n, xpBase 60, 1xp/token/min
const sword = skillData[1]; // sword-intent: agi, gated behind iron level 5

/** Helper: clone base with explicit skill progress entries. */
const withSkills = (skills: Record<string, SkillProgress>): GameState => ({ ...base(), skills });

describe("tokenPrice (FR-006/013)", () => {
  it("first token costs exactly basePrice (0-based)", () => {
    expect(tokenPrice(iron, 0).toNumber()).toBe(50);
  });

  it("rises geometrically by priceGrowth per already-allocated token", () => {
    expect(tokenPrice(iron, 1).toNumber()).toBe(80); // 50×1.6
    expect(tokenPrice(iron, 2).toNumber()).toBe(128); // 50×1.6²
    expect(tokenPrice(iron, 3).toNumber()).toBe(205); // round(50×1.6³ = 204.8)
  });
});

describe("skillStatBonus (FR-001 compounding)", () => {
  it("is exactly 0 at level 0 (SC-001 no-regression)", () => {
    expect(skillStatBonus(iron, ZERO).toNumber()).toBe(0);
  });

  it("equals statAmount at level 1", () => {
    expect(skillStatBonus(iron, d(1)).toNumber()).toBeCloseTo(1, 9);
  });

  it("compounds super-linearly (level 2 bonus > 2× level 1)", () => {
    // (1.15² − 1)/0.15 = 2.15 > 2
    expect(skillStatBonus(iron, d(2)).toNumber()).toBeCloseTo(2.15, 6);
  });
});

describe("skillXpRequired / skillXpRate (FR-011/012)", () => {
  it("requires round(xpBase × (L+1)^xpExponent) to reach the next level", () => {
    expect(skillXpRequired(iron, ZERO).toNumber()).toBe(60); // 60×1^1.5
    expect(skillXpRequired(iron, d(1)).toNumber()).toBe(170); // round(60×2^1.5)
    expect(skillXpRequired(iron, d(2)).toNumber()).toBe(312); // round(60×3^1.5)
  });

  it("scales XP rate linearly with tokens, 0 at 0 tokens", () => {
    expect(skillXpRate(iron, 0).toNumber()).toBe(0);
    expect(skillXpRate(iron, 1).toNumber()).toBe(1);
    expect(skillXpRate(iron, 3).toNumber()).toBe(3);
  });
});

describe("effectiveAttributes / totalAttack (FR-002/003, Constitution XI)", () => {
  it("equals base attack when no skills are leveled (SC-001)", () => {
    expect(totalAttack(base(), content).toNumber()).toBe(20);
  });

  it("a level-0 allocated skill does not change derived stats (SC-001)", () => {
    const s = withSkills({ [iron.id]: { tokens: 3, level: ZERO, xp: ZERO } });
    expect(totalAttack(s, content).toNumber()).toBe(20);
    expect(effectiveAttributes(s, content).str.toNumber()).toBe(10);
  });

  it("folds a str skill into attack via the attribute pipeline", () => {
    const s = withSkills({ [iron.id]: { tokens: 1, level: d(1), xp: ZERO } });
    // +1 str → str 11 → attack 22, maxHp 110
    expect(effectiveAttributes(s, content).str.toNumber()).toBe(11);
    expect(totalAttack(s, content).toNumber()).toBe(22);
    expect(playerDerivedStats(s, content).maxHp.toNumber()).toBe(110);
  });

  it("routes an agi skill to defence, not attack", () => {
    const s = withSkills({ [sword.id]: { tokens: 1, level: d(1), xp: ZERO } });
    expect(totalAttack(s, content).toNumber()).toBe(20); // attack unchanged
    expect(playerDerivedStats(s, content).defence.toNumber()).toBe(11); // agi 10+1
  });

  it("ignores unknown skill ids held in state", () => {
    const s = withSkills({ ghost: { tokens: 5, level: d(9), xp: ZERO } });
    const bonus = skillsAttributeBonus(s, content);
    expect(bonus.str.toNumber()).toBe(0);
    expect(bonus.agi.toNumber()).toBe(0);
    expect(bonus.int.toNumber()).toBe(0);
  });
});

describe("skillProgress / skillLevelOf defaults", () => {
  it("defaults to the never-allocated zero state", () => {
    const p = skillProgress(base(), iron.id);
    expect(p.tokens).toBe(0);
    expect(p.level.toNumber()).toBe(0);
    expect(skillLevelOf(base(), iron).toNumber()).toBe(0);
  });
});

describe("settleSkills (FR-010/017 passive leveling)", () => {
  it("banks passive XP and levels up token-bearing skills", () => {
    const s = withSkills({ [iron.id]: { tokens: 1, level: ZERO, xp: ZERO } });
    const next = settleSkills(s, content, T0 + 60 * MIN); // 60 xp == req(L0)
    expect(next.skills[iron.id].level.toNumber()).toBe(1);
    expect(next.skills[iron.id].xp.toNumber()).toBe(0);
    expect(next.lastTick).toBe(T0 + 60 * MIN);
  });

  it("applies multi-level catch-up in one settle", () => {
    const s = withSkills({ [iron.id]: { tokens: 1, level: ZERO, xp: ZERO } });
    // 230 xp: −60 (L0) → −170 (L1) → 0 left at L2
    const next = settleSkills(s, content, T0 + 230 * MIN);
    expect(next.skills[iron.id].level.toNumber()).toBe(2);
    expect(next.skills[iron.id].xp.toNumber()).toBe(0);
  });

  it("does not level a skill with zero tokens", () => {
    const s = withSkills({ [iron.id]: { tokens: 0, level: ZERO, xp: ZERO } });
    const next = settleSkills(s, content, T0 + 600 * MIN);
    expect(next.skills[iron.id].level.toNumber()).toBe(0);
  });

  it("is deterministic in nowMs (same input ⇒ same output)", () => {
    const s = withSkills({ [iron.id]: { tokens: 2, level: ZERO, xp: ZERO } });
    const a = settleSkills(s, content, T0 + 77 * MIN);
    const b = settleSkills(s, content, T0 + 77 * MIN);
    expect(a.skills[iron.id].level.toNumber()).toBe(b.skills[iron.id].level.toNumber());
    expect(a.skills[iron.id].xp.toNumber()).toBeCloseTo(b.skills[iron.id].xp.toNumber(), 9);
  });

  it("returns identity when no time has elapsed", () => {
    const s = withSkills({ [iron.id]: { tokens: 1, level: ZERO, xp: ZERO } });
    expect(settleSkills(s, content, T0)).toBe(s);
  });

  it("never re-grants XP on a backwards clock (monotonic anchor)", () => {
    const s = withSkills({ [iron.id]: { tokens: 1, level: ZERO, xp: ZERO } });
    expect(settleSkills(s, content, T0 - 5 * MIN)).toBe(s);
  });
});

describe("isSkillUnlocked (FR-008 chain)", () => {
  it("unlocks the first skill unconditionally", () => {
    expect(isSkillUnlocked(base(), content, 0)).toBe(true);
  });

  it("locks the next skill until the predecessor hits skillUnlockLevel", () => {
    expect(isSkillUnlocked(base(), content, 1)).toBe(false);
    const ready = withSkills({ [iron.id]: { tokens: 0, level: d(5), xp: ZERO } });
    expect(isSkillUnlocked(ready, content, 1)).toBe(true);
  });
});

describe("allocateToken (FR-005/007/008)", () => {
  it("deducts the exact price and adds a token", () => {
    const s = { ...base(), spiritStones: d(50) };
    const next = allocateToken(s, content, iron.id, T0);
    expect(next).not.toBe(s);
    expect(next.spiritStones.toNumber()).toBe(0);
    expect(next.skills[iron.id].tokens).toBe(1);
  });

  it("rejects when unaffordable — identity, no mutation", () => {
    const s = { ...base(), spiritStones: d(49) };
    expect(allocateToken(s, content, iron.id, T0)).toBe(s);
  });

  it("rejects an unknown skill id", () => {
    const s = { ...base(), spiritStones: d(99_999) };
    expect(allocateToken(s, content, "ghost", T0)).toBe(s);
  });

  it("rejects allocation to a locked skill even when affordable", () => {
    const s = { ...base(), spiritStones: d(99_999) };
    expect(allocateToken(s, content, sword.id, T0)).toBe(s);
  });

  it("allows allocation once the chain unlocks", () => {
    const s = {
      ...base(),
      spiritStones: d(99_999),
      skills: { [iron.id]: { tokens: 0, level: d(5), xp: ZERO } },
    };
    const next = allocateToken(s, content, sword.id, T0);
    expect(next).not.toBe(s);
    expect(next.skills[sword.id].tokens).toBe(1);
  });
});

describe("removeToken (FR-013/014 LIFO refund)", () => {
  it("refunds the most recent token's price and keeps the level", () => {
    const s = {
      ...base(),
      spiritStones: ZERO,
      skills: { [iron.id]: { tokens: 2, level: d(3), xp: d(10) } },
    };
    const next = removeToken(s, content, iron.id, T0);
    expect(next.spiritStones.toNumber()).toBe(80); // refund = tokenPrice(iron, 1)
    expect(next.skills[iron.id].tokens).toBe(1);
    expect(next.skills[iron.id].level.toNumber()).toBe(3); // level preserved
  });

  it("is a no-op when the skill has no tokens", () => {
    const s = withSkills({ [iron.id]: { tokens: 0, level: d(3), xp: ZERO } });
    expect(removeToken(s, content, iron.id, T0)).toBe(s);
  });
});

describe("data-only extensibility (SC-008) — a 6th skill needs no engine edit", () => {
  // A brand-new skill appended purely as content; the generic engine must price, level, and
  // chain it with zero code changes (Constitution II).
  const sixth: CombatSkill = {
    id: "void-fist",
    name: "Void Fist",
    attribute: "int",
    statAmount: 8,
    statGrowth: 1.15,
    basePrice: 150_000,
    priceGrowth: 1.6,
    xpBase: 150,
    xpExponent: 1.5,
    xpPerTokenPerMin: 1,
  };
  const content6: GameContent = { ...content, skills: [...(content.skills ?? []), sixth] };
  const heaven = skillData[4]; // predecessor that gates the 6th skill at level 5
  const sixthIndex = (content6.skills ?? []).length - 1;

  it("prices its first token at its own basePrice via the generic curve", () => {
    expect(tokenPrice(sixth, 0).toNumber()).toBe(150_000);
    expect(tokenPrice(sixth, 1).toNumber()).toBe(240_000); // 150000×1.6
  });

  it("chains behind the previous skill's unlock level", () => {
    expect(isSkillUnlocked(base(), content6, sixthIndex)).toBe(false);
    const ready: GameState = withSkills({ [heaven.id]: { tokens: 0, level: d(5), xp: ZERO } });
    expect(isSkillUnlocked(ready, content6, sixthIndex)).toBe(true);
  });

  it("levels passively and folds into INT through the generic pipeline", () => {
    const s: GameState = withSkills({ [sixth.id]: { tokens: 1, level: ZERO, xp: ZERO } });
    const next = settleSkills(s, content6, T0 + 150 * MIN); // 150 xp == req(L0)
    expect(next.skills[sixth.id].level.toNumber()).toBe(1);
    // +8 INT at level 1 → maxMp 18 (base int 10 + 8); attack/defence untouched.
    expect(playerDerivedStats(next, content6).maxMp.toNumber()).toBe(18);
  });

  it("allocates once unlocked and affordable", () => {
    const s: GameState = {
      ...base(),
      spiritStones: d(150_000),
      skills: { [heaven.id]: { tokens: 0, level: d(5), xp: ZERO } },
    };
    const next = allocateToken(s, content6, sixth.id, T0);
    expect(next).not.toBe(s);
    expect(next.skills[sixth.id].tokens).toBe(1);
    expect(next.spiritStones.toNumber()).toBe(0);
  });
});
