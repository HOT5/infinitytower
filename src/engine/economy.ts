/**
 * Engine economy: types + pure math (Constitution IV).
 *
 * Every function here is pure and framework-free: no `Date.now()`, no DOM, no React,
 * no mutation of inputs. Time is always an argument. Only `src/lib/decimal.ts` imports
 * break_infinity.js; this module imports `Decimal`/`d` from there.
 */
import { Decimal, d, ONE, ZERO } from "../lib/decimal";

// ---------- Core types (authoritative surface; see contracts/engine-api.md) ----------
export type ModifierTarget = "click" | "floor-production" | "global";
export type ModifierOp = "add" | "multiply";

export interface Modifier {
  target: ModifierTarget;
  op: ModifierOp;
  value: Decimal;
  appliesTo?: string; // generator id, when scoping a floor-production modifier
}

export interface UnlockCondition {
  type: "essenceTotal" | "generatorOwned";
  value: Decimal | number;
  ref?: string;
}

export interface GeneratorDef {
  id: string;
  name: string;
  description: string;
  baseCost: Decimal;
  costGrowth: number; // > 1
  baseProduction: Decimal; // per second, per copy
  unlock?: UnlockCondition;
}

export interface SkillDef {
  id: string;
  name: string;
  description: string;
  cost: Decimal;
  modifiers: Modifier[];
  unlock?: UnlockCondition;
}

export interface GameContent {
  baseClick: Decimal;
  generators: GeneratorDef[];
  skills: SkillDef[];
}

export interface GameStats {
  totalEssenceEarned: Decimal;
  totalClicks: number;
}

export interface GameState {
  version: number;
  essence: Decimal;
  ownedGenerators: Record<string, Decimal>;
  unlockedSkills: string[];
  lastTick: number; // epoch ms, supplied by caller
  stats: GameStats;
}

// ---------- Lookups (internal) ----------
function findGenerator(content: GameContent, id: string): GeneratorDef | undefined {
  return content.generators.find((g) => g.id === id);
}

function findSkill(content: GameContent, id: string): SkillDef | undefined {
  return content.skills.find((s) => s.id === id);
}

// ---------- Pure economy ----------
/** Owned count for a generator (0 if absent). */
export function ownedOf(state: GameState, id: string): Decimal {
  const owned = state.ownedGenerators[id];
  return owned ? owned : ZERO;
}

/** nextCost = baseCost * costGrowth^owned. */
export function nextCost(state: GameState, content: GameContent, id: string): Decimal {
  const gen = findGenerator(content, id);
  if (!gen) return ZERO;
  const owned = ownedOf(state, id);
  return gen.baseCost.mul(d(gen.costGrowth).pow(owned));
}

/**
 * Aggregated multiplier for a target from unlocked skills:
 *   (∏ multiply values) × (1 + Σ add values).
 * For "floor-production", a modifier with `appliesTo` is scoped to that generator;
 * an unscoped one applies to all floors. `generatorId` selects the floor in scope.
 */
export function multiplierFor(
  state: GameState,
  content: GameContent,
  target: ModifierTarget,
  generatorId?: string,
): Decimal {
  let product = ONE;
  let addSum = ZERO;

  for (const skillId of state.unlockedSkills) {
    const skill = findSkill(content, skillId);
    if (!skill) continue;
    for (const mod of skill.modifiers) {
      if (mod.target !== target) continue;
      if (target === "floor-production" && mod.appliesTo !== undefined && mod.appliesTo !== generatorId) {
        continue;
      }
      if (mod.op === "multiply") {
        product = product.mul(mod.value);
      } else {
        addSum = addSum.add(mod.value);
      }
    }
  }

  return product.mul(ONE.add(addSum));
}

/** Effective Essence gained per click = baseClick × click-mult × global-mult. */
export function clickValue(state: GameState, content: GameContent): Decimal {
  return content.baseClick
    .mul(multiplierFor(state, content, "click"))
    .mul(multiplierFor(state, content, "global"));
}

/** Effective Essence/sec for one generator (0 if unowned). */
export function floorProduction(state: GameState, content: GameContent, id: string): Decimal {
  const gen = findGenerator(content, id);
  if (!gen) return ZERO;
  const owned = ownedOf(state, id);
  if (owned.lte(ZERO)) return ZERO;
  return gen.baseProduction
    .mul(owned)
    .mul(multiplierFor(state, content, "floor-production", id))
    .mul(multiplierFor(state, content, "global"));
}

/** Total Essence/sec across all generators. */
export function essencePerSecond(state: GameState, content: GameContent): Decimal {
  let total = ZERO;
  for (const gen of content.generators) {
    total = total.add(floorProduction(state, content, gen.id));
  }
  return total;
}

/** Whether a content entry's unlock condition (if any) is met. */
export function isUnlocked(
  state: GameState,
  _content: GameContent,
  unlock?: UnlockCondition,
): boolean {
  if (!unlock) return true;
  switch (unlock.type) {
    case "essenceTotal":
      return state.stats.totalEssenceEarned.gte(d(unlock.value));
    case "generatorOwned":
      return unlock.ref ? ownedOf(state, unlock.ref).gte(d(unlock.value)) : false;
    default:
      return false;
  }
}
