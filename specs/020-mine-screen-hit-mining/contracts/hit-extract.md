# Contract: hitExtract Stage (020)

## Purpose

Defines the binding behavior of the `hitExtract` engine stage — the pure function that replaces `extract` in the `swing` pipeline for hit-based ore breaking.

---

## §1 — Signature

```
hitExtract: EffectStage = (ctx: ExtractionContext, content: MiningContent) => ExtractionContext
```

Pure: no `Math.random()`, no `Date.now()`. Same inputs → byte-identical output (Constitution IV).

---

## §2 — Preconditions (caller guarantees)

- `ensureRegen` ran before `hitExtract` in the same stage fold. `Σremaining` is normally > 0 at this point.
- `ctx.extractable.eligibleOreIds` is non-empty if `Σeligible > 0`.
- `content.tuning.hitsPerDensityTier >= 1` (enforced by load-time validation).
- `ctx.extractable.pickaxe.hitsPerSwing >= 1` (enforced by load-time validation).

---

## §3 — Behavior

### §3.1 — Depleted guard

If `Σ(site.remaining[id] for id in eligibleOreIds) ≤ 0`: return `ctx` unchanged, RNG NOT advanced. This is a defensive no-op; `ensureRegen` normally prevents it.

### §3.2 — Block selection (first swing on a site, or after a break)

If `site.blockProgress === null`:
1. Run `pickChannel(eligibleRemaining, ctx.rng)` — ONE RNG draw. (Reuses the exported function from `extract.ts`.)
2. Set `blockProgress = { oreId: picked, hitsLanded: 0 }`.

### §3.3 — Hit accumulation

Add `pickaxe.hitsPerSwing` to `blockProgress.hitsLanded`.

### §3.4 — Break check

Compute `threshold = ore.densityTier × content.tuning.hitsPerDensityTier` where `ore` is the `OreType` matching `blockProgress.oreId`.

If `blockProgress.hitsLanded >= threshold`:
1. Roll yield in `[pickaxe.yieldMin, pickaxe.yieldMax]` — ONE RNG draw.
2. Clamp: `yielded = min(roll, site.remaining[oreId])`.
3. Decrement `remaining[oreId]` by `yielded`.
4. Add `yielded` to `ctx.yields[oreId]`.
5. Set `blockProgress = null`.

If `hitsLanded < threshold`: no yield, no RNG draw.

### §3.5 — RNG draw accounting (binding)

| Scenario | Draws |
|---------|-------|
| New block picked, no break | 1 (channel pick) |
| New block picked AND breaks in same swing | 2 (channel pick + yield roll) |
| Continuing block, no break | 0 |
| Continuing block, breaks | 1 (yield roll) |
| Depleted guard (no-op) | 0 |

---

## §4 — Invariants (binding)

1. `ctx.yields[c]` is 0 for all `c ≠ blockProgress.oreId` within a single invocation (only one channel yields per stage call).
2. `site.remaining[c]` is never negative after this stage.
3. `blockProgress.hitsLanded` after this stage is in `[0, threshold - 1]` (a fresh block after break resets to `null`, not `0`).
4. If the stage returns a non-zero yield, `blockProgress` in the returned site is `null`.
5. If the stage returns a zero yield AND no block was just started, `blockProgress.hitsLanded` increased by exactly `pickaxe.hitsPerSwing`.

---

## §5 — Interaction with existing `extract` stage

`extract` is NOT called when `hitExtract` is in the pipeline. The `actionStages.swing` array is `[ensureRegen, hitExtract]`. The `extract` function and file remain in the codebase (existing tests reference it) but are no longer registered.

---

## §6 — Save serialization

`blockProgress` serializes as `{ oreId: string; hitsLanded: number } | null`. `null` is serialized as JSON `null`. Old v8 saves with no `blockProgress` field deserialize as `null`. See data-model.md §5.
