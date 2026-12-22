/**
 * hitExtract stage — hit-based ore breaking (020).
 *
 * Replaces the instant-yield `extract` stage in the resolver pipeline.
 * Each swing accumulates hits on the current ore block; the block yields
 * ore only when `hitsLanded >= ore.densityTier × tuning.hitsPerDensityTier`.
 *
 * Behavior (binding — specs/020-mine-screen-hit-mining/contracts/hit-extract.md):
 *  1. `Σeligible ≤ 0` → return ctx unchanged, RNG NOT advanced (depleted guard;
 *     `ensureRegen` normally prevents this).
 *  2. `blockProgress === null` → pick a new block via `pickChannel` (+1 RNG draw).
 *  3. Accumulate: `hitsLanded += pickaxe.hitsPerSwing`.
 *  4. `hitsLanded >= threshold` → roll yield (+1 RNG draw), clamp to remaining,
 *     decrement remaining, set `blockProgress = null`, emit yield, set
 *     `blockBroken: true` (059 outcome flag — set by this break branch ONLY;
 *     the store gates tool wear on it, contracts/durability-drain-timing.md §1).
 *  5. `hitsLanded < threshold` → update `blockProgress`, no yield.
 *
 * RNG draws per call:
 *  - new block, no break: +1
 *  - new block + break:   +2
 *  - continuing, no break: 0
 *  - continuing + break:  +1
 *  - depleted guard:       0
 *
 * Pure: no Math.random(), no Date.now(), no module-level mutable state.
 */
import { Decimal, ZERO } from "../../../lib/decimal";
import { rollDecimal } from "../../rng";
import type { EffectStage } from "../extractable";
import { pickChannel } from "./extract";

export const hitExtract: EffectStage = (ctx, content) => {
  const { site, pickaxe } = ctx.extractable;
  const eligible = ctx.extractable.eligibleOreIds;
  const eligibleRemaining = Object.fromEntries(
    eligible.map((id) => [id, site.remaining[id] ?? ZERO]),
  ) as Record<string, Decimal>;
  const total = Object.values(eligibleRemaining).reduce((a, x) => a.add(x), ZERO);
  if (total.lte(0)) return ctx; // depleted guard — RNG preserved

  let rng = ctx.rng;
  let block = site.blockProgress;

  if (block === null) {
    const pick = pickChannel(eligibleRemaining, rng);
    rng = pick.rng;
    block = { oreId: pick.picked, hitsLanded: 0 };
  }

  // 028: wear-adjusted hits (contracts/tool-economy.md §4) — full hits at
  // healthy durability, `wornHitsFactor × hitsPerSwing` inside the worn band.
  const hitsLanded = block.hitsLanded + ctx.extractable.effectiveHitsPerSwing;
  const ore = content.oreTypes.find((o) => o.id === block!.oreId);
  if (!ore) return ctx; // defensive: unknown oreId — should not occur in valid authored state

  const threshold = ore.densityTier * content.tuning.hitsPerDensityTier;

  if (hitsLanded >= threshold) {
    const roll = rollDecimal(rng, pickaxe.yieldMin, pickaxe.yieldMax);
    const remaining = site.remaining[block.oreId] ?? ZERO;
    const yielded = Decimal.min(roll.value, remaining);
    return {
      ...ctx,
      extractable: {
        ...ctx.extractable,
        site: {
          ...site,
          remaining: { ...site.remaining, [block.oreId]: remaining.sub(yielded) },
          blockProgress: null,
        },
      },
      yields: { ...ctx.yields, [block.oreId]: (ctx.yields[block.oreId] ?? ZERO).add(yielded) },
      rng: roll.rng,
      blockBroken: true, // 059: at most one break per call → boolean, never a counter (FR-003)
    };
  }

  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: { ...site, blockProgress: { oreId: block.oreId, hitsLanded } },
    },
    rng,
  };
};
