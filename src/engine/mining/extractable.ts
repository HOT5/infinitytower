/**
 * Runtime view types assembled per swing for the mining resolver pipeline.
 *
 * Built from `(state, content)` at the call boundary — never persisted; only
 * `SiteState.remaining` flows back into save shape. Reused by every stage
 * registered under `actionStages` in `./resolver.ts`. See
 * `specs/012-mining-pivot/contracts/mining-resolver.md` §1–2 +
 * `data-model.md` §3 for the binding shape.
 */
import type { KeyedYield, RngState, SiteState } from "../model";
import type { MiningContent, NodeTypeDef, PickaxeTier } from "../../content/mining";

/**
 * The triple a stage needs to read: the mutable site state, the authored
 * node-type metadata for the site, and the equipped pickaxe. Colocated so the
 * stage signature stays small (`(ctx, content) → ctx`).
 */
export interface Extractable {
  /** Mutable per-site state; resolver returns a new copy with `remaining` decremented. */
  site: SiteState;
  /** Authored node-type metadata. Read-only inside stages. */
  nodeType: NodeTypeDef;
  /** Equipped tool tier. Read-only inside stages. */
  pickaxe: PickaxeTier;
}

/**
 * The immutable context one swing's stages fold over. Each stage returns a
 * new context (same shape); the resolver is a pure left-to-right fold.
 */
export interface ExtractionContext {
  extractable: Extractable;
  /** Yields produced so far this swing; accumulator over the stage list. */
  yields: KeyedYield;
  /** Current RNG; advanced by any stage that draws randomness. */
  rng: RngState;
}

/**
 * A pure stage in the resolver pipeline. New mechanics (refine, hazard,
 * automation) are *additive* — write a new `EffectStage` and append it to
 * `actionStages` in `./resolver.ts`; never edit the resolver itself
 * (Principle XI; contracts/mining-resolver.md §4).
 */
export type EffectStage = (ctx: ExtractionContext, content: MiningContent) => ExtractionContext;
