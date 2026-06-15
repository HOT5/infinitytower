# Contract: Engine API

**Feature**: `001-core-clicker-mvp` · **Phase**: 1 · **Layer**: `src/engine/`

The engine is **pure** and framework-free (Constitution IV). Time is always an input. No
function here reads `Date.now()`, touches the DOM, or imports React. This file is the
authoritative TypeScript surface; implementation must match these signatures.

```ts
import type Decimal from "break_infinity.js"; // imported only via src/lib/decimal.ts in app code

// ---------- Core types (see data-model.md) ----------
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
  costGrowth: number;      // > 1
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

// ---------- State construction ----------
export function createInitialState(content: GameContent, nowMs: number): GameState;

// ---------- Pure economy (src/engine/economy.ts) ----------
/** Owned count for a generator (0 if absent). */
export function ownedOf(state: GameState, id: string): Decimal;

/** nextCost = baseCost * costGrowth^owned. */
export function nextCost(state: GameState, content: GameContent, id: string): Decimal;

/** Aggregated multiplier for a target: (∏ multiply) * (1 + Σ add) from unlocked skills. */
export function multiplierFor(
  state: GameState,
  content: GameContent,
  target: ModifierTarget,
  generatorId?: string
): Decimal;

/** Effective Essence gained per click. */
export function clickValue(state: GameState, content: GameContent): Decimal;

/** Effective Essence/sec for one generator (0 if unowned). */
export function floorProduction(state: GameState, content: GameContent, id: string): Decimal;

/** Total Essence/sec across all generators. */
export function essencePerSecond(state: GameState, content: GameContent): Decimal;

/** Whether a content entry's unlock condition (if any) is met. */
export function isUnlocked(state: GameState, content: GameContent, unlock?: UnlockCondition): boolean;

// ---------- Pure intents / reducers (src/engine/actions.ts) ----------
/** Apply one manual click. Returns a NEW state (never mutates input). */
export function applyClick(state: GameState, content: GameContent): GameState;

/**
 * Buy one copy of a generator if affordable; otherwise returns the SAME state unchanged.
 * Deducts exact nextCost, increments owned, never lets essence go negative (FR-004/005).
 */
export function buyGenerator(state: GameState, content: GameContent, id: string): GameState;

/**
 * Unlock a skill if affordable AND not already unlocked; otherwise returns state unchanged
 * (FR-008/009). Deducts cost, adds id to unlockedSkills.
 */
export function unlockSkill(state: GameState, content: GameContent, id: string): GameState;

// ---------- Pure simulation (src/engine/tick.ts) ----------
/**
 * Advance the simulation by dtSeconds. Pure & deterministic: identical (state, dt, content)
 * yields identical output. dt <= 0 produces no production (guards clock skew). Updates
 * essence by essencePerSecond * dt and accrues stats. Does NOT read the clock.
 */
export function tick(state: GameState, dtSeconds: number, content: GameContent): GameState;

/**
 * Convenience for the loop: compute dt from nowMs and state.lastTick (clamped to >= 0),
 * call tick, and set lastTick = nowMs. Still pure (now is an argument).
 */
export function advanceTo(state: GameState, nowMs: number, content: GameContent): GameState;
```

## Behavioral contracts (map to spec acceptance scenarios)

| Function | Guarantees | Spec refs |
|----------|-----------|-----------|
| `applyClick` | `essence' = essence + clickValue`; `stats.totalClicks += 1` | US1 / FR-002,003 |
| `clickValue` | `= baseClick × multiplierFor("click") × multiplierFor("global")` | US3 / FR-003 |
| `buyGenerator` | affordable ⇒ `essence' = essence − nextCost`, `owned' = owned + 1`; else identity | US2 / FR-004,005,006 |
| `nextCost` | `= baseCost × costGrowth^owned` | US2 / FR-006 |
| `tick` | `essence' ≈ essence + essencePerSecond × dt`; `dt ≤ 0 ⇒ identity` | US2 / FR-007,010 |
| `unlockSkill` | affordable & locked ⇒ deduct + add id; else identity | US3 / FR-008,009 |
| all | never mutate inputs; never emit `NaN`/`Infinity`/native overflow | Constitution III,IV |

## Purity rules (enforced in review)

1. No `Date.now()`, `Math.random()` (unseeded), DOM, or React inside `src/engine/**`.
2. All functions return new objects; inputs are treated as immutable.
3. Only `src/lib/decimal.ts` imports `break_infinity.js`; engine imports `Decimal` from there.
4. Every function above has at least one unit test (`tests/unit/*`).
