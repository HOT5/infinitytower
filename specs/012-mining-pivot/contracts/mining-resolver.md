# Contract: Mining Resolver

**Module**: `src/engine/mining/resolver.ts` + `src/engine/mining/stages/extract.ts`
**Consumed by**: `src/state/store.ts` (the `swing` action reducer)
**Constitution**: Principles III, IV, XI

This contract defines the **public surface** of the pure mining resolver. It is
the authoritative spec for the resolver's signature, purity guarantees, stage
interface, and additive seams. Implementations MUST conform; tests assert
conformance.

## 1. Public function

```ts
export function resolve(
  action: MiningAction,
  site: SiteState,
  content: MiningContent,
  rng: RngState,
): ResolveResult;

export type MiningAction = { kind: "swing" };

export interface ResolveResult {
  yields: KeyedYield;     // accumulator: total yields produced this action
  nextSite: SiteState;    // site state after the action (e.g. remaining decremented)
  rng: RngState;          // RNG advanced past whatever the action consumed
}
```

**Purity guarantees** (binding):
- No `Math.random()` and no `Date.now()` inside `resolve` or any stage it calls
  (verified by grep gate in CI / code review).
- No closure over module-level mutable state. `resolve` reads only its
  arguments and module-level **constants**.
- Returns the same `ResolveResult` for the same `(action, site, content, rng)`
  triple, every time, on every machine (Constitution IV / SC-003).
- `rng.counter` advances **monotonically** by the exact number of draws the
  registered stages performed (no skipped or duplicated draws).

## 2. Internal composition

```ts
type EffectStage = (
  ctx: ExtractionContext,
  content: MiningContent,
) => ExtractionContext;

const actionStages: Record<MiningAction["kind"], EffectStage[]> = {
  swing: [extract],     // MVP: ONE stage today
};
```

`resolve` builds an initial `ExtractionContext`, looks up the action's stage
list, and folds the stages left-to-right:

```ts
let ctx: ExtractionContext = {
  extractable: buildExtractable(site, content, equippedPickaxeId),
  yields: { ore: ZERO },
  rng,
};
for (const stage of actionStages[action.kind]) {
  ctx = stage(ctx, content);
}
return {
  yields: ctx.yields,
  nextSite: ctx.extractable.site,
  rng: ctx.rng,
};
```

The caller passes `equippedPickaxeId` separately (or threads it via the action
payload — either is acceptable). `buildExtractable` resolves the equipped tier
+ site's node type from content.

## 3. The `extract` stage (MVP — the one stage)

```ts
export const extract: EffectStage = (ctx, content) => {
  const { site, pickaxe } = ctx.extractable;
  if (site.remaining.lte(0)) return ctx;  // depleted no-op (FR-015)

  const roll = rollDecimal(ctx.rng, pickaxe.yieldMin, pickaxe.yieldMax);
  const yielded = Decimal.min(roll.value, site.remaining);  // FR-004 clamp

  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: { ...ctx.extractable.site, remaining: site.remaining.sub(yielded) },
    },
    yields: { ore: ctx.yields.ore.add(yielded) },
    rng: roll.rng,
  };
};
```

**Behavioral guarantees**:
- (FR-003) For non-depleted sites and non-clamped rolls,
  `pickaxe.yieldMin ≤ yielded ≤ pickaxe.yieldMax`.
- (FR-004) `yielded = min(roll, remaining)`; `remaining` never goes negative.
- (FR-015) When `remaining = 0` on entry, the stage returns `ctx` *unchanged*
  (including the RNG — no draw is made; the seed advances only when the
  swing has something to yield).
- (Principle III) All arithmetic uses `Decimal`. No native-number addition or
  subtraction of gameplay values.

## 4. Extension seams (forward-compat, MVP does not exercise)

The resolver shape is **fixed**. Future mechanics MUST attach as data + at
most one new pure stage. Specifically:

- **A new yield channel** (gas, crystal, isotope) → add the key to
  `KeyedYield` and ensure `ZERO`-default merge. No resolver edit. The
  `extract` stage may be parametrized over `channel: keyof KeyedYield` later;
  for MVP it is hardcoded to `ore` because there is only one channel.
- **A refining stage** → write `refine: EffectStage` in
  `mining/stages/refine.ts`, append to `actionStages.swing` (or a new
  `actionStages.refineRecipe`). No `resolve` edit.
- **A hazard / cave-in stage** → same pattern. The stage reads hazard content
  off `content`, may draw from `ctx.rng`, may modify `ctx.yields`, returns a
  new `ctx`. No `resolve` edit; no special-casing.
- **A new action kind** (e.g. `survey`, `automate`) → add a key to the
  `MiningAction` discriminated union + a key to `actionStages`. The fold is
  the same; the per-action stage list is data.

A spec that needs an engine `resolve` edit to land a normal extraction
mechanic is a signal the seam is wrong — fix the seam generically (e.g.
introduce phase/priority on the stage type) rather than special-casing inside
`resolve` (Principle XI).

## 5. Required tests (`tests/unit/mining/`)

- `resolver.test.ts`:
  - Seeded RNG produces bounded yields across 100 consecutive swings (SC-002).
  - Same seed + same swing count → byte-identical final state (SC-003).
  - Vein depletes in `[50, 100]` rusty swings for the authored starter content
    (SC-004; fixed seed).
  - Once `remaining = 0`, further swings return `{ yields: { ore: d(0) },
    nextSite: { remaining: d(0) }, rng }` with `rng` unchanged.

- `extract.stage.test.ts`:
  - Pure: `extract(ctx, content)` returns a new object; the input `ctx` is
    not mutated.
  - Content-driven: changing `pickaxe.yieldMax` in content shifts the
    distribution; no engine edit required.
  - Clamp: `remaining = d(1)`, rusty tier (`yieldMin = d(1), yieldMax = d(2)`)
    → `yielded ≤ d(1)` and `remaining` becomes exactly `d(0)`.
  - Depleted: `remaining = d(0)` → `ctx` returned unchanged; RNG not advanced.

## 6. Out of scope for this contract

- Luck factor on `rollDecimal` (Tier 1+; MVP passes the default `d(0)`).
- Multi-channel yields, hazards, depletion curves, automation, refining.
- Per-swing cooldowns or auto-mining timers.
