# Infinity Miner — Feature Ledger & Roadmap

> **This is the living "current state" document.** It is the single source of
> truth for *what exists*, *what is being built*, and *what is planned*.
> Update it at the end of every feature (Constitution quality gate). New SDD
> features read this first. Full feature history lives in `specs/` and git —
> this ledger was trimmed on 2027-01-02 (v4.0.0 constitution rewrite); the
> per-round implementation narratives that used to fill it are history.

**Last updated**: 2027-01-02

---

## 1. Current State Snapshot

**What ships on `main`**: the Steam Age MVP (085) plus the GTNH progression
built on it — a quest-book-driven climb from the Stone Age toward Steam Age
power: hand gathering, crafting table, furnace/workbench production, ore-vein
mining with depth layers and discovery, a Tutorial chapter, and the designer
UI shell (six-tab rail, Forest first, code-drawn scenes, Excalifont).

- **Routes**: `src/ui/App.tsx` routes every profile to `SteamMvpScreen`; the
  coal `MineScreen` shell (PixiJS village view) is unrouted/dormant.
- **Save schemas** (`src/engine/save/schema.ts`): coal **v21**
  (`SAVE_KEY`), steam **v30** (`STEAM_SAVE_KEY`), vein **v4**
  (`VEIN_SAVE_KEY`). Forward-only migrations; `loadGame()` never throws.
- **Content**: `src/content/` — `steam.ts` (gather sources, recipes,
  machines, goals), `quest-book.ts` (quest registry + chapters), `veins.ts`
  (vein mixes, layer budgets), `mining.ts` (dormant coal-era content),
  load-time validated.
- **Tests**: 41 test files on disk — CI is the counting authority; tests
  never run locally (owner rule).
- **Research KB (reference data, not the ledger)**: combined GTNH + Twist
  Space Technology + GT: Not Leisure questbook vault at
  `C:/Users/danii/orca/questbook-vault` (~3.8k quests / 50 chapters) —
  ore-processing chains, machine recipes, dependency data. Regeneration
  tools: `C:/Users/danii/orca/questbook-tools/`.
- **In progress**: Item 258 — MC 1.7.10 core rebuild (spec written at
  `specs/258-mc1710-core-engine/`; plan step pending). Story 01 (Item 259)
  delivered on stacked branch `HOT5/258-story01-core-kernel`: pure
  `src/core/` kernel + catalog validator + `core-profile` v1 save + `?core`
  boot shell. Story 02 (Item 260) delivered on stacked branch
  `HOT5/item-260-inventory-stacks`: inventory + stacks (add/remove/split/
  move behind the stage seam) + Inventory screen. Story 03 (Item 261)
  delivered on stacked branch `HOT5/258-story-03-mining`: mining tracer
  bullet (hardness-gated break effort, pickaxe tier gates, seeded-RNG drop
  tables, tool durability + break-at-zero) + Mining screen. Story 04
  (Item 262) delivered on stacked branch `HOT5/258-story-04-crafting`:
  crafting tracer bullet (shaped/shapeless recipe resolution behind the
  stage seam, vanilla|gtnh conflict suppression, minimal vanilla recipe
  slice + tool ladder) + Crafting screen. Story 05 (Item 263) delivered
  on stacked branch `HOT5/258-05-furnace-smelting`: furnace smelting +
  fuel burn (continuous tick-budget fuel behind the `core.furnace` stage
  seam, pause/resume on fuel exhaustion, minimal vanilla smelting slice:
  iron ore → iron ingot, coal 1600 ticks = 8 items) + Furnace screen;
  old layers untouched until cutover.

## 2. Engine Refactor Roadmap (stages 0–6) — SUPERSEDED

> Superseded 2027-01-02 by Item 258 (MC 1.7.10 core rebuild, ADR 0002): the
> from-scratch core on vanilla base + GTNH content replaces the parity-oracle
> refactor; the parity oracle retires and stages 0–6 below are merged
> history. Current rules live in Constitution Principle VI (v5.0.0).

The engine was refactored into a pure core under `src/engine/next/` —
host + registry + modules (stock, steam, production, legacy, vein, bridge) +
codecs + persistence envelope v1. The old engine was the **parity oracle**
until cutover; a **compat layer** carried the store/UI across the flip. The
refactor shipped as a **stacked-PR workflow**: each stage one independently
reviewable PR that kept the game shippable.

| Stage | Scope | Done when |
|-------|-------|-----------|
| 0 | Scaffolding — `src/engine/next/` host + registry skeleton; no behavior change | Skeleton typechecks; game byte-identical |
| 1 | Stock module + codec (inventory/stockpile state) | Parity vs old engine on stock operations |
| 2 | Steam module (gathering, crafting, steam tick) | Parity on the steam loop |
| 3 | Production module (furnace/workbench stations) | Parity on station batches |
| 4 | Legacy + vein modules (carry-over, mining, discovery) | Parity on vein mining + legacy carry |
| 5 | Bridge module + persistence envelope v1 + parity harness | Envelope v1 round-trips; parity suite green end-to-end |
| 6 | Cutover — compat layer, store/UI rewiring, save migration to envelope v1 | Old engine retired to reference; saves load losslessly |

Stage boundaries above are the coordinator's plan of record; a stage's spec
owns its exact contract.

## 3. Shipped Features (recent first)

One line each; specs carry the detail.

- **258/05 — Furnace smelting + fuel burn** — pure furnace module in
  `src/core/furnace.ts` behind the `core.furnace` stage seam
  (`furnace:load-input` / `furnace:load-fuel` actions + `time:advance`
  ticks): the furnace holds one input stack (itemId + count, loads up to
  the item's stackSize) and a continuous fuel budget in ticks
  (`fuelTicks`); each tick with a smeltable input and fuel left burns
  exactly 1 tick and advances per-item smelt progress by 1 tick, and at
  `SMELT_TICKS_PER_ITEM` = 200 (vanilla 1.7.10 furnace rule — questbook
  vault `ores/Fuels.md`: "1 smelted item = 200 burn ticks") the output
  lands via `inventory:add`, the input stack decrements, and progress
  resets; fuel exhaustion pauses smelting with partial progress retained
  (not lost, not doubled) and resumes when fuel is added; fuel burns only
  while smelting is possible (no input / no recipe / fuel empty = pure
  no-op, fuel retained); smelting consumes no rng (deterministic replay).
  Fuel data is authored content (`ContentCatalog.fuels`: itemId →
  vanilla burnTicks) and smelting recipes (`ContentCatalog.smelting`: id
  + input/output itemIds — vanilla furnace semantics are strictly 1 input
  item → 1 output item); catalog validator extended (smelting ids/item
  refs/duplicate-input conflicts per FR-013, fuel item refs/duplicate
  itemIds/burnTicks > 0).
  Authored minimal vanilla slice: iron ore → iron ingot (1:1, spec US2),
  coal 1600 burn ticks = 8 items, planks 300 = 1.5 items (questbook
  vault `ores/Fuels.md` vanilla baseline table); iron-ingot item added to
  the catalog. Furnace state is an optional additive `furnace` field on
  the v1 core-profile save (input/fuelTicks/progress, validated on load;
  v1 saves without it load unchanged — no version bump, consistent with
  the no-migration owner decision). FurnaceScreen in Forest order
  (input/fuel/progress status + progress bar, recipe and fuel rows with
  click-to-load disabled when unavailable, screen-local 50ms tick loop =
  20 ticks/s vanilla cadence while actively smelting) reachable from the
  `?core` nav; steam shell default route untouched. Stacked branch
  `HOT5/258-05-furnace-smelting`, not yet on `main`. Ponytail deferrals
  (owner rule 1: no code comments, so recorded here): burn is a
  continuous tick budget rather than vanilla's per-item fuel-slot charge
  (ceiling: observably equivalent — 200 ticks/item, coal = 8 items,
  fractional mid-item exhaustion included); true mid-item fuel exhaustion
  is unreachable with coal-only fuel because 1600 ≡ 0 (mod 200) — planks
  fuel (300 ticks) is authored to exercise the spec's "partial item
  retained" edge case; smelting recipes carry no source tag yet (ceiling:
  vanilla|gtnh conflict rule for smelting lands with the story-07 GTNH
  import); 1 input → 1 output shape only (ceiling: multiplicity/machine
  recipes extend the data shape in story 06/07); no take-back for a
  loaded input (ceiling: slot retrieval is a story 12 interaction-pass
  item); output lands straight in the inventory with no output slot
  (ceiling: matches the mining/crafting precedent; vanilla output slot is
  a story 12 surface); smelting advances only while the Furnace screen is
  mounted and actively smelting (ceiling: global core tick loop /
  offline smelting is a later story); fuel/input counts use native
  numbers (ceiling: bounded by stackSize ≤ 64 and fuel stacks, same
  ceiling as stories 02/03/04); wood/logs still have no gathering source
  (known gap from story 04 — planks fuel is test-only via
  `inventory:add` until woodcutting lands).
- **258/04 — Crafting table + tool ladder** — pure crafting module in
  `src/core/crafting.ts` behind the `core.crafting` stage seam
  (`craft:grid` action, flat 9-cell 3×3 grid): shaped recipes match by
  pattern bounding box at any offset in the grid (itemId per cell; placed
  stack counts ignored for shaped), shapeless recipes match an exact input
  multiset; a match consumes the authored inputs via `inventory:remove`
  and lands the output via `inventory:add` (crafted tiered tools carry the
  story-03 tier durability — wooden pickaxe 59, stone pickaxe 131), a
  non-match or insufficient inventory is a pure no-op and crafting
  consumes no rng. Recipe data is authored content (`ContentCatalog.
  recipes`, optional field — no save-shape change, v1 saves unaffected)
  with a `source: vanilla | gtnh` tag; `resolveRecipeConflicts` suppresses
  a vanilla entry whenever a gtnh entry produces the same output
  (gtnh wins on same item + same inputs per the spec "Recipe ambiguity"
  edge case, and on conflicting inputs per the story brief — implemented
  as same-output ⇒ vanilla suppressed; mechanism tested with a fixture,
  real GTNH import is story 07; resolution runs at recipe-resolution time
  over immutable content, equivalent to the spec's data-load-time
  suppression); catalog validator extended (recipe ids,
  source/kind tags, ≤3×3 patterns, item references, counts, duplicates).
  Authored minimal vanilla slice: 1 log → 4 planks (shapeless, 1.7.10
  count), 2 planks vertical → 4 sticks, planks×3 + sticks×2 → wooden
  pickaxe, cobblestone×3 + sticks×2 → stone pickaxe. CraftingScreen in
  Forest order (3×3 recipe-grid previews, ingredient/output labels,
  click-to-craft disabled when inputs are missing) reachable from the
  `?core` nav; steam shell default route untouched. Stacked branch
  `HOT5/258-story-04-crafting`, not yet on `main`. Ponytail deferrals
  (owner rule 1: no code comments, so recorded here): shaped matching
  allows any offset in the 3×3 grid (vanilla 1.7.10 allows vertical shifts
  only, plus optional mirroring) — ceiling: full offset/mirror fidelity is
  a story-06 revisit; shaped cells match on itemId only and consumption is
  the authored pattern count, not placed stack contents (ceiling:
  per-cell exact-count enforcement deferred); click-to-craft from the
  recipe list with no free-form grid-placement UI (ceiling: story 12
  visual/interaction pass owns the crafting-table surface); conflict
  suppression keys on the output item alone — any gtnh recipe for an
  output suppresses every vanilla recipe for it (ceiling: per-output
  gtnh multiplicity / partial vanilla retention revisited with the
  story-07 import); recipe slice is
  4 recipes (ceiling: story 06/07 replace it with the full curated vanilla
  tables per FR-012); no log source in the world yet — the ladder starts
  from `inventory:add` logs (ceiling: woodcutting/gathering source is a
  later story); recipe counts use native numbers (ceiling: bounded by
  authored recipe data and stackSize ≤ 64, same ceiling as stories 02/03).
- **258/03 — Mining tracer bullet: hardness, tier gates, drops,
  durability** — pure mining module in `src/core/mining.ts` behind the
  `core.mining` stage seam (`mine:block` action): break effort accumulates
  +1/click and breaks at `progress >= hardness` (per-block cost =
  ceil(hardness); progress resets to 0 on break, no carry-over); pickaxe
  tier gates drop nothing below the block's `requiredTier` (gated hit is a
  pure no-op — no drop, no durability, no progress, no rng); drops roll the
  authored vanilla min–max tables from the seeded rng and land via
  `inventory:add`; every break costs 1 durability on the equipped tool and
  removes it at zero (vanilla order: drop granted first, then tool breaks).
  Authored minimal slice in `vanillaBase.ts`: tier table (wooden 59 / stone
  131 / iron 250 — MC 1.7.10 durabilities), blocks dirt/stone/coal-ore/
  iron-ore/lapis-ore with 1.7.10 hardness + tier requirements + drop tables
  (lapis 4–8 exercises the rng range); catalog validator extended (tier
  table, `requiredTier`, item↔tier durability cross-check). MiningScreen in
  Forest order (click-to-mine node panels, tier-gate feedback, equipped-tool
  durability) reachable from the `?core` nav; save round-trips node progress
  (optional `nodes` profile field, no version bump — v1 saves without it load
  with defaults). Stacked branch `HOT5/258-story-03-mining`, not yet on
  `main`. Ponytail deferrals (owner rule 1: no code comments, so recorded
  here): equipped tool = highest-tier pickaxe in inventory, tie → lowest
  slot (ceiling: no equip UI; story 04+ may add explicit equip selection);
  durability decrements per block broken (the brief's "every block broken
  costs 1 durability"), not per click — a multi-click block (hardness > 1,
  e.g. stone = 2 clicks) costs 1 durability per break, while vanilla MC wears
  the tool per hit; tier-gated hits never break the block and cost no
  durability either way (ceiling: per-hit wear is a story-06 vanilla-fidelity
  revisit);
  no mining-speed gate by tier yet (ceiling: `tier` field gates drops only;
  speed-by-tier deferred); hardness/tier/drop tables are a minimal slice
  (ceiling: story 06 replaces them with the full curated vanilla tables);
  drop/count arithmetic uses native numbers (ceiling: bounded by authored
  drop ranges and stackSize ≤ 64, FR-015 "unbounded" does not apply — same
  ceiling as story 02); node progress lives in an optional profile `nodes`
  field with no save-version bump (ceiling: within-rebuild continuity, no
  migration per the Item 258 no-migration decision — bump if the shape must
  become mandatory).
- **258/02 — Inventory + stacks + Inventory screen** — pure inventory
  ops in `src/core/inventory.ts` (add/remove/split/move behind the
  `core.inventory` stage seam; merge is move-onto-identical), dense
  36-slot inventory (slot = array index; overflow past 36 stacks is
  discarded), stack sizes from authored catalog data (64 default, 16
  ender pearl, 1 wooden pickaxe with durability 59 — durability-bearing
  items never merge), Inventory screen in Forest order reachable from
  the `?core` shell nav (click-to-move/merge + split-half); stacked
  branch `HOT5/item-260-inventory-stacks`, not yet on `main`. Ponytail
  deferrals (owner rule 1: no code comments, so recorded here): dense
  slot list instead of fixed 36 null-holes (ceiling: positional slots
  shift on removal; story 12 visual pass may want fixed slots); no
  remove/drop UI control (ceiling: inventory:add/remove actions exist,
  UI wiring lands with the mining story); split UI is half-only
  (ceiling: MC split-take-all/one-key modifiers deferred to story 12);
  overflow past the 36-stack cap drops deterministically — the plan's
  authored-rule decision for the spec edge case "inventory full during
  drops/loot" (story 03 mining owns any drop-to-ground surfacing);
  durability decrement-on-use and remove-at-zero (US3 scenario 3)
  deferred to story 03, which owns the tool use path; tool tier /
  harvest-tier fields deferred to story 03 (mining speed gate data);
  stack-count arithmetic uses native numbers, not Decimal (ceiling:
  counts are bounded by catalog-validated stackSize ≤ 64, so FR-015
  "unbounded quantities" does not apply; upgrade if counts ever become
  unbounded).
- **258/01 — Core kernel skeleton + fresh save + boot shell** — pure
  `src/core/` kernel (stage seam, seeded RNG threaded through state),
  load-time catalog validator, `core-profile` v1 save (no migration;
  corrupt/unknown/old-format → fresh + console warning, checksummed
  writes), `?core` boot shell with Settings screen in Forest order;
  stacked branch `HOT5/258-story01-core-kernel`, not yet on `main`.
  Ponytail deferrals (owner rule 1: no code comments, so recorded here):
  new core re-authors mulberry32 instead of importing `src/engine/rng.ts`
  (ceiling: duplication until cutover, story 14); seed catalog lives in
  `src/core/vanillaBase.ts` (ceiling: skeleton seed, FR-012 full vanilla
  tables land via the content pipeline in later stories); persistence is
  visibilitychange/pagehide saves only (ceiling: no autosave interval,
  story 13 owns cadence); FNV-1a payload checksum (ceiling: non-cryptographic,
  fine for torn-write detection).
- **238 — Gathering Hand tab** — a Hand tab with animal drop sources; selected
  Hand portrait pinned beside Friendly animals.
- **229 — Cobblestone + GTNH furnace recipe** — cobblestone item and its
  furnace recipe.
- **228 — Inventory search** — live name-filter on the Inventory tab's slot
  grid.
- **196 — Furnace Workbench B** — paged furnace cards, inventory-backed fuel
  drawer, per-item smelting (steam v28).
- **202 — Admin grant catalog** — quest-book-styled dev admin panel granting
  the full content catalog.
- **188 — Flint crafting** — flint via workbench recipe (3 gravel → 1 flint);
  all workbench crafts instant; tutorial re-ordered around it.
- **185 — Recipe book** — crafting-table selection, combined filters, live
  material shortages.
- **184 — Compact inventory** — approved A grid: positive stock + mined
  minerals with live counts.
- **180 — Gathering** — gathering expansion.
- **179 — Production** — station rail, reusable Mortar, parallel furnace
  batches (steam v24).
- **176 — Tutorial chapter** — 7-quest Tutorial chapter gating the Stone Age.
- **169 — Quest progress clamp** — one quest schema, clamped progress display.
- **168/158 — Mine depth marks** — four-mark depth scale per vein row.
- **165 — Excalifont** — the bundled hand-drawn font for all game text.
- **156 — Vein block budgets ×5** — scaled per-layer budgets.
- **155 — Forest row cleanup** — player-facing row string cleanup.
- **154 — Export/import round-trip fix** — exports carry the base64 save code.
- **153 — Screen cleanup bundle** — stockpile bar and offline panel removed;
  uniform scene frames.
- **150 — Reset progress** — one-click reset of all save keys.
- **144 — Quest book** — the quest-book ledger UI.
- **115–119 — GTNH vein mining + designer UI** — vein runtime slice, vein
  field art, vein loop tuning, the designer's Steam shell, mine
  discoverability (prospect wording, identification progress).
- **113/114 — Forest scene** — Pixelorama forest scene + Timberfall felling
  rework; outpost removed.
- **085 — Steam Age MVP** — catalog, gathering/crafting, steam tick,
  persistence (steam save v22 origin), UI shell, e2e.
- **083/084 — Village settlement + multi-ore mining** — dormant coal-era
  branch content.

**Long-term arc (beyond Steam Age, not specced yet)**: industry era with
deeper shafts, ascension/prestige, then later eras toward the ship to
another star. One era at a time — specced only when the previous ships.

## 4. Architecture Invariants (do not break when adding features)

1. Content is data; the engine is generic (Constitution II). Content lives in
   `src/content/` and is load-time validated.
2. All gameplay numbers are `Decimal` (Constitution III) via
   `src/lib/decimal.ts` — never native `number`.
3. The engine is pure and deterministic (Constitution IV): seeded RNG only,
   no `Math.random()`, no `Date.now()` under `src/engine/`. The refactor core
   (`src/engine/next/`) inherits the same rules plus the parity-oracle and
   stacked-PR rules (Constitution VI).
4. Saves are versioned + migratable; never lose progress (Constitution V).
5. UI never computes gameplay; it renders state + dispatches intents.
6. Extraction stays one composable pipeline: new mining mechanics are data +
   small pure stages, never a special-cased core swing.
7. **Combat is panel-based** (Constitution VII v5.0.0, ADR 0002) — MC 1.7.10
   damage/armor formulas, equipment tiers, mob loot, click/auto attack; no
   real-time movement, no world. The smoke test's combat-regex gate guards
   the gathering/mining surfaces (forest, mine, hand, workshop); combat
   screens are exempt.
8. **No code comments** (Owner Rule 1) — in any file, in any language.

## 5. How to Add a New Feature (SDD loop)

1. Read this ledger + the constitution.
2. `/speckit.specify` → `specs/<NNN-feature>/spec.md` (prioritized stories).
3. `/speckit.plan` → `plan.md` with a Constitution Check (Principles I–IX +
   Owner Operating Rules).
4. `/speckit.tasks` → `tasks.md` grouped by user story.
5. `/speckit.implement` → build the smallest valuable slice first.
6. **Update this ledger** (status + snapshot + save version if changed).

## 6. Decision Log (structural decisions only)

| Date | Decision | Why |
|------|----------|-----|
| 2026-06-14 | Stack: TS + React + Vite; break_infinity.js; local-first versioned saves | Fast web iteration; numbers beyond 1e308; offline-capable |
| 2026-06-21 | ⛏️ Concept pivot: combat RPG → mining progression; no combat ever | Owner direction; hazards are environmental, resolved by engineering |
| 2026-12-17 | claude-mem retired; durable knowledge lives in this ledger + specs | Owner decision |
| 2026-12-17 | Owner operating rules codified: no code comments; tests CI-only; npm (not pnpm); full SDD unless the owner says otherwise; dev server detached via WMI only | Owner standing rules |
| 2026-12-17 | Pre-pivot combat/tower ledger history removed | History lives in git, not the living document |
| 2026-12-27 | Vein save v2→v3 refill migration (owner: ship the one-time refill) | Pre-×5 saves loaded as effectively depleted |
| 2026-12-28 | UI verification is element-by-element vs the mockup before reporting done; Forest screen order title → scene → content | Owner fidelity rules (now Constitution IX) |
| 2027-01-02 | Constitution v4.0.0 rewrite; engine refactor to `src/engine/next/` adopted (Principle VI, stages 0–6); ledger trimmed | Match current reality; pure core with parity oracle and stacked PRs |
| 2027-01-02 | MC 1.7.10 core rebuild adopted (Item 258, ADR 0002, constitution v5.0.0): vanilla base mechanics + GTNH content layer, panel-based combat, parity oracle retired, fresh saves/no migration, staged PRs alongside the old stack with cutover at the end | Owner grilling session 2027-01-02; spec `specs/258-mc1710-core-engine/spec.md` |
| 2027-01-02 | Story 01: new core lives in `src/core/` (kernel + stage seam, catalog validator, `core-profile` v1 save, `?core` shell route); old layers stay untouched until cutover; wall clock enters only at the UI seam, never under `src/core/` | Item 259 brief; FR-014/FR-016/FR-018 |
| 2027-01-02 | Story 02: inventory ops are pure functions behind the `core.inventory` stage seam (`src/core/inventory.ts`); merge semantics = move-onto-identical-stack; dense 36-slot inventory (slot = index, overflow discarded); durability-bearing items never stack; stack sizes come from authored catalog data only | Item 260 brief; US3 acceptance scenarios 1–4 |