/**
 * ensureRegen — auto-regenerate a depleted vein before extraction (US2 / T031).
 *
 * Pipeline position: PREPENDED to `actionStages.swing` (resolver.ts T032), so
 * a swing on a depleted vein regenerates first, then `extract` runs on the
 * fresh mix in the same atomic resolver fold (spec US2.1 atomicity).
 *
 * Behavior (binding — contracts/mining-resolver.md §3.1, updated by 025):
 *  - `Σ remaining > 0` → return ctx unchanged, RNG NOT advanced (short-circuit).
 *  - `Σ remaining = 0` → draw a fresh deposit through the shared vein helper
 *    (`selectVein` + `rollDeposit`, contracts/vein-generation.md §1–§2);
 *    replace `site.remaining` with the keyed map; bump `site.regenCount` by 1.
 *
 * RNG draws on regen: 1 (vein pick) + per-material draws per contract §4
 * (always-present 1 each; sporadic 1 on miss, 2 on hit) — roll-dependent,
 * unlike the pre-025 fixed `C`. Combined with the extract stage's draws, a
 * regen swing advances the counter accordingly.
 *
 * Pure: no Math.random, no Date.now, no module state.
 */
import { ZERO } from "../../../lib/decimal";
import { rollDeposit, selectVein } from "../veins";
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

  const selected = selectVein(nodeType.veins, ctx.rng);
  const rolled = rollDeposit(selected.vein, selected.rng);
  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: { ...site, remaining: rolled.remaining, regenCount: site.regenCount + 1 },
    },
    rng: rolled.rng,
  };
};
