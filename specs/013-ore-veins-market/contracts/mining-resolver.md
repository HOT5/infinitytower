# Contract: Mining Resolver (v6 — channel-aware extract + ensureRegen)

**Module**: `src/engine/mining/resolver.ts` + `src/engine/mining/stages/{ensureRegen,extract}.ts`
**Consumed by**: `src/state/store.ts` (the `swing` action reducer)
**Constitution**: Principles III, IV, XI

This contract supersedes spec 012's `contracts/mining-resolver.md` for v6. The
**public surface of `resolve` is UNCHANGED** — the seam Principle XI mandated
finally absorbs a real Tier 1 mechanic with **zero edits to the resolver fold
function** and **one new registry entry**. Implementations MUST conform; tests
assert conformance.

## 1. Public function

```ts
export function resolve(
  action: MiningAction,
  site: SiteState,                  // v6: site.remaining is now Record<oreTypeId, Decimal>; site.regenCount is new
  content: MiningContent,
  rng: RngState,
): ResolveResult;

export type MiningAction = {
  kind: "swing";
  equippedPickaxeId: string;
  siteNodeTypeId: string;
};

export interface ResolveResult {
  /** v6: yields is Record<oreTypeId, Decimal> — every authored oreType is a key;
   *  the picked channel of the swing has a positive value, the rest default to d(0). */
  yields: Record<string, Decimal>;
  /** Site state after the action: per-channel remaining decremented, regenCount possibly bumped. */
  nextSite: SiteState;
  /** RNG advanced past whatever the action's stages drew (channel pick + yield roll,
   *  plus C regen draws on a regen swing — see §3.2 / §3.3 below). */
  rng: RngState;
}
```

**Purity guarantees** (binding — UNCHANGED from v5):
- No `Math.random()` and no `Date.now()` inside `resolve` or any stage it calls
  (verified by grep gate in CI / code review).
- No closure over module-level mutable state. `resolve` reads only its
  arguments and module-level **constants** (the `actionStages` registry is the
  only such constant; its values are pure stages).
- Returns the same `ResolveResult` for the same `(action, site, content, rng)`
  quadruple, every time, on every machine (Constitution IV / SC-003 / SC-013).
- `rng.counter` advances **monotonically** by the exact number of draws the
  registered stages performed (no skipped or duplicated draws).

## 2. Internal composition

```ts
type EffectStage = (
  ctx: ExtractionContext,
  content: MiningContent,
) => ExtractionContext;

const actionStages: Record<MiningAction["kind"], EffectStage[]> = {
  swing: [ensureRegen, extract],     // v6: TWO stages — the registry IS the seam
};
```

`resolve` builds an initial `ExtractionContext`, looks up the action's stage
list, and folds the stages left-to-right (UNCHANGED from v5):

```ts
let ctx: ExtractionContext = {
  extractable: buildExtractable(site, content, action.siteNodeTypeId, action.equippedPickaxeId),
  yields: Object.fromEntries(content.oreTypes.map((o) => [o.id, ZERO])),  // v6: keyed map, all channels default d(0)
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

The **fold function itself is byte-identical to v5** — adding `ensureRegen`
is one registry entry, not a function rewrite. This is exactly the additive
seam Principle XI mandated; the only `resolve` edit is widening the initial
`yields` map from `{ ore: ZERO }` to one ZERO per authored oreType.

## 3. The stages

### 3.1 `ensureRegen` — new pure stage (v6)

```ts
export const ensureRegen: EffectStage = (ctx, content) => {
  const { site, nodeType } = ctx.extractable;
  // ponytail: ZERO-init the sum once; skip the lib import overhead — see lib/decimal.ts.
  const total = Object.values(site.remaining).reduce((a, x) => a.add(x), ZERO);
  if (total.gt(0)) return ctx;             // FR-009 short-circuit: RNG NOT advanced

  // Σremaining = 0 → re-roll every channel declared in nodeType.regenMix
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
```

**Behavioral guarantees** (binding):
- (FR-008 / FR-009) **Short-circuit**: when `Σremaining > 0` on entry, the stage
  returns `ctx` *unchanged* (including `ctx.rng` — no draw is made). 99.9% of
  swings hit this fast path; the cost is one `reduce` + one `gt` comparison.
- (FR-009) **Regen roll**: when `Σremaining = 0` on entry, the stage rolls
  exactly **`|nodeType.regenMix|`** PRNG draws (one per declared channel),
  advancing `ctx.rng.counter` by that count. For MVP's 3-channel `ore-vein`,
  every regen advances the counter by 3.
- (FR-009) **Iteration order**: keys are iterated in `Object.entries(nodeType.regenMix)`
  order — which V8/SpiderMonkey deterministically follow as authored insertion
  order. Determinism is preserved across machines (Constitution IV / SC-003).
- (FR-009) **regenCount bump**: when regen runs, `site.regenCount` increments
  by exactly 1. When regen short-circuits, `regenCount` is unchanged.
- (Principle III) The `Σremaining > 0` check uses `Decimal.gt`; the regen
  draws produce Decimals; no native-number gameplay arithmetic.
- (R6 — single source of truth) The same `nodeType.regenMix` ranges drive
  both first-site initialization (in `createInitialMiningState`) and every
  subsequent regen. There is no drift between first-spawn and regen-spawn
  composition distributions.

### 3.2 `extract` — channel-aware (v6 in-place upgrade of v5's `extract`)

```ts
export const extract: EffectStage = (ctx, content) => {
  const { site, pickaxe } = ctx.extractable;
  const total = Object.values(site.remaining).reduce((a, x) => a.add(x), ZERO);
  if (total.lte(0)) return ctx;            // FR-015 defensive no-op (unreachable in normal flow)

  // (1) Pick a channel weighted by remaining (R1 — probability ∝ remaining[c]).
  const pick = pickChannel(site.remaining, ctx.rng);

  // (2) Roll a yield in [yieldMin, yieldMax] for the picked channel only.
  const roll = rollDecimal(pick.rng, pickaxe.yieldMin, pickaxe.yieldMax);

  // (3) Per-channel clamp: the swing never digs past zero on the picked channel.
  const yielded = Decimal.min(roll.value, site.remaining[pick.picked]);

  return {
    ...ctx,
    extractable: {
      ...ctx.extractable,
      site: {
        ...site,
        remaining: { ...site.remaining, [pick.picked]: site.remaining[pick.picked].sub(yielded) },
      },
    },
    yields: { ...ctx.yields, [pick.picked]: ctx.yields[pick.picked].add(yielded) },
    rng: roll.rng,
  };
};

// pickChannel — partial-sum scan (R1). Lives in ./stages/extract.ts (or a
// sibling helper; not a new exported module). One Decimal sum + one PRNG draw.
function pickChannel(
  remaining: Record<string, Decimal>,
  rng: RngState,
): { picked: string; rng: RngState } {
  const total = Object.values(remaining).reduce((a, x) => a.add(x), ZERO);
  const roll = nextRng(rng);                              // ∈ [0, 1)
  const threshold = total.mul(roll.value);
  let acc = ZERO;
  for (const [id, r] of Object.entries(remaining)) {
    if (r.lte(0)) continue;
    acc = acc.add(r);
    if (acc.gt(threshold)) return { picked: id, rng: roll.rng };
  }
  // FP edge: roll == 1 - ε could fall past every accumulator. Pick the last
  // positive-remaining channel as the safety case (one Decimal scan; rare path).
  const last = Object.entries(remaining).filter(([, r]) => r.gt(0)).at(-1)!;
  return { picked: last[0], rng: roll.rng };
}
```

**Behavioral guarantees** (binding):
- (FR-005 / FR-006) **One channel per swing**: exactly one entry in
  `ctx.yields` receives a positive add; every other channel stays at its
  default `d(0)` (or its accumulated value if a future Tier 2+ stage produces
  multi-channel yield).
- (FR-006) **Probability ∝ remaining**: over many swings against a fixed
  composition, the empirical pick frequencies converge to
  `remaining[c] / Σremaining[c']` (statistical test in
  `extract.stage.test.ts`).
- (FR-007 / FR-004 in spec 012) **Per-channel clamp**: `yielded = min(roll,
  remaining[picked])`. Per-channel `remaining` never goes negative; the
  picked channel may land at exactly `d(0)` from a clamping swing.
- (FR-015 — defensive no-op) When `Σremaining = 0` on entry, the stage
  returns `ctx` *unchanged* (RNG not advanced). In normal flow this branch
  is unreachable because `ensureRegen` runs first; the guard is kept as
  belt-and-braces for direct test fixtures that bypass `ensureRegen`.
- (Principle III) `pickaxe.yieldMin`, `pickaxe.yieldMax`, `remaining[c]`,
  `threshold` are all `Decimal`. No native-number gameplay arithmetic.
- (R1 — RNG predictability) On the normal path `extract` consumes exactly
  **two PRNG draws** (one for channel pick, one for yield roll). Test
  authors can assert RNG counter deltas exactly.

### 3.3 RNG-draw accounting (binding contract for tests)

For one `swing` action on a fresh-on-the-PRNG site:

| Site state on entry            | ensureRegen draws | extract draws | Total counter delta |
|--------------------------------|-------------------|---------------|---------------------|
| `Σremaining > 0`               | 0                 | 2             | +2                  |
| `Σremaining = 0` (regen path)  | `|nodeType.regenMix|` (= C) | 2 | +(C + 2)        |

For MVP's `ore-vein` (C = 3) regen swings advance the counter by 5; normal
swings by 2.

## 4. Extension seams (forward-compat, MVP exercises one)

The resolver shape is **still fixed**. Future mechanics MUST attach as data +
at most one new pure stage. Specifically:

- **A new yield channel** (gas, crystal, isotope) → add an entry to
  `content.oreTypes` and (if it should regenerate from this node type)
  to the relevant `NodeTypeDef.regenMix`. No resolver edit. The `extract`
  stage already iterates `Object.entries(remaining)`; new channels flow
  through.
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
`resolve` (Principle XI). **v6 demonstrates the seam works**: adding
regeneration was one registry entry edit + one new file.

## 5. Required tests (`tests/unit/mining/`)

### `resolver.test.ts` (EDITED from v5)

- **Seeded RNG produces bounded keyed yields across 100 consecutive swings**
  (SC-002 / FR-001): for every swing in the sequence, exactly one
  `yields[oreId]` is positive and all others are `d(0)`; the positive value
  is in `[pickaxe.yieldMin, pickaxe.yieldMax]` (or clamped by the per-channel
  `remaining`).
- **Determinism — byte-identical state for same seed + same swing count**
  (SC-003 / SC-013): deep-equal across two independent runs.
- **Vein depletes-and-regens — fixed seed**: starting from a freshly-seeded
  `MiningState`, swing N times where N covers at least one full
  `deplete → regen → deplete` cycle. Assert `site.regenCount ≥ 1` and that
  the post-regen `remaining` is a fresh draw within `regenMix` bounds.
- **Defensive no-op survives**: with `remaining = {copper: d(0), tin: d(0),
  iron-ore: d(0)}` AND no `ensureRegen` registered (test fixture bypasses
  the registry), `extract` returns the input ctx unchanged and the RNG
  does not advance.
- **RNG counter accounting** (FR-009): assert `+2` per normal swing and
  `+(C + 2)` per regen swing for MVP's 3-channel `ore-vein`.

### `ensureRegen.stage.test.ts` (NEW)

- **Pure**: `ensureRegen(ctx, content)` returns a new object on the regen
  path; the input `ctx` is not mutated. Short-circuit path returns the
  input ctx reference exactly (`===` check OK).
- **Short-circuit**: `Σremaining > 0` → `ctx` returned unchanged (including
  RNG reference) (FR-008).
- **Regen roll bounds**: `Σremaining = 0` → every authored regenMix channel
  ends up with a `remaining[c]` value in `[bounds.startMin, bounds.startMax]`
  (FR-009).
- **regenCount bump**: regen path increments `regenCount` by exactly 1;
  short-circuit path leaves it unchanged.
- **Determinism**: same `(ctx, content)` → byte-identical output across two
  runs.
- **Iteration order**: with regenMix authored in `{copper, tin, "iron-ore"}`
  order, the RNG draws happen in that order — assert by reseeding the
  exact-same RNG state and reading off the same sequence of `rollDecimal`
  values.

### `extract.stage.test.ts` (EDITED from v5)

- **Pure**: `extract(ctx, content)` returns a new object on the yielding
  path; the input `ctx` is not mutated.
- **Content-driven**: changing `pickaxe.yieldMax` in content shifts the
  yield distribution; no engine edit required (UNCHANGED from v5).
- **Per-channel clamp**: with `remaining[copper] = d(1)`, rusty tier
  (`yieldMin = d(1), yieldMax = d(2)`), and a seed that picks `copper`
  → `yields[copper] ≤ d(1)` and `remaining[copper]` becomes exactly `d(0)`.
- **Channel-pick weighting** (FR-006): with `remaining = {copper: d(80),
  tin: d(20)}` and 10,000 swings (using a deterministic seed sequence),
  the empirical pick frequency for `copper` is in `[0.78, 0.82]` (a 2%
  band around the 0.80 expectation). Same for `tin`.
- **Zero-remaining channels never picked**: with `remaining = {copper:
  d(100), tin: d(0), "iron-ore": d(50)}`, no swing ever assigns positive
  yield to `tin`.
- **Single-positive-channel yield**: every yielding swing produces exactly
  one positive entry in `yields`; all others are `d(0)`.

## 6. Out of scope for this contract

- The mechanics of `settleMarket` and per-channel sell pricing
  (see `contracts/market.md`).
- Multi-channel currency or per-channel inventory caps
  (Tier 2+ prestige scope per spec § Out of Scope).
- Luck factor on `rollDecimal` (Tier 1+; MVP and v6 pass the default `d(0)`).
- Hazards, depletion curves beyond linear, automation, refining
  (additive future stages).
- Per-swing cooldowns or auto-mining timers (Tier 1 automation).
