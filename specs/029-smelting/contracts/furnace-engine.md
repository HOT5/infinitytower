# Contract — furnace engine + economy (M-012 Smelting)

**Binding**: `src/engine/furnace.ts` (new) implements §1–§5; the store wiring
in `src/state/store.ts` implements §6; UI expectations in §7. Tests map per
quickstart.md. All functions are PURE: no `Date.now()`, no `Math.random()`,
no I/O — `nowMs` is an engine input (Constitution IV). Every reducer returns
the SAME state reference on reject (the store's no-op convention).

## §1. Derived helpers (read-only)

```ts
furnaceLevelDef(content, level): FurnaceLevelDef        // clamp level to [0, len−1]; never throws
furnaceCapacity(content, level): number                 // = levelDef.queueCapacity
furnaceSpeedFactor(content, level): Decimal             // = levelDef.speedFactor
isRunning(batch, nowMs): boolean                        // startMs > 0 && nowMs − startMs < durationMs
isComplete(batch, nowMs): boolean                       // startMs > 0 && nowMs − startMs ≥ durationMs
progressFraction(batch, nowMs): number                  // clamp 0..1; pending → 0
remainingMs(batch, nowMs): number                       // max(0, durationMs − elapsed)
queueCapacity(furnace, content): number                 // = levelDef.queueCapacity of the current level
```

## §2. `settleFurnace(state, content, nowMs): MiningState` — the ONE pass

Ordered, ONE iteration per queue position (research R5 — bounded by queue
length, no elapsed replay):

1. **Complete** (any position): for every batch with `isComplete(batch,
   nowMs)` — add `recipe.outputQty` bars to `state.mine.bars[recipe.outputBarId]`
   (Decimal add; bars have NO capacity clamp — FR-003), remove the batch from
   the queue. Order = queue order (deterministic).
2. **Start pending** (head-first, queue order): while the queue is non-empty
   and its FIRST batch is pending (`startMs === 0`) and
   `runningCount < queueCapacity` → set that batch's `startMs = nowMs`
   (its `durationMs` was frozen at queue time).
3. If nothing changed → return the input `state` reference unchanged.

No RNG, no clock reads inside. Called from: the `tick` dispatch (live), and
`loadGame`/`importSave` (offline catch-up — one pass suffices: completed
batches credit constants, pending batches start immediately if capacity
allows; research R5).

## §3. `queueBatch(state, content, recipeId, queueSeq, nowMs): MiningState`

1. Recipe lookup fails (unknown id) → return state (same reference).
2. **Capacity gate (FR-006, binding)**: if `queue.length ≥ capacity`
   (the WHOLE queue — running + pending) → reject: return state, NOTHING
   consumed (US1 sc.5: "queue at capacity → rejected, reason visible").
   The queue IS the spec's bounded set; capacity counts every queued batch,
   matching SC-006 ("an upgrade measurably increases queue capacity").
3. Stock check: `mine.inventory[inputOreId] ≥ recipe.inputQty` (exact stock
   succeeds) → else return state (nothing consumed, FR-001/US1 sc.3).
4. Consume `inputQty` from `mine.inventory`; append
   `{ uid: `${recipeId}-${queueSeq}`, recipeId, startMs: 0, durationMs:
   round(recipe.durationMs × furnaceSpeedFactor(currentLevel)) }`.
   `durationMs` frozen at queue (research R6); ms arithmetic → native number
   (time anchor, R9). `queueSeq` is supplied by the caller (store: a
   monotonic counter or `Date.now()`-free sequence — binding: the store
   passes `state.mine.furnace.queue.length + 1` or a persisted counter; the
   engine never reads the clock).

## §4. `sellBars(state, content): MiningState`

1. Total = Σ `mine.bars[barId] × bar.sellPrice` over `content.bars`.
2. `total ≤ 0` (empty bars / pathological zero price) → return state (US2
   sc.3: no-op, nothing consumed).
3. Else: `credits += total`; `bars` cleared to zero for EVERY authored bar
   (the `sellAll` all-channels pattern — post-sell invariant: every bar is
   `d(0)`). No settle dependency (fixed price, research R4).

## §5. `upgradeFurnace(state, content): MiningState`

1. Current level = `mine.furnace.level` (absent furnace → treat as 0).
2. At last rung → return state.
3. Cost = `furnaceLevels[level + 1].upgradeCost`; `credits < cost` → return
   state (US3 sc.2: nothing consumed).
4. Else: `credits −= cost`; `level += 1`. Running batches keep their frozen
   `durationMs` (research R6); the new effects apply to queueing immediately
   (US3 sc.1).

## §6. Store wiring (`src/state/store.ts`)

- New actions: `{ type: "queueBatch"; recipeId: string }`,
  `{ type: "sellBars" }`, `{ type: "upgradeFurnace" }`.
- `queueBatch` passes `nowMs: Date.now()` (the ONLY clock read — store layer,
  mirroring the settle-then-sell precedent) and the seq from the queue state.
- `sellBars` / `upgradeFurnace` are clock-free.
- The existing `tick` dispatch (already fanned out per miner in App.tsx's
  rAF loop) gains ONE line: `next = settleFurnace(next, content,
  action.nowMs)` — live progress. No new rAF loop, no new timer.
- `loadGame` (storage.ts) gains one `settleFurnace` call after the miner
  catch-up loop (offline credit — research R5); `importSave` likewise.
- Admin grants: optional `bars` grant kind (dev convenience, mirrors the ore
  grant — same-reference reject on unknown bar id). Not player-facing.

## §7. UI contract (FurnaceScreen — AFTER the /frontend-design gate)

- Nav: sixth entry "Furnace" (`NavScreen` union + `NAV_ENTRIES`).
- Header: current level name, capacity + speed effect, next rung's cost and
  effects, Upgrade button (disabled + reason when unaffordable/at max).
- Queue: one row per batch — recipe name, bar icon/output, progress bar
  (`progressFraction`), remaining time (`remainingMs`, human-formatted);
  pending rows show "waiting" state.
- Recipes: one row per `smeltRecipes` entry — input ore icon + qty held vs
  needed, duration, Queue button (disabled + missing-ore reason when stock
  short — FR-012/US1 sc.3).
- Bars: one row per authored bar with balance > 0 (or all rows — design
  decision at the gate) — balance, per-bar value, **Sell all** button
  (disabled at zero — US2 sc.3).
- Formatting: `formatInt` for quantities; existing `OreIcon`/`icons.tsx`
  conventions for icons; no new icon library.