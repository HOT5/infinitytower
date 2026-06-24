# Contract: Market Settlement (`settleMarket`)

**Module**: `src/engine/market.ts` (NEW in v6)
**Consumed by**:
  1. `src/engine/save/storage.ts` (`loadGame` — once on game load)
  2. `src/state/store.ts` (sellAll dispatcher — before `economy.sellAll`)
  3. `src/ui/components/MarketPanel.tsx` (rAF cross-zero — dispatches a settle action)
**Constitution**: Principles III, IV, VII, X

This contract defines the **public surface and behavioral guarantees** of the
periodic market — the pure module that re-rolls per-channel sell prices on a
30-minute real-time grid. The settlement is **O(C)** in the channel count,
**independent of elapsed wall-clock time** (R3 — SC-011's 10,000-tick budget
< 5 ms holds because the loop runs `content.oreTypes.length` times regardless
of how many ticks elapsed).

## 1. Public function

```ts
export function settleMarket(
  state: MiningState,
  content: MiningContent,
  nowMs: number,
): MiningState;
```

### Semantics (FR-011 / FR-012 / FR-013 / FR-016)

1. Compute `ticks = floor((nowMs - state.market.lastTickMs) / content.marketTuning.tickIntervalMs)`.
2. If `ticks ≤ 0` (or `nowMs < state.market.lastTickMs` — clock regression):
   **return `state` unchanged** (no-op, same reference).
3. Otherwise, for each `oreType` in `content.oreTypes`:
   - Reseed an ephemeral PRNG from `(state.rng.seed, finalTickCount, oreType.id, content.marketTuning.seedSalt)`.
   - Draw one Decimal in `[oreType.sellPriceMin, oreType.sellPriceMax]` via the
     existing `rollDecimal` helper.
   - Set `nextPrices[oreType.id]` to the draw.
4. Return a new state with:
   - `market.prices = nextPrices` (all keys present)
   - `market.tickCount = state.market.tickCount + ticks`
   - `market.lastTickMs = state.market.lastTickMs + ticks × tickIntervalMs`
     (**not** `nowMs` — preserves the tick grid; R3)
5. All other state fields preserved (structural sharing).

### Reference implementation

```ts
export function settleMarket(
  state: MiningState,
  content: MiningContent,
  nowMs: number,
): MiningState {
  const tickInterval = content.marketTuning.tickIntervalMs;
  const elapsed = Math.max(0, nowMs - state.market.lastTickMs);
  const ticks = Math.floor(elapsed / tickInterval);
  if (ticks === 0) return state;                          // FR-016 clock-regression no-op (same ref)

  const finalTickCount = state.market.tickCount + ticks;
  const nextPrices: Record<string, Decimal> = {};
  for (const ore of content.oreTypes) {
    const seedStr = `${state.rng.seed}|market|${finalTickCount}|${ore.id}|${content.marketTuning.seedSalt}`;
    const ephRng = createRng(seedStr);                    // string seed → fresh hash counter
    const draw = rollDecimal(ephRng, ore.sellPriceMin, ore.sellPriceMax);
    nextPrices[ore.id] = draw.value;
  }
  return {
    ...state,
    market: {
      prices: nextPrices,
      tickCount: finalTickCount,
      lastTickMs: state.market.lastTickMs + ticks * tickInterval,
    },
  };
}
```

## 2. Behavioral guarantees (binding)

### 2.1 Reseed-equivalence invariant (R3 / FR-012 / SC-008)

For any state `S`, content `C`, integer `N ≥ 1`:

```
settleMarket(S, C, S.market.lastTickMs + N × tickInterval)
  == applyNTimes(s => settleMarket(s, C, s.market.lastTickMs + tickInterval), N)(S)
```

i.e. one big-jump settlement is **byte-identical** to N small per-tick
settlements (compared via deep equality of `MarketState` and full
`MiningState`). This is the property that lets P3's lazy O(1) algorithm
substitute for the obvious O(t) loop.

**Why this holds**: each tick's prices are a pure function of `tickCount`
(the per-tick PRNG is reseeded from `(state.rng.seed, tickCount,
channelId, seedSalt)` and forgets all intermediate state). The price at
tick `T+N` does not depend on prices at ticks `T+1 … T+N-1`.

### 2.2 Per-tick PRNG reseed protocol (binding string format)

The seed string format is **part of the contract** (changing it changes
every player's price history on the next settlement):

```
${state.rng.seed}|market|${finalTickCount}|${oreId}|${marketTuning.seedSalt}
```

- **`state.rng.seed`**: the player's persistent RNG seed (the same string that
  drives extraction). Threading it through ensures two players with different
  seeds see different price sequences even at identical tick counts.
- **literal `"market"`**: domain separator. Prevents the market PRNG from
  ever colliding with any other future per-tick subsystem (e.g. an
  `"events"` daily-event RNG) that might reseed from the same seed.
- **`finalTickCount`**: the global tick counter post-settlement. This is the
  variable that makes prices change tick-to-tick (every tick has a unique
  `finalTickCount`).
- **`oreId`**: the channel id. Prevents two channels from collapsing to the
  same price by accident (independent draws per channel).
- **`marketTuning.seedSalt`**: content-authored constant. Lets a future spec
  flip the seed namespace (e.g. when a major economic rebalance ships) by
  changing one authored string, without renaming the seed format itself.

### 2.3 Purity guarantees

- **No `Math.random()`** — the only randomness source is `rollDecimal`
  applied to the ephemeral PRNG (which itself derives from `createRng(seedStr)`).
- **No `Date.now()`** — `nowMs` is passed in by the caller; the function
  itself never reads the clock.
- **No closure over module-level mutable state** — `settleMarket` reads
  only its arguments.
- **Same `(state, content, nowMs)` → byte-identical `MiningState`** on every
  machine (Constitution IV / SC-013).
- **`state.rng.counter` is NOT advanced** (R3 — decoupling from extraction
  PRNG). A player returning from offline does not have their next swing
  yield shifted by the market settlement — extraction and market PRNGs are
  independent stochastic processes.

### 2.4 Tick-grid preservation (R3 — why `lastTickMs += ticks × tickInterval`, not `= nowMs`)

If the player loads the game at exactly `lastTickMs + 31min` (one full tick
+ one wall-clock minute), `settleMarket` settles 1 tick and the next tick
fires 29 minutes later (at `lastTickMs + 2 × tickInterval`). If the
implementation used `lastTickMs = nowMs`, the next tick would fire 30
minutes from "now" — pushing the grid forward by 1 minute every load. Over
many sessions this drifts indefinitely. The fixed-grid rule keeps tick
cadence honest at the cost of one `+ ticks × tickInterval` arithmetic per
call (trivial).

### 2.5 Clock-regression contract (FR-016)

If `nowMs < state.market.lastTickMs` (system clock moved backwards — DST
edge, NTP correction, manual user clock change), `settleMarket` returns
`state` unchanged. It does NOT throw, does NOT settle negative ticks, does
NOT log a warning (the caller decides whether to surface the regression).
This makes the function safe to call unconditionally at every load.

### 2.6 Reference-stable no-op

When `ticks === 0` the function returns the input `state` reference (same
JavaScript identity, `next === state`). The store-level dispatch uses this
reference check to skip a no-op re-render. UI code MUST treat both the
same-reference and a deep-equal new-reference outcome as no-op (a future
refactor might introduce structural sharing; both are valid).

## 3. Complexity (binding for SC-011)

- **Time**: `O(C)` per call where `C = content.oreTypes.length`. The loop
  body is one `createRng` (one `hashSeed` of an ~80-char string), one
  `rollDecimal` (one PRNG draw + bounded arithmetic). For MVP `C = 3`;
  10,000 settled ticks process in a single 3-iteration loop and complete in
  under 1 ms on commodity hardware (well under the SC-011 5 ms budget).
- **Space**: `O(C)` for the returned `prices` map. The state envelope's
  total size grows by exactly `C × sizeof(string)` versus v5.

The contract explicitly **forbids** any O(t) loop in `settleMarket`. A
future spec that requires per-tick effects (e.g. an event log of price
moves) MUST persist the events out-of-band or compute them lazily on
display — never by looping inside `settleMarket`.

## 4. The three call sites (binding)

`settleMarket` is invoked from exactly three call sites; any other caller
is a spec violation (R8 — settle-then-act ordering):

### 4.1 `loadGame` (FR-014.a)

```ts
// src/engine/save/storage.ts
export function loadGame(content: MiningContent, nowMs: number): MiningState {
  // … existing try/catch, validateEnvelope, migrate, deserialize …
  const state = deserialize(migrated.state);
  return settleMarket(state, content, nowMs);   // NEW: settle on every load
}
```

This catches up any offline-elapsed ticks before the UI's first paint, so
the player always sees current prices (FR-014.a / SC-009).

### 4.2 `sellAll` dispatch (FR-014.b)

```ts
// src/state/store.ts (inside the sellAll action reducer)
case "sellAll": {
  const settled = settleMarket(state, content, Date.now());
  return economy.sellAll(settled, content);     // NEW: settle BEFORE sell (R8)
}
```

This guarantees the sell-price the player just clicked is the **current**
price at click-time, even if 31 minutes elapsed between the last
settlement and the sell click (the sell uses post-settlement prices, not
the stale `MarketState.prices` from before the tick).

### 4.3 `MarketPanel` cross-zero (FR-014.c)

```tsx
// src/ui/components/MarketPanel.tsx (inside a useEffect)
useEffect(() => {
  let raf = 0;
  const tick = () => {
    const remaining = state.market.lastTickMs + tickInterval - Date.now();
    if (remaining <= 0) {
      dispatch({ type: "settleMarket" });        // NEW action; reducer calls settleMarket
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}, [state.market.lastTickMs]);                   // re-arm on every settlement
```

The rAF loop only re-renders the countdown digits; it dispatches a
`settleMarket` action **only on the cross-zero moment** (FR-014.c). The
reducer calls `settleMarket(state, content, Date.now())` and reseats
`state.market` — the rAF effect re-arms because its dep on
`state.market.lastTickMs` changed.

## 5. Required tests (`tests/unit/mining/market.test.ts` — NEW)

### 5.1 Tick math

- **Zero ticks → no-op same-reference**: `lastTickMs = 1000`,
  `nowMs = 1500`, `tickInterval = 1000` → `ticks = 0`; assert
  `settleMarket(s, c, 1500) === s` (reference identity).
- **One tick → tickCount += 1, lastTickMs += tickInterval**:
  `lastTickMs = 0`, `nowMs = 1000`, `tickInterval = 1000` → `ticks = 1`;
  assert `next.market.tickCount === state.market.tickCount + 1` and
  `next.market.lastTickMs === state.market.lastTickMs + 1000`.
- **N ticks → tickCount += N, lastTickMs += N × tickInterval**:
  `lastTickMs = 0`, `nowMs = 10_000`, `tickInterval = 1000` → `ticks = 10`;
  assert `next.market.tickCount === state.market.tickCount + 10` and
  `next.market.lastTickMs === state.market.lastTickMs + 10_000`.
- **Tick-grid preservation**: `lastTickMs = 0`, `nowMs = 1000 + 500`,
  `tickInterval = 1000` → `next.market.lastTickMs === 1000` (NOT 1500).
- **Clock regression → no-op same-reference**: `lastTickMs = 5000`,
  `nowMs = 4000` → `settleMarket(s, c, 4000) === s` (FR-016).

### 5.2 Reseed equivalence (FR-012 / SC-008 — the centerpiece)

- **1 × N == N × 1**: pick a seed + tick interval; call
  `settleMarket(state, content, lastTickMs + N × tickInterval)` once (the
  "big jump"); independently, loop N times calling
  `settleMarket(s, content, s.market.lastTickMs + tickInterval)` (the
  "step-by-step"). Assert the resulting `MarketState` is deep-equal in
  both runs. **Test N at {1, 2, 10, 100, 10_000}**.
- **Determinism across runs**: same `(state, content, nowMs)` → deep-equal
  `MarketState` across two independent calls. (Sanity check; should be
  trivially true given the function's purity.)

### 5.3 Price bounds (FR-007 / FR-011)

- **Every settled price respects authored bounds**: for every authored
  `oreType`, `settled.market.prices[oreType.id]` is in
  `[oreType.sellPriceMin, oreType.sellPriceMax]` (inclusive). Test with
  P1 collapsed-range content (price ∈ `{sellPriceMin}` exactly) AND P3
  widened-range content (price varies tick-to-tick).
- **P1 prices are static across ticks**: with P1 content
  (`sellPriceMin === sellPriceMax`), `settleMarket` repeated N times
  produces identical `prices` map values for every tick.
- **P3 prices vary tick-to-tick**: with P3 widened-range content, over
  100 successive settlements, the set of unique price values for each
  channel has size > 1 (i.e. prices actually move).

### 5.4 Purity gates

- **No `Math.random()` / `Date.now()`**: grep `src/engine/market.ts` for
  `Math\.random\(\)|Date\.now\(\)` — must be zero matches. (Inline test
  via `readFileSync` + regex; same pattern as the existing combat-regex
  smoke gate.)
- **`state.rng.counter` untouched**: assert
  `next.rng.counter === state.rng.counter` after any settlement (R3 —
  market PRNG is independent of extraction PRNG).
- **All other state fields preserved**: assert `next.mine === state.mine`
  (reference equality; structural sharing — the only field that changes
  is `market`).
- **Channel-key completeness**: for every authored `oreType`, the
  returned `next.market.prices[oreType.id]` is defined (no missing key).

### 5.5 Performance (SC-011)

- **10,000 ticks settle in < 5 ms**: build a state at `lastTickMs = 0`;
  call `settleMarket(state, content, 10_000 × tickIntervalMs)`; time the
  call (median over 100 runs) and assert the median is < 5 ms. (Vitest
  `bench` block; not a unit assertion — flag as `bench.skip` in CI if the
  runner doesn't support `performance.now()`.)

## 6. Anti-patterns (forbidden)

- **Looping the elapsed ticks inside `settleMarket`** — violates the O(C)
  contract; the reseed trick replaces it. A loop-based implementation
  would fail SC-011 for a player returning after weeks of offline time.
- **Reading `Date.now()` inside `settleMarket`** — violates purity. The
  caller passes `nowMs`; this is testable, the alternative isn't.
- **Setting `lastTickMs = nowMs`** — violates the tick-grid invariant;
  the next tick would drift past `lastTickMs + tickInterval` boundaries
  over many sessions.
- **Advancing `state.rng.counter` from `settleMarket`** — couples market
  RNG to extraction RNG; a player returning from offline would have
  their next swing's yield shifted by however many ticks elapsed.
  Forbidden.
- **Persisting intermediate-tick prices** — bloats the save linearly with
  uptime; the spec's "intermediate prices are not surfaced" rule is
  binding. Future analytics or "price history graph" features MUST
  compute the history lazily on display using the same reseed protocol.

## 7. Out of scope for this contract

- Player-initiated market events (a "market crash" button) — Tier 2+
  economy mechanic.
- Per-mine prices (each mine has its own market) — Tier 2+ scope; v6
  authors **one global market** explicitly for forward compat (multiple
  mines selling on one market is the simplest economy model).
- Listing fees, buy orders, auction houses — far-future scope.
- Adaptive pricing (prices depend on inventory size, sell volume) —
  intentionally out of scope; the spec authors random per-channel walks
  to keep the math closed-form (no feedback loops).
