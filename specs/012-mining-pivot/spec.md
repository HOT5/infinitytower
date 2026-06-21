# Feature Specification: Mining Pivot MVP — Broke Miner (Tier 0)

**Feature Branch**: `012-mining-pivot`

**Created**: 2026-06-21

**Status**: Draft

**Input**: User description: "Mining pivot MVP (Tier 0 — broke miner). HARD RESET of the existing combat/RPG game per user decision. New concept governed by Constitution v2.0.0 — start as a broke miner with a rusty pickaxe in a nearly-depleted abandoned mine; click = one pickaxe swing on a node; bounded seeded RNG yield; ore → credits → pickaxe upgrades. Save v4→v5 wipes legacy combat state and seeds a fresh starter mine. Scope: M-001…M-006 only. No combat anywhere."

## Overview *(why this feature exists)*

The game has pivoted (see Constitution v2.0.0 and roadmap §0 Concept Pivot). It is no
longer a tower-climbing combat RPG. From this spec forward it is a **mining
progression**: a broke miner with a rusty pickaxe in a nearly-depleted abandoned mine.
There is **no combat anywhere** — no enemies, no HP, no attack/defence, no fights
(Principle XI).

This spec ships the smallest playable slice of the new game (roadmap Tier 0:
M-001…M-006): one tool, one node, one resource channel, one swing-to-extract action,
one currency, three pickaxe tiers, and the **v4 → v5 save migration** that wipes the
legacy combat state and seeds the starter mine.

What it does **not** do (out of scope, deferred to Tier 1+ specs): multiple ore types,
refining/smelting recipes, deeper shafts, the research tree, automation/auto-swing,
environmental hazards, asteroids, orbital lift, FTL, prestige.

What it does **not** physically remove (deferred to a cleanup spec): the legacy combat
source files (`combat.ts`, `resolver.ts`, `encounters.ts`, `CombatView.tsx`, etc.) may
remain on disk as inert dead code provided they are unreferenced from the active load
path. The job of *this* slice is to wipe state and replace the UI, not to do a
codebase-wide deletion in the same diff (Principle X: smallest working diff wins).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Click a rusty pickaxe to extract ore from a depleting vein (Priority: P1)

A player opens the game, sees an **Abandoned Mine** with one **depleted ore vein** and a
**rusty pickaxe** equipped. They click the big swing button. Each click resolves one
extraction action through the extraction pipeline: the equipped pickaxe rolls a yield in
its authored min–max range from the seeded PRNG, that amount of `ore` is added to the
player's inventory, and the vein's `remaining` count drops by the same amount. Yields are
bounded by what the vein still holds. When the vein hits zero, further swings yield
nothing and the Mine view shows a "vein depleted" indicator with a hint that future
content (more nodes, deeper shafts) will arrive in a later update.

**Why this priority**: This *is* the game in its smallest playable form. Without it,
none of the other stories has anything to react to. It also exercises every architectural
seam the rest of the roadmap depends on: the pure `resolve(action, site, content, rng)`
pipeline (Principle XI), the seeded RNG (Principle IV), and Decimal-everywhere
arithmetic (Principle III). It is independently shippable: an inventory counter and a
visible depleting vein deliver the loop's payoff even with no sell/upgrade behavior
above it.

**Independent Test**: Boot a fresh game (no save). Verify the Mine view shows the
starter vein with its full authored remaining ore, the rusty pickaxe equipped, and an
empty inventory. Click the swing button repeatedly: each click increases the inventory
ore counter by a value in `[yieldMin, yieldMax]` for the rusty pickaxe, and decreases the
vein's remaining ore by the same value. After enough swings the vein hits zero, further
swings yield zero, and the depleted-vein indicator appears. Replaying the same
swing-sequence with the same seed produces byte-identical yields each time.

**Acceptance Scenarios**:

1. **Given** a fresh starter mine with vein remaining = R and a rusty pickaxe equipped,
   **When** the player clicks the swing button once,
   **Then** the player's ore inventory increases by an amount `y ∈ [rustyMin, rustyMax]`,
   the vein remaining decreases by `y`, and the "last swing yield" display shows `y`.
2. **Given** a vein with remaining = r and `r < rustyMax`,
   **When** the player clicks the swing button,
   **Then** the yield is clamped to `min(roll, r)`, the vein remaining becomes 0, and
   the inventory increases by exactly that clamped amount.
3. **Given** a vein with remaining = 0,
   **When** the player clicks the swing button,
   **Then** the yield is 0, no state changes (other than the swing being recorded as a
   no-op event if relevant), and the Mine view shows the "vein depleted — more nodes
   coming in a future update" hint.
4. **Given** a fresh starter mine seeded with seed S,
   **When** the player performs the same sequence of N swings twice (in two separate
   sessions, starting from the same fresh state and seed),
   **Then** the per-swing yields and the final inventory total are byte-identical
   between the two sessions.

---

### User Story 2 - Sell ore for credits, then buy pickaxe upgrades (Priority: P2)

The player has accumulated ore in their inventory (Story 1). They click **Sell All** to
convert the entire ore inventory into credits at the authored sell price (1 credit per
ore unit in MVP). Credits are the single soft currency. They then open the **Tool
panel**, see the **next pickaxe tier** (iron → steel, three tiers total in MVP) with its
upgrade cost, and click **Buy**. The credits are deducted and the equipped pickaxe
becomes the new tier; the next swing rolls in the new tier's authored higher yield
range. Upgrades are irreversible in MVP. If the player cannot afford an upgrade the
button is disabled (or the action is rejected) and no state changes.

**Why this priority**: Story 1 alone is a finite click-counter. Story 2 turns it into
the actual *progression loop* the game is named for — extract → sell → upgrade — and
gives credits their reason to exist. It is independent of Story 3 (which only matters
for returning players with legacy saves) so it can ship and demo on a fresh state.

**Independent Test**: Start from any state with `inventoryOre > 0` and `credits = 0`.
Click Sell All — verify `credits = inventoryOre × sellPrice` and `inventoryOre = 0`.
Then, with credits ≥ the iron-tier upgrade cost, open the Tool panel, click Buy on the
iron-tier upgrade — verify credits decrease by exactly the iron cost, the current
pickaxe becomes iron, and the Tool panel now shows the steel tier as the next upgrade.
With credits < the next upgrade cost, the Buy button is disabled / the purchase action is
rejected and no state changes.

**Acceptance Scenarios**:

1. **Given** `inventoryOre = N > 0` and `credits = C`,
   **When** the player clicks Sell All,
   **Then** `inventoryOre = 0` and `credits = C + N × sellPrice`.
2. **Given** `inventoryOre = 0`,
   **When** the player clicks Sell All,
   **Then** no state changes (no-op) and no negative credits appear.
3. **Given** the player is on the rusty tier and `credits ≥ ironUpgradeCost`,
   **When** they click Buy on the iron tier in the Tool panel,
   **Then** `credits` decreases by exactly `ironUpgradeCost`, the equipped pickaxe
   becomes iron, and subsequent swings roll yields in `[ironMin, ironMax]`.
4. **Given** the player is on tier T with `credits < (T+1).upgradeCost`,
   **When** they attempt to buy tier T+1,
   **Then** the purchase is rejected, `credits` and the equipped pickaxe are unchanged.
5. **Given** the player owns the top tier (steel),
   **When** they open the Tool panel,
   **Then** the panel clearly indicates no further upgrades exist in MVP (an
   "end-of-tier — more pickaxes coming in a future update" affordance), and there is no
   Buy button.

---

### User Story 3 - Returning player's legacy combat save is wiped and reseeded as a fresh starter mine (Priority: P3)

A returning player still has a v4 save in their browser from the legacy combat era
(possibly with `activeRun`, allocated `skills`, accumulated `spiritStones`, a leveled
dao, cleared zones, lifetime stats, etc.). They open the game. The save is detected at
v4, the **v4 → v5 migration** runs, and they land on a fresh starter mine: a full
starter vein, empty ore inventory, zero credits, rusty pickaxe equipped, freshly seeded
PRNG. The legacy combat state is intentionally **discarded** by this migration step
(this is the documented pivot semantics — the game has changed). The load **MUST NOT
crash**; the migration chain (v1 → v2 → v3 → v4 → v5) continues to accept every
previously-shipped save version and walks it forward to v5. A corrupt or
unknown-version save degrades gracefully to a fresh v5 starter state.

**Why this priority**: This is required for any returning player not to get a broken
game on load, and it is the breaking change that justifies the version bump. It is
independent of Stories 1 and 2: those work on a fresh state regardless of whether a
legacy save existed. Lowest priority because a new player never exercises it.

**Independent Test**: Seed `localStorage` with each of: a representative v1 save, v2
save, v3 save, v4 save (with a populated `activeRun` and allocated `skills`), a v5 save
(round-trip), a corrupt JSON blob, and a save with an unknown future version. Load the
game in each scenario. Verify (a) the load never throws past the load boundary, (b)
every legacy version migrates forward to v5, (c) the v4-with-combat-state case lands on
a fresh starter mine identical to a brand-new game (same starter vein remaining, 0
inventory, 0 credits, rusty pickaxe), with no combat artifacts visible in the UI, and
(d) the corrupt/unknown cases fall back to a fresh v5 starter state.

**Acceptance Scenarios**:

1. **Given** a v4 save with non-trivial legacy combat state (allocated skills, accrued
   spirit stones, an `activeRun`, lifetime stats),
   **When** the game loads,
   **Then** the migration runs to v5 without throwing, the loaded state has the v5
   starter mine seeded (vein full, inventory empty, credits zero, rusty pickaxe), and
   none of the legacy fields are present in the live game state.
2. **Given** a v1 / v2 / v3 save,
   **When** the game loads,
   **Then** the migration chain walks the save forward through every intermediate
   version to v5 without throwing, ending in the same fresh starter mine as the v4
   case.
3. **Given** a corrupt JSON blob or a save with a `version` field the engine does not
   recognize,
   **When** the game loads,
   **Then** the loader degrades gracefully to a fresh v5 starter state and no error
   propagates past the load boundary to the UI.
4. **Given** a v5 save written by this slice,
   **When** the game loads,
   **Then** the state is restored byte-identically (deterministic round-trip).

---

### Edge Cases

- **Yield roll exceeds vein remaining**: clamp to remaining; vein hits exactly 0; never
  goes negative.
- **Sell All with empty inventory**: no-op; credits unchanged; no error.
- **Buy upgrade with exactly the cost**: succeeds; credits become exactly 0.
- **Buy upgrade with insufficient credits**: rejected; no partial purchase, no
  fractional state.
- **Top-tier owned**: Tool panel shows the end-of-tier affordance; no Buy button is
  rendered; attempting a "buy next" through any other path (e.g. a stale intent) is
  rejected at the engine boundary.
- **Vein fully depleted**: swings yield 0; the Mine view shows the depleted indicator;
  the swing button remains clickable (it is honest: the engine still records the
  no-op), but the Tool panel surfaces the "future content" hint.
- **Legacy save with malformed sub-fields**: the v4 → v5 migration does not need to
  preserve any sub-field, so malformed legacy data is harmlessly discarded along with
  the rest of the legacy state.
- **Save written by a future schema version (> v5)**: degrades gracefully to a fresh v5
  starter state (consistent with the existing "unknown version → start fresh" rule
  established in spec 001 and reused here).

## Requirements *(mandatory)*

### Functional Requirements

**Engine — extraction pipeline (Principles II, III, IV, XI)**

- **FR-001**: The engine MUST resolve every swing through one pure function
  `resolve(action, site, content, rng) → { outcome, nextState }` built from an **ordered
  list of pure stages** applied to an immutable extraction context (Principle XI). MVP
  ships exactly one stage (`extract`); adding any Tier-1 mechanic (refining, hazards,
  automation, depletion curves) MUST be possible by adding a new stage and content
  entry, never by editing the resolver's shape.
- **FR-002**: All randomness in the extraction pipeline (per-swing yield rolls in MVP;
  rare finds, hazard triggers, etc. in later tiers) MUST be drawn from the **seeded
  PRNG threaded through state**. The engine MUST NOT call `Math.random()` or read
  wall-clock time inside any pure function (Principle IV).
- **FR-003**: Per-swing yield MUST fall within the **inclusive `[yieldMin, yieldMax]`
  range declared by the equipped pickaxe's content entry** (Principle IV "bounded
  random rewards").
- **FR-004**: The yielded amount MUST be **clamped by the vein's remaining ore** —
  yield = `min(roll, remaining)` — so the vein cannot go negative and an over-roll on
  the last swing returns exactly what is left.
- **FR-005**: All gameplay quantities (ore, credits, yield, vein remaining, upgrade
  costs, sell price) MUST be `Decimal` (break_infinity.js). The engine MUST NOT use
  native `number` for any of these (Principle III).
- **FR-006**: Given the same `(state, swing-sequence, rng-seed)`, the resolver MUST
  produce **byte-identical outcomes** across runs (deterministic replay — Principle
  IV).

**Content — declarative data (Principle II)**

- **FR-007**: The starter mine, the depleted ore vein, the pickaxe tiers (id,
  displayName, yieldMin, yieldMax, upgradeCost, prereq), and the ore→credits sell price
  MUST live as **declarative content** in `src/content/`. No per-tier, per-node, or
  per-resource bespoke branches in the engine.
- **FR-008**: MVP content MUST contain exactly: one mine (`abandoned-mine`), one node
  type (`depleted-ore-vein`) with a finite starter remaining of authored size in the
  range needed to deplete in **~50–100 rusty swings**, one resource channel (`ore`),
  three pickaxe tiers (e.g. `rusty` / `iron` / `steel`) with **geometrically increasing
  upgrade costs (~2–3× per tier)**, one sell price (1 credit per ore unit).
- **FR-009**: Extractable yield MUST be expressed as a **keyed channel map** (MVP
  only has the `ore` key). Adding a new resource (gas, crystal, isotopes…) in a later
  tier MUST be possible as an additive key in this map, never as a schema rewrite.

**Player actions**

- **FR-010**: One click on the swing button MUST trigger exactly one extraction action.
  There is **no cooldown** and **no auto-mining** in MVP — one click = one swing.
- **FR-011**: Players MUST be able to **sell their entire ore inventory in one click**
  ("Sell All"). The action MUST credit `inventoryOre × sellPrice` and zero the ore
  inventory in a single atomic state transition. Selling with zero ore MUST be a no-op
  (no error, no state change).
- **FR-012**: Players MUST be able to buy the **next pickaxe tier** when their credits
  are ≥ that tier's `upgradeCost`. The purchase MUST deduct the cost in credits and
  set the equipped pickaxe to the new tier. Insufficient credits MUST reject the
  purchase with no state change. Tier order is fixed by content; downgrades are not
  supported in MVP.
- **FR-013**: When the player owns the top tier, the Tool panel MUST surface a clear
  "no further upgrades in MVP" affordance and MUST NOT offer a Buy action.

**Vein depletion**

- **FR-014**: Each swing MUST decrement the vein's `remaining` ore by exactly the
  yielded amount (after FR-004 clamping).
- **FR-015**: When the vein's `remaining` reaches 0, further swings MUST yield 0 ore
  and the Mine view MUST display a "vein depleted — more nodes coming in a future
  update" indicator. The swing button MAY remain clickable (the engine records a
  no-op); attempting to disable it is a UX choice for the design step, not a
  correctness requirement.

**State and save (Principle V)**

- **FR-016**: The save schema version MUST bump from **v4 to v5**. The v5 state shape
  MUST hold at minimum: `version`, the seeded RNG state, the **mine state** (active
  mine id, per-site remaining ore, equipped pickaxe id, ore inventory as a keyed
  channel map, credits balance), and the autosave `savedAt`. No combat-era fields
  (`player.attributes`, `enemyHp`, `activeRun`, `skills`, `spiritStones`, `position`,
  `clearedZones`, combat `stats`) MUST appear in the live v5 state.
- **FR-017**: The **v4 → v5 migration** MUST wipe all legacy combat state and seed a
  fresh starter mine state (full starter vein, empty inventory, zero credits, rusty
  pickaxe equipped, a deterministic starter RNG seed). The migration MUST carry over
  only `version` and the autosave `savedAt` from the v4 envelope.
- **FR-018**: The migration chain MUST still accept v1, v2, v3, and v4 saves and walk
  them forward to v5 **without crashing**. The "never lose progress" promise of
  Principle V is, for this one migration step, **intentionally re-scoped to "never
  crash"**: the legacy combat progress is discarded by design as part of the documented
  pivot semantics. This re-scoping is recorded as the pivotal decision in the
  Constitution v2.0.0 ADR and the roadmap's Decision Log; downstream migrations (v5 →
  v6 and beyond) revert to the standard "never lose progress" rule.
- **FR-019**: A corrupt JSON blob, an envelope missing required fields, or a save with
  an unknown `version` (including one greater than v5) MUST degrade gracefully to a
  fresh v5 starter state and MUST NOT propagate an error past the load boundary to the
  UI.

**UI (Principles XI, XII)**

- **FR-020**: The active app shell MUST present exactly two surfaces in MVP: the **Mine
  view** (vein remaining count, big swing button, last-swing yield display, total ore
  in inventory, credits balance, Sell All button) and the **Tool panel** (current
  pickaxe name, next-tier upgrade with cost + Buy button, or the top-tier affordance).
  The character panel, combat view, tower map, skills panel, navigation rail entries
  to any of the above, and all other legacy UI MUST NOT be reachable from the active
  app shell.
- **FR-021**: The whiteboard CSS theme (design tokens, fonts, sketch filter) shipped by
  spec 002 MUST be **reused without modification**.
- **FR-022**: No UI surface (button label, tooltip, navigation entry, status line,
  status icon) MUST reference HP, attack, defence, damage, enemies, skills, dao,
  spirit stones, tower floors, zones, or combat outcomes (Constitution XI v2.0.0:
  **no combat anywhere**).
- **FR-023**: Any UI implementation work in this spec MUST be **preceded by an
  invocation of the `/frontend-design` skill** (Principle XII). The design output is
  the binding decision for component layout, typography, and interaction patterns; no
  component or CSS change is written before the gate runs.
- **FR-024**: On-screen number formatting MUST use the existing `format` helper
  (`src/lib/format.ts`). No new formatter, no inline `.toFixed()`, no native
  `number.toLocaleString()` for gameplay values (Principle III).

### Key Entities

- **Mine**: a container of one or more node sites. MVP has exactly one mine
  (`abandoned-mine`). Declarative content.
- **Node / Site**: a specific extractable instance in a mine. MVP has exactly one site
  (`depleted-ore-vein`). Carries a typed node identifier (which content entry defines
  it) and persistent extraction state (`remaining` ore). The depletion model is "linear
  consumption of `remaining` by yielded amount" in MVP; richer depletion curves are
  Tier 1+.
- **Extractable (model)**: the runtime view assembled by the engine from `(site,
  content)` — what the resolver pipeline operates on. Yields are expressed as a
  **keyed channel map** (`{ ore: Decimal }` in MVP) so future resource types are
  additive keys, not schema rewrites (Principle XI).
- **Pickaxe Tier**: a declarative content entry with `{ id, displayName, yieldMin,
  yieldMax, upgradeCost?, prereqTierId? }`. MVP has three: rusty (starter, no cost,
  yield 1–2), iron (cost ~10 credits, yield ~3–5), steel (cost ~30 credits, yield
  ~8–12). Exact tuning is content authored in implementation; the spec mandates the
  geometric ~2–3× cost curve and the 50–100-rusty-swing depletion target.
- **Inventory**: a keyed channel map of resource → Decimal balance held by the player.
  MVP: `{ ore: Decimal }`. Same shape as a node's yield channels (Principle XI seam).
- **Credits**: a single Decimal soft-currency balance.
- **Equipped Pickaxe**: the `id` of the currently-equipped pickaxe-tier content entry.
- **RNG State**: the existing `{ seed, counter }` shape from spec 005 — reused
  verbatim, persisted across saves (Principle IV).
- **MineState** (new top-level addition to `GameState`): aggregates the above —
  `{ activeMineId, sites: { siteId: { remaining: Decimal } }, equippedPickaxeId,
  inventory: { ore: Decimal }, credits: Decimal }`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A first-time player can open the game, see the Mine view, and perform
  their first swing (with a visible ore counter change and a visible vein remaining
  decrease) within **5 seconds** of the page becoming interactive.
- **SC-002**: Across **100 consecutive swings** from a fresh starter state, **every**
  per-swing yield is within the equipped pickaxe's authored `[yieldMin, yieldMax]`
  range (or 0 once the vein is depleted, or the clamped remainder on the final
  non-zero swing). Zero yields outside these bounds.
- **SC-003**: Starting from the same fresh seeded state, performing the **same
  swing-sequence** twice produces **byte-identical** per-swing yields, ore totals,
  inventory, credits, and final vein remaining. The mining loop is deterministic and
  seed-reproducible.
- **SC-004**: An average player depletes the starter vein with the rusty pickaxe in
  **50–100 swings**.
- **SC-005**: A v4 save containing legacy combat state (allocated `skills`, accrued
  `spiritStones`, populated `activeRun`, dao attributes, lifetime stats) loads into
  the new game **without crashing** and presents a **fresh starter mine** (full
  starter vein, 0 ore in inventory, 0 credits, rusty pickaxe equipped) with **no
  combat artifacts visible in the UI**.
- **SC-006**: Selling N ore at the authored sell price credits the player exactly
  `N × sellPrice`, leaves the ore inventory at exactly 0, and is reversible only by
  re-mining (round-trip correctness, no rounding drift even at large N).
- **SC-007**: The upgrade-cost curve is **monotonically increasing** and the ratio
  between consecutive tier costs is in `[2.0, 3.0]` (geometric ~2–3× per tier),
  driven entirely from content data — there is no upgrade-cost arithmetic in engine
  or UI code.
- **SC-008**: From the active app shell, **no** combat element is reachable: no path
  from any view, navigation entry, or keyboard shortcut leads to an HP bar, an attack
  action, an enemy, a tower floor, a character sheet, a skills panel, or a
  spirit-stones counter. Manual exploration of every clickable element finds zero
  such surfaces.
- **SC-009**: Loading the game in each of the following scenarios never throws past
  the load boundary: a v1 save, a v2 save, a v3 save, a v4 save with rich legacy
  state, a v5 save round-trip, a corrupt JSON blob, an envelope with a
  greater-than-v5 `version`. In every legacy or corrupt case the player lands on a
  fresh v5 starter state.
- **SC-010**: Saving and reloading a non-trivial v5 mid-game state (partially-depleted
  vein, mid-inventory ore, some credits, mid-tier pickaxe equipped, seeded RNG with a
  non-zero counter) restores byte-identically: the next swing yields exactly what it
  would have yielded had the page not been reloaded.

## Assumptions

- **Existing engine seams are reused as-is**: the seeded PRNG (`src/engine/rng.ts`,
  from spec 005), the Decimal wrapper (`src/lib/decimal.ts`), the number formatter
  (`src/lib/format.ts`), the save envelope + storage + migration chain
  (`src/engine/save/`), the autosave cadence, and the whiteboard theme tokens from
  spec 002. None of these need new abstractions for this slice.
- **Legacy combat source files may remain on disk** as inert dead code in this slice,
  provided the active app shell never imports or renders them. A future cleanup spec
  will physically remove them; bundling them into this PR would balloon the diff for
  no behavioral benefit (Principle X, smallest working diff). The constitution's "no
  combat code anywhere in the engine" mandate is interpreted operationally as "no
  combat code in the **active codepath** of v5" — the cleanup spec closes the file
  cleanup loop.
- **Cost tuning is authored content**: the exact starter-vein size, the exact
  per-tier yield ranges, the exact upgrade costs, and the exact sell price are
  authored in `src/content/` during implementation under the spec's quantitative
  bounds (50–100 rusty swings to deplete, ~2–3× geometric cost curve, 1 credit per
  ore, rusty yield 1–2). They MAY be re-tuned in later patches without a new spec,
  provided the bounds in FR-008 and the success criteria still hold.
- **No new dependencies**: this spec adds zero npm dependencies. All of mining,
  inventory, sell, and upgrade arithmetic can be expressed with the existing Decimal
  wrapper and stdlib (Principle X, rung 4).
- **One swing per click, no cooldown, no auto-mining** in MVP: the engine ships an
  inert pure tick seam (consistent with prior practice in spec 003) so future
  automation can attach without rewriting the resolver, but no scheduled mining
  happens in this slice.
- **Existing migration chain shape is reused**: the v4 → v5 step is a new entry in
  the existing `migrate` chain (`src/engine/save/migrate.ts`); the chain's "minimal
  structural validation then per-version migration" architecture from spec 001 is
  preserved.

## Dependencies

- **Constitution v2.0.0** is in effect (`.specify/memory/constitution.md`), in
  particular Principle XI redefined as Composable, Data-Driven **Extraction
  (Mining)** with the "no combat anywhere" mandate, and Principle XII the
  `/frontend-design` skill gate.
- **Roadmap** (`.specify/memory/roadmap.md`) §0 Concept Pivot and §3 Mining ledger
  Tier 0 own M-001…M-006; this spec implements them.
- **Spec 002 (whiteboard theme)** provides the CSS design tokens and sketch filter
  reused unchanged here.
- **Spec 001 / 005 deterministic engine plumbing** — seeded RNG, save versioning, and
  migration chain — is reused.
- **Vault** (`kb/click-kb`, via the obsidian-mind extension): the implementation will
  log decisions and per-user-story completion to the vault as required by Principle
  VIII.
