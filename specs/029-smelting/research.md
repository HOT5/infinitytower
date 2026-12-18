# Phase 0 Research — M-012 Smelting (furnace queue, bars from raw ore)

**Feature**: `029-smelting` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

No NEEDS CLARIFICATION markers remained in the Technical Context — every
unknown was resolved by reading the current codebase (`src/content/mining.ts`,
`src/engine/economy.ts`, `src/engine/autoMiner.ts`, `src/engine/market.ts`,
`src/engine/save/{schema,migrate,storage}.ts`, `src/engine/model.ts`,
`src/state/store.ts`, `src/ui/App.tsx`). Owner decisions (time-based queue +
upgradeable furnace; single-metal bars only) are baked into the spec.

## R1. Time model: absolute `startMs` + `durationMs` per batch, no furnace clock

**Decision**: A queued batch stores `startMs` (engine-input epoch ms at queue
time) and `durationMs` (authored, scaled by the furnace level's speed factor).
Completion is `elapsed = nowMs − startMs ≥ durationMs` — pure arithmetic, O(1)
per batch. Progress % for the UI is derived, never stored.

**Rationale**: This mirrors the robot `lastSwingMs` anchor precedent and
FR-002 ("batches MUST complete deterministically from elapsed game time (time
is an engine input)"). No per-tick batch simulation means offline catch-up is
trivially bounded: one pass over the queue credits every completed batch
(SC-002). Clock regression (`nowMs < startMs`) → batch simply not complete;
the same-reference no-op convention covers it.

**Alternatives considered**: Remaining-ms countdown advanced by ticks —
rejected: drifts on clock regression, needs a furnace clock field, and buys
nothing over the anchor. A dedicated `furnace.lastTickMs` — rejected: YAGNI;
each batch carries its own anchor, so no shared clock is needed.

## R2. Queue shape: single ordered list; capacity = max queued batches (queue-time gate)

**Decision**: One `MineState.furnace.queue: QueuedBatch[]`, authored order.
Capacity (from the furnace level) bounds the number of batches IN THE QUEUE
(running + pending). Queueing is rejected when the queue is full (FR-006/
US1 sc.5: rejected, nothing consumed). Running batches (started, not yet
complete) execute in FIFO queue order; a batch STARTS when a slot frees.

**Rationale**: The spec speaks of "the queue" as one bounded surface
(FR-001/FR-006/FR-012); acceptance scenario 5 rejects queueing when the
player "tries to queue another batch" at capacity — the simplest consistent
rule is that capacity counts the whole queue (queue-time reject, no hidden
waitlist — ponytail). A single list + a queue-length gate expresses this with
one field; FIFO start order is the boring, deterministic choice.

**Alternatives considered**: Separate pending/running arrays — rejected: two
fields for one concept. Fixed slot slots with per-slot reservation — rejected:
same information, more state to migrate and serialize.

## R3. Bars as a separate keyed channel map, not `mine.inventory` keys

**Decision**: New top-level `MineState.bars: Record<barId, Decimal>` keyed per
`BarDef.id`, seeded `{}` for a fresh game and by migration; the bar universe
is `content.bars`. The mining `inventory` keeps its existing
channel-key-completeness invariant untouched (`assertChannelKeysComplete`
stays ore-only), and bars NEVER pass through `depositUpToCapacity` — they are
delivered straight into `mine.bars` on completion (FR-003: distinct from the
raw-ore inventory; no backpack clamp).

**Rationale**: Reusing `mine.inventory` for bar ids would trip the
channel-key completeness check (it asserts every authored ore is a key) or
force widening it to bars — touching the mining invariant for a feature that
spec explicitly keeps separate. A sibling map is additive (Constitution XI
keyed-channel pattern) and serializes with the existing
`serializeDecimalMap` helper.

**Alternatives considered**: Bar channels inside `mine.inventory` — rejected:
breaks the inventory invariant and the "distinct inventory" requirement;
would also let backpack math leak into smelting.

## R4. Selling bars: fixed authored price, direct sell — no market participation

**Decision**: `BarDef.sellPrice: Decimal` (authored flat price). `sellBars`
converts ALL bars to credits at `sellPrice` and zeroes `mine.bars`. No new
market state, no price re-roll, no settle dependency.

**Rationale**: FR-004 only requires that bars' value exceeds the input ore's
market value; a fixed price keeps the economy honest and simple, and avoids
widening `MarketState.prices` (which the validator + `assertChannelKeysComplete`
tie to ore channels). The 024 sellMinerOre precedent shows direct-sell is an
accepted pattern. SC-003's strict-greater test is content-level (authored
price vs ore band midpoint × output qty) — validator-checked.

**Alternatives considered**: Dynamic market prices for bars — rejected: YAGNI
(refinery tier M-024 can revisit), and it couples smelting to the market's
tick grid for no player-visible gain at this scale.

## R5. Offline catch-up: one load-pass, same as the robot path

**Decision**: `catchUpFurnace(state, content, nowMs)` in `storage.loadGame`
(right beside the `offlineCatchUpMiner` loop) and in the existing `tick`
dispatch (which already fans out per miner). The furnace settle is ONE pass:
complete every batch whose duration elapsed (bounded by queue length, O(Q)),
then start pending batches while capacity allows. No elapsed-looping, no
cap: a batch's output is a constant, so an 8-hour absence credits exactly the
finished batches — nothing is lost or duplicated (SC-002), and unlike the
robot fill there is no rate-accumulation to cap.

**Rationale**: Constitution Performance: offline catch-up computed in
O(1)/bounded steps. The market's settleMarket proves the reseed-trick
pattern; the furnace needs even less — completion is arithmetic, so the
"never replay every second" rule is satisfied by construction.

**Alternatives considered**: Capping elapsed like the robot's 8 h cap —
rejected: the cap exists to stop rate accumulation saturating a backpack;
a finished batch is a constant credit, capping it would LOSE progress
(violates SC-002/edge case "no batch is lost").

## R6. Furnace upgrade: authored ladder mirroring `BackpackUpgradeDef`

**Decision**: `content.furnaceLevels: FurnaceLevelDef[]` — an authored ladder
ordered by ascending cost: `{ id, displayName, queueCapacity: number,
speedFactor: Decimal, upgradeCost: Decimal }`. `MineState.furnaceLevel:
number` stores the CURRENT level index (0 = first entry). Upgrade cost is the
rung's own `upgradeCost` (flat ladder rungs, no growth formula); purchase
spends credits and increments the level. Running batches keep the
`durationMs` they were queued with (no retroactive re-timing — honest, simple,
and avoids a clock rewrite); newly queued batches get the new level's factor.

**Rationale**: FR-005 demands authored per-level effects + costs; the ladder
shape matches `backpackUpgrades`/`autoMiners.upgrades` precedents. Flat rungs
with explicit `upgradeCost` avoid a `costGrowth × Math.pow` formula for a
hand-authored 3-rung ladder (fewer moving parts, ponytail). Storing the level
as an index (bounded small integer — R9 counter precedent) keeps the state
minimal; capacity/effect are DERIVED from content, never stored (the 024
`effectiveBackpackCapacity` precedent).

**Alternatives considered**: Per-level `baseCost × costGrowth^level` —
rejected for a 3-entry authored ladder: the growth formula earns its keep on
unbounded ladders, not here. Storing capacity/speed in state — rejected:
second source of truth desyncs on content retune (024 R2 lesson).

## R7. Initial authored tuning (retunable content — FR-007/SC-005)

**Decision** (first pass; tasks/implement may retune without engine changes):

- **Smeltable set** (7 recipes): every ore channel whose `hardnessTier ≤ 4`
  (T1–T3 ores, mineable early; H6 gold/redstone are excluded — they are
  premium direct-sell channels and a late-game refinery concern).
- `copper`: input 10 → **copper-bars** × 1, 60 s, bar price 5.
- `iron`: input 12 → **iron-bars** × 1, 90 s, bar price 6.
- `magnetite`: input 12 → **magnetite-bars** × 1, 90 s, bar price 6.
- `cassiterite`: input 12 → **cassiterite-bars** × 1, 90 s, bar price 6.
- `cinnabar`: input 10 → **cinnabar-bars** × 1, 120 s, bar price 10.
- `ruby`: input 10 → **ruby-bars** × 1, 150 s, bar price 18.
- `sulfur`: input 10 → **sulfur-bars** × 1, 120 s, bar price 10.

SC-003 is enforced at content load, not by hand: the validator compares the
batch's bar value against the batch's input ore sold at its band MAX (the
strongest ore-side case — R9). Authored table:

| Recipe | Input | Duration | Bar | Output | Bar price | Ore max | Ore max value | Bar value | Margin |
|---|---|---|---|---|---|---|---|---|---|
| copper-bars | copper × 10 | 60 s | copper-bars | 1 | 30 | 2 | 20 | 30 | +10 |
| iron-bars | iron × 12 | 90 s | iron-bars | 1 | 45 | 3 | 36 | 45 | +9 |
| magnetite-bars | magnetite × 12 | 90 s | magnetite-bars | 1 | 45 | 3 | 36 | 45 | +9 |
| cassiterite-bars | cassiterite × 12 | 90 s | cassiterite-bars | 1 | 45 | 3 | 36 | 45 | +9 |
| cinnabar-bars | cinnabar × 10 | 120 s | cinnabar-bars | 1 | 70 | 6 | 60 | 70 | +10 |
| sulfur-bars | sulfur × 10 | 120 s | sulfur-bars | 1 | 70 | 6 | 60 | 70 | +10 |
| ruby-bars | ruby × 10 | 150 s | ruby-bars | 1 | 130 | 12 | 120 | 130 | +10 |

- **Furnace levels**: 1 "Basic Furnace" — capacity 1, speed 1.0, start free
  (level 0 exists from migration/fresh seed); 2 "Improved Furnace" — capacity
  2, speed 0.8, cost 500; 3 "Industrial Furnace" — capacity 3, speed 0.65,
  cost 5 000. Durations above are at level 1; level 2 shortens to ×0.8,
  level 3 to ×0.65 (newly queued batches).

**Rationale**: Starter vein is Copper (spec Assumption), so the copper recipe
is immediately meaningful. Batch sizes are backpack-friendly (10–12 units fit
the starter capacity of 100 in a few swings). Durations are minutes-scale:
long enough to feel like an idle loop, short enough to test in CI with
simulated time.

## R8. State placement: `MineState.furnace` sub-object

**Decision**: One new optional field `MineState.furnace?: FurnaceState` with
`{ level: number; queue: QueuedBatch[] }` — optional like `pickaxeDurability`
(graceful-default precedent, Constitution V). Absent → seeded
`{ level: 0, queue: [] }` on deserialize (warn), and `createInitialMiningState`
always writes it. `bars: Record<string, Decimal>` is a separate required
`MineState` field (seeded `{}`; missing on deserialize → `{}` + warn, the
v13 robot-backpack precedent).

**Rationale**: Groups the two furnace-owned fields under one namespace; both
ride the existing spreads in serialize/deserialize/migrate. Optional-then-seed
is exactly the 028 `pickaxeDurability` pattern.

**Alternatives considered**: Flat `furnaceLevel` + `furnaceQueue` fields —
rejected: two top-level fields for one subsystem; the sub-object keeps the
diff to one model edit.

## R9. SC-003 as a validator invariant (content-load rejection)

**Decision**: Extend `validateMiningContent` with smelting invariants
(FR-010): every recipe's `inputOreId` ∈ `oreTypes`, `outputBarId` ∈ `bars`,
`outputQty > 0`, `durationMs > 0`, input `qty > 0`; recipe ids unique; NO
multi-input shape exists by construction (FR-008 — a recipe type has exactly
one input, so the validator's job is to reject unknown channels and
non-positive values); furnace ladder: ids unique, costs > 0 (level-0 rung is
free — cost may be 0 ONLY on the first entry), `queueCapacity ≥ 1` integer,
`speedFactor ∈ (0, 1]`; SC-003: for every recipe
`bar.sellPrice × outputQty > Σ inputQty × ore.sellPriceMax` — bars must beat
the ore at its band MAX (the strongest ore-side case), which guarantees
strictly-greater at every actual market price in the band.

**Rationale**: FR-010 demands content-load rejection; the validator already
runs at module load (`__problems` throw in dev). Putting SC-003 here makes it
mechanical instead of a test-only claim, and `sellPriceMax` (not the
midpoint) is the honest bound — a bar premium must survive worst-case ore
pricing.

**Alternatives considered**: Midpoint comparison — rejected: weaker than the
requirement; a premium that only beats the midpoint fails at the band's top.
Test-only — rejected: validator coverage is cheaper and runs on every import.

## R10. Sell-surface placement: Furnace screen carries the bar sell control

**Decision**: Bars live on the smelting surface (new `FurnaceScreen` — see R11):
bar inventory rows with a single **Sell all bars** button (per-bar Sell
buttons are YAGNI at 7 bars; `sellBars` clears the whole map in one reducer —
the `sellAll` pattern). The Market screen is untouched.

**Rationale**: FR-012 wants the bar inventory + its sell value on the
smelting surface; Story 2's loop ("sell bars, compare vs ore") reads best on
one screen. Mirrors `sellAll`'s all-channels reducer, not per-channel rows.

**Alternatives considered**: Per-bar sell — rejected: 7 buttons for no
decision value; add when per-bar pricing/holding strategies exist (M-024).
Market-screen integration — rejected: prices would need market-state changes
(R4); spec Assumption leaves the surface to the plan.

## R11. UI surface: new "Furnace" nav screen (Principle XII gate REQUIRED)

**Decision**: A sixth nav entry **Furnace** (`NavScreen` union +
`NAV_ENTRIES` in `App.tsx`) rendering a new `FurnaceScreen`: furnace header
(level, effects, next-rung cost + Upgrade button — Story 3), queue rows
(batch icon/name, progress bar, remaining time — FR-012), recipe list with
affordability + Queue buttons (FR-001/FR-003), bar inventory rows with sell
value + Sell-all (FR-004). Styles extend `styles.css` following existing
`sketch-card`/panel conventions.

**Rationale**: The smelting surface is player-facing and substantial (queue +
recipes + bars + upgrade) — a dedicated screen matches the one-screen-per-
concern nav (Mine/Inventory/Equipment/Shop/Market) better than cramming into
an existing panel. FR-012's display requirements all live here.

**Alternatives considered**: Panel inside InventoryScreen — rejected: the
queue with live progress is not inventory data and would bloat that screen;
EquipmentScreen — rejected: it is the pickaxe ladder.

**Gate**: `/frontend-design` MUST be invoked before any UI task
(`FurnaceScreen.tsx`, `App.tsx` nav, `styles.css`) — Principle XII / quality
gate #7. Engine/content tasks (R1–R10) skip the gate.

## R12. Save migration v16 → v17

**Decision**: `CURRENT_SAVE_VERSION` 16 → 17; `MIGRATIONS[16] =
migrateV16toV17`: spread-fills `mine.furnace = { level: 0, queue: [] }` and
`mine.bars = {}` for every save reaching v17 from below (the walker chains, so
v1–v15 saves get it automatically via their own steps + this final one — no
per-step edits needed; the fields are seeded ONLY if absent). Deserialize
degrades gracefully: missing/malformed `furnace` → seed defaults + warn;
missing/malformed `bars` → `{}` + warn (v13 robot-backpack precedent) — never
throws, never wipes the rest of the save (FR-009).

**Rationale**: SC-004 demands zero delta to credits/inventory/veins/tools/
miners — a pure additive seed satisfies it. The chain-collapse walker means
one migration function covers every pre-v16 save.

**Alternatives considered**: Seeding in deserialize only — rejected: the
migration must also stamp the fields so the serialized v17 shape is complete
for the next schema bump (v14→v15 precedent).