# Feature Specification: Tier 0 (Stone Age) Quest Chain

**Feature Branch**: `HOT5/add-stone-age-quests`

**Created**: 2026-12-28

**Revision**: 1 — owner answers applied (2026-12-28): Stone Age becomes the quest book's starting chapter (pre-Stone-Age chapters cleared), vending system removed from the game, cotton/leather/fiber spec'd as mock items, item counts at half GTNH scale, simplified pickaxes gate the steam mine sources, spec renamed 033 → 034.

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner directive (Orca dispatch): add the GTNH-style Tier 0 "Stone Age" quest chain to the in-game quest book — **24 main quests** (the GTNH chapter's 28 main quests minus the four Tinkers' Construct quests "Tinker-Time", "Your First Tool", "Cow Tipper", "Making Better Tools"); **simplified pickaxe recipes** (no multi-step tool-head pipeline); **Tier 0 machine scope** limited to Crafting Table, vanilla Furnace, Primitive Blast Furnace, hand-cranked Mortar, hammer grinding in the crafting grid, Coke Oven (dreamcraft chain) and Lathe/Saw — no powered machines; chain order follows the GTNH depth graph (sand/clay roots → coke oven → macerator equivalent → barrel/paper → ore processing → copper/tin/iron/zinc/redstone → bronze → tools → "You Shall Proceed"), adapted to the game's existing progression. The five owner answers below (Owner Decisions section) amend the original dispatch.

**Source data**: `C:/Users/danii/orca/questbook-vault/quests.json` (chapter `gtnh:AAAAAAAAAAAAAAAAAAAAAQ==`, 28 main quests), compiled research tables `C:/Users/danii/orca/quest-research/tier0-all-recipes-by-machine.html`, `tier0-recipes-input-output.html`, `tier0-recipe-graph.html`.

## Owner Decisions (2026-12-28 — binding)

1. **Chapter placement**: Stone Age must be the **starting point** of the quest book. All existing quests that come before it are removed/replaced — the book starts with Stone Age. Applied as: the **Handwork and Metallurgy chapters (8 quests) are cleared**; their functions are replaced by Stone Age quests, recipes and gates (mapping table below); the **Steam Power chapter (4 quests) is kept after Stone Age** — it is the post-Tier-0 era arc (GTNH: Tier 0 → Steam Age), not pre-Stone-Age content. The book becomes **2 chapters / 28 quests**: Stone Age (24) → Steam Power (4).
2. **Vending / cotton / leather / fiber**: the vending system is **removed from the game** — no vending, market, coin or auto-sell system exists in `src/`, `designs/` or the ledger (verified by grep: zero hits), so "removal" is specified as an explicit exclusion: nothing is added, the GTNH vending-machine concept behind "Coins! Coins! Coins!" is struck, and that quest ships as a milestone. The missing materials **cotton, leather and fiber (string)** are added to the game as **mock/placeholder items** now; the owner adds the real farming/mob/fiber systems later and replaces the mocks.
3. **Item counts**: **half of GTNH scale** — GTNH's bulk 128–256 becomes 64–128; small GTNH counts halve likewise (rounded, minimum 1). Every target in the quest table below is the halved GTNH count (the original GTNH count is shown in parentheses for traceability).
4. **Simplified pickaxes**: **yes — they gate the steam mine sources**, keeping progression consistent with the current stone-pick gate. Applied as: the Flint pickaxe quest opens the copper/tin/coal mines (replacing the `q-pick` gate); the Copper pickaxe quest opens the iron mine (vein-ladder rung "02-Iron"). Design details in the Simplified Pickaxes section.
5. **Spec number**: renamed to **034** (`specs/034-stone-age-quests`), `.specify/feature.json` updated. Note: `034-pickaxe-card-mats-dedup` exists on `main` — the owner chose 034 anyway (duplicate-number precedent: two `031` specs).

## Background — what exists today (frozen inventory)

### Quest book system (specs 144 / 159 / 169, shipped)

- `src/content/quest-book.ts` is the declarative registry: `QUESTS: readonly QuestDef[]` with `QuestDef { id, title, description, reward, glyph, chapter, prerequisite: Requirement, objectives: readonly QuestObjective[] }`, `QuestObjective { label, event: GoalEvent }`. `QUEST_CHAPTERS` is **derived** from `QUESTS` in first-appearance order; `questTitle(id)`; `validateQuestRegistry(QUESTS)` checks duplicate ids, empty title/description, unknown glyph, empty objective label, and per-event label counts (proof = 2 + output rows). Glyphs are a fixed set of 8 canvas masks: `book`, `wood`, `ore`, `bench`, `pick`, `furnace`, `ingot`, `boiler` — `validateQuestRegistry` rejects any glyph outside this set.
- Current registry: **12 quests / 3 chapters** — Handwork (4: `q-wood`, `q-stone`, `q-bench`, `q-pick`), Metallurgy (4: `q-ore`, `q-charcoal`, `q-ingots`, `q-bronze`), Steam Power (4: `q-boiler`, `q-processor`, `q-first-steam`, `q-steam-proven`). **The Handwork and Metallurgy chapters are cleared by this feature** (Owner Decision 1); Steam Power is kept.
- `steamContent.goals` is derived from `QUESTS` (`src/content/steam.ts`); the pure engine (`src/engine/steam.ts`) evaluates `GoalEvent`s — kinds `gather` (sourceId + target), `install` (stationId + target), `recipe` (recipeId + target), `proof` — into `state.facts[goalId]` and `state.counters["<goalId>#<index>"]`. `settleFacts`/`settleGoals` fold goals **in registry order** during every action, so a goal whose prerequisite fact is set by an earlier goal in the same pass completes in that pass. **A goal with zero events auto-completes** the first time it is settled after its prerequisite unlocks (empty `every()` is true; the registry and content validators both pass with zero objectives). A `recipe` event counts **completed batches**, not units — targets in the table below are unit counts, with batch counts derived from recipe outputs.
- `Requirement` kinds: `fact`, `installed`, `legacy-access`, `all`, `any`. `RecipeDef` supports `installsStationId`, `emitsFactIds` (validated against **goal ids only**), `oneTime`. Validation rules that shape the design: hand-station recipes must have `durationTicks: 0`; any recipe without `installsStationId`/`emitsFactIds` must have `durationTicks >= 1`; every machine's `allowedRecipeIds` must list exactly the recipes authored at that station.
- UI: `src/ui/components/QuestBook.tsx` overlay (chapter nav with per-chapter completion counts + "All chapters", quest ledger rows with glyph/name/status stamp, detail pane with hero, description, "Requires …" line, Objectives list via `ProgressBar`, Rewards paragraph, Back link). `selectQuestBook` returns entries for **all** quests in registry order with status `completed` / `available` / `locked` and unmet `requiredTitles`. Progress rendering is clamped by `ProgressMeter.tsx` (169 contract).
- Gather rows, station install rows and craft/batch rows render from `steamContent.sources` / `.machines` / `.recipes` through existing selectors — new content entries appear on existing surfaces without new UI plumbing. Known pre-existing split (ledger 144): Forest-tab vein rows dispatch to the coal-era vein runtime; quest `gather` events advance only on steam-side dispatches. This feature stays entirely on the steam side.

### Steam content today (`src/content/steam.ts`)

- Resources: `wood, stone, copper, tin, iron, coal, water, clay, gravel, dirt, charcoal, copper-ingot, tin-ingot, bronze-ingot, gold, science`. **No** `iron-ingot`, sand, flint, coke, paper, pulp, brick, pickaxe, tool, or fiber items on the steam side.
- Sources: `forest-wood`, `forest-clay`, `forest-gravel`, `forest-dirt`, `mine-stone` (ungated), `mine-copper`/`mine-tin`/`mine-coal` (gate `q-pick` or legacy), `mine-iron` (gate `q-bronze` or legacy), `mine-gold` (legacy), `spring-water` (`q-bronze`).
- Stations: `workbench` (Crafting Table), `furnace` (vanilla), `steam-boiler`, `steam-processor`. Recipes: `build-workbench`, `craft-stone-pick` (wood 2 + stone 2, emits `q-pick` — **deleted by this feature**), `build-furnace` (gate `q-pick`), `make-charcoal` (wood 1 → charcoal 2), `smelt-copper`, `smelt-tin`, `alloy-bronze` (3 Cu + 1 Sn → 4 bronze), `build-boiler`/`build-processor` (gate `q-bronze`), `steam-smelt-copper`.
- `validateSteamContent` enforces: unknown-id references, station/recipe consistency, positive Decimal amounts, **no circular gates**, and reachability of every goal/machine/recipe from an empty profile.

### Cleared-chapter function mapping (Owner Decision 1)

Every function of the 8 cleared quests is replaced; nothing is left dangling:

| Cleared (Handwork/Metallurgy) | Replacement |
|---|---|
| `q-wood` (gather wood ×2) | dropped — `forest-wood` stays ungated; wood is needed by Stone Age tools/pickaxes/pulp anyway |
| `q-stone` (gather stone ×2) | `q-t0-basic-processing` (stone ×12) |
| `q-bench` (install workbench) | dropped as a tracked quest — `build-workbench` recipe stays ungated (wood 2); Stone Age crafting rides it |
| `q-pick` (craft stone pick, gates copper/tin/coal mines + furnace build) | `q-t0-copper-sky` (craft Flint pickaxe) gates `mine-copper`/`mine-tin`/`mine-coal`; `build-furnace` gate moves to `q-t0-coke-oven` (timing: the charcoal quest needs the furnace before the pickaxe quest — see Progression notes); `craft-stone-pick` recipe deleted |
| `q-ore` (gather copper + tin ×1) | `q-t0-copper` / `q-t0-tin` (smelt targets ×24 / ×8) |
| `q-charcoal` (charcoal batch) | `q-t0-coke-fuel` (charcoal ×2 via the existing `make-charcoal`) |
| `q-ingots` (smelt copper + tin) | `q-t0-copper` / `q-t0-tin` |
| `q-bronze` (alloy bronze; gates `mine-iron`, `spring-water`, boiler/processor builds) | `q-t0-bronze` (bronze ×16) carries the `spring-water` and boiler/processor gates; the `mine-iron` gate moves to the Copper pickaxe quest (Owner Decision 4) |

### Save compatibility (verified in `src/engine/save/migrate.ts`) — **changes with this feature**

`deserializeSteamState` starts from `createInitialSteamState(0, content)` and overlays saved facts/counters/inventory; it **throws on any goal id present in the save but missing from content** (`unknown goal`). Adding content is therefore additive-safe, but **deleting the 8 cleared quests makes old v22 saves fail the throw path** → fresh start with a console warning, losing inventory and machine state. That violates the owner's progress-sacred rule, so this feature ships a **steam save version bump v22 → v23 with a forward migration**: strip facts/counters of the removed goal ids, preserve inventory, resources, machines, Steam Power facts and everything else; new Stone Age facts default to false. (Invariant 5: breaking state change bumps the version and ships a forward migration; the migration is lossless for everything except the deliberately cleared quest tracking.)

### Vein side (coal-era runtime, `src/content/veins.ts`) — untouched

Pickaxe ladder frozen: tier 1 **Flint pickaxe** (`gtnhLevelName` "01-Copper", flint 5 + wood 2), tier 2 **Copper pickaxe** ("02-Iron", copperIngot 5 + wood 2), tier 3 **Iron pickaxe** ("03-Tin", ironIngot 8 + wood 2). Materials include `redstone` (lv 4), `cinnabar` (lv 1), `ruby` (lv 2). The steam-side simplified pickaxes mirror the first two rungs' names; the vein runtime is not modified.

### Mockup (frozen reference)

`designs/quest-book.html` + `designs/quest-book.pxo` are the designer's quest book mock — three-panel layout (chapter nav | quest ledger | detail article), per-chapter completion counts, status stamps, hero/detail/objectives/rewards structure. The mock shows the old 12-quest book; its **content is superseded** by this feature (book now starts with Stone Age), its **visual language is preserved**. `designs/` stays read-only for implementation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The quest book opens on Stone Age (Priority: P1)

The player opens the quest book and the first chapter is "Stone Age" with all 24 Tier 0 quests in GTNH depth order, each with glyph, title and status stamp (Completed / Available / Locked), plus a "Requires …" line on locked quests. "Steam Power" follows as the second chapter (4 quests, prerequisites re-pointed at Stone Age facts). The cleared Handwork/Metallurgy chapters and their 8 quests are gone. Chapter counts read `x/24` and `x/4`.

**Why this priority**: This is the owner's ask — the book must start with Stone Age before any gameplay value exists.

**Independent Test**: Fresh profile → open quest book → Stone Age is the first chapter with 24 rows in table order, counts `0/24`, root quests (sand, clay) Available and the other 22 Locked with correct required titles; Steam Power second with `0/4`; no Handwork/Metallurgy entries anywhere.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **when** the quest book opens, **then** the chapter nav shows "All chapters", **Stone Age** (first) and **Steam Power** (second) with counts `0/24` and `0/4`; no cleared chapter appears.
2. **Given** a fresh profile, **when** the player selects "Sand: The Gathering", **then** the detail pane shows title, short description, an Objectives row "Gather sand ×64" with progress `0 / 64`, and the reward text; no "Requires" line.
3. **Given** a fresh profile, **when** the player selects "Making Bronze", **then** the quest is Locked and the pane lists its unmet prerequisites ("Copper" and "Tin") by title.
4. **Given** any profile, **when** the book is open, **then** the 4 Steam Power quests keep byte-identical titles, descriptions, rewards, glyphs and objectives; only their "Requires" lines change (bronze fact now "Making Bronze").

---

### User Story 2 - Walking the Tier 0 chain end to end (Priority: P2)

The player progresses the chain with existing and newly added mechanics: gather sand/clay → build the Coke Oven and bank charcoal → craft the Flint pickaxe (mines open) → Mortar → clay bucket → Lathe pulp/paper → bulk stone → copper/tin/iron smelts + Copper pickaxe (iron mine opens) → mock-fiber cotton/gloves → bronze → five iron tools + crowbar → redstone gathering and hammer grinding → Primitive Blast Furnace capstone. Milestone quests auto-complete on unlock.

**Why this priority**: The chain is the feature's gameplay payload — a quest book full of unwinnable quests fails the owner's intent.

**Independent Test**: Scripted fresh-profile run completing all 24 quests in dependency order; every quest reaches Completed, no dead-ends, gates open exactly when their pickaxe/quest facts settle.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **when** the player gathers 64 sand and 64 clay, **then** both root quests complete.
2. **Given** sand and clay banked, **when** the player crafts 54 coke-oven bricks (9 crafts) and builds the oven, **then** "Getting (Char)coal" completes on install and the oven runs coal → coke batches.
3. **Given** the furnace built (gate: Coke Oven quest), **when** the player runs one charcoal batch, **then** "Finally, Some Powerful Fuel" completes at 2/2 charcoal.
4. **Given** flint gathered, **when** the player crafts the Flint pickaxe, **then** "Copper Sky, Iron Curtain" completes and the copper/tin/coal mine rows unlock.
5. **Given** the mines open, **when** the player smelts 24 copper ingots and crafts the Copper pickaxe, **then** "Copper" completes and the iron mine row unlocks.
6. **Given** iron banked, **when** the player crafts hammer, wrench, file, screwdriver and saw, **then** "Important Tools" completes with five objective rows; grinding redstone is blocked before this quest completes.
7. **Given** the tools quest done, **when** the player grinds 16 redstone-ore batches, **then** "Redstone, Early Game Processing" completes at 32 dust.
8. **Given** bronze, tools and the hammer milestone done, **when** the player fires bricks and installs the Primitive Blast Furnace, **then** "You Shall Proceed" completes and the chapter reads 24/24.
9. **Given** any milestone quest (Options For Finding Zinc; When All You Have is a Hammer...; Coins! Coins! Coins!), **when** its prerequisite settles, **then** the quest auto-completes on the next settle pass and its detail pane shows no Objectives section.
10. **Given** the mock fiber source, **when** the player scavenges for cotton/string/leather quests, **then** objectives advance on the steam-side gather row and the mock items land in the inventory ledger.

---

### User Story 3 - Simplified Tier 0 pickaxes gate the mines (Priority: P3)

The player crafts the Flint pickaxe (flint head row + sticks, single step) to open the copper/tin/coal mines, then the Copper pickaxe (copper-ingot + sticks) to open the iron mine — no tool-head pipeline, no Tinkers' tool station anywhere.

**Why this priority**: Owner directive #4 — pickaxe gating keeps progression consistent with the cleared stone-pick gate.

**Independent Test**: Fresh profile → the mine rows are locked → gather flint → craft the Flint pickaxe → complete its quest → copper/tin/coal rows unlock; smelt copper → craft the Copper pickaxe → complete "Copper" → iron row unlocks.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **when** the quest book or mine rows render, **then** `mine-copper`, `mine-tin`, `mine-coal` and `mine-iron` are locked (pickaxe gates unmet).
2. **Given** flint 3 + wood 2, **when** the player crafts at the workbench, **then** the Flint pickaxe recipe completes in one step (no head/pattern items) and its quest gate opens the three mines.
3. **Given** copper ingots, **when** the player crafts the Copper pickaxe and completes "Copper", **then** `mine-iron` unlocks.
4. **Given** any Tier 0 content, **when** the registry and content are scanned, **then** no Tinkers' Construct item, station, recipe or string exists anywhere, and no vending/market/coin/auto-sell system exists anywhere.

---

### User Story 4 - Old saves migrate losslessly (Priority: P3)

A player with an existing steam save (v22 — possibly deep in Steam Power) loads the game after this feature: the save migrates v22 → v23 without warnings, inventory/resources/machines/Steam Power facts survive intact, the 8 cleared quest facts are stripped, and the 24 Stone Age quests start uncompleted.

**Why this priority**: Player progress is sacred (Constitution IX); clearing quests is a breaking state change that must not wipe the rest of the save.

**Independent Test**: Seed a v22 save with known facts (including `q-pick`/`q-bronze`), inventory and an installed furnace → load → assert v23 persisted, cleared facts gone, inventory/machines/Steam facts unchanged, Stone Age quests present and Locked/Available per prerequisites.

**Acceptance Scenarios**:

1. **Given** a v22 save from before the feature, **when** the game loads, **then** no console warning, inventory/machines byte-equal (except deliberately stripped cleared-quest facts/counters), and the 24 Stone Age facts default to false.
2. **Given** that migrated save, **when** the player completes a Stone Age quest and reloads, **then** the fact persists in the v23 schema.
3. **Given** a save with an in-progress furnace batch, **when** the game loads, **then** the batch resumes unchanged.
4. **Given** a corrupt or unsupported-version save, **when** the game loads, **then** behavior is unchanged: never throws to the UI, fresh start with a console warning.

---

### Edge Cases

- **Milestone settle timing**: a milestone unlocks mid-pass — because `settleFacts` folds goals in registry order and prerequisites always precede dependents, it completes in the same or the next action's pass; it must never stay "Available" forever with no further actions.
- **Coal circularity (designed out)**: the Coke Oven's coal → coke recipe needs mined coal, but the coal mine opens at the Flint pickaxe quest (after the oven build). The fuel quest (#4) uses the **existing furnace charcoal batch**, not oven coke, so no cycle exists; oven coke banks for the Primitive Blast Furnace capstone.
- **Furnace gate timing (designed out)**: `build-furnace` moves from the deleted `q-pick` gate to `q-t0-coke-oven` so the charcoal quest (#4, needs the furnace) is never blocked by the pickaxe quest (#5).
- **Out-of-depth completion**: "Getting Iron" (#12) is Available at "Upgrade 2.0" (#10) but executable only after "Copper" (#15) opens the iron mine — Available-but-blocked objectives are the existing pattern (q-ore precedent); the book never hard-locks a quest on facts outside its prerequisite chain.
- **24-row chapter scrolling**: the Stone Age ledger must scroll inside the existing panel at all reference widths without pushing the detail pane out; no horizontal overflow at 365px.
- **Mock source multi-gain**: `field-scavenge` grants cotton + leather + string per press; gather-event targets count presses, so bonus cotton from a leather press is harmless.
- **Grinding before the hammer**: `grind-redstone` is gated on the `q-t0-tools` fact — earlier attempts block through the existing recipe-requirement mechanism.
- **Resource exhaustion**: batches with missing inputs block through the existing missing-input path.
- **Legacy profiles**: `legacy-access` terms for coal/iron/copper/gold keep working; every gate extension is an additive `any` term.
- **Corrupt/unknown save**: unchanged — never throws to the UI.

## Requirements *(mandatory)*

### Functional Requirements

**Quest registry — Stone Age first, cleared chapters**

- **FR-001**: The registry MUST gain exactly **24 new quests** in one chapter named **"Stone Age"** placed **first** in `QUESTS` (chapter nav order: Stone Age → Steam Power), ids prefixed `q-t0-`, titles verbatim from the GTNH Tier 0 main-quest list, and **zero** Tinkers' Construct content (the four Tinkers' quests absent; no Tinkers' item, station, recipe or string anywhere).
- **FR-002**: The **Handwork and Metallurgy chapters MUST be cleared**: the 8 quests `q-wood`, `q-stone`, `q-bench`, `q-pick`, `q-ore`, `q-charcoal`, `q-ingots`, `q-bronze` and the `craft-stone-pick` recipe are deleted; every function they carried is replaced per the cleared-chapter function mapping table (Owner Decision 1). The 4 Steam Power quests (`q-boiler`, `q-processor`, `q-first-steam`, `q-steam-proven`) are **kept** after Stone Age with prerequisite facts re-pointed from `q-bronze` to `q-t0-bronze`; their display strings stay byte-identical (only derived "Requires" lines change).
- **FR-003**: Each new quest MUST follow the existing `QuestDef` data model — `id`, `title`, short one-sentence `description`, `reward` text (describing what the quest actually grants/unlocks), `glyph` (reused from the existing 8), `chapter` ("Stone Age"), `prerequisite` (fact chain), `objectives` (label + `GoalEvent`). No new event kinds or requirement kinds are introduced.
- **FR-004**: Quest order within the Stone Age block MUST follow the GTNH depth order in the quest table (sand/clay roots → coke oven → fuel → pickaxe gate → basic processing → mortar → barrel → paper → upgrade → cotton → iron/zinc/redstone/copper/tin → gloves → bronze → tools → redstone processing → hammer milestone → crowbar → coins milestone → proceed), and prerequisites MUST mirror the GTNH prerequisite edges listed per quest (Tinkers' edges dropped).
- **FR-005**: The three GTNH taskless quests that stay taskless (Options For Finding Zinc; When All You Have is a Hammer...; Coins! Coins! Coins!) MUST be **milestone quests**: zero objectives, auto-completing when their prerequisite settles (existing engine behavior). "Copper Sky, Iron Curtain" gains the Flint pickaxe objective per Owner Decision 4 and is no longer a milestone. The quest book UI MUST hide the Objectives section for a quest with zero objectives.
- **FR-006**: Item counts MUST be **half of the GTNH counts** (Owner Decision 3; rounded, minimum 1) — bulk GTNH 128–256 lands at 64–128. The table below carries both the adapted target and the original GTNH count.
- **FR-007**: Every completion condition MUST reference an item/mechanic that exists today or is added by this feature's content inventory — no dangling references. Substitutions: mock fiber/leather items (Owner Decision 2), vending exclusion (Owner Decision 2), and the deviations documented per quest in the table.

**New content (declarative data entries; at most the existing pure effect handlers)**

- **FR-008**: New steam-side resources: `sand`, `flint`, `coke`, `wood-pulp`, `paper`, `clay-bucket-unfired`, `clay-bucket`, `oven-gloves`, `iron-ingot`, `brick`, `redstone-ore`, `redstone-dust`, `cinnabar`, `ruby`, the six tool items `hammer`, `wrench`, `file`, `screwdriver`, `saw`, `crowbar`, the two pickaxe items `flint-pickaxe`, `copper-pickaxe`, and the three **mock** items `cotton`, `leather`, `string` (placeholders until the owner ships farming/mob/fiber systems — they MUST be replaceable without touching quest ids). All quantities via the Decimal wrapper.
- **FR-009**: New gather sources (steam side, existing gather-row surfaces): `forest-sand` (sand, ungated), `forest-flint` (flint, ungated), `mine-redstone` (redstone-ore), `mine-cinnabar` (cinnabar), `mine-ruby` (ruby) — the three gated on fact `q-t0-upgrade` — and one **mock** placeholder source `field-scavenge` granting `{ cotton: 1, leather: 1, string: 1 }` per press, ungated, labeled as a placeholder in its row copy.
- **FR-010**: Gate map (replaces all cleared-quest gates; every change is additive `any` terms where a legacy term exists): `mine-copper`/`mine-tin`/`mine-coal` ← `any[fact q-t0-copper-sky, legacy]` (legacy terms preserved verbatim); `mine-iron` ← `any[fact q-t0-copper, legacy iron]`; `spring-water` ← `q-t0-bronze`; `build-furnace` ← `q-t0-coke-oven`; `build-boiler`/`build-processor` ← `q-t0-bronze`; `build-lathe` ← `q-t0-barrel`.
- **FR-011**: New stations (machines): `coke-oven`, `mortar`, `lathe`, `primitive-blast-furnace` — each installed by a hand-station recipe following the `build-workbench`/`build-furnace` pattern. **Machine scope is a hard boundary**: Tier 0 content MUST NOT add any powered macerator, assembler, electric furnace, electric blast furnace or mixer, nor any utility beyond the existing `steam`.
- **FR-012**: New recipes (station · inputs → outputs; requirements minimal — inventory materials are the gate unless FR-010 says otherwise): workbench `craft-coke-oven-brick` (clay 2 + sand 2 → coke-oven-brick 6, ticks 1; 9 crafts = 54 bricks), hand `build-coke-oven` (coke-oven-brick 8 + stone 4 → installs coke-oven), coke-oven `coke-oven-coke` (coal 1 → coke 1, batch — banks for the PBF), workbench `craft-mortar` (stone 8 + flint 1 → installs mortar), workbench `craft-clay-bucket` (clay 4 → clay-bucket-unfired 1, ticks 1), furnace `fire-clay-bucket` (clay-bucket-unfired 1 → clay-bucket 1), hand `build-lathe` (wood 4 + stone 4 → installs lathe), lathe `lathe-pulp` (wood 1 → wood-pulp 2, batch), workbench `craft-paper` (wood-pulp 2 → paper 1, ticks 1), workbench `craft-oven-gloves` (leather 1 + string 1 → oven-gloves 1, ticks 1 — mock materials per Owner Decision 2), furnace `smelt-iron` (iron 1 + charcoal 1 → iron-ingot 1), furnace `fire-brick` (clay 2 → brick 4), hand `build-primitive-blast-furnace` (brick 8 + iron-ingot 2 → installs primitive-blast-furnace), primitive-blast-furnace `pbf-smelt-iron` (iron 3 + coke 1 → iron-ingot 3, batch — the coke consumer), six workbench tool recipes (iron-ingot 2 + wood 2 → tool 1, ticks 1, one per tool incl. crowbar), workbench `grind-redstone` (redstone-ore 1 → redstone-dust 2, ticks 1, requirement: fact `q-t0-tools` — the hammer gate rides the tools quest fact because `emitsFactIds` is validated against goal ids only), and the two pickaxe recipes (Simplified Pickaxes section). The `workbench` machine's `allowedRecipeIds` MUST list exactly its recipes (validator rule).
- **FR-013**: **Simplified pickaxes** (Owner Decision 4 — gating design): workbench `craft-flint-pick` (flint 3 + wood 2 → flint-pickaxe 1, ticks 1) tracked by `q-t0-copper-sky` (its sole objective); workbench `craft-copper-pick` (copper-ingot 3 + wood 2 → copper-pickaxe 1, ticks 1) tracked as a second objective of `q-t0-copper` (alongside smelt-copper ×24). Gates are the **quest facts**: `q-t0-copper-sky` opens the copper/tin/coal mines (flint pickaxe = vein-ladder rung "01-Copper"); `q-t0-copper` opens the iron mine (copper pickaxe = rung "02-Iron"). "Sticks" are the existing `wood` resource (the game has no stick item — documented shortcut). No tool-head pipeline, no pattern items. The vein-side ladder is untouched. Note: the iron gate opens on full "Copper" completion (smelts + pickaxe), slightly after the pickaxe craft itself — accepted.
- **FR-014**: **Vending exclusion**: no vending, market, coin or auto-sell system exists in the game and none is added (verified zero references in `src/`, `designs/`, ledger); the Coins! quest ships as a milestone (FR-005).
- **FR-015**: **Save migration**: steam save version bumps **v22 → v23** with a forward migration that strips facts/counters of the 8 removed goal ids and preserves inventory, resources, machines, Steam Power facts and all other state losslessly; no crash path to the UI (Corrupt-save behavior unchanged).
- **FR-016**: Validation: `validateQuestRegistry(QUESTS)` MUST return `[]` for all 28 quests, and `validateSteamContent(steamContent)` MUST return `[]` — every goal reachable from an empty profile, every machine installable, every recipe runnable, no circular gates (the coal-coke and furnace-gate cycles in Edge Cases are designed out by FR-010's timing).
- **FR-017**: Any UI-surface change (chapter nav order/count, 24-row ledger scrolling, hidden Objectives section for milestones, new gather/craft rows on existing surfaces) MUST clear the `/frontend-design` gate (Constitution XII) before implementation begins.
- **FR-018**: **Mockup fidelity check (final requirement)**: because the quest book mockup exists (`designs/quest-book.html`, `designs/quest-book.pxo`), the finished feature MUST pass an element-by-element fidelity check against the mock's visual language — chapter nav entries and completion counts, quest rows (glyph / name / status stamp), detail hero (chapter label, title, stamp, icon plate), description, "Requires …" line, Objectives rows with clamped progress, Rewards paragraph, Back-to-quests link, focus trap and Escape close — at the reference widths (1440 / 959 / 470 / 365). The mock's 12-quest content is superseded (book starts with Stone Age); layout, stamps, typography and panel structure must still match element-for-element. Any deviation from the mock's visual language requires designer sign-off; `designs/` stays read-only.
- **FR-019**: Zero code comments (owner rule — supersedes the `ponytail:` marker convention for this diff); tests authored for CI only (no local test runs per owner policy).
- **FR-020**: The combat-regex UI gate stays green (no combat vocabulary in rendered UI), and no countdowns/buried goals are introduced — every objective is visible in the book from the start.

### Key Entities

- **QuestDef (existing shape, extended registry)**: 24 new Stone Age entries + 4 kept Steam Power entries — the quest table below IS the data model (id, title, description, prerequisites in depth order, required items via objectives, reward).
- **New content entries**: resources (FR-008, incl. 3 mock), sources (FR-009, incl. 1 mock), stations (FR-011), recipes (FR-012/FR-013).
- **Facts**: 24 new quest ids (`q-t0-*`); the 8 cleared ids are removed from content and stripped by migration (FR-015); no non-goal facts are emitted.
- **Milestone quests**: zero-objective quests (3) that auto-complete on unlock.

## The 24 Quests — data model table

Depth = GTNH depth order. Prereq = prerequisite **fact ids** (existing Steam Power quests by bare id, new by `q-t0-` id). Required marks each item/mechanic **(E)** = exists today, **(N)** = added by this feature; targets are half-GTNH (original in parentheses). `recipe` objectives count batches; unit targets with the batch derivation noted.

| # | Depth | id | GTNH title | Prereq | Required (GTNH → adapted, half-scale) | Reward text | Glyph |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `q-t0-sand` | Sand: The Gathering | — | sand ×64 **(N** `forest-sand`; GT 128) | "64 sand banked — coke oven bricks are within reach." | ore |
| 2 | 0 | `q-t0-clay` | Clay: The Gathering | — | clay ×64 **(E** `forest-clay`; GT 128) | "64 clay banked — bricks, buckets and gloves await." | ore |
| 3 | 1 | `q-t0-coke-oven` | Getting (Char)coal | `q-t0-sand` | coke-oven-brick ×54 **(N** recipe clay 2 + sand 2 → 6, ×9 crafts; GT 108 unfired + 108 fired — single brick item, unfired/fired split dropped) + install coke-oven ×1 **(N**; GT furnace + oven + 25 casings — casings dropped) | "Coke oven installed. Coal smelts into coke." | furnace |
| 4 | 2 | `q-t0-coke-fuel` | Finally, Some Powerful Fuel | `q-t0-coke-oven` | charcoal ×2 **(E** `make-charcoal` ×1 batch, wood 1 → charcoal 2; GT charcoal 4) | "2 charcoal — the Stone Age's first true fuel." | furnace |
| 5 | 3 | `q-t0-copper-sky` | Copper Sky, Iron Curtain | `q-t0-coke-fuel` | craft flint-pickaxe ×1 **(N** recipe flint 3 + wood 2; GT taskless — objective added per Owner Decision 4) → opens `mine-copper`/`mine-tin`/`mine-coal` | "Flint in hand, the curtain lifts — copper, tin and coal veins open." | ore |
| 6 | 6 | `q-t0-basic-processing` | Basic Processing | `q-t0-copper-sky` | stone ×12 **(E** `mine-stone`; GT 25) | "12 stone banked for the processing works." | ore |
| 7 | 7 | `q-t0-mortar` | Macerator v0.1 Alpha | `q-t0-basic-processing` | craft mortar ×1 **(N** stone 8 + flint 1, installs mortar; GT metatool 24) | "Mortar installed — the hand-cranked macerator equivalent." | bench |
| 8 | 8 | `q-t0-barrel` | Something to Carry Liquids | `q-t0-mortar` + `q-t0-clay` | clay-bucket-unfired ×1 **(N** craft clay 4) + clay-bucket (fired) ×1 **(N** furnace fire; GT 1+1) | "A fired clay bucket — something to carry liquids." | bench |
| 9 | 9 | `q-t0-paper` | Book Parts | `q-t0-barrel` | wood-pulp ×32 **(N** lathe `lathe-pulp` ×16 batches, wood 1 → pulp 2; GT 64) + paper ×8 **(N** `craft-paper` ×8, pulp 2 → paper 1; GT 16 from sugar cane — pulp substitutes) | "32 pulp and 8 paper — the book parts are yours." | book |
| 10 | 12 | `q-t0-upgrade` | Upgrade 2.0 | `q-t0-copper-sky` (GT second prereq "Your First Tool" dropped — Tinkers) | stone ×128 **(E** `mine-stone`; GT 256) | "128 stone banked for the upgrade works." | ore |
| 11 | 12 | `q-t0-cotton` | Cotton, Cotton and More Cotton | `q-t0-upgrade` (GT prereq "Cow Tipper" dropped) | cotton ×2 + string ×2 **(N** mock items via `field-scavenge` ×2 presses; GT barley 5 + string 3 — barley mocked as cotton) | "Cotton and string scavenged — placeholder fibers until the farms and flocks arrive." | wood |
| 12 | 13 | `q-t0-iron` | Getting Iron | `q-t0-upgrade` | iron-ingot ×36 **(N** `smelt-iron` ×36 batches on **(E** furnace; iron ×36 via `mine-iron` — gate: Copper pickaxe quest; GT 72) | "36 iron ingots — the tool metal is secured." | ingot |
| 13 | 13 | `q-t0-zinc` | Options For Finding Zinc | `q-t0-upgrade` | **milestone** (GT taskless; no zinc in the material table — out of scope) | "Guidance noted — zinc lies beyond the Stone Age." | ingot |
| 14 | 13 | `q-t0-redstone` | Redstone | `q-t0-upgrade` | redstone-ore ×32 + cinnabar ×16 + ruby ×8 **(N** `mine-redstone`/`mine-cinnabar`/`mine-ruby`, gate `q-t0-upgrade`; GT 64/32/16 + ore-block tasks dropped) | "32 redstone ore, 16 cinnabar and 8 ruby gathered." | ore |
| 15 | 13 | `q-t0-copper` | Copper | `q-t0-upgrade` | copper-ingot ×24 **(E** `smelt-copper` ×24 batches; GT 48) + craft copper-pickaxe ×1 **(N** copper-ingot 3 + wood 2; GT taskless — objective added per Owner Decision 4) → opens `mine-iron` | "24 copper ingots and the copper pickaxe — the iron tier of tools." | ingot |
| 16 | 13 | `q-t0-tin` | Tin | `q-t0-upgrade` | tin-ingot ×8 **(E** `smelt-tin` ×8 batches; GT 16) | "8 tin ingots from the smelts." | ingot |
| 17 | 13 | `q-t0-gloves` | Don't Burn Your Fingers! | `q-t0-cotton` | leather ×3 + string ×3 **(N** mock via `field-scavenge` ×3 presses; GT 6/6) + craft oven-gloves ×1 **(N** leather 1 + string 1; GT gloves 2 — woven-cotton task dropped) | "Oven gloves crafted — hot brick handling is safe." | bench |
| 18 | 14 | `q-t0-bronze` | Making Bronze | `q-t0-copper` + `q-t0-tin` | bronze-ingot ×16 **(E** `alloy-bronze` ×4 batches → 16; GT dust 32 + PBF ingots 32 — simplified to the existing furnace alloy, mortar-dust step dropped) | "16 bronze ingots from the alloy batches." | ingot |
| 19 | 14 | `q-t0-tools` | Important Tools | `q-t0-iron` | hammer + wrench + file + screwdriver + saw ×1 each **(N** 5 workbench recipes, iron-ingot 2 + wood 2; GT ×1 each — single-step, no head pipeline) | "Hammer, wrench, file, screwdriver and saw forged." | pick |
| 20 | 15 | `q-t0-redstone-grind` | Redstone, Early Game Processing | `q-t0-tools` + `q-t0-redstone` | redstone-dust ×32 **(N** `grind-redstone` ×16 batches, ore 1 → dust 2, gate `q-t0-tools`; GT crushed 64 + impure 64 + dust 64 + cauldron/bucket — intermediate steps dropped) | "32 redstone dust ground from ore." | furnace |
| 21 | 15 | `q-t0-hammer` | When All You Have is a Hammer... | `q-t0-tools` | **milestone** (GT taskless) | "Milestone noted — the hammer is in hand." | pick |
| 22 | 15 | `q-t0-crowbar` | Got a Flat Tire? | `q-t0-tools` | crowbar ×1 **(N** iron-ingot 2 + wood 2; no tires in-game — flavor kept) | "Iron crowbar forged." | pick |
| 23 | 15 | `q-t0-coins` | Coins! Coins! Coins! | `q-t0-tools` | **milestone** — vending system removed/excluded per Owner Decision 2 (GT vending machine + 5 casings) | "Ledger noted — commerce has no place in the Stone Age." | ingot |
| 24 | 16 | `q-t0-proceed` | You Shall Proceed | `q-t0-bronze` + `q-t0-tools` + `q-t0-hammer` | install primitive-blast-furnace ×1 **(N** `fire-brick` clay 2 → brick 4, then build brick 8 + iron-ingot 2; GT task list includes the PBF — brick-plate/casing tasks dropped) | "Primitive blast furnace installed — Tier 0 complete; the Steam Age awaits." | book |

**Kept Steam Power quests (after Stone Age)**: `q-boiler` (prereq `q-t0-bronze`), `q-processor` (prereq `q-t0-bronze`), `q-first-steam` (prereq `q-boiler` + `q-processor`), `q-steam-proven` (prereq `q-first-steam`; proof unchanged). All display strings byte-identical.

**Quest descriptions (adapted, one sentence each — the `description` field of the data model)**:

1. `q-t0-sand`: "Sand is the Stone Age's root — gather it from the forest floor for bricks and glasswork."
2. `q-t0-clay`: "Clay lines the riverbanks. Dig it for bricks, buckets and heat-proof gloves."
3. `q-t0-coke-oven`: "Fire clay-and-sand bricks and build the Coke Oven — the dreamcraft chain that turns coal into fuel."
4. `q-t0-coke-fuel`: "Charcoal from the furnace — the Stone Age's first true fuel."
5. `q-t0-copper-sky`: "Flint in hand, the curtain lifts — copper, tin and coal veins open."
6. `q-t0-basic-processing`: "Bank loose stone from the pit face — every Stone Age machine starts as rubble."
7. `q-t0-mortar`: "Carve a mortar from stone and flint — the hand-cranked equivalent of a macerator."
8. `q-t0-barrel`: "Shape a clay bucket and fire it in the furnace to finally carry liquids."
9. `q-t0-paper`: "Turn wood into pulp at the lathe and press paper — the parts of a book."
10. `q-t0-upgrade`: "Haul bulk stone for the upgrade works. The crafting table wants a wider bench."
11. `q-t0-cotton`: "Scavenge the field cache for cotton and string — placeholder fibers until the farms and flocks arrive."
12. `q-t0-iron`: "Smelt iron ore into ingots — the metal of tools, crowbars and blast-furnace bricks."
13. `q-t0-zinc`: "Guidance: zinc lies beyond the Stone Age. Prospect later, when the veins run deeper."
14. `q-t0-redstone`: "Mine redstone ore, cinnabar and ruby — the deep veins' glittering trio."
15. `q-t0-copper`: "Smelt copper and forge the copper pickaxe — the iron tier of tools."
16. `q-t0-tin`: "Smelt tin ore into ingots. The second half of bronze starts here."
17. `q-t0-gloves`: "Leather and string make oven gloves, so hot bricks can be handled safely."
18. `q-t0-bronze`: "Alloy copper and tin into bronze — the age's first true metal."
19. `q-t0-tools`: "Forge the five hand tools — hammer, wrench, file, screwdriver and saw — from iron and wood."
20. `q-t0-redstone-grind`: "Grind redstone ore at the crafting table, hammer in hand, into fine dust."
21. `q-t0-hammer`: "A milestone: with a hammer in hand, every grinding recipe opens."
22. `q-t0-crowbar`: "Forge an iron crowbar. No tires exist here yet — but something will need prying someday."
23. `q-t0-coins`: "Ledger note: commerce has no place in the Stone Age — the vending idea is struck from the game."
24. `q-t0-proceed`: "Fire bricks, build the Primitive Blast Furnace and pass the Tier 0 gate. The Steam Age awaits."

## Progression notes (designed cycles)

- **Coal cycle avoided**: the coke oven's coal → coke recipe needs mined coal, but `mine-coal` opens at the Flint pickaxe quest (#5, after the oven build #3 and the fuel quest #4). The fuel quest uses the existing **furnace charcoal** batch instead of oven coke, so #4 never needs coal; oven coke banks for the PBF's `pbf-smelt-iron` (capstone). No circular gate.
- **Furnace timing**: `build-furnace` gate moves from the deleted `q-pick` to `q-t0-coke-oven` (#3) so #4's charcoal batch is reachable; the furnace is otherwise vanilla-available as in GTNH.
- **Iron before Copper completion**: `q-t0-iron` (#12) is Available at `q-t0-upgrade` (#10) but its objective needs the iron mine, gated on `q-t0-copper` (#15) — Available-but-blocked is the existing pattern; players complete #15 then #12 (or either order after both unlock).
- **Pickaxe gate ≡ quest fact**: the flint pickaxe quest has the craft as its sole objective, so its fact settles exactly at craft time; the copper pickaxe rides "Copper" (smelts + craft), so the iron gate opens at full completion — accepted asymmetry (FR-013).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh profile's quest book shows **28 quests across 2 chapters** — Stone Age first (24 rows in table order, counts `0/24`, sand + clay Available, other 22 Locked with correct required titles) and Steam Power second (4 rows, counts `0/4`); no Handwork/Metallurgy entries render anywhere.
- **SC-002**: A scripted fresh-profile run completes all 24 Stone Age quests with zero dead ends: every prerequisite chain provable, every objective's source/recipe/station reachable from an empty profile, and the three milestones auto-complete on unlock (content validators return `[]`).
- **SC-003**: Pickaxe gating verified: on a fresh profile the copper/tin/coal and iron mine rows are locked; they unlock exactly when `q-t0-copper-sky` / `q-t0-copper` settle. Zero Tinkers' Construct strings anywhere; zero vending/market/coin/auto-sell references anywhere.
- **SC-004**: A pre-feature v22 save migrates to v23 losslessly: inventory/machines/Steam Power facts byte-equal, the 8 cleared quest facts/counters stripped, zero console warnings, and a completed Stone Age quest persists across reload.
- **SC-005**: The element-by-element mockup fidelity check (FR-018) passes at 1440 / 959 / 470 / 365 px with the new chapter order; no horizontal overflow anywhere.
- **SC-006**: Tier 0 content contains no powered machine (zero references to macerator/assembler/electric-furnace/electric-blast-furnace/mixer stations or recipes) and no new utility.
- **SC-007**: A player walking the chain from a fresh profile reaches 24/24 without guidance outside the quest book (objectives visible from frame one — no buried goals or countdowns).
- **SC-008**: All 24 quest item targets equal half the GTNH counts (audit against the table's parenthesized originals).

## Assumptions

- **Clearing scope (Owner Decision 1 interpretation)**: "remove/replace all existing quests that come before it" is applied as clearing **Handwork + Metallurgy** (the stone-age-era onboarding Stone Age replaces) while **keeping Steam Power after Stone Age** — it is the post-Tier-0 era arc (GTNH: Tier 0 → Steam Age), and the routed game is the Steam Age MVP. If the owner intended Stone Age to be the *only* chapter, the plan step revises (the 4 Steam Power quests would be cleared the same way).
- **Half-scale rule (Owner Decision 3 interpretation)**: "half of GTNH scale" applied per quest (the owner's 64–128 range describes the bulk quests whose GTNH counts are 128–256); small counts halve with rounding, minimum 1 (e.g. charcoal 4 → 2, cotton barley 5 → 2, string 3 → 2).
- **Mock items are completable now**: cotton/leather/string ship as real registry resources with one placeholder gather source (`field-scavenge`) so the chain is winnable; the owner's later farming/mob/fiber systems replace the source (quest ids and objectives stay).
- **Vending "removal"**: no vending system exists in the codebase (verified), so removal = explicit exclusion + the Coins! milestone; nothing to delete.
- **Deviations from GTNH per quest** (documented in the table): coke-oven bricks single-item (no unfired/fired split), machine casings dropped, redstone ore-block tasks dropped, crushed/impure redstone intermediates + cauldron/bucket dropped, woven-cotton dropped, bronze mortar-dust step dropped (furnace alloy reused), You Shall Proceed plate/brick-form tasks dropped (PBF install kept), crowbar flavor-only.
- **Milestones use the engine's existing zero-event auto-complete behavior**; no engine change.
- **Hammer gating rides the `q-t0-tools` fact** (all five tools crafted) because `emitsFactIds` is validated against goal ids and tool crafts are not quests.
- **Pickaxe recipes grant inventory items** (flint-pickaxe / copper-pickaxe) at ticks 1 rather than the stone-pick precedent's empty-output fact emit — required because the Copper pickaxe quest has two objectives (an emit would complete it early); the flint gate still settles exactly at craft (sole objective).
- **Vein-side content is untouched**: the coal-era pickaxe ladder, vein materials and Forest vein rows keep current behavior; all new content is steam-side.
- **Glyph reuse only**: no new glyph art; the 8 existing masks cover the quests (assignment in the table; implementer may swap within the set).
- **Tests authored for CI only** (owner policy); zero code comments (owner rule).

## Revision history

- **Revision 1 (2026-12-28)**: owner answers to all five open questions applied — Stone Age becomes the starting chapter with Handwork/Metallurgy cleared (function mapping table), vending system excluded, cotton/leather/string mocked, all item counts halved from GTNH, pickaxes gate the mine sources, spec renamed 033 → 034, steam save migration v22 → v23 added.