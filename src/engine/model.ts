/**
 * Domain model — the typed surface for the v5 mining game.
 *
 * This module is data-only (no logic). All gameplay numbers are `Decimal`
 * (Constitution III); the sole `break_infinity.js` importer is
 * `src/lib/decimal.ts`. `RngState` lives here so the kept-verbatim
 * `src/engine/rng.ts` can keep its `import type { RngState } from "./model"`
 * (Constitution IV — pure seeded PRNG threaded through state). Content types
 * live in `src/content/mining.ts`; runtime context types for the resolver
 * pipeline live in `src/engine/mining/extractable.ts`.
 */
import type { Decimal } from "../lib/decimal";

// ============================================================================
// RNG (re-exported for engine consumers; defined here so rng.ts stays
// import-only; see contracts/save-migration.md + data-model.md §1)
// ============================================================================

/** Seeded PRNG state — `seed` is opaque text, `counter` advances on every draw. */
export interface RngState {
  seed: string;
  counter: number;
}

// ============================================================================
// State (persisted — see data-model.md §1 + contracts/save-migration.md §3)
// ============================================================================

/**
 * Yield-channel map: shared between resolver output and player inventory so a
 * swing's `yields` merges into `inventory` field-by-field. MVP has one channel
 * (`ore`); Tier 1+ resources are additive optional keys (gas?, crystal?, …)
 * (Principle XI).
 */
export interface KeyedYield {
  ore: Decimal;
}

/** Per-site mutable state. `remaining` is the only field that changes per swing. */
export interface SiteState {
  /** Ore left in this vein. Clamped ≥ 0 by the extract stage (FR-004). */
  remaining: Decimal;
}

/** Player-side mine state — inventory, credits, equipped tool, per-site remaining. */
export interface MineState {
  /** Currently-active mine id (matches `MineDef.id`). MVP: "abandoned-mine". */
  activeMineId: string;
  /** Per-site mutable state keyed by `SiteDef.id`. MVP: one entry. */
  sites: Record<string, SiteState>;
  /** Equipped pickaxe tier id (matches `PickaxeTier.id`). MVP starter: "rusty". */
  equippedPickaxeId: string;
  /** Resource inventory; same shape as `KeyedYield` (Principle XI). */
  inventory: KeyedYield;
  /** Soft currency. MVP: one channel; Tier 1+ prestige introduces a keyed map. */
  credits: Decimal;
}

/** The top-level v5 game state (saved verbatim via `src/engine/save/schema.ts`). */
export interface MiningState {
  /** Schema version; always === CURRENT_SAVE_VERSION (= 5) for live state. */
  version: number;
  /** Seeded PRNG state — threaded through every randomized engine call. */
  rng: RngState;
  /** All mine + player domain state. */
  mine: MineState;
  /** Last engine-tick anchor; reserved for Tier 1 automation (research §R8). */
  lastTick: number;
}
