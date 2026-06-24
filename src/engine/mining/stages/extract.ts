/**
 * The v6 extract stage — channel-aware (Principle XI seam exercised).
 *
 * Behavior (binding — see contracts/mining-resolver.md §3.2):
 *  - `Σremaining = 0` → return ctx unchanged, RNG NOT advanced (FR-015
 *    defensive no-op; in normal flow `ensureRegen` ahead of `extract` makes
 *    this unreachable, but the guard is belt-and-braces for direct test
 *    fixtures that bypass `ensureRegen`).
 *  - Otherwise:
 *      (1) Pick one channel weighted by `remaining[c] / Σremaining[c']`
 *          via a partial-sum scan over `Object.entries(remaining)` —
 *          ONE PRNG draw (R1). FP-edge fallback picks the last
 *          positive-remaining channel.
 *      (2) Roll a Decimal yield in `[pickaxe.yieldMin, pickaxe.yieldMax]`
 *          for the picked channel only — ONE more PRNG draw.
 *      (3) Per-channel clamp: `yielded = min(roll, remaining[picked])`;
 *          the picked channel may land at exactly `d(0)`.
 *      Accumulator: `yields[picked] += yielded`; every other channel
 *      stays at its initial `d(0)`.
 *
 * RNG draw accounting (binding — contracts/mining-resolver.md §3.3):
 *  - Normal swing (`Σremaining > 0`): exactly +2 counter advances.
 *  - Regen short-circuit handled by `ensureRegen` (which runs first under
 *    the registered pipeline; +C draws there + +2 here = +(C + 2) total).
 *
 * Pure: no `Math.random()`, no `Date.now()`, no module-level mutable state.
 */
import { Decimal, ZERO } from "../../../lib/decimal";
import { nextRng, rollDecimal } from "../../rng";
import type { RngState } from "../../model";
import type { EffectStage } from "../extractable";

/**
 * Weighted partial-sum channel pick (R1). One PRNG draw; iteration order is
 * `Object.entries(remaining)` which V8/SpiderMonkey deterministically follow
 * as authored insertion order for string keys. Returns the picked channel id
 * + the advanced RNG.
 *
 * FP-edge fallback: when `roll == 1 - ε` the cumulative accumulator can fall
 * just shy of the threshold; we pick the last positive-remaining channel
 * (rare path, ~5 lines, no extra PRNG draw).
 */
export function pickChannel(
  remaining: Record<string, Decimal>,
  rng: RngState,
): { picked: string; rng: RngState } {
  const total = Object.values(remaining).reduce((a, x) => a.add(x), ZERO);
  const roll = nextRng(rng);
  const threshold = total.mul(roll.value);
  let acc = ZERO;
  for (const [id, r] of Object.entries(remaining)) {
    if (r.lte(0)) continue;
    acc = acc.add(r);
    if (acc.gt(threshold)) return { picked: id, rng: roll.rng };
  }
  // FP fallback — last positive-remaining channel.
  const positive = Object.entries(remaining).filter(([, r]) => r.gt(0));
  const last = positive[positive.length - 1];
  // Caller guarantees Σremaining > 0 (checked in `extract`), so at least one
  // positive channel exists — the `!` is safe.
  return { picked: last![0], rng: roll.rng };
}

export const extract: EffectStage = (ctx) => {
  const { site, pickaxe } = ctx.extractable;
  const eligible = ctx.extractable.eligibleOreIds;
  const eligibleRemaining = Object.fromEntries(
    eligible.map((id) => [id, site.remaining[id] ?? ZERO]),
  ) as Record<string, Decimal>;
  const total = Object.values(eligibleRemaining).reduce((a, x) => a.add(x), ZERO);
  if (total.lte(0)) return ctx; // FR-015 defensive no-op (RNG preserved)

  const pick = pickChannel(eligibleRemaining, ctx.rng);
  const roll = rollDecimal(pick.rng, pickaxe.yieldMin, pickaxe.yieldMax);
  const yielded = Decimal.min(roll.value, site.remaining[pick.picked]); // per-channel clamp

  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: {
        ...site,
        remaining: {
          ...site.remaining,
          [pick.picked]: site.remaining[pick.picked].sub(yielded),
        },
      },
    },
    yields: {
      ...ctx.yields,
      [pick.picked]: ctx.yields[pick.picked].add(yielded),
    },
    rng: roll.rng,
  };
};
