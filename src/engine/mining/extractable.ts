/**
 * Runtime view types assembled per swing for the mining resolver pipeline.
 *
 * Built from `(state, content)` at the call boundary — never persisted; only
 * `SiteState.remaining` flows back into save shape. Reused by every stage
 * registered under `actionStages` in `./resolver.ts`. See
 * `specs/013-ore-veins-market/contracts/mining-resolver.md` §1–3 +
 * `data-model.md` §1 for the binding v6 shape (per-channel remaining +
 * keyed yields).
 */
import type { Decimal } from "../../lib/decimal";
import type { KeyedYield, RngState, SiteState } from "../model";
import type { MiningContent, NodeTypeDef, PickaxeTier } from "../../content/mining";

/**
 * The triple a stage needs to read: the mutable site state, the authored
 * node-type metadata for the site, and the equipped pickaxe. Colocated so the
 * stage signature stays small (`(ctx, content) → ctx`).
 */
export interface Extractable {
  /** Mutable per-site state; resolver returns a new copy with `remaining`
   *  decremented on the picked channel (v6 — `remaining` is keyed per oreId). */
  site: SiteState;
  /** Authored node-type metadata; `ensureRegen` reads the vein set from here. */
  nodeType: NodeTypeDef;
  /** Equipped tool tier. Read-only inside stages. */
  pickaxe: PickaxeTier;
  /** 028: hits this swing actually lands — `pickaxe.hitsPerSwing` at healthy
   *  durability, `× tuning.wornHitsFactor` inside the worn band (resolver
   *  computes it purely; contracts/tool-economy.md §4). Native number: the
   *  factor is a bounded tuning ratio (research R6). */
  effectiveHitsPerSwing: number;
  /** Ore ids mineable by the equipped pickaxe thresholds. */
  eligibleOreIds: string[];
  /** false for percent-of-value mines — ensureRegen skips auto-regen, forcing a paid Resurvey. */
  allowAutoRegen: boolean;
  /** 030: researched extraction-bonus product (contracts/research-engine.md
   *  §3.1); `d(1)` when no bonus context (default — `researchBonus` no-ops). */
  researchYieldFactor: Decimal;
}

/**
 * The immutable context one swing's stages fold over. Each stage returns a
 * new context (same shape); the resolver is a pure left-to-right fold.
 */
export interface ExtractionContext {
  extractable: Extractable;
  /** Yields produced so far this swing; accumulator over the stage list.
   *  v6: keyed per `OreType.id`; the picked channel of an extract swing
   *  receives the positive add, all others stay at their initial `d(0)`. */
  yields: KeyedYield;
  /** Current RNG; advanced by any stage that draws randomness. */
  rng: RngState;
  /** 059 (contracts/durability-drain-timing.md §1): outcome accumulator —
   *  `true` when this swing mined a block out (set by the `hitExtract` break
   *  branch ONLY); unset means "no block completed this swing". Runtime-only,
   *  never persisted. */
  blockBroken?: boolean;
}

/**
 * A pure stage in the resolver pipeline. New mechanics (refine, hazard,
 * automation) are *additive* — write a new `EffectStage` and append it to
 * `actionStages` in `./resolver.ts`; never edit the resolver itself
 * (Principle XI; contracts/mining-resolver.md §4). v6 exercises this seam
 * with one new stage (`ensureRegen`) prepended to the swing pipeline.
 */
export type EffectStage = (ctx: ExtractionContext, content: MiningContent) => ExtractionContext;
