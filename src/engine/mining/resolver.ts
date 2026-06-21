/**
 * Pure mining resolver — Principle XI realised (Constitution v2.0.0).
 *
 * ONE pure `resolve(action, site, content, rng, equippedPickaxeId)` that builds
 * an `ExtractionContext` and folds an ordered list of pure stages over it.
 *
 *   actionStages = { swing: [extract] }   // MVP: ONE stage today
 *
 * Adding a Tier 1 mechanic (refine, hazard, automation, …) is a new file under
 * `./stages/` + a new entry in `actionStages` — NEVER an edit to this
 * function. A spec that needs a `resolve` edit to land a normal extraction
 * mechanic is a signal the seam is wrong; fix the seam generically rather than
 * special-casing here (contracts/mining-resolver.md §4).
 *
 * Purity guarantees (binding):
 *  - no `Math.random()`, no `Date.now()` (verified by economy.test grep gate
 *    and by every stage file's lint surface).
 *  - same `(action, site, content, rng, equippedPickaxeId)` → byte-identical
 *    `ResolveResult` on every machine (Constitution IV / SC-003).
 *  - `rng.counter` advances by exactly the number of draws the registered
 *    stages performed.
 */
import { ZERO } from "../../lib/decimal";
import type { KeyedYield, RngState, SiteState } from "../model";
import type { MiningContent, NodeTypeDef, PickaxeTier } from "../../content/mining";
import type { EffectStage, ExtractionContext, Extractable } from "./extractable";
import { extract } from "./stages/extract";

/**
 * The action the resolver dispatches on. The UI dispatches the bare intent
 * `{ type: "swing" }`; the store reducer enriches it with the equipped
 * pickaxe + the active site's node type id (both looked up from state +
 * content) and passes the enriched `MiningAction` here. This keeps `resolve`'s
 * signature `(action, site, content, rng)` — matching the contract — while the
 * UI stays free of content lookups (Principle II separation).
 */
export type MiningAction = {
  kind: "swing";
  equippedPickaxeId: string;
  siteNodeTypeId: string;
};

export interface ResolveResult {
  /** Total yields produced this action (accumulator over the stage list). */
  yields: KeyedYield;
  /** Site state after the action (e.g. `remaining` decremented). */
  nextSite: SiteState;
  /** RNG advanced past whatever the action's stages drew. */
  rng: RngState;
}

/**
 * Action → ordered stage pipeline. The registry IS the seam — new mechanics
 * add stages or action kinds; the fold below never changes (Principle XI).
 */
const actionStages: Record<MiningAction["kind"], EffectStage[]> = {
  swing: [extract], // MVP: one stage today
};

/** Resolve content references for the equipped pickaxe + the site's node type. */
function buildExtractable(
  site: SiteState,
  content: MiningContent,
  siteNodeTypeId: string,
  equippedPickaxeId: string,
): Extractable {
  const nodeType = content.nodeTypes.find((n: NodeTypeDef) => n.id === siteNodeTypeId);
  if (!nodeType) throw new Error(`Unknown nodeTypeId "${siteNodeTypeId}"`);
  const pickaxe = content.pickaxes.find((p: PickaxeTier) => p.id === equippedPickaxeId);
  if (!pickaxe) throw new Error(`Unknown equippedPickaxeId "${equippedPickaxeId}"`);
  return { site, nodeType, pickaxe };
}

/**
 * Pure resolver — builds the context, folds the action's stages, returns the
 * new state slice (yields + nextSite + advanced rng). Callers persist the
 * pieces into the live `MiningState` (the store does this in `state/store.ts`).
 */
export function resolve(
  action: MiningAction,
  site: SiteState,
  content: MiningContent,
  rng: RngState,
): ResolveResult {
  const initialCtx: ExtractionContext = {
    extractable: buildExtractable(site, content, action.siteNodeTypeId, action.equippedPickaxeId),
    yields: { ore: ZERO },
    rng,
  };

  let ctx = initialCtx;
  for (const stage of actionStages[action.kind]) {
    ctx = stage(ctx, content);
  }

  return {
    yields: ctx.yields,
    nextSite: ctx.extractable.site,
    rng: ctx.rng,
  };
}
