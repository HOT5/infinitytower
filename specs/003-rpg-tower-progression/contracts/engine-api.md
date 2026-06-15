# Contract: Engine API

**Feature**: `003-rpg-tower-progression` · **Phase**: 1 · **Layer**: `src/engine/`

The engine is **pure** and framework-free (Constitution IV). Time is always an input; no function
here reads `Date.now()`, touches the DOM, imports React, or uses randomness. This file is the
authoritative TypeScript surface; implementation must match these signatures. Math is frozen in
[formulas.md](./formulas.md); data shapes in [content-schema.md](./content-schema.md).

```ts
import type { Decimal } from "../lib/decimal"; // break_infinity.js only via src/lib/decimal.ts

// ============================================================================
// Content types (declarative data — see content-schema.md)
// ============================================================================
export interface EnemyArchetype {
  id: string;            // unique, stable
  name: string;          // display
  hpMul?: number;        // default 1
  attackMul?: number;    // default 1
  defenceMul?: number;   // default 1
}

export interface EnemyDef {
  id: string;            // unique, stable (save-relevant for clearedZones is at zone level)
  name: string;          // display
  archetype: string;     // EnemyArchetype.id reference
  level: number;         // Le ≥ 1 (authored constant)
}

export interface ZoneDef {
  id: string;            // unique, stable (used in clearedZones)
  name: string;          // display
  enemies: EnemyDef[];   // arbitrary length ≥ 1
}

export interface FloorDef {
  id: string;            // unique, stable
  name: string;          // display
  zones: ZoneDef[];      // arbitrary length ≥ 1
}

export interface TowerContent {
  floors: FloorDef[];    // ordered; index = F (0-based)
}

export interface TuningConfig {
  baseStr: number; baseAgi: number; baseInt: number;
  hpPerStr: number; attackPerStr: number; defencePerAgi: number; mpPerInt: number;
  pointsPerLevel: number;
  xpBase: number; xpExponent: number;
  mitigationConstant: number;
  enemyBaseHp: number; enemyBaseAtk: number; enemyBaseDef: number;
  enemyHpFloorFactor: number; enemyHpZoneFactor: number;
  enemyAtkFloorFactor: number; enemyAtkZoneFactor: number;
  enemyDefFloorFactor: number; enemyDefZoneFactor: number;
  xpRewardBase: number; xpRewardFloorFactor: number; xpRewardZoneFactor: number;
  stonesRewardBase: number; stonesFloorFactor: number; stonesZoneFactor: number;
}

export interface GameContent {
  tuning: TuningConfig;
  archetypes: EnemyArchetype[];
  tower: TowerContent;
}

// ============================================================================
// State types (serializable player progress — see data-model.md / save-schema.md)
// ============================================================================
export interface Attributes { str: Decimal; agi: Decimal; int: Decimal; }

export interface DerivedStats { maxHp: Decimal; maxMp: Decimal; attack: Decimal; defence: Decimal; }

export interface Position { floorIndex: number; zoneIndex: number; enemyIndex: number; } // 0-based

export interface PlayerState {
  level: Decimal;
  xp: Decimal;               // banked toward next level
  attributes: Attributes;
  unspentPoints: Decimal;
  currentHp: Decimal;
  currentMp: Decimal;
}

export interface GameStats {
  totalSpiritStonesEarned: Decimal;
  totalEnemiesDefeated: number;
  totalPunches: number;
}

export interface GameState {
  version: number;           // save schema version; current = 2
  spiritStones: Decimal;     // currency balance (loot; no spender this feature)
  player: PlayerState;
  position: Position;        // current floor/zone/enemy
  enemyHp: Decimal;          // remaining HP of the CURRENT enemy
  clearedZones: string[];    // unlock frontier — set of cleared ZoneDef.id (deduped)
  stats: GameStats;
  legacy?: LegacyV1;         // parked v1 economy data (opaque; never read by engine)
  lastTick: number;          // epoch ms, supplied by caller (seam for future auto-attack)
}

export interface LegacyV1 { ownedGenerators: Record<string, string>; unlockedSkills: string[]; }

// ============================================================================
// stats.ts — pure (formulas.md §1–3)
// ============================================================================
export function deriveStats(attributes: Attributes, content: GameContent): DerivedStats;
export function xpRequired(level: Decimal, content: GameContent): Decimal;          // round(100·L^1.5)
export function damage(attack: Decimal, defence: Decimal, content: GameContent): Decimal; // max(1,…)

// ============================================================================
// combat.ts — pure (formulas.md §4–6)
// ============================================================================
/** The current enemy's identity + effective stats at its floor/zone/level. */
export interface ActiveEnemy {
  id: string; name: string;
  maxHp: Decimal; attack: Decimal; defence: Decimal;
  xpReward: Decimal; stonesReward: Decimal;
}
/** Resolve the current enemy from content + position (effective stats). Undefined if none. */
export function activeEnemy(state: GameState, content: GameContent): ActiveEnemy | undefined;
export function enemyEffectiveStats(
  archetype: EnemyArchetype, floorIndex: number, zoneIndex: number, level: number, content: GameContent,
): { maxHp: Decimal; attack: Decimal; defence: Decimal };
export function enemyXp(floorIndex: number, zoneIndex: number, level: number, content: GameContent): Decimal;
export function stonesDrop(floorIndex: number, zoneIndex: number, level: number, content: GameContent): Decimal;

// ============================================================================
// leveling.ts — pure (formulas.md §2)
// ============================================================================
/** Add XP; cross as many level thresholds as the amount allows; award points. Returns new player. */
export function applyXp(player: PlayerState, gained: Decimal, content: GameContent): PlayerState;
/** Spend 1 unspent point on an attribute (no-op if none). Returns new player. */
export function allocatePoint(player: PlayerState, attr: "str" | "agi" | "int"): PlayerState;
/** Even-split all unspent points across STR/AGI/INT (remainder favors STR, then AGI). */
export function autoAllocate(player: PlayerState): PlayerState;

// ============================================================================
// progression.ts — pure (formulas.md §7)
// ============================================================================
export function zoneCleared(state: GameState, zoneId: string): boolean;
export function floorCleared(state: GameState, floorIndex: number, content: GameContent): boolean;
export function floorUnlocked(state: GameState, floorIndex: number, content: GameContent): boolean;
export function zoneUnlocked(state: GameState, floorIndex: number, zoneIndex: number, content: GameContent): boolean;
/** Advance after defeating the current enemy: next enemy, or clear+respawn zone. New state. */
export function advanceAfterDefeat(state: GameState, content: GameContent): GameState;
/** Move to any unlocked zone (enemy 0). Returns SAME state if target is locked/invalid. */
export function selectZone(state: GameState, content: GameContent, floorIndex: number, zoneIndex: number): GameState;
/** Convenience: select Zone 1 of the next floor if unlocked; else SAME state. */
export function ascend(state: GameState, content: GameContent): GameState;

// ============================================================================
// validate.ts — pure (FR-021)
// ============================================================================
/** Return a list of authoring problems (empty = valid). Checks ids, empties, refs, levels. */
export function validateTower(content: GameContent): string[];

// ============================================================================
// state.ts — pure
// ============================================================================
export function createInitialState(content: GameContent, nowMs: number): GameState;

// ============================================================================
// tick.ts — pure seam (currently inert for income; future auto-attack home — FR-007)
// ============================================================================
export function tick(state: GameState, dtSeconds: number, content: GameContent): GameState;
export function advanceTo(state: GameState, nowMs: number, content: GameContent): GameState;

// ============================================================================
// actions.ts — pure intent reducers (each returns a NEW state; never mutates)
// ============================================================================
/** One Punch exchange (formulas.md §6): damage enemy; defeat→reward+advance, else counterattack. */
export function applyPunch(state: GameState, content: GameContent): GameState;
export function applyAllocate(state: GameState, content: GameContent, attr: "str" | "agi" | "int"): GameState;
export function applyAutoAllocate(state: GameState, content: GameContent): GameState;
export function applySelectZone(state: GameState, content: GameContent, floorIndex: number, zoneIndex: number): GameState;
export function applyAscend(state: GameState, content: GameContent): GameState;
```

## Purity & determinism rules

- No `Date.now()`, DOM, React, or `Math.random()` in any function above. Combat is a deterministic
  function of `(state, content)`; replays of the same inputs produce identical outputs
  (Constitution IV).
- Reducers return a **new** `GameState`; inputs are never mutated. Unaffordable/invalid intents
  (e.g., `selectZone` to a locked zone, `allocatePoint` with 0 points) return the **same** state.
- Derived stats are **computed**, never stored in `GameState` (the attributes are the single source
  of truth). UI reads `deriveStats(state.player.attributes, content)` for display.
- Only `src/lib/decimal.ts` imports `break_infinity.js`; every other module imports `Decimal`/`d`
  from there (Constitution III).
