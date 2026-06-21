/**
 * The one MVP extraction stage (Principle XI — Tier 0 has exactly one stage).
 *
 * Behavior (binding — see contracts/mining-resolver.md §3):
 *  - depleted site (`remaining ≤ 0`) → return ctx unchanged, RNG NOT advanced (FR-015)
 *  - otherwise, roll a Decimal in `[pickaxe.yieldMin, pickaxe.yieldMax]` from the
 *    seeded PRNG (FR-003); clamp against `site.remaining` so a swing never digs
 *    past zero (FR-004); decrement remaining and accumulate yield on the `ore`
 *    channel.
 *
 * Pure: no `Math.random()`, no `Date.now()`, no module-level mutable state
 * (Constitution IV). All arithmetic uses `Decimal` (Constitution III).
 *
 * Tier 1+ mechanics (refining, hazards, luck, automation, multi-channel) are
 * additive new stages — never an edit to this one or to the resolver fold.
 */
import { Decimal } from "../../../lib/decimal";
import { rollDecimal } from "../../rng";
import type { EffectStage } from "../extractable";

export const extract: EffectStage = (ctx) => {
  const { site, pickaxe } = ctx.extractable;
  if (site.remaining.lte(0)) return ctx; // FR-015 depleted no-op (RNG preserved)

  const roll = rollDecimal(ctx.rng, pickaxe.yieldMin, pickaxe.yieldMax);
  const yielded = Decimal.min(roll.value, site.remaining); // FR-004 over-roll clamp

  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: { ...site, remaining: site.remaining.sub(yielded) },
    },
    yields: { ...ctx.yields, ore: ctx.yields.ore.add(yielded) },
    rng: roll.rng,
  };
};
