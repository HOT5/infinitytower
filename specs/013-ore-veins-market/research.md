# Phase 0 — Research: Multi-Ore Veins & Periodic Market

**Feature**: `013-ore-veins-market` · **Date**: 2026-06-21 · **Spec**: [spec.md](./spec.md)

This document resolves the design questions before Phase 1 generates the data-model +
contracts. Every Technical-Context decision the plan glossed in one sentence is
elaborated below as a *Decision / Rationale / Alternatives* triple. The MVP shipped
in `012-mining-pivot` deliberately authored the seams this spec exercises; the
research below mostly **confirms** those seams hold and **picks the laziest
correct algorithm** for each new mechanic (Principle X).

## R1. Channel-pick weighting — probability ∝ current `remaining[c]`

**Decision**: One swing picks **exactly one** channel, where channel `c` is picked
with probability `remaining[c] / Σremaining[c']`. Channels with `remaining[c] = 0`
are never picked. The pick is a **single seeded-PRNG draw** mapped to a partial-sum
threshold:

```ts
function pickChannel(remaining: Record<string, Decimal>, rng: RngState):
  { picked: string; rng: RngState } {
  const total = Object.values(remaining).reduce((a, x) => a.add(x), ZERO);
  const roll = nextRng(rng);                               // one PRNG draw, value ∈ [0, 1)
  const threshold = total.mul(roll.value);
  let acc = ZERO;
  for (const [id, r] of Object.entries(remaining)) {
    if (r.lte(0)) continue;
    acc = acc.add(r);
    if (acc.gt(threshold)) return { picked: id, rng: roll.rng };
  }
  // Numerical edge: roll == 1 - ε with floating arithmetic could fall past every
  // accumulator. Pick the last positive-remaining channel as the safety case.
  const last = Object.entries(remaining).filter(([, r]) => r.gt(0)).at(-1)!;
  return { picked: last[0], rng: roll.rng };
}
```

The iteration order over `Object.entries(remaining)` is deterministic in modern V8 /
SpiderMonkey for string keys inserted in insertion order, which is exactly how the
keyed map is built (from `content.oreTypes` in authored order). Determinism is
preserved (SC-003).

**Rationale**:
- **Matches player intuition**: a vein that is *mostly copper* yields copper more
  often than tin. The composition the player sees in the panel is the same
  composition the engine samples from — no hidden distribution.
- **One PRNG draw** keeps RNG counter advancement predictable: `extract` always
  consumes exactly two draws (one for channel pick, one for yield roll), so test
  authors can assert RNG counter deltas exactly.
- **Bounded-random (Principle IV)**: every roll lands on a real channel with
  `remaining > 0`. No outliers are possible.
- **Lazy implementation** (Principle X rung 5–6): a single partial-sum scan is the
  shortest correct algorithm; no library, no precomputed alias method, no caching.

**Alternatives considered**:
- **Round-robin** (cycle through channels, advance one each swing) — rejected:
  deterministic but ignores composition; a vein dominated by tin still yields equal
  amounts of every channel; visually confusing.
- **Uniform random over channels with `remaining > 0`** — rejected: also ignores
  composition; a one-tin-left-vs-1000-copper vein would pick tin 50% of the time.
- **Fixed authored per-channel probabilities** — rejected: redundant with regen mix
  bounds and decouples the pick from the *current* vein state; violates the
  "richer = more likely" intuition (FR-006).
- **Alias method / Walker's algorithm** — rejected: O(1) per draw but O(C) per
  rebuild; with C = 3 channels the partial-sum scan is faster and ~5 lines.
  Principle X rung 4 (no new code beyond what's needed).
- **Yield a fraction of every channel per swing** — rejected: violates the "one
  swing = one yield" MVP mental model; the receipt format `"+N CHANNEL"` would
  fracture into `"+a A +b B +c C"`. Multi-channel-per-swing is a Tier 2 refining
  mechanic, not a Tier 1 extraction one (per spec § Assumptions).

## R2. Regen ordering — at the start of the next swing, not at the moment of depletion

**Decision**: Regeneration runs as **a new pure stage `ensureRegen` prepended to
`actionStages.swing`**, NOT as a state transition at the moment a channel hits zero.
The stage's contract:

```ts
ensureRegen: EffectStage = (ctx, content) => {
  const { site, nodeType } = ctx.extractable;
  const total = Object.values(site.remaining).reduce((a, x) => a.add(x), ZERO);
  if (total.gt(0)) return ctx;             // no-op — RNG not advanced
  // Σ = 0 → roll one draw per channel declared in nodeType.regenMix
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

The stage runs **before** `extract`, so a swing on a `Σremaining = 0` vein
(a) regenerates the mix, (b) the `extract` stage picks a channel from the new mix
and rolls yield. From the player's perspective, the entire two-stage sequence is
one click → one swing → one "+N CHANNEL" receipt + a small `Vein re-surveyed`
banner.

**Rationale**:
- **Atomic from the player's POV**: no brittle "vein depleted" UI state. The MVP's
  `mine-vein__depleted` status row is **removed** (FR-022); the depleted-forever
  terminal state is no longer reachable in the active codepath. Players never see
  a button gating them out of a swing.
- **Order-of-evaluation is the seam**: prepending `ensureRegen` is one registry
  entry edit; the resolver fold function itself is not touched. This is exactly
  the additive seam Principle XI mandated.
- **Trigger is implicit**: the stage's `Σremaining > 0 ? no-op` short-circuit means
  every normal swing skips regen with zero RNG advancement (FR-009). The regen-or-
  not branch costs one Decimal sum + one comparison per swing — Principle X cheap.
- **Player-respecting (Principle VII)**: the player who hits depletion does not
  lose the swing they clicked. The new mix is rolled and the swing's yield lands
  on it — the click was not "wasted."

**Alternatives considered**:
- **Regen at the moment of depletion**, inside `extract` when the last remaining
  drops to zero — rejected: couples two mechanics (extract + regen) in one stage,
  violating Principle XI's "one stage per concern" guidance. Also breaks the
  reduce-vs-replace ordering: extract's yield clamp would land on the new mix's
  channels, which is logically wrong (the swing should yield from the depleted mix
  before regen, but then the new mix should be ready for the *next* swing → which
  is exactly the proposed semantics, just shifted off).
- **Explicit "Resurvey" player button** — rejected: adds a UI surface and breaks
  the indefinite-loop user mental model (the user explicitly asked for "regenerate
  when depleted" with no extra interaction). Also breaks atomicity: the resurvey
  click and the next swing click are two separate inputs the player must
  remember.
- **Regen on tick rather than on swing** — rejected: requires a per-frame engine
  tick the MVP does not have; introduces wall-clock dependence in the regen
  decision; coupling regen to the market tick is interesting future content but is
  out of scope for Tier 1 (per spec).
- **Append `ensureRegen` after `extract`** — rejected: extract on a zero-Σremaining
  vein returns ctx unchanged (defensive no-op), so the swing that triggered regen
  would yield nothing; the player would have to click again to actually mine from
  the new mix. Prepend is the only correct order for atomicity.

## R3. Market settlement — O(1) reseed, not per-tick loop

**Decision**: `settleMarket(state, content, nowMs)` advances **N ticks in a single
call** by computing the final prices via a **reseed trick**: for each oreType,
re-derive a fresh PRNG from `(state.rng.seed, finalTickCount, oreType.id,
marketTuning.seedSalt)` and draw one Decimal in
`[oreType.sellPriceMin, oreType.sellPriceMax]`. The intermediate prices for ticks
`T+1 … T+N-1` are **never computed** — they are not surfaced to the player.

```ts
export function settleMarket(
  state: MiningState,
  content: MiningContent,
  nowMs: number,
): MiningState {
  const tickInterval = content.marketTuning.tickIntervalMs;
  const elapsed = Math.max(0, nowMs - state.market.lastTickMs);
  const ticks = Math.floor(elapsed / tickInterval);
  if (ticks === 0) return state;
  const finalTickCount = state.market.tickCount + ticks;
  const prices: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    const seed = `${state.rng.seed}|market|${finalTickCount}|${ore.id}|${content.marketTuning.seedSalt}`;
    const rng = createRng(seed);                        // ephemeral PRNG
    const draw = rollDecimal(rng, ore.sellPriceMin, ore.sellPriceMax);
    prices[ore.id] = draw.value;
  }
  return {
    ...state,
    market: {
      prices,
      tickCount: finalTickCount,
      lastTickMs: state.market.lastTickMs + ticks * tickInterval,
    },
  };
}
```

**Reseed-equivalence invariant** (proved by test, FR-012 / SC-008): for any N ≥ 1,

```
settleMarket(state, content, t + N × tickInterval)
  == apply N times: settleMarket(state, content, lastTickMs + tickInterval)
```

because each tick's price is purely a function of its `tickCount` (the per-tick
PRNG is reseeded from `(seed, tickCount, channelId, salt)` and forgets any
intermediate state).

**Why this trick is correct (Principle IV)**:
- **Deterministic**: the seed string is a pure function of `(state.rng.seed,
  finalTickCount, ore.id, marketTuning.seedSalt)`. Same inputs → same outputs on
  every machine.
- **Bounded**: `rollDecimal(rng, min, max)` clamps to `[min, max]` (existing helper).
- **O(1) in elapsed time**: settlement work is O(C) in the channel count
  (`content.oreTypes.length` — 3 for MVP); it is **independent of how many ticks
  elapsed**. SC-011's 10,000-tick budget < 5 ms holds because the loop runs 3
  iterations regardless of N.
- **Player RNG state is untouched**: settlement does NOT advance `state.rng.counter`
  — the ephemeral PRNG is built from a string derivation and discarded. This keeps
  the extraction pipeline's PRNG counter free of market noise, which (a) makes
  swing-only test fixtures stable, (b) prevents a player returning from offline
  from having their next swing land on a different yield than a player who never
  went offline.

**Why update `lastTickMs` by `ticks × tickInterval`, NOT to `nowMs`**: this
preserves the tick grid. If the player loads at exactly `lastTickMs + 31min`
(1 tick + 1 minute), the next tick should fire 29 minutes later (at
`lastTickMs + 2 × tickInterval`), not 30 minutes later. Without this rule, ticks
would drift toward longer intervals over time (each load setting `lastTickMs =
nowMs` and pushing the next tick 30 minutes from "now" instead of from the grid).

**Rationale**:
- **Lazy + correct (Principle X)**: reseeding from a deterministic string is fewer
  lines than implementing a "fast-forward" RNG (`PRNG.skip(N)`) and is more
  obviously correct on review. It is exactly the algorithm the engine's existing
  `createRng(seedSource)` was designed for.
- **No new dependency**: reuses `createRng` and `rollDecimal` from
  `src/engine/rng.ts`; the seed string is built from template literals.
- **Offline-progress contract (Principle VII)**: an idle game whose offline
  catch-up is O(t) breaks for players returning after weeks. SC-011 makes the
  O(1) guarantee binding; this algorithm is the simplest way to deliver it.

**Alternatives considered**:
- **Loop N times calling per-tick re-roll** — rejected: O(N); a player returning
  after a month (≈ 1,500 ticks) would see noticeable load latency, and the engine
  is supposed to be offline-friendly indefinitely. SC-011 explicitly forbids this.
- **PRNG `skip(N)` to advance the existing `state.rng` by N draws** — rejected:
  the existing `rng.ts` is a SplitMix-style hash counter (not a stream cipher
  with seek), so `skip` would be a new function. Also pollutes the extraction
  PRNG with market noise (see "Player RNG state is untouched" above).
- **Persist a per-tick price history** — rejected: bloats the save linearly with
  uptime, surfaces an irrelevant decision ("sell at last week's price"), violates
  spec's "intermediate prices are not surfaced" rule.
- **Use `nowMs` for `lastTickMs`** — rejected: causes tick-grid drift over time
  (see above). The fixed-grid rule keeps the tick cadence honest.
- **Coupled market PRNG and extraction PRNG** (advance `state.rng.counter` by
  `N × oreTypes.length` per settlement) — rejected: makes the extraction
  pipeline non-deterministic from offline-time perspective (a player who loads
  after 1h gets different swing yields than one who loads after 4h, even with
  identical post-load actions). The decoupled reseed preserves per-system
  determinism.

## R4. Static prices in P1 vs. dynamic in P3 — same data path, content-flag flip

**Decision**: P1 ships per-channel **static prices** by **collapsing** the
authored `sellPriceMin == sellPriceMax` range. The same `OreType` schema is used;
the same `MarketState.prices` is read by `economy.sellAll`; the same
`settleMarket` runs on load. P1's settlement is a **no-op in price terms**
because `rollDecimal(rng, x, x)` always returns `x` (existing helper behavior, as
the spec § Edge Cases line "Bounds collapsed to a single value" notes).

In P3, the authored ranges widen (e.g. `copper: [0.5, 1.5]`, `tin: [1.5, 3.5]`,
`iron-ore: [3.5, 8.5]`); `settleMarket` then produces non-static prices on each
tick.

**Rationale**:
- **Single data path** (Principle XI): `sellAll` reads `state.market.prices`
  unconditionally in both P1 and P3. There is no "if static price else dynamic"
  branch — the same code handles both via content flags. This is the keyed-channel
  seam realized for prices.
- **Zero rewrite from P1 to P3**: the change between P1 and P3 is **content** (the
  authored range widens) plus the rAF-driven countdown UI. The engine code is
  identical.
- **Lazy** (Principle X): collapsed-range = constant price falls out of the existing
  `rollDecimal` semantics; no special case in code.

**Alternatives considered**:
- **P1 reads `OreType.sellPriceMin` directly, P3 reads `MarketState.prices`** —
  rejected: introduces a branch in `sellAll` that disappears in P3; the seam is
  the unified `MarketState.prices` read.
- **P1 hardcodes prices on `MarketState.prices` at game-start; P3 enables the
  tick** — rejected: requires P3 to wire `settleMarket` into the load path
  *and* the rAF loop *and* the sellAll dispatch — three changes instead of one.
  Wiring all three in P1 (with a no-op settlement on collapsed ranges) means P3
  is purely a content change + a UI-time edit.

## R5. UI cadence — single `requestAnimationFrame` loop, settlement on cross-zero

**Decision**: The `MarketPanel` mounts a single `requestAnimationFrame` loop that
computes the displayed countdown each frame as
`remainingMs = max(0, lastTickMs + tickIntervalMs - Date.now())`. It re-renders
the countdown each frame (`MM:SS`). When `remainingMs` crosses zero, the loop
dispatches a `marketTick` store action whose reducer calls
`settleMarket(state, content, Date.now())` and returns the new state. The
panel's countdown then re-derives from the new `lastTickMs` and counts down again.

The rAF loop is mounted/unmounted in `useEffect` with an empty dep array, so it
runs exactly once per `MarketPanel` mount. Settlement is also called by:
- `loadGame` (storage.ts), once on game load, before the first render
  (FR-014.a — offline-elapsed time settled on load).
- The `sellAll` dispatch in `store.ts`, immediately before the economy reducer
  runs (FR-014.b — sells use post-settlement prices).

**Rationale**:
- **rAF for the countdown, not `setInterval(1000)`**: 60 fps countdowns feel
  smooth; `setInterval(1000)` would jitter and miss frames when the tab is
  backgrounded. The countdown is presentational only (it formats `Date.now()` —
  not the engine's purview).
- **Settlement only on cross-zero**, not every frame: settlement is a state
  transition and must dispatch through the store; doing it every frame would
  thrash subscribers. The rAF loop just reads `Date.now()` and triggers settlement
  exactly once per tick boundary.
- **Three call sites, one settler**: load + sellAll + countdown-cross. Each is
  named in FR-014; the three together make the displayed prices always honest
  at the moment of any player-visible interaction.

**Alternatives considered**:
- **`setInterval(1000)` for the countdown** — rejected: backgrounded tabs throttle
  intervals to ≥ 1s (often much more), causing the countdown to skip; settlement
  could be delayed several seconds past the tick boundary. The rAF loop combined
  with the load-time + sellAll-time settlement calls makes the worst-case
  player-visible inaccuracy zero.
- **Settle inside React `useEffect` keyed on `Date.now()`** — rejected: React
  state and `Date.now()` are an awkward couple; the rAF loop is the idiomatic
  framework-agnostic answer.
- **Move the rAF loop into the engine** — rejected: violates the layering rule
  (`engine/` doesn't read wall-clock). The clock-reading rAF loop must live in
  `ui/`; the engine only consumes `nowMs` arguments.

## R6. Per-channel `regenMix` authoring strategy — content shape + defaults

**Decision**: `regenMix` is authored **per `NodeTypeDef`** as
`Record<oreTypeId, { startMin: Decimal, startMax: Decimal }>`. The keys MUST be a
subset of `MiningContent.oreTypes[*].id` (validated by FR-004.b). MVP authors:

```ts
nodeTypes: [
  {
    id: "ore-vein",
    displayName: "Ore Vein",
    regenMix: {
      copper:   { startMin: d(40), startMax: d(80) },
      tin:      { startMin: d(20), startMax: d(60) },
      "iron-ore": { startMin: d(10), startMax: d(40) },
    },
  },
],
```

The initial-state seeding logic (`createInitialMiningState`) **reuses
`ensureRegen`'s draw logic**: for a fresh vein, every channel's starting amount
is rolled inclusively in `[startMin, startMax]` from the seeded PRNG. There is
no separate "first mix" authoring — the same authored ranges drive both first-spawn
and every regen.

**Rationale**:
- **Single source of truth (Principle II)**: one authored range, used by both the
  initial seed and the regen draw. No drift between "what the vein started with"
  and "what regen produces."
- **`Σstart` is in the MVP 150 ballpark**: copper avg 60 + tin avg 40 + iron avg
  25 = 125. With rusty pickaxe (1–2 yield avg 1.5), expected swings to deplete
  ≈ 125 / 1.5 ≈ 83. SC-004's 50–100 band is satisfied with margin.
- **Open-ended (Principle II)**: adding a fourth ore (e.g. gold) to the starter
  vein is one line in `regenMix` + one line in `oreTypes`. No engine change.

**Alternatives considered**:
- **Author starter remainings separately from regen bounds** (the current MVP
  pattern, where `SiteDef.startingRemaining` is a single Decimal) — rejected:
  duplication; drift between the two is a real risk (an author updates one and
  forgets the other). Folding `startingRemaining` into the regen-mix draw is
  ponytail-clean (Principle X).
- **`regenMix` per `SiteDef`** rather than per `NodeTypeDef` — rejected: a node
  type's character (a "copper-rich vein" vs. a "rare-iron vein") IS the
  semantic of the regen mix. Multiple sites of the same node type should share
  the same regen profile by default; Tier 1+ "per-site composition tweaks" can
  be a future spec's additive optional field.
- **Random draws based on a single global `mixSeed`** rather than per-channel
  ranges — rejected: less authorial control; can't say "this vein never gives
  less than 10 of channel X."

## R7. v5 → v6 migration — what to do with `inventory.ore` + `site.remaining`

**Decision**: The single-channel v5 fields `inventory.ore` and `site.remaining`
(both single Decimals) lift into the **first authored `OreType.id`** slot of
the new keyed maps. Every other authored channel zero-initializes.

```ts
function migrateV5toV6(env: RawEnvelope): RawEnvelope {
  const firstOreId = miningContent.oreTypes[0].id;          // "copper" in MVP authoring
  const v5state = env.state as SerializedV5State;            // typed lifting layer
  const sites: Record<string, SerializedV6SiteState> = {};
  for (const [id, site] of Object.entries(v5state.mine.sites)) {
    const remaining: Record<string, string> = {
      [firstOreId]: site.remaining,
    };
    for (const ore of miningContent.oreTypes.slice(1)) remaining[ore.id] = "0";
    sites[id] = { remaining, regenCount: 0 };
  }
  const inventory: Record<string, string> = {
    [firstOreId]: v5state.mine.inventory.ore,
  };
  for (const ore of miningContent.oreTypes.slice(1)) inventory[ore.id] = "0";
  // Seed market.prices from saved RNG + savedAt (one synthetic tick equivalent):
  const market = seedMarketAtMigration(v5state.rng, env.savedAt, miningContent);
  return {
    version: 6,
    savedAt: env.savedAt,
    state: { ...v5state, mine: { ...v5state.mine, sites, inventory }, market },
  };
}
```

The migration is **preserving** (Principle V applies fully). Credits, equipped
pickaxe, RNG state, lastTick are forwarded unchanged.

**Rationale**:
- **First-authored-channel slot**: deterministic, content-driven, makes the
  upgrade trivially reasonable for a returning player ("my ore became copper" is
  defensible; the alternative — distributing the v5 `ore` count across all new
  channels — would either lose precision via integer rounding or surface a
  weird "your 100 ore became 33.33 copper + 33.33 tin + 33.34 iron" message).
- **`market` seeded at migration time** by running one synthetic tick from the
  saved RNG state + `savedAt`, so the prices the returning player sees match
  what a player who never went offline would see at their `savedAt` moment.
- **`regenCount = 0`** on every site after lift — the v5 player never regenerated
  their vein (no regen mechanic existed), so the count is honestly zero.

**Alternatives considered**:
- **Distribute v5 ore proportionally across all new channels** — rejected: forces
  non-integer Decimals on what was an integer count; conceptually wrong (the v5
  player mined plain "ore," not a mix).
- **Discard v5 ore + remaining** (apply the 012 hard-reset pattern again) —
  rejected: the 012 hard-reset was a one-time pivot exception explicitly
  documented in the v2.0.0 ADR. Re-applying it without a constitutional event
  violates Principle V.
- **Pop a UI prompt asking the v5 player which new channel to lift into** —
  rejected: violates "saves migrate purely" (Principle V) and surfaces a decision
  the player did not make and cannot meaningfully evaluate.

## R8. Sell-All ordering — settle, then sell, then commit

**Decision**: The `sellAll` store dispatch flow is:

```
store.dispatch({ type: "sellAll" })
  → reducer:
    1. state' = settleMarket(state, content, Date.now())
    2. state'' = economy.sellAll(state', content)
    3. return state''
```

`settleMarket` runs **before** `economy.sellAll` so the sell math always uses
post-settlement prices (FR-014.b). `economy.sellAll` reads `state.market.prices`
(not `content.tuning.sellPrice`, which is gone from the schema — the MVP's static
sell price is replaced by per-channel `MarketState.prices`).

**Rationale**:
- **Honest pricing (Principle VII)**: the displayed Market panel prices reflect
  `state.market.prices`; the sell action commits at those exact prices. There is
  no race where the player sees price X on screen but sells at price X-Δ because
  a tick fired mid-click.
- **One settlement call per dispatch**: settle, sell, commit. No need to settle
  again inside the economy reducer — the price snapshot inside the dispatch is
  consistent.

**Alternatives considered**:
- **Settle inside `economy.sellAll`** — rejected: `economy.sellAll` is supposed
  to be RNG-free (the existing MVP contract). Wiring settlement into it would
  thread `nowMs` and content into the economy module, which violates the
  separation. Settling in the store (the only place that already reads
  `Date.now()` for action dispatches) is cleaner.
- **Settle once per render and cache** — rejected: the rAF loop already drives
  cross-zero settlement; an extra cache layer is a footgun (cache invalidation
  on state change). The "settle on dispatch + settle on load + settle on rAF
  cross-zero" three-point pattern is exactly the FR-014 mandate; we follow it.

## R9. Decimal storage of integer-style values (regenCount, tickCount)

**Decision**: `regenCount: number` and `market.tickCount: number` stay native
JavaScript `number` (not `Decimal`). They are unbounded-growth counters in
theory but in practice cap at **safe integer range** for any plausible
player session: a million regens or a million ticks (= 57 years of real time)
fit comfortably in `Number.MAX_SAFE_INTEGER` (≈ 9e15). They are **counters, not
gameplay values**: no Decimal arithmetic, no `.mul()` chains, no scaling.

**Rationale**:
- **Principle III scope**: "gameplay quantities that can grow without bound" need
  Decimal. Counters with a hard ceiling at safe-int do not — Decimal would add
  serialization cost and a hard-to-read save shape with no benefit.
- **`lastTickMs: number`** is similarly a wall-clock timestamp (epoch ms),
  bounded to ~year 287,396 in `Number.MAX_SAFE_INTEGER`. Native number, native
  comparison, no Decimal.

**Alternatives considered**:
- **Decimal everywhere** — rejected: violates Principle X (rung 5: pick the
  simplest type that works). Decimal counters serialize as quoted strings
  (`"42"`) which is uglier for debugging and slower to (de)serialize than raw
  numbers.

## Summary — every NEEDS CLARIFICATION resolved

The plan's Technical Context section has no NEEDS CLARIFICATION markers because
this spec's design space was tightly bounded by the MVP's keyed-channel seam:
the channel keying, RNG threading, Decimal use, save-version walker, and pure
resolver shape are all preserved. Research above confirmed the seam holds for
this spec and picked the laziest correct algorithm for each new mechanic
(channel-pick weighting, regen-as-prepended-stage, O(1) market settlement via
reseed, v5→v6 first-channel lift). No new dependencies, no engine resolver
edits, no new abstractions — only additive content + one new stage + one new
pure module + one new UI panel.

Phase 1 (data-model + contracts + quickstart) can now generate without
clarification.
