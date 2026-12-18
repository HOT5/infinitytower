/**
 * researchBonus stage — extraction-bonus fold (030-research-tree, T018).
 *
 * Multiplies EVERY channel of `ctx.yields` by `extractable.researchYieldFactor`
 * when the factor differs from 1 (the common no-research case returns `ctx`
 * unchanged — no object churn). 0 RNG draws: `rng` passes through untouched,
 * so the resolver's draw-accounting guarantee holds (FR-007/SC-003).
 *
 * Accepted quirk (research R3): this stage runs AFTER `hitExtract`, which
 * already clamped to `site.remaining` — bonus ore is not consumed from the
 * vein; the site decrements by the base roll only. Deterministic.
 *
 * Pure: no Math.random(), no Date.now(), no module-level mutable state.
 */
import type { EffectStage } from "../extractable";

export const researchBonus: EffectStage = (ctx) => {
  const factor = ctx.extractable.researchYieldFactor;
  if (factor.eq(1)) return ctx;
  const yields = Object.fromEntries(
    Object.entries(ctx.yields).map(([oreId, amount]) => [oreId, amount.mul(factor)]),
  );
  return { ...ctx, yields };
};