/**
 * Pure mining resolver — Principle XI realised (Constitution v2.0.0).
 *
 * ONE pure `resolve(action, site, content, rng)` that builds an
 * `ExtractionContext` and folds an ordered list of pure stages over it.
 *
 *   actionStages = { swing: [extract] }     // US1: still one stage
 *   actionStages = { swing: [ensureRegen, extract] }  // US2 adds one entry
 *
 * Adding a Tier 1 mechanic (refine, hazard, automation, …) is a new file under
 * `./stages/` + a new entry in `actionStages` — NEVER an edit to this
 * function. A spec that needs a `resolve` edit to land a normal extraction
 * mechanic is a signal the seam is wrong (Principle XI;
 * contracts/mining-resolver.md §4).
 *
 * v6 widens the initial `ctx.yields` to one `ZERO` per authored `OreType.id`
 * (so the extract stage and tests can rely on every channel being present as
 * a key). The fold function itself is byte-identical to v5 — this is the
 * one-line widen the contract calls for.
 *
 * Purity guarantees (binding):
 *  - no `Math.random()`, no `Date.now()` (verified by stage grep gates).
 *  - same `(action, site, content, rng)` → byte-identical `ResolveResult`
 *    on every machine (Constitution IV / SC-003 / SC-013).
 *  - `rng.counter` advances by exactly the number of draws the registered
 *    stages performed.
 */
import { ONE, ZERO } from "../../lib/decimal";
import type { Decimal } from "../../lib/decimal";
import type { KeyedYield, RngState, SiteState } from "../model";
import type { MiningContent, NodeTypeDef, PickaxeTier } from "../../content/mining";
import type { EffectStage, ExtractionContext, Extractable } from "./extractable";
import { veinMaterialIds } from "./veins";
import { ensureRegen } from "./stages/ensure-regen";
import { hitExtract } from "./stages/hitExtract";
import { researchBonus } from "./stages/researchBonus";

/**
 * The action the resolver dispatches on. The UI dispatches the bare intent
 * `{ type: "swing" }`; the store reducer enriches it with the equipped
 * pickaxe + the active site's node type id (both looked up from state +
 * content) and passes the enriched `MiningAction` here.
 */
export type MiningAction = {
  kind: "swing";
  equippedPickaxeId: string;
  siteNodeTypeId: string;
  mineId: string;
  /** 028: the equipped tool's current durability (contracts/tool-economy.md
   *  §4). `undefined` = no durability context → full hits. Auto-miners never
   *  set it (FR-010: robots ignore durability). */
  toolDurability?: Decimal;
  /** 030: researched extraction-bonus product (contracts/research-engine.md
   *  §3.1). `undefined` = no bonus context → d(1). Auto-miners never set it
   *  (research R7: robots don't route through `resolve`). */
  researchYieldFactor?: Decimal;
};

export interface ResolveResult {
  /** v6: keyed map over `OreType.id`. The picked channel of an extract
   *  swing has a positive value; every other channel is `d(0)`. */
  yields: KeyedYield;
  /** Site state after the action (per-channel `remaining` decremented;
   *  `regenCount` possibly bumped by `ensureRegen` once US2 lands). */
  nextSite: SiteState;
  /** RNG advanced past whatever the action's stages drew. */
  rng: RngState;
  /** 059 (contracts/durability-drain-timing.md §1): `true` when this swing
   *  mined a block out — `ctx.blockBroken ?? false` at the return. The store's
   *  `reduceSwing` gates `applyWear` on it; additive widen, fold unchanged. */
  blockBroken: boolean;
  missingThresholds: Record<string, { hardness: number; density: number }>;
}

/**
 * Action → ordered stage pipeline. The registry IS the seam — new mechanics
 * add stages or action kinds; the fold below never changes (Principle XI).
 */
const actionStages: Record<MiningAction["kind"], EffectStage[]> = {
  // 030: `researchBonus` appended — the sanctioned registry seam (Principle XI).
  swing: [ensureRegen, hitExtract, researchBonus],
};

/** Resolve content references for the equipped pickaxe + the site's node type. */
function buildExtractable(
  site: SiteState,
  content: MiningContent,
  siteNodeTypeId: string,
  equippedPickaxeId: string,
  mineId: string,
  toolDurability?: Decimal,
  researchYieldFactor?: Decimal,
): Extractable {
  const nodeType = content.nodeTypes.find((n: NodeTypeDef) => n.id === siteNodeTypeId);
  if (!nodeType) throw new Error(`Unknown nodeTypeId "${siteNodeTypeId}"`);
  const pickaxe = content.pickaxes.find((p: PickaxeTier) => p.id === equippedPickaxeId);
  if (!pickaxe) throw new Error(`Unknown equippedPickaxeId "${equippedPickaxeId}"`);
  const mine = content.mines.find((m) => m.id === mineId);
  const allowAutoRegen = !mine || mine.refreshPolicy === "free-unlimited";
  // 025: the node type's channel universe is the union of its veins' material
  // ids (was: regenMix keys). The fold and actionStages registry are untouched.
  const allowedInMine = new Set(veinMaterialIds(nodeType.veins));
  const eligibleOreIds = content.oreTypes
    .filter(
      (ore) =>
        allowedInMine.has(ore.id) &&
        pickaxe.maxHardnessTier >= ore.hardnessTier &&
        pickaxe.maxDensityTier >= ore.densityTier,
    )
    .map((ore) => ore.id);
  // 028 penalty seam (contracts/tool-economy.md §4): inside the worn band the
  // swing lands `wornHitsFactor × hitsPerSwing` hits — soft penalty, mining is
  // never hard-blocked (FR-006: even at durability 0 the hits still land).
  const worn =
    toolDurability !== undefined &&
    toolDurability.lt(pickaxe.durabilityMax.mul(content.tuning.wornThresholdFraction));
  const effectiveHitsPerSwing = worn
    ? pickaxe.hitsPerSwing * content.tuning.wornHitsFactor
    : pickaxe.hitsPerSwing;
  return {
    site,
    nodeType,
    pickaxe,
    eligibleOreIds,
    allowAutoRegen,
    effectiveHitsPerSwing,
    // 030: default d(1) — `undefined` action field means no bonus context.
    researchYieldFactor: researchYieldFactor ?? ONE,
  };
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
  // v6: keyed-yield init — one `ZERO` per authored oreType.id. The extract
  // stage's `yields[picked]` add-on can then assume every channel key is
  // already present (no `?? ZERO` fallbacks needed downstream).
  const initialYields: KeyedYield = Object.fromEntries(
    content.oreTypes.map((o) => [o.id, ZERO]),
  );

  const initialCtx: ExtractionContext = {
    extractable: buildExtractable(site, content, action.siteNodeTypeId, action.equippedPickaxeId, action.mineId, action.toolDurability, action.researchYieldFactor),
    yields: initialYields,
    rng,
  };

  let ctx = initialCtx;
  for (const stage of actionStages[action.kind]) {
    ctx = stage(ctx, content);
  }

  // 025: "in this mine" = material of one of the node type's veins.
  const mineMaterialIds = new Set(veinMaterialIds(ctx.extractable.nodeType.veins));
  const missingThresholds = Object.fromEntries(
    content.oreTypes
      .filter((ore) => mineMaterialIds.has(ore.id))
      .filter(
        (ore) =>
          ctx.extractable.pickaxe.maxHardnessTier < ore.hardnessTier ||
          ctx.extractable.pickaxe.maxDensityTier < ore.densityTier,
      )
      .map((ore) => [
        ore.id,
        {
          hardness: Math.max(0, ore.hardnessTier - ctx.extractable.pickaxe.maxHardnessTier),
          density: Math.max(0, ore.densityTier - ctx.extractable.pickaxe.maxDensityTier),
        },
      ]),
  );

  return {
    yields: ctx.yields,
    nextSite: ctx.extractable.site,
    rng: ctx.rng,
    blockBroken: ctx.blockBroken ?? false,
    missingThresholds,
  };
}
