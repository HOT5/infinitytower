/**
 * Domain model: the authoritative type surface for the RPG tower (contracts/engine-api.md).
 *
 * This module is the type hub that replaces the former `economy.ts`. It is data-only
 * (no logic), framework-free, and imported by every engine/content/state module. All
 * unbounded gameplay numbers are `Decimal` (Constitution III); only `src/lib/decimal.ts`
 * imports break_infinity.js. Authored content constants and position indices are native
 * `number`.
 */
import type { Decimal } from "../lib/decimal";

// ============================================================================
// Content types (declarative data — see contracts/content-schema.md)
// ============================================================================

/**
 * A combat skill in the token market (declarative content, Constitution II). The player
 * allocates Spirit-Stone-bought tokens to a skill; tokens grant passive XP that levels it,
 * and each level compounds the skill's primary `attribute` (geometric series — FR-001).
 * Chain position is implicit in array order: skill[i] unlocks once skill[i-1] reaches
 * `tuning.skillUnlockLevel` (FR-008). All numbers are authored tuning (FR-015), lifted to
 * Decimal by the engine. Adding a 6th skill is a data-only change (SC-008).
 */
export interface CombatSkill {
  id: string;
  name: string;
  attribute: AttributeKey; // which primary attribute this skill compounds
  statAmount: number; // a: base per-level stat magnitude
  statGrowth: number; // g_s: stat compound factor (> 1)
  basePrice: number; // P0: first-token Spirit Stone price
  priceGrowth: number; // g_p: per-token price compound factor (> 1)
  xpBase: number; // xpB: XP curve base
  xpExponent: number; // xpE: XP curve exponent
  xpPerTokenPerMin: number; // r1: passive XP per minute per allocated token
}

/** A named base-stat template enemies reference. Multipliers default to 1. */
export interface EnemyArchetype {
  id: string;
  name: string;
  hpMul?: number;
  attackMul?: number;
  defenceMul?: number;
}

/** A reusable predefined enemy identity that zone encounter rules can reference. */
export interface EnemyTypeDef {
  id: string;
  name: string;
  archetype: string; // EnemyArchetype.id
  role?: string;
}

/** Inclusive finite numeric range. Equal min/max means exact fixed behavior. */
export interface NumberRange {
  min: number;
  max: number;
}

/** Inclusive integer range used for generated roster quantity. */
export interface IntRange {
  min: number;
  max: number;
}

/** One eligible enemy type plus zone-specific stat and reward ranges. */
export interface ZoneEnemyRule {
  enemyType: string; // EnemyTypeDef.id
  weight?: number;
  hp: NumberRange;
  attack: NumberRange;
  defence: NumberRange;
  xpReward: NumberRange;
  stonesReward: NumberRange;
}

/** Dynamic encounter rule for one zone. */
export interface ZoneEncounterRule {
  quantity: IntRange;
  enemies: ZoneEnemyRule[];
}

/** Legacy fixed placement shape kept for formula tests and migrations while feature 005 lands. */
export interface EnemyDef {
  id: string;
  name: string;
  archetype: string; // EnemyArchetype.id
  level: number; // Le ≥ 1
}

/** A zone with dynamic encounter rules. `id` is persisted in clearedZones. */
export interface ZoneDef {
  id: string;
  name: string;
  encounter?: ZoneEncounterRule;
  enemies?: EnemyDef[];
}

/** An ordered, arbitrary-length list of zones. */
export interface FloorDef {
  id: string;
  name: string;
  zones: ZoneDef[];
}

/** The tower: an ordered list of floors (index = F, 0-based). */
export interface TowerContent {
  floors: FloorDef[];
}

/** All balancing constants (FR-015). Native numbers; lifted to Decimal in math. */
export interface TuningConfig {
  baseStr: number;
  baseAgi: number;
  baseInt: number;

  hpPerStr: number;
  attackPerStr: number;
  defencePerAgi: number;
  mpPerInt: number;

  pointsPerLevel: number;

  xpBase: number;
  xpExponent: number;

  mitigationConstant: number;

  enemyBaseHp: number;
  enemyBaseAtk: number;
  enemyBaseDef: number;
  enemyHpFloorFactor: number;
  enemyHpZoneFactor: number;
  enemyAtkFloorFactor: number;
  enemyAtkZoneFactor: number;
  enemyDefFloorFactor: number;
  enemyDefZoneFactor: number;

  xpRewardBase: number;
  xpRewardFloorFactor: number;
  xpRewardZoneFactor: number;
  stonesRewardBase: number;
  stonesFloorFactor: number;
  stonesZoneFactor: number;

  // Skill token market (feature 010): level a skill must reach to unlock the next in the chain.
  skillUnlockLevel: number;
}

/** Aggregate static content consumed by the generic engine. */
export interface GameContent {
  tuning: TuningConfig;
  archetypes: EnemyArchetype[];
  enemyTypes?: EnemyTypeDef[];
  tower: TowerContent;
  skills?: CombatSkill[];
}

// ============================================================================
// State types (serializable player progress — see data-model.md)
// ============================================================================

/** Primary attributes — the single source of truth for derived stats. */
export interface Attributes {
  str: Decimal;
  agi: Decimal;
  int: Decimal;
}

/** Derived combat stats — computed from attributes, never stored. */
export interface DerivedStats {
  maxHp: Decimal;
  maxMp: Decimal;
  attack: Decimal;
  defence: Decimal;
}

/** Current position in the tower (all 0-based indices into finite arrays). */
export interface Position {
  floorIndex: number;
  zoneIndex: number;
  enemyIndex: number;
}

/** The player character (dao). Derived stats are computed from `attributes`. */
export interface PlayerState {
  level: Decimal;
  xp: Decimal; // banked toward next level
  attributes: Attributes;
  unspentPoints: Decimal;
  currentHp: Decimal;
  currentMp: Decimal;
}

/** Lifetime counters (display + future achievements). */
export interface GameStats {
  totalSpiritStonesEarned: Decimal;
  totalEnemiesDefeated: number;
  totalPunches: number;
}

/** Explicit deterministic RNG state (Constitution IV). */
export interface RngState {
  seed: string;
  counter: number;
}

/** One concrete generated enemy in the persisted active run. */
export interface GeneratedEnemy {
  id: string;
  enemyType: string;
  name: string;
  maxHp: Decimal;
  attack: Decimal;
  defence: Decimal;
  xpReward: Decimal;
  stonesReward: Decimal;
}

/** The generated roster currently being fought. */
export interface ActiveZoneRun {
  runId: string;
  zoneId: string;
  floorIndex: number;
  zoneIndex: number;
  enemyIndex: number;
  roster: GeneratedEnemy[];
}

/** Parked v1 economy data — opaque, never read by the engine (FR-028). */
export interface LegacyV1 {
  ownedGenerators: Record<string, string>;
  unlockedSkills: string[];
}

/** Per-skill mutable progress (state). An absent key means never allocated (level 0, no tokens). */
export interface SkillProgress {
  tokens: number; // allocated skill tokens (≥ 0)
  level: Decimal; // earned level (≥ 0)
  xp: Decimal; // XP banked toward the next level
}

/** The full serializable game state (save schema version 4). */
export interface GameState {
  version: number;
  spiritStones: Decimal;
  player: PlayerState;
  position: Position;
  enemyHp: Decimal; // remaining HP of the CURRENT enemy
  skills: Record<string, SkillProgress>; // skillId → token/level/xp progress (absent = level 0)
  rng: RngState;
  activeRun: ActiveZoneRun;
  clearedZones: string[]; // unlock frontier: cleared ZoneDef.id set
  stats: GameStats;
  legacy?: LegacyV1;
  lastTick: number; // epoch ms, caller-supplied (seam for future auto-attack)
}

/** The current enemy resolved from content + position, with effective stats. */
export interface ActiveEnemy {
  id: string;
  name: string;
  maxHp: Decimal;
  attack: Decimal;
  defence: Decimal;
  xpReward: Decimal;
  stonesReward: Decimal;
}

/** A primary-attribute key for allocation intents. */
export type AttributeKey = "str" | "agi" | "int";

// ============================================================================
// Combat resolution types (transient — see specs/009 data-model.md)
// Built per exchange from serialized state and discarded; never persisted, so
// the save schema is unchanged (Constitution V; spec 009 FR-014/SC-006).
// ============================================================================

/** Offensive/defensive damage channel key. Today only "physical" exists (FR-010). */
export type CombatChannel = string;

/** The combat action being resolved; the resolver maps it to an ordered stage list. */
export type CombatAction = "punch";

/** Shared open shape for any fighter (player, enemy, future ally/summon/boss). */
export interface Combatant {
  id: string;
  hp: Decimal;
  attack: Record<CombatChannel, Decimal>;
  defence: Record<CombatChannel, Decimal>;
}

/** Immutable snapshot one resolution runs over; stages return a NEW context (Constitution IV). */
export interface CombatContext {
  action: CombatAction;
  player: Combatant;
  enemy: Combatant;
  rng: RngState; // seeded PRNG threaded through; undrawn this slice (FR-008)
  damageToEnemy: Decimal; // accumulated this resolution
  damageToPlayer: Decimal;
}

/** One pure step in the ordered pipeline: reads the context, returns a new one. */
export type EffectStage = (ctx: CombatContext, content: GameContent) => CombatContext;

/** The result a caller applies to state — PunchResult fields plus the threaded rng. */
export interface Outcome {
  enemyHpAfter: Decimal; // clamped ≥ 0
  damageToEnemy: Decimal;
  enemyDefeated: boolean;
  damageToPlayer: Decimal; // 0 when the enemy was defeated (no counter)
  playerHpAfter: Decimal; // clamped ≥ 0
  playerDefeated: boolean;
  rng: RngState; // threaded through; unchanged this slice
}

/** Authored data describing a mechanic — a SEAM ONLY in this feature (none shipped). */
export interface CombatMechanic {
  id: string;
  kind: string; // dispatch key into the EffectRegistry
}

/** A pure handler that contributes a stage for a mechanic `kind`. */
export type EffectHandler = (mechanic: CombatMechanic) => EffectStage;

/** Generic registry: kind → handler. Empty in shipped content this slice. */
export type EffectRegistry = Record<string, EffectHandler>;
