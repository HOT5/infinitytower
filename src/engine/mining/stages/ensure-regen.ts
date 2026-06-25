/**
 * ensureRegen — auto-regenerate a depleted vein before extraction (US2 / T031).
 *
 * Pipeline position: PREPENDED to `actionStages.swing` (resolver.ts T032), so
 * a swing on a depleted vein regenerates first, then `extract` runs on the
 * fresh mix in the same atomic resolver fold (spec US2.1 atomicity).
 *
 * Behavior (binding — contracts/mining-resolver.md §3.1):
 *  - `Σ remaining > 0` → return ctx unchanged, RNG NOT advanced (short-circuit).
 *  - `Σ remaining = 0` → for each `Object.entries(regenMix)` in authored order
 *    draw `rollDecimal(rng, startMin, startMax)` threading rng; replace
 *    `site.remaining` with the keyed map; bump `site.regenCount` by 1.
 *
 * RNG draws on regen: exactly `C` (one per regenMix entry). Combined with the
 * extract stage's `+2`, a regen swing advances the counter by `C + 2` (= 5
 * for the MVP's 3-channel vein).
 *
 * Pure: no Math.random, no Date.now, no module state.
 */
import { ZERO } from "../../../lib/decimal";
import type { Decimal } from "../../../lib/decimal";
import { rollDecimal } from "../../rng";
import type { EffectStage } from "../extractable";

export const ensureRegen: EffectStage = (ctx) => {
  const { site, nodeType } = ctx.extractable;
  // Check eligible channels only — ineligible ore (too hard/dense for equipped pickaxe)
  // shouldn't block regen when everything mineable is gone.
  const eligibleTotal = ctx.extractable.eligibleOreIds.reduce(
    (a, id) => a.add(site.remaining[id] ?? ZERO), ZERO,
  );
  if (eligibleTotal.gt(0)) return ctx; // short-circuit; RNG preserved
  if (!ctx.extractable.allowAutoRegen) return ctx; // paid mine — player must use Resurvey

  let rng = ctx.rng;
  const fresh: Record<string, Decimal> = {};
  for (const [oreId, bounds] of Object.entries(nodeType.regenMix)) {
    const draw = rollDecimal(rng, bounds.startMin, bounds.startMax);
    fresh[oreId] = draw.value;
    rng = draw.rng;
  }
  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: { ...site, remaining: fresh, regenCount: site.regenCount + 1 },
    },
    rng,
  };
};
