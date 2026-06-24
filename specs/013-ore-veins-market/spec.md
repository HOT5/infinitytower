# Feature Specification: Multi-Ore Veins & Periodic Market (Tier 1)

**Feature Branch**: `013-ore-veins-market`

**Created**: 2026-06-21

**Status**: Draft

**Input**: User description: "Add different types of ores to the game. Ores appear in veins with varying quantities per ore type. When a vein is depleted, regenerate it with a different mix of resources. Resources can be sold on a market. The market updates its rates every 30 minutes of real time."

## Overview *(why this feature exists)*

This is the first **Tier 1 (industrial surface operation)** slice on top of the Tier 0
mining MVP (`012-mining-pivot`). It cashes in the keyed-channel seam that Constitution
v2.0.0 Principle XI was designed for: the MVP shipped one resource (`ore`) precisely so
this spec can add more without rewriting the engine.

Three mechanics ship together because they reinforce one core promise — *the loop is no
longer finite*:

1. **Multiple ore types in every vein** (roadmap M-010): a vein now holds a *mix* of
   distinct ore channels — e.g. Copper, Tin, Iron Ore — each with its own remaining. A
   swing yields *one* channel chosen by composition weight (the richer a channel, the
   more likely it is picked), with the equipped pickaxe's existing min–max roll applied
   to the picked channel.
2. **Auto-regenerating veins** (*new*, not yet on roadmap; sits between M-010 and M-011):
   the moment a vein's total across all channels hits zero, it regenerates with a fresh
   bounded mix on the player's next swing. The MVP's "depleted forever" terminal state
   is gone; the game now runs indefinitely on a single vein.
3. **Periodic market for selling** (*new*, not yet on roadmap; precedes M-012 refining):
   the static `tuning.sellPrice = 1 cr/ore` from MVP is replaced by per-channel prices
   that re-roll within authored bounds every 30 minutes of real time. The Sell All
   button is replaced by a Market panel showing current prices + the countdown to the
   next price tick. Settlement is offline-inclusive: a player who comes back after
   four hours sees prices that reflect eight elapsed market ticks, computed in O(1).

What this spec does **not** do (out of scope, deferred):
- Multi-mine maps, deeper shafts, new node types beyond the existing `ore-vein` (Tier 1
  M-011 expands the mine; this spec adds *channels*, not *sites*).
- Refining / smelting recipes (M-012).
- Research tree (M-013), automation / auto-swing (M-014), environmental hazards (M-015),
  graphs / stats panel (M-016).
- Multi-channel **currency** — credits stay a single Decimal. The market produces
  credits from selling ores; refining/processing recipes are M-012.
- Anything beyond Tier 1: orbital, asteroids, FTL, galaxy, prestige — untouched.

What this spec does **not** physically remove: nothing. The Tier 0 hard reset already
ran in spec 012; this spec is purely additive (new content, new optional state fields,
one new resolver stage, one new pure settlement function, one new UI panel).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Veins now contain multiple ore types; swings yield from the mix (Priority: P1)

A player opens the game. The Mine view's vein panel now shows **multiple ore channels**
stacked vertically — e.g. *Copper · 60 remaining · Tin · 40 remaining · Iron Ore · 25
remaining* — instead of a single ore counter. The total starting remaining is in the
same ballpark as the MVP's 150 so the rusty pickaxe still depletes the vein in roughly
the MVP's 50–100 swings.

They click the swing button. Each click runs the existing extraction pipeline, but the
first thing the swing does is **pick one channel** weighted by current per-channel
remaining (drawn from the seeded PRNG). The equipped pickaxe's min–max range is then
rolled and clamped against that one channel's remaining; the yielded amount is added to
the matching key in the player's keyed inventory. The "last swing" receipt shows the
channel picked and the amount (e.g. *+2 COPPER*). Across many swings the rich channels
deplete faster than the lean ones — the composition shifts visibly as the player works
the vein.

When they click Sell All, every channel in inventory is converted at that channel's
current sell price, all channels zeroed in one atomic action, and credits credited
exactly `Σ(channelInventory × channelPrice)`. P1 ships with a **static per-channel
sell price** authored in content (Copper 1 cr, Tin 2 cr, Iron Ore 5 cr, or
similar bounded-by-rarity tuning). P3 then makes the prices dynamic.

Pickaxe upgrades from MVP keep working unchanged: rusty (1–2) / iron (3–5) / steel
(8–12) yields are applied to whichever channel the swing picked.

**Why this priority**: This is the foundation the other two stories sit on. The
keyed-channel seam Constitution XI mandated is exercised for the first time here; if
this seam is wrong, P2 and P3 cannot stand. It is independently shippable as a richer,
finite version of the MVP loop — visually more interesting (multiple counters that
each tell a depletion story) and demonstrably uses every architectural seam
the rest of the roadmap depends on.

**Independent Test**: Boot a fresh v6 game (no save). Verify the Mine view shows the
starter vein with ≥ 2 ore channels and their authored starting remainders. Click the
swing button 30 times: each click increases exactly one channel of the inventory by an
amount in the equipped pickaxe's `[yieldMin, yieldMax]` range and decreases the same
channel's vein remaining by the same amount. The picked channel for any given swing is
always a channel with `remaining > 0` at the start of that swing. After 30 swings,
total `Σremaining` has decreased by exactly the sum of all yielded amounts. Replay the
same seed and the same 30 swings: the channel-pick sequence and per-swing amounts are
byte-identical between runs.

**Acceptance Scenarios**:

1. **Given** a fresh starter vein with channels `{Copper: 60, Tin: 40, IronOre: 25}`
   and a rusty pickaxe equipped, **When** the player clicks the swing button once,
   **Then** the swing picks exactly one channel `c` with `remaining(c) > 0` (probability
   ∝ remaining), yields `y ∈ [rustyMin, rustyMax]` clamped to `min(y, remaining(c))`,
   adds `y` to `inventory[c]`, decreases `remaining(c)` by `y`, and the "last swing"
   receipt shows `c` and `y`.
2. **Given** a vein where one channel `c` has `remaining(c) = 0` and others are positive,
   **When** the swing pipeline picks a channel, **Then** `c` is never picked; only
   positive-remaining channels are eligible.
3. **Given** a vein where the picked channel `c` has `remaining(c) < pickaxe.yieldMax`,
   **When** the swing yields, **Then** the yield is clamped to `remaining(c)`,
   `remaining(c)` becomes 0, and inventory increases by exactly that clamped amount.
4. **Given** an inventory with non-zero balances on multiple channels and per-channel
   static sell prices `{c: price(c)}`, **When** the player clicks Sell All, **Then**
   `credits += Σ inventory[c] × price(c)` and every `inventory[c] = 0` in one atomic
   state transition.
5. **Given** a fresh starter mine seeded with seed S, **When** the player performs the
   same sequence of N swings twice in two separate sessions starting from the same
   fresh state and seed, **Then** the per-swing `(channel, amount)` tuples and the
   final inventory & remaining are byte-identical between the two sessions.

---

### User Story 2 - Depleted veins regenerate with a different mix (Priority: P2)

The player keeps swinging at the vein. Eventually the total across all channels hits
zero. **The next swing automatically regenerates the vein with a fresh mix** drawn from
the node type's authored bounds: each channel gets a new starting amount rolled from
the seeded PRNG within `[startMin, startMax]` for that channel/node-type. The same swing
that triggers the regen also extracts from the new mix (the player feels no "dead
click"). The "last swing" receipt for that regenerating swing reads e.g. *Vein
re-surveyed · +4 IRON ORE*.

The composition that regenerated *is different from the last one* in expectation: with
authored per-channel ranges of meaningful width (e.g. `Copper: 40–80`, `Tin: 20–60`,
`Iron Ore: 10–40`), each regen draws independent uniform values, so consecutive mixes
look noticeably different on at least one channel. Players see the vein "reload" with
a new profile every cycle — sometimes copper-rich, sometimes iron-rich.

A `regenCount` per site is incremented on each regen and persisted; it shows in the
vein panel as a small unobtrusive *"resurveyed × 4"* badge so the player can see the
loop is genuinely indefinite. Total credits earned across all regens accumulates in
the existing credits balance unchanged.

**Why this priority**: Story 1 alone caps the game at one vein's worth of ore — the
MVP's same finite ceiling, just with more channels in it. Story 2 converts that into
the indefinite loop the user explicitly asked for: deplete → regen → deplete → regen.
It depends on Story 1 (you need channels for the mix to be *different*) but is
independent of Story 3 (the dynamic market) — regen works fine with static prices.

**Independent Test**: Force-deplete the vein (mock seeded RNG to yield maxes; or call
`swing` repeatedly until `Σremaining = 0`). Verify `regenCount = 0` at this point.
Take exactly one more swing: verify (a) every channel's `remaining` is now > 0 and ≤
the node type's `startMax` for that channel, (b) `regenCount` incremented to 1, (c) the
swing's yield landed on one of the new-mix channels with `remaining > 0` after the regen
draws, (d) seeded RNG counter advanced by exactly the number of draws done (one per
channel for the regen mix + one channel-pick + one yield roll). Repeat 20 times: across
20 regens, the per-channel starting amounts are all within the authored bounds, and at
least two consecutive regens differ on at least one channel by more than 1.

**Acceptance Scenarios**:

1. **Given** a vein with `Σremaining = 0` across all channels and `regenCount = N`,
   **When** the player clicks the swing button, **Then** the engine first rolls a new
   mix from the node type's authored bounds (one PRNG draw per channel within
   `[startMin, startMax]`), increments `regenCount` to `N + 1`, then runs the normal
   swing pipeline on the new mix, so the swing yields a positive amount on one of the
   newly-rolled channels.
2. **Given** the same starting state, RNG seed, and player action sequence, **When**
   the player triggers M consecutive regens, **Then** the sequence of (per-channel
   starting amounts, per-channel resulting `regenCount`) is byte-identical to a replay
   from the same seed (deterministic — Principle IV).
3. **Given** a node type with authored `regenMix: { Copper: [40,80], Tin: [20,60],
   IronOre: [10,40] }`, **When** the engine rolls a new mix, **Then** every channel's
   starting amount is in its authored inclusive range and the integer/Decimal shape is
   consistent with the channel's authored numeric type.
4. **Given** the player has not triggered any regens (`regenCount = 0`), **When** the
   game is saved and reloaded, **Then** `regenCount` is preserved as 0 and the partial
   per-channel remaining is preserved byte-identically.

---

### User Story 3 - A market re-prices every resource every 30 real-time minutes (Priority: P3)

The player opens the game. The "Sell All" button from Stories 1–2 is replaced by a
small **Market panel**: a row per ore channel showing the channel's name, the current
sell price in credits, and a single Sell All button below them. A small countdown
("Next market update in 12:34") sits beside the panel header.

When the countdown reaches zero, **all per-channel prices re-roll** within authored
bounds from the seeded PRNG. The new prices appear in the panel; the countdown resets
to 30:00. Selling at any moment uses the prices currently displayed.

If the player closes the tab and returns four hours later, the engine settles the
**eight missed market ticks in a single O(1) call** on load: the final post-settlement
prices are what the player sees on return. Same seed + same elapsed time → identical
final prices, every time. (The intermediate price history is not surfaced — only the
current price matters; selling at a past price the player never claimed is not a player
right.)

**Why this priority**: Stories 1 and 2 are a complete loop. Story 3 adds the *first
genuine player decision* — sell now at this price, or hold and hope the next tick is
better — and is the foundation for richer Tier 1 economy moves (refining, futures,
storage caps). It depends on Story 1 (multiple channels need multiple prices to be
interesting) but is independent of Story 2 (the market works fine on a single never-
regenerated vein, just for one cycle).

**Independent Test**: Fresh v6 game with seed S. Capture the initial per-channel
prices. Advance the engine's `nowMs` by 30 × 60 × 1000 ms (one tick interval). Call
`settleMarket(state, content, nowMs)` and verify every channel's price has re-rolled
to a value within that channel's authored `[sellPriceMin, sellPriceMax]`, and the
result is byte-identical across runs of the same `(seed, elapsed)` pair. Advance
another 30 minutes: verify the next prices follow. Advance 4 hours in one jump: verify
the final prices equal what 8 individual tick advances produce (settlement is
mathematically equivalent to per-tick advancement). Save mid-game, advance the system
clock externally by 4 hours, reload — verify `marketState.tickCount` advanced by
exactly 8 and the displayed prices match the deterministic 8-tick advance.

**Acceptance Scenarios**:

1. **Given** a fresh v6 game with initial per-channel prices `P0` and
   `marketState.tickCount = 0`, **When** the engine advances by exactly one tick
   interval (30 real-time minutes), **Then** every per-channel price re-rolls within
   its authored `[sellPriceMin, sellPriceMax]` and `marketState.tickCount = 1`.
2. **Given** the player sells `N` units of channel `c` at the moment the displayed
   price is `P`, **When** the Sell All action runs, **Then** `credits += Σ inventory[c]
   × currentPrice[c]` using the post-settlement prices at `nowMs`, never a stale
   pre-settlement price.
3. **Given** the game is saved at `tickCount = T` and `savedAt = T_ms`, **When** the
   game is reloaded at `nowMs = T_ms + 4 hours`, **Then** `settleMarket` advances
   `tickCount` to `T + 8` in a single call (O(1) in elapsed time), the displayed prices
   match the deterministic 8-tick advance from the saved RNG state, and the call does
   not loop 8 times.
4. **Given** the player has the tab open and is mid-swing when the countdown reaches
   zero, **When** the market tick fires, **Then** the next render shows the new prices,
   no swing or sell in flight is corrupted, and any sell submitted in the same animation
   frame sees the new prices (the engine resolves the market tick before the sell).
5. **Given** authored bounds for a channel of `[sellPriceMin, sellPriceMax]`, **When**
   any market tick re-rolls that channel's price, **Then** the new price is always in
   that inclusive range — no asymptotic drift, no outliers (Principle IV bounded random
   rewards).

---

### Edge Cases

- **Swing on a vein with `Σremaining = 0` and `regenCount > 0`**: regen first (Story
  2), then extract on the new mix. Single atomic swing from the player's perspective.
- **Channel-pick weighting with one positive channel left**: that channel is picked
  with probability 1; the yield-roll proceeds normally; the channel's `remaining` may
  go to 0 and trigger regen on the next swing.
- **Yield roll exceeds picked channel's remaining**: clamp to remaining (existing MVP
  FR-004 rule, applied per-channel); the channel hits 0; the next swing may trigger
  regen if every channel is now 0.
- **Sell All with multi-channel inventory all at zero**: no-op (extends MVP FR-011);
  no state change; no error.
- **Market tick fires while a swing is in flight**: the engine processes tick + swing
  in a deterministic order — tick first (price snapshot is post-settlement), then swing
  (which doesn't read prices anyway). No partial state.
- **Player's system clock goes backwards (DST, manual change, suspend/resume)**:
  `nowMs < state.marketState.lastTickMs` → `settleMarket` does nothing (no negative
  ticks); the engine waits for monotone-forward time to resume. Matches the existing
  offline-progress conservatism (Principle VII).
- **Bounds collapsed to a single value (`sellPriceMin == sellPriceMax`)**: legal but
  degenerate; the price is constant. Content validator surfaces a warning (not an
  error — a constant price for a "stable" channel may be intentional content design).
- **Authored content has only one ore type**: legal at the schema level; the channel-
  pick weighting degenerates to "always pick the one channel"; the spec invariant
  "≥ 2 channels" is a *content* requirement enforced by `validateMiningContent`, not
  a schema-level one (a future hyper-rare-resource site might legitimately have a
  single channel).
- **Saving while exactly one channel has `remaining = 0` and others positive**: saved
  byte-identically; on reload the channel-pick continues to skip the zero channel
  (Story 1 acceptance 2).
- **v5 save migration**: the single `inventory.ore` Decimal lifts into the first
  authored channel's inventory slot; the single `mine.sites[*].remaining` Decimal lifts
  into the first authored channel's per-channel remaining; other channels zero-init;
  credits, equipped pickaxe, RNG state preserved; `marketState` initialized to a fresh
  v6 starter market seeded from the saved `savedAt`; `regenCount` initialized to 0.
- **Pre-v5 save**: continues to chain-collapse v1/v2/v3/v4 → v5 (existing
  `discardAndSeed`), then v5 → v6 lift, in two walker steps. No per-version v1→v6
  shortcut.
- **Save with `version > v6`**: falls through to a fresh v6 starter (extends MVP
  FR-019).

## Requirements *(mandatory)*

### Functional Requirements

**Content — multi-channel ores + per-channel pricing (Principles II + XI)**

- **FR-001**: Authored content MUST define **≥ 2 distinct ore types** as `OreType`
  entries: `{ id, displayName, sellPriceMin: Decimal, sellPriceMax: Decimal }` where
  `sellPriceMin > 0` and `sellPriceMin ≤ sellPriceMax`. Adding a new ore type MUST be
  a content-only edit (Principle II); no engine change required.
- **FR-002**: Each `NodeTypeDef` MUST gain a **regeneration mix specification**:
  `regenMix: Record<oreTypeId, { startMin: Decimal, startMax: Decimal }>` where
  `startMin > 0` and `startMin ≤ startMax` per channel. The keys MUST be a subset of
  the authored `OreType.id`s. The vein's per-channel starting amount on each regen is
  rolled inclusively in `[startMin, startMax]` from the seeded PRNG.
- **FR-003**: `MiningContent` MUST gain `oreTypes: OreType[]` and `marketTuning:
  { tickIntervalMs: number, seedSalt: string }` fields. `tickIntervalMs` MUST equal
  `1_800_000` (= 30 minutes). `seedSalt` is a content-authored string that mixes into
  the per-tick PRNG draws so the market price walk does not coincidentally collide with
  the extraction PRNG walk.
- **FR-004**: `validateMiningContent` MUST add three invariants: (a) at least one
  `OreType` is defined, (b) every `regenMix` key references a real `OreType.id`,
  (c) `marketTuning.tickIntervalMs > 0` and `seedSalt` is a non-empty string. Dev
  builds throw; prod logs and continues (consistent with the MVP pattern).

**Engine — extraction pipeline with channel picking (Principles IV + XI)**

- **FR-005**: The existing `resolve(action, site, content, rng)` MUST remain the single
  entry point. The `actionStages.swing` pipeline MUST be augmented to **`[ensureRegen,
  extract]`** — a new `ensureRegen` stage that runs *before* `extract` and regenerates
  the vein in-place if `Σ remaining = 0` (FR-009). The `extract` stage MUST be updated
  in-place (or replaced with a channel-aware version) to pick one channel by composition
  weight from the seeded PRNG, then roll yield within the equipped pickaxe's `[yieldMin,
  yieldMax]` clamped to the picked channel's remaining. Per Principle XI, this is the
  *one* engine edit this spec is allowed to make to the resolver shape; if more were
  needed, the seam is wrong.
- **FR-006**: Channel-pick weighting MUST be probability ∝ current `remaining[c]` for
  each channel where `remaining[c] > 0`. Channels with `remaining[c] = 0` MUST never be
  picked. The pick is a single seeded-PRNG draw; the algorithm is documented in
  contracts. If every channel is 0 and `ensureRegen` did not run (impossible in normal
  flow, but defensive), the swing yields 0 across all channels and the RNG does NOT
  advance (extends MVP FR-015 to multi-channel).
- **FR-007**: All randomness in the extraction pipeline (regen mix rolls, channel pick,
  yield roll) MUST be drawn from the seeded PRNG threaded through state. The engine
  MUST NOT call `Math.random()` or read wall-clock time inside any pure function
  (Principle IV; unchanged from MVP FR-002).
- **FR-008**: All gameplay quantities (per-channel inventory, per-channel remaining,
  per-channel prices, credits, yield amounts, regen starting amounts, sell amounts)
  MUST be `Decimal` (Principle III; unchanged from MVP FR-005). The new `regenCount`
  and `marketState.tickCount` are `number` (integer counters, not gameplay quantities).
- **FR-009**: The `ensureRegen` stage MUST: if `Σ remaining = 0`, roll one PRNG draw
  per channel declared in the node type's `regenMix` (each draw inclusive in
  `[startMin, startMax]`), replace `site.remaining` with the resulting keyed map,
  increment `site.regenCount` by 1, then return the updated context for `extract` to
  proceed on the new mix. If `Σ remaining > 0`, the stage is a no-op (RNG not
  advanced).

**Market — periodic per-channel pricing (new, Principle IV)**

- **FR-010**: A new top-level `MarketState` MUST be added: `{ prices: Record<oreTypeId,
  Decimal>, lastTickMs: number, tickCount: number }`. All three fields persist across
  saves.
- **FR-011**: A pure `settleMarket(state, content, nowMs): MiningState` function MUST
  advance the market by `floor((nowMs - state.market.lastTickMs) / tickIntervalMs)`
  ticks per call and update `lastTickMs` to `state.market.lastTickMs + ticks ×
  tickIntervalMs` (NOT to `nowMs` — this preserves the tick grid and avoids drift).
- **FR-012**: Each market tick MUST re-roll every channel's price within
  `[sellPriceMin, sellPriceMax]` from the seeded PRNG. The draws MUST be deterministic
  from `(rngSeed, tickCount, channelId, seedSalt)`; advancing N ticks in one call MUST
  produce byte-identical end-state prices to advancing N ticks one-at-a-time
  (settlement is mathematically equivalent to per-tick re-rolling).
- **FR-013**: `settleMarket` MUST be O(1) in elapsed wall-clock time (it does not loop
  per tick): the final-tick prices are computed by reseeding the per-channel price PRNG
  from `(rngSeed, finalTickCount, channelId, seedSalt)`, not by replaying every
  intermediate tick. Intermediate prices are not surfaced. **Rationale**: an idle game
  whose offline catch-up is O(t) breaks when a player returns after weeks; O(1) is the
  Principle VII offline-progress contract.
- **FR-014**: `settleMarket` MUST be called: (a) once on game load, before the first
  render, so the displayed prices reflect any offline elapsed time; (b) immediately
  before every Sell All so the sell uses post-settlement prices; (c) on a UI-driven
  cadence such that the countdown stays accurate to within one animation frame (e.g.
  a `requestAnimationFrame` loop that triggers a re-render but only calls `settleMarket`
  when the countdown actually crosses zero).
- **FR-015**: Sell All MUST credit the player `Σ inventory[c] × currentPrice[c]` using
  post-settlement prices for every non-zero channel, and zero every channel's inventory
  in a single atomic state transition. Empty-inventory (every channel at 0) MUST be a
  no-op (extends MVP FR-011 to multi-channel).
- **FR-016**: System-clock regressions (`nowMs < state.market.lastTickMs`) MUST be
  treated as 0 elapsed ticks (no negative settlement). Same behavior as the
  conservative offline-progress rule in Principle VII.

**State & save (Principle V)**

- **FR-017**: The save schema version MUST bump from **v5 to v6**. The v6 `MiningState`
  MUST add: (a) `site.remaining: Record<oreTypeId, Decimal>` (replaces single Decimal),
  (b) `site.regenCount: number` (default 0), (c) `mine.inventory: Record<oreTypeId,
  Decimal>` (replaces `{ ore: Decimal }`), (d) `market: MarketState` (new top-level
  field).
- **FR-018**: A v5 → v6 migration MUST: (a) lift `site.remaining` (single Decimal) into
  the **first authored `OreType.id`** slot of the new keyed remaining map, zero-init
  every other authored channel; (b) lift `inventory.ore` into the same first-channel
  inventory slot, zero-init every other authored channel; (c) initialize every site's
  `regenCount` to 0; (d) initialize `market.prices` by running one synthetic tick from
  the saved RNG state so prices match what would be present at the saved moment; (e)
  set `market.lastTickMs` to the envelope's `savedAt`; (f) set `market.tickCount` to 0;
  (g) preserve `version`, `rng`, `credits`, `equippedPickaxeId`, `lastTick`. The
  migration MUST be a pure function (no I/O, no wall clock).
- **FR-019**: The pre-v5 chain MUST continue to work: v1/v2/v3/v4 saves go through the
  existing `discardAndSeed` chain-collapse to v5, then through the new v5 → v6 lift, in
  two `MIGRATIONS` walker steps. No per-version v1→v6 shortcut is needed.
- **FR-020**: A corrupt JSON blob, an envelope missing required fields, or a save with
  an unknown `version` (including `> v6`) MUST degrade gracefully to a fresh v6 starter
  state (extends MVP FR-019).
- **FR-021**: The save (de)serializer MUST round-trip Decimals via strings (existing
  MVP rule, extended to per-channel maps).

**UI (Principles XI + XII)**

- **FR-022**: The `VeinPanel` MUST render **each ore channel as a separate row** with
  its display name, current remaining (formatted with the existing `format` helper),
  and a small per-channel composition bar. The "vein depleted" indicator from MVP
  FR-015 is **removed** — depleted veins now auto-regen on the next swing (US2), so
  the player never sees a sustained depleted state. A subtle `regenCount` badge (e.g.
  *"resurveyed × N"*) MUST be visible.
- **FR-023**: The `Inventory` panel MUST render **each ore channel separately** with
  its display name and balance. A total-credits-value row is permitted but optional;
  the spec mandates only the per-channel rows.
- **FR-024**: A new `MarketPanel` MUST be added (replacing the MVP's standalone
  Sell All button in the layout). It MUST render: (a) one row per ore channel with the
  channel name and current price in credits, (b) a single Sell All button below the
  rows, (c) a live countdown to the next market tick formatted as `MM:SS` (or
  `Hh MMm` if the panel is reused for longer intervals later — only `MM:SS` is
  required for the 30-min tick). The Sell All button MUST be disabled when every
  inventory channel is at 0.
- **FR-025**: The "last swing" receipt MUST surface the picked channel alongside the
  amount (e.g. *"+3 COPPER"* not just *"+3 ORE"*). The +N float-pop animation from
  MVP T031 MUST be reused.
- **FR-026**: All UI changes in this spec MUST be **preceded by an invocation of the
  `/frontend-design` skill** (Principle XII). The skill output is the binding decision
  for component layout, typography, and interaction patterns; no component or CSS code
  is written before the gate runs.
- **FR-027**: On-screen number formatting for gameplay values (remainders, inventory
  balances, prices, credits) MUST use the existing `format` helper (`src/lib/format.ts`)
  — no new formatter, no inline `.toFixed()`, no native `number.toLocaleString()` for
  gameplay values (Principle III; unchanged from MVP FR-024). The countdown timer is
  presentational (not a gameplay quantity); a small dedicated `formatCountdown(ms)`
  helper colocated with the MarketPanel is permitted under Principle X (rung 5: a few
  lines, no new dependency).
- **FR-028**: No UI surface (button label, tooltip, navigation entry, status line, or
  icon) MUST reference HP, attack, defence, damage, enemies, skills, dao, spirit
  stones, tower floors, zones, or combat outcomes. The combat-regex smoke gate from
  MVP smoke test 8 MUST continue to pass with zero matches (Principle XI v2.0.0).
- **FR-029**: The whiteboard CSS theme (design tokens, fonts, sketch filter) from spec
  002 MUST be reused unchanged. New `.market-*`, `.vein-channel-*`, and `.inventory-
  channel-*` selectors are appended in a clearly-labeled `/* ===== Ore Veins & Market
  (013) ===== */` block at the end of `src/ui/styles.css` (extend, never delete).

### Key Entities

- **OreType (new content)**: a declarative ore channel — `{ id, displayName,
  sellPriceMin: Decimal, sellPriceMax: Decimal }`. MVP authors 3 (`copper`, `tin`,
  `iron-ore`) but the schema permits ≥ 2 and is open-ended for Tier 1+ additions
  (precious metals, rare-earths, gas channels in Tier 2).
- **NodeTypeDef (extended)**: gains `regenMix: Record<oreTypeId, { startMin: Decimal,
  startMax: Decimal }>`. The mix bounds drive vein generation on first init and on
  every regen.
- **SiteState (extended)**: `remaining` changes from `Decimal` to `Record<oreTypeId,
  Decimal>` (per-channel remaining); gains `regenCount: number` (lifetime regen count
  for this site, persisted).
- **MineState.inventory (extended)**: changes from `{ ore: Decimal }` to
  `Record<oreTypeId, Decimal>` (keyed per-channel inventory). The MVP `KeyedYield`
  type was already shaped for this — the Tier 0 single-channel `{ ore }` was the seam
  this spec turns into a real map.
- **MarketState (new top-level)**: `{ prices: Record<oreTypeId, Decimal>, lastTickMs:
  number, tickCount: number }`. Persisted at the top level of `MiningState` alongside
  `mine`, `rng`, `lastTick`.
- **MarketTuning (new content)**: `{ tickIntervalMs: number, seedSalt: string }`.
  Lives in `MiningContent` alongside `tuning`, `mines`, `nodeTypes`, `pickaxes`,
  `oreTypes`.
- **Regen mechanism**: implemented as a new pure `ensureRegen` stage prepended to
  `actionStages.swing`. No new action kind needed — regen is part of a swing.
- **Market settlement mechanism**: implemented as a new pure `settleMarket(state,
  content, nowMs)` function in `src/engine/market.ts`. Called by the store on load,
  before every Sell All, and by a UI-driven cadence for the countdown re-render.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh v6 game's vein renders **≥ 2 ore channels** with their authored
  starting remaining values within **1 second** of the page becoming interactive.
- **SC-002**: Across **200 consecutive swings** on a freshly-seeded vein, **every**
  yielded channel was a channel with `remaining > 0` at the start of that swing; no
  per-channel `remaining` ever went negative; total `Σremaining + Σyielded` is
  conserved between swings (modulo regen events, which add fresh remainders).
- **SC-003**: Starting from the same fresh seeded state and the same swing-sequence
  of length N, the per-swing `(pickedChannel, amount)` tuples, the regen-event
  positions and per-channel starting amounts of each regen, the final per-channel
  inventory, the final per-channel remaining, and the final credits balance are
  **byte-identical** between two independent runs. Deterministic replay survives the
  multi-channel + regen extensions.
- **SC-004**: An average player depletes the **starter mix's total starting remaining**
  with a rusty pickaxe in **50–100 swings** (preserves the MVP SC-004 tuning target;
  the multi-channel split does not change the cadence).
- **SC-005**: After **5 successive regens** on the starter vein, the per-channel
  starting amount of every regen falls within the node type's authored `[startMin,
  startMax]` for that channel — every channel, every regen. Across those 5 regens,
  no two consecutive regens are byte-identical on every channel (probabilistic — with
  authored ranges of width ≥ 20, P(consecutive identical) is negligibly small).
- **SC-006**: Selling **`N` units of channel `c`** at the moment the displayed price is
  `P` credits the player exactly `N × P` (round-trip correct at large `N`, no rounding
  drift). Sell All on a mixed inventory credits exactly `Σ inventory[c] × price[c]`
  using post-settlement prices and zeros every inventory channel.
- **SC-007**: After **30 wall-clock minutes** since the last market tick, every
  per-channel price has re-rolled to a value within its authored `[sellPriceMin,
  sellPriceMax]` range. Across **20 successive ticks**, **no** price draw ever falls
  outside its authored range (Principle IV bounded random rewards).
- **SC-008**: Saving at market `tickCount = T` and `savedAt = T_ms`, then loading at
  `nowMs = T_ms + 4 hours`, results in `marketState.tickCount = T + 8` and per-channel
  prices that are **byte-identical** to what a deterministic 8-tick advance from the
  saved RNG state produces. The settlement call returns in **bounded time** (within
  2× the time of a 1-tick settlement; SC-011 below makes this stricter).
- **SC-009**: A **v5 save** with `inventory.ore = N` and `site.remaining = R` loads
  into a v6 state with `inventory[firstAuthoredChannelId] = N`, every other channel at
  0, `site.remaining[firstAuthoredChannelId] = R`, every other channel at 0, `regenCount
  = 0`, `market.tickCount = 0`, `market.prices` seeded from the saved RNG state +
  `savedAt`; credits, equipped pickaxe id, and RNG counter are preserved exactly.
- **SC-010**: A **v1 / v2 / v3 / v4 save** still loads (via the existing chain-collapse
  to v5, then the new v5 → v6 lift) into a fresh-equivalent v6 starter state without
  throwing. A corrupt JSON blob or a save with `version > v6` also degrades gracefully
  to a fresh v6 starter.
- **SC-011**: The market settlement is **O(1) in elapsed time**: settling 1 tick of
  offline catch-up and settling 10,000 ticks of offline catch-up complete within
  the same wall-clock budget on the same hardware (final-tick prices computed by
  reseeding from `(rngSeed, finalTickCount, channelId)`, not by looping). Measured:
  a 10,000-tick settlement returns in < 5 ms on a 2020-era laptop.
- **SC-012**: From the active app shell, **no** combat element is reachable: the
  combat-regex smoke gate from MVP smoke test 8 returns zero matches for `HP|attack
  |defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone` against the
  rendered DOM. Manual exploration of every clickable element finds zero such surfaces
  (Principle XI v2.0.0).
- **SC-013**: Saving and reloading a non-trivial v6 mid-game state (multi-channel
  partial inventory, multi-channel partial vein remaining, `regenCount ≥ 1`, mid-tier
  pickaxe equipped, non-zero RNG counter, `market.tickCount ≥ 1`, recent
  `market.lastTickMs`) restores byte-identically: the next swing yields exactly what
  it would have yielded had the page not been reloaded, and the next market settlement
  produces exactly the prices it would have produced.

## Assumptions

- **Existing engine seams reused unchanged**: the seeded PRNG (`src/engine/rng.ts`),
  the Decimal wrapper (`src/lib/decimal.ts`), the number formatter (`src/lib/
  format.ts`), the save envelope + storage + migration chain (`src/engine/save/`), the
  autosave cadence, the `resolve(action, site, content, rng)` resolver shape and its
  `actionStages` registry, and the whiteboard theme tokens from spec 002. None need
  new abstractions for this slice — the keyed channel seam Principle XI mandated was
  built precisely so this spec is additive.
- **Channel-pick weighting is "richer = more likely"** (probability ∝ current
  `remaining[c]`). This matches player intuition (a vein that's mostly copper feels
  copper-rich) and is the simplest seeded-PRNG draw that respects the bounded-random
  rule (Principle IV). Alternative interpretations (round-robin, fixed per-channel
  probabilities, equal weight ignoring remaining) are rejected as either deterministic-
  but-boring or as not honoring the vein's visible composition.
- **One channel per swing, not a tiny amount of every channel**: matches the MVP's
  "one swing = one yield" mental model and the "+N CHANNEL" receipt format. Multi-
  channel yields per swing are a Tier 2+ refining mechanic, not a Tier 1 extraction
  one.
- **Vein regen happens at the start of the next swing**, not at the moment of
  depletion. This keeps each swing a single atomic action from the player's
  perspective (regen + extract in one click) and avoids surfacing a brittle "depleted"
  UI state. The user-facing semantics are: "the vein is always ready to swing on".
- **Regen mix is independent uniform draws per channel** within the node type's
  authored bounds. No mean-reversion, no anti-repeat rule. This is the simplest
  bounded-random model (Principle IV); richer regen models (e.g. "iron-rich on every
  third regen") can be authored as content data in a later spec without engine change.
- **Market price draws are independent uniform per channel per tick**, within the
  channel's authored `[sellPriceMin, sellPriceMax]`. No drift model, no momentum, no
  cross-channel correlation. Simplest spec; future market-flavor specs can add
  flavored RNG handlers as content + one small pure function (Principle XI extended
  to the market resolver).
- **Per-channel starting amounts in `regenMix` and per-channel prices in `OreType` are
  authored Decimals**, not native numbers. Even small ranges go through the Decimal
  abstraction (Principle III).
- **Static prices in P1 vs. dynamic prices in P3**: P1 ships per-channel static
  prices stored as `OreType.sellPriceMin == sellPriceMax` (collapsed range) or as a
  hard-coded `marketState.prices` snapshot at game start; P3 widens the price range
  and turns on the tick clock. The Sell All path is identical between P1 and P3 (it
  always reads from `marketState.prices`), so P3 is purely a content + market-stage
  flip, not a Sell All rewrite.
- **No new dependencies**: this spec adds zero npm dependencies. All mining,
  regeneration, market, and settlement arithmetic uses the existing Decimal wrapper
  and stdlib (Principle X, rung 4).
- **Implementation runs in ponytail mode** (Principle X). `/ponytail-debt` runs and
  resolves all introduced `ponytail:` comments before the spec is "done".
- **The `/frontend-design` skill MUST run before any UI code is touched**
  (Principle XII). The design output is the binding contract for the new MarketPanel,
  multi-channel VeinPanel, multi-channel Inventory, and the channel-aware swing
  receipt.
- **Vault capture per user story** (Principle VIII): each of US1/US2/US3 closes with a
  vault note update under `kb/click-kb/work/active/013-ore-veins-market.md` plus any
  decisions/patterns/gotchas in the relevant `brain/` notes.

## Dependencies

- **Constitution v2.0.0** is in effect (`.specify/memory/constitution.md`), in
  particular Principle XI (Composable, Data-Driven Extraction (Mining)) with the "no
  combat anywhere" mandate, Principle IV (deterministic, seedable, testable engine),
  Principle III (Decimal everywhere), Principle V (save compatibility + versioned
  state), Principle VII (player-respecting design + offline catch-up), and Principle
  XII (`/frontend-design` skill gate).
- **Spec 012 (mining pivot)** — provides the v5 starter mine, the `resolve(action,
  site, content, rng)` pipeline with the `extract` stage, the v5 save schema +
  migration walker, the existing UI panels (`VeinPanel`, `SwingButton`, `Inventory`,
  `ToolPanel`), and the kept-verbatim engine plumbing this spec extends. This spec is
  the **first Tier 1 spec** on top of that MVP.
- **Spec 002 (whiteboard theme)** — CSS design tokens + sketch filter reused unchanged.
  New mining selectors appended in a labeled `/* ===== Ore Veins & Market (013) ===== */`
  block.
- **Spec 008 (fixed viewport)** — 1280×720 stage scaffolding reused unchanged. The new
  MarketPanel + multi-channel VeinPanel must fit the existing viewport without
  scrolling at the design viewport.
- **Roadmap** (`.specify/memory/roadmap.md`) §3 Tier 1 — this spec implements **M-010**
  (multiple ore types as keyed yield channels) and introduces **two roadmap-adjacent
  mechanics** (vein regen and the periodic market) that the ledger update will record
  as M-017 + M-018 respectively. M-011/M-012/M-013/M-014/M-015/M-016 remain deferred to
  later Tier 1 specs.
- **Vault** (`kb/click-kb`, via the obsidian-mind extension): the implementation will
  log decisions and per-user-story completion to the vault as required by Principle
  VIII. The obsidian-mind `after_plan` and `after_implement` hooks will fire
  automatically.
