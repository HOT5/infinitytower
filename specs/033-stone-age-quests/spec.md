# Feature Specification: Tier 0 (Stone Age) Quest Chain

**Feature Branch**: `HOT5/add-stone-age-quests`

**Created**: 2026-12-28

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner directive (Orca dispatch): add the GTNH-style Tier 0 "Stone Age" quest chain to the in-game quest book — **24 main quests** (the GTNH chapter's 28 main quests minus the four Tinkers' Construct quests "Tinker-Time", "Your First Tool", "Cow Tipper", "Making Better Tools"); **simplified pickaxe recipes** (no multi-step tool-head pipeline); **Tier 0 machine scope** limited to Crafting Table, vanilla Furnace, Primitive Blast Furnace, hand-cranked Mortar, hammer grinding in the crafting grid, Coke Oven (dreamcraft chain) and Lathe/Saw — no powered machines; chain order follows the GTNH depth graph (sand/clay roots → coke oven → macerator equivalent → barrel/paper → ore processing → copper/tin/iron/zinc/redstone → bronze → tools → "You Shall Proceed"), adapted to the game's existing progression.

**Source data**: `C:/Users/danii/orca/questbook-vault/quests.json` (chapter `gtnh:AAAAAAAAAAAAAAAAAAAAAQ==`, 28 main quests), compiled research tables `C:/Users/danii/orca/quest-research/tier0-all-recipes-by-machine.html`, `tier0-recipes-input-output.html`, `tier0-recipe-graph.html`.

## Background — what exists today (frozen inventory)

### Quest book system (specs 144 / 159 / 169, shipped)

- `src/content/quest-book.ts` is the declarative registry: `QUESTS: readonly QuestDef[]` with `QuestDef { id, title, description, reward, glyph, chapter, prerequisite: Requirement, objectives: readonly QuestObjective[] }`, `QuestObjective { label, event: GoalEvent }`. `QUEST_CHAPTERS` is **derived** from `QUESTS` in first-appearance order; `questTitle(id)`; `validateQuestRegistry(QUESTS)` checks duplicate ids, empty title/description, unknown glyph, empty objective label, and per-event label counts (proof = 2 + output rows). Glyphs are a fixed set of 8 canvas masks: `book`, `wood`, `ore`, `bench`, `pick`, `furnace`, `ingot`, `boiler` — `validateQuestRegistry` rejects any glyph outside this set.
- Current registry: **12 quests / 3 chapters** — Handwork (4: `q-wood`, `q-stone`, `q-bench`, `q-pick`), Metallurgy (4: `q-ore`, `q-charcoal`, `q-ingots`, `q-bronze`), Steam Power (4: `q-boiler`, `q-processor`, `q-first-steam`, `q-steam-proven`).
- `steamContent.goals` is derived from `QUESTS` (`src/content/steam.ts`); the pure engine (`src/engine/steam.ts`) evaluates `GoalEvent`s — kinds `gather` (sourceId + target), `install` (stationId + target), `recipe` (recipeId + target), `proof` — into `state.facts[goalId]` and `state.counters["<goalId>#<index>"]`. `settleFacts`/`settleGoals` fold goals **in registry order** during every action, so a goal whose prerequisite fact is set by an earlier goal in the same pass completes in that pass. **A goal with zero events auto-completes** the first time it is settled after its prerequisite unlocks (empty `every()` is true; `validateQuestRegistry` and `validateSteamContent` reachability both pass with zero objectives).
- `Requirement` kinds: `fact`, `installed`, `legacy-access`, `all`, `any`. `RecipeDef` supports `installsStationId`, `emitsFactIds` (validated against **goal ids only** — a recipe cannot emit a non-goal fact), `oneTime`. Hand-station recipes must have `durationTicks: 0`.
- UI: `src/ui/components/QuestBook.tsx` overlay (chapter nav with per-chapter completion counts + "All chapters", quest ledger rows with glyph/name/status stamp, detail pane with hero, description, "Requires …" line, Objectives list via `ProgressBar`, Rewards paragraph, Back link). `selectQuestBook` (`src/state/steam-selectors.ts`) returns entries for **all** quests in registry order with status `completed` / `available` / `locked` and unmet `requiredTitles`. Progress rendering is clamped by `ProgressMeter.tsx` (169 contract).
- Gather rows, station install rows and craft/batch rows render from `steamContent.sources` / `.machines` / `.recipes` through existing selectors — new content entries appear on the existing surfaces without new UI plumbing. Known pre-existing split (ledger 144): Forest-tab vein rows dispatch to the coal-era vein runtime; quest `gather` events advance only on steam-side dispatches (Inventory-lane rows). This feature stays entirely on the steam side.

### Steam content today (`src/content/steam.ts`)

- Resources: `wood, stone, copper, tin, iron, coal, water, clay, gravel, dirt, charcoal, copper-ingot, tin-ingot, bronze-ingot, gold, science`. **No** `iron-ingot`, sand, flint, coke, paper, pulp, brick, or tool items on the steam side.
- Sources: `forest-wood`, `forest-clay`, `forest-gravel`, `forest-dirt`, `mine-stone` (all ungated), `mine-copper`/`mine-tin`/`mine-coal` (gate `q-pick` or legacy), `mine-iron` (gate `q-bronze` or legacy), `mine-gold` (legacy), `spring-water` (`q-bronze`).
- Stations: `workbench` (Crafting Table), `furnace` (vanilla), `steam-boiler`, `steam-processor`. Recipes: `build-workbench`, `craft-stone-pick` (wood 2 + stone 2, emits `q-pick`), `build-furnace`, `make-charcoal`, `smelt-copper`, `smelt-tin`, `alloy-bronze` (3 Cu + 1 Sn → 4 bronze), `build-boiler`, `build-processor`, `steam-smelt-copper`.
- `validateSteamContent` enforces: unknown-id references, station/recipe consistency, positive Decimal amounts, **no circular gates**, and reachability of every goal/machine/recipe from an empty profile.

### Vein side (coal-era runtime, `src/content/veins.ts`)

- Pickaxe ladder (frozen, untouched by this feature): tier 1 **Flint pickaxe** (`gtnhLevelName` "01-Copper", flint 5 + wood 2), tier 2 **Copper pickaxe** ("02-Iron", copperIngot 5 + wood 2), tier 3 **Iron pickaxe** ("03-Tin", ironIngot 8 + wood 2). Gather source `forest-flint` exists on the **vein** side only. Materials include `redstone` (lv 4), `cinnabar` (lv 1), `ruby` (lv 2) and sand-type mixes — coal-runtime inventory, not steam-side resources.
- The owner's "9-tier pickaxe ladder starting at Flint/01-Copper" refers to this GTNH-named ladder design; the repo currently ships tiers 1–3. Tier 0 of this feature concerns the first two rungs (Flint, then Copper).

### Save compatibility (verified in `src/engine/save/migrate.ts`)

`deserializeSteamState` starts from `createInitialSteamState(0, content)` (all goal facts `false`, all catalog resources zeroed) and overlays saved facts/counters/inventory; it **throws only on unknown ids present in the save**, never on content ids missing from it. Therefore adding quests, resources, sources, recipes and machines is **additive-safe**: old steam saves (v22) load with new quests at `false` (Available/Locked per prerequisites) and new resources at 0. No save version bump, no migration. Existing goals are never removed or renamed.

### Mockup (frozen reference)

`designs/quest-book.html` + `designs/quest-book.pxo` (Pixelorama project, indexed by `designs/README.md`) are the designer's quest book mock — three-panel layout (chapter nav | quest ledger | detail article), per-chapter completion counts, status stamps, hero/detail/objectives/rewards structure. The mock shows the 12-quest book; this feature extends it with a fourth chapter and 24 more rows **in the same visual language**. `designs/` stays read-only for implementation.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The Stone Age chapter appears in the quest book (Priority: P1)

The player opens the quest book and sees a new "Stone Age" chapter listing all 24 Tier 0 quests in GTNH depth order, each with its glyph, title and status stamp (Completed / Available / Locked), plus a "Requires …" line on locked quests. Chapter counts read `x/24`. The existing three chapters and their 12 quests are unchanged.

**Why this priority**: This is the owner's ask — the quest chain must be visible and trackable in the book before any gameplay value exists.

**Independent Test**: Fresh profile → open quest book → Stone Age chapter present with 24 rows, correct order, counts `0/24`, root quests (sand, clay) Available and everything else Locked with correct required titles. No gameplay interaction needed beyond opening the book.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **when** the quest book opens, **then** the chapter nav shows "All chapters", Handwork, Metallurgy, Steam Power **and** Stone Age, each with its completion count; Stone Age lists exactly 24 quests in the order of the quest table below.
2. **Given** a fresh profile, **when** the player selects "Sand: The Gathering", **then** the detail pane shows its title, short description, an Objectives row "Gather sand ×8" with progress `0 / 8`, and its reward text; no "Requires" line (no prerequisites).
3. **Given** a fresh profile, **when** the player selects "Making Bronze", **then** the quest is Locked and the detail pane lists its unmet prerequisites ("Copper" and "Tin") by title.
4. **Given** any profile, **when** the book is open, **then** the 12 existing quests keep byte-identical titles, descriptions, rewards, chapters, glyphs and statuses.

---

### User Story 2 - Walking the Tier 0 chain end to end (Priority: P2)

The player progresses the chain with existing and newly added mechanics: gather sand/clay → build the Coke Oven and make coke → craft the Mortar (hand-cranked macerator equivalent) → craft and fire a clay bucket → run the Lathe/Saw for pulp and paper → bank bulk stone → smelt copper/tin/iron → alloy bronze → craft the five iron tools + crowbar → grind redstone with the hammer → install the Primitive Blast Furnace at the "You Shall Proceed" capstone. Every objective advances through the existing gather/install/recipe events; milestone quests complete automatically when unlocked.

**Why this priority**: The chain is the feature's gameplay payload — a quest book full of unwinnable quests fails the owner's intent.

**Independent Test**: Scripted fresh-profile run completing all 24 quests in order; every quest reaches Completed, no quest dead-ends (its prerequisite chain and objective sources/recipes are reachable), and the four milestone quests auto-complete on unlock.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **when** the player gathers 8 sand and 8 clay, **then** both root quests complete and the coke-oven chain unlocks.
2. **Given** clay and sand banked, **when** the player crafts coke-oven bricks and builds the Coke Oven, **then** "Getting (Char)coal" completes on install and the coke oven runs coal → coke batches.
3. **Given** the Coke Oven built, **when** the player runs 4 coke batches, **then** "Finally, Some Powerful Fuel" completes at 4/4 coke.
4. **Given** the mortar crafted (stone 8 + flint), **when** the recipe completes, **then** the Mortar installs and "Macerator v0.1 Alpha" completes.
5. **Given** an unfired clay bucket fired in the furnace, **when** the batch completes, **then** "Something to Carry Liquids" completes.
6. **Given** the lathe installed, **when** pulp and paper batches complete, **then** "Book Parts" completes at its targets.
7. **Given** copper and tin smelted to target, **when** the player alloys bronze, **then** "Making Bronze" completes via the existing furnace alloy batch.
8. **Given** iron ingots smelted, **when** the player crafts hammer, wrench, file, screwdriver and saw, **then** "Important Tools" completes with five objective rows.
9. **Given** the hammer tools crafted, **when** the player grinds redstone ore at the crafting table, **then** "Redstone, Early Game Processing" completes at its dust target; grinding is blocked before the tools quest completes.
10. **Given** bronze, tools and the hammer milestone done, **when** the player fires bricks, crafts the blast-furnace build recipe and installs it, **then** "You Shall Proceed" completes and the chapter reads 24/24.
11. **Given** any milestone quest (Copper Sky Iron Curtain, Options For Finding Zinc, When All You Have is a Hammer..., Coins! Coins! Coins!), **when** its prerequisite settles, **then** the quest auto-completes on the next settle pass and its detail pane shows no Objectives section.

---

### User Story 3 - Simplified Tier 0 pickaxes (Priority: P3)

The player crafts the Tier 0 pickaxes with single-step recipes — Flint pickaxe (flint head row + sticks), then Copper pickaxe — with no tool-head pipeline and no Tinkers' tool station anywhere.

**Why this priority**: Owner directive #2; the pickaxes are supporting content for the Tier 0 metal rung, not a quest objective (the GTNH tool quest was one of the removed Tinkers' quests).

**Independent Test**: Fresh profile → gather flint → craft Flint pickaxe at the workbench in one step → smelt copper → craft Copper pickaxe in one step. No intermediate head/pattern items exist.

**Acceptance Scenarios**:

1. **Given** flint gathered, **when** the player crafts at the workbench, **then** the Flint pickaxe recipe consumes flint 3 + wood 2 (sticks) and yields the pickaxe in a single step.
2. **Given** copper ingots, **when** the player crafts, **then** the Copper pickaxe recipe consumes copper-ingot 3 + wood 2 in a single step.
3. **Given** any Tier 0 content, **when** the registry and content are scanned, **then** no Tinkers' Construct item, station, recipe or string exists anywhere.

---

### User Story 4 - Old saves survive the addition (Priority: P3)

A player with an existing steam save (v22, possibly mid-Steam-Power) loads the game after this feature: the save loads without warnings, all pre-existing facts/inventory are intact, and the 24 new quests appear uncompleted with correct statuses.

**Why this priority**: Player progress is sacred (Constitution IX); the additive-safe load path is verified but must be proven with the new content in place.

**Independent Test**: Seed a v22 steam save with known facts/inventory → load → assert no console warning, facts unchanged, Stone Age quests present and Locked/Available per prerequisites, then complete one new quest and reload.

**Acceptance Scenarios**:

1. **Given** a v22 save from before the feature, **when** the game loads, **then** no save warning is logged, the existing 12 quest facts are unchanged, and the 24 Stone Age facts default to false.
2. **Given** that save, **when** the player completes a Stone Age quest and reloads, **then** the fact persists in the same v22 schema (no version bump, no migration).
3. **Given** a save with an in-progress furnace batch, **when** the game loads, **then** the batch resumes unchanged.

---

### Edge Cases

- **Milestone settle timing**: a milestone unlocks mid-pass (its prerequisite completes in the same settle fold) — because `settleFacts` folds goals in registry order and prerequisites always precede their dependents in the registry, the milestone completes in the same or the next action's pass; it must never stay "Available" forever with no further actions.
- **24-row chapter scrolling**: the Stone Age chapter list must scroll inside the existing ledger panel at all reference widths without pushing the detail pane out of view; no horizontal overflow at 365px.
- **Objective blocked by a hidden gate**: e.g. "Copper" is Available (prereq met) but `smelt-copper` needs the furnace installed via the Handwork chain — the objective simply shows 0 progress until the gate opens; quests never hard-lock on mechanics outside their prerequisite facts (existing pattern).
- **Grinding before the hammer**: `grind-redstone` is gated on the `q-t0-tools` fact — attempting it earlier is blocked by the existing recipe-requirement mechanism, not by new code.
- **Resource exhaustion**: coke-oven batches consume coal; with no coal the batch row blocks through the existing missing-input path.
- **Legacy profiles**: `legacy-access` terms for coal/iron/copper/gold keep working; the new `mine-iron` gate extension is additive (an extra `any` term), so legacy iron access is unchanged.
- **Corrupt/unknown save**: unchanged behavior — `loadGame`/`loadSteamGame` never throw to the UI.

## Requirements *(mandatory)*

### Functional Requirements

**Quest registry (the 24 quests)**

- **FR-001**: The quest registry MUST gain exactly **24 new quests** in one chapter named **"Stone Age"**, with ids prefixed `q-t0-`, titles verbatim from the GTNH Tier 0 main-quest list, and **zero** Tinkers' Construct quests ("Tinker-Time", "Your First Tool", "Cow Tipper", "Making Better Tools" absent; no Tinkers' item, station, recipe or string anywhere in the feature).
- **FR-002**: Each new quest MUST follow the existing `QuestDef` data model — `id`, `title`, short `description` (one sentence), `reward` (text describing what the quest actually grants/unlocks), `glyph` (reused from the existing set of 8), `chapter` ("Stone Age"), `prerequisite` (fact chain), `objectives` (label + `GoalEvent`). No new event kinds, requirement kinds or engine seams are introduced.
- **FR-003**: Quest order within the Stone Age block MUST follow the GTNH depth order given in the quest table below (sand/clay roots → coke oven → fuel → copper-sky milestone → basic processing → mortar → barrel → paper → upgrade → cotton milestone → iron/zinc/redstone/copper/tin → gloves → bronze → tools → redstone processing → hammer milestone → crowbar → coins milestone → proceed), and prerequisite facts MUST mirror the GTNH prerequisite edges listed per quest (with the Tinkers' edges dropped).
- **FR-004**: The four GTNH taskless quests (Copper Sky Iron Curtain; Options For Finding Zinc; When All You Have is a Hammer...; Coins! Coins! Coins!) MUST be **milestone quests**: zero objectives, auto-completing when their prerequisite settles (the engine's existing zero-event behavior). The quest book UI MUST hide the Objectives section for a quest with zero objectives.
- **FR-005**: Every completion condition MUST reference an item/mechanic that exists today or is added by this feature's content inventory below — no dangling references. Where a GTNH item has no game counterpart, the substitution documented in the quest table is authoritative (fiber/leather/vending substitutions are flagged in Open Questions).

**New content (all declarative data entries; at most the existing pure effect handlers)**

- **FR-006**: New steam-side resources: `sand`, `flint`, `coke`, `wood-pulp`, `paper`, `clay-bucket-unfired`, `clay-bucket`, `oven-gloves`, `iron-ingot`, `brick`, `redstone-ore`, `redstone-dust`, `cinnabar`, `ruby`, and the six tool items `hammer`, `wrench`, `file`, `screwdriver`, `saw`, `crowbar`. All quantities via the Decimal wrapper.
- **FR-007**: New gather sources (steam side, appearing on existing gather rows): `forest-sand` (sand, ungated), `forest-flint` (flint, ungated), `mine-redstone` (redstone-ore), `mine-cinnabar` (cinnabar), `mine-ruby` (ruby) — the three mine sources gated on the `q-t0-upgrade` fact.
- **FR-008**: New stations (machines): `coke-oven`, `mortar`, `lathe`, `primitive-blast-furnace` — each installed by a hand-station recipe following the `build-workbench`/`build-furnace` pattern. **Machine scope is a hard boundary**: Tier 0 content MUST NOT add any powered macerator, assembler, electric furnace, electric blast furnace or mixer, nor any utility beyond the existing `steam`.
- **FR-009**: New recipes (station · inputs → outputs, all requirements minimal — inventory materials are the gate): workbench `craft-coke-oven-brick` (clay 2 + sand 2 → coke-oven-brick 4), hand `build-coke-oven` (coke-oven-brick 8 + stone 4 → installs coke-oven), coke-oven `coke-oven-coke` (coal 1 → coke 1, batch), workbench `craft-mortar` (stone 8 + flint 1 → installs mortar), workbench `craft-clay-bucket` (clay 4 → clay-bucket-unfired 1), furnace `fire-clay-bucket` (clay-bucket-unfired 1 → clay-bucket 1), hand `build-lathe` (wood 4 + stone 4 → installs lathe), lathe `lathe-pulp` (wood 1 → wood-pulp 2, batch), workbench `craft-paper` (wood-pulp 2 → paper 1), workbench `craft-oven-gloves` (clay 2 + gravel 2 → oven-gloves 1), furnace `smelt-iron` (iron 1 + charcoal 1 → iron-ingot 1), furnace `fire-brick` (clay 2 → brick 4), hand `build-primitive-blast-furnace` (brick 8 + iron-ingot 2 → installs primitive-blast-furnace), primitive-blast-furnace `pbf-smelt-iron` (iron 3 + coke 1 → iron-ingot 3, batch — the coke consumer), six workbench tool recipes (iron-ingot 2 + wood 2 → tool 1, one per tool incl. crowbar), workbench `grind-redstone` (redstone-ore 1 → redstone-dust 2, requirement: fact `q-t0-tools` — the hammer gate rides the tools quest fact because `emitsFactIds` is validated against goal ids only).
- **FR-010**: The `mine-iron` source gate is extended **additively** with an `any` term `{ kind: "fact", id: "q-t0-copper-sky" }` (iron opens at the Copper Sky, Iron Curtain milestone, matching the GTNH iron-before-bronze order); existing terms (`q-bronze`, legacy) are preserved verbatim.
- **FR-011**: Simplified pickaxe recipes (owner directive #2): workbench `craft-flint-pick` (flint 3 + wood 2 → flint pickaxe) and `craft-copper-pick` (copper-ingot 3 + wood 2 → copper pickaxe), single-step, no tool-head pipeline, no pattern items. "Sticks" are the existing `wood` resource (the game has no stick item — documented shortcut). The vein-side ladder (`src/content/veins.ts`) is untouched.
- **FR-012**: The existing 12 quests MUST remain byte-identical (ids, titles, descriptions, rewards, glyphs, chapters, objectives, prerequisite chains) and the existing recipes/sources/gates keep their behavior; the only edit to existing content is the additive `mine-iron` gate term (FR-010).
- **FR-013**: Save compatibility: no steam save version bump, no migration. New facts/resources/machines load additively-safe per the verified `deserializeSteamState` path (FR verified in User Story 4).

**Validation & gates**

- **FR-014**: `validateQuestRegistry(QUESTS)` MUST return `[]` for all 36 quests, and `validateSteamContent(steamContent)` MUST return `[]` — including every new goal reachable from an empty profile, every new machine installable, every new recipe runnable, and no circular gates.
- **FR-015**: Any UI-surface change (quest book chapter nav with a fourth chapter, 24-row ledger scrolling, hidden Objectives section for milestones) MUST clear the `/frontend-design` gate (Constitution XII) before implementation begins.
- **FR-016**: **Mockup fidelity check (final requirement)**: because the quest book mockup exists (`designs/quest-book.html`, `designs/quest-book.pxo`), the finished feature MUST pass an element-by-element fidelity check against the mock — chapter nav entries and completion counts, quest rows (glyph / name / status stamp), detail hero (chapter label, title, stamp, icon plate), description, "Requires …" line, Objectives rows with clamped progress, Rewards paragraph, Back-to-quests link, focus trap and Escape close — with the Stone Age chapter integrated in the mock's visual language, at the reference widths (1440 / 959 / 470 / 365). Any deviation from the mock's visual language requires designer sign-off; `designs/` stays read-only.
- **FR-017**: Zero code comments (owner rule — supersedes the `ponytail:` marker convention for this diff); tests are authored for CI only (no local test runs per owner policy).
- **FR-018**: The combat-regex UI gate stays green (no combat vocabulary in rendered UI), and no countdowns/buried goals are introduced — every Tier 0 objective is visible in the book from the start (Constitution: objectives always visible).

### Key Entities

- **QuestDef (existing shape, extended registry)**: the 24 new entries — see the quest table below; this IS the data model the task asks for (id, title, description, prerequisites in depth order, required items via objectives, reward).
- **New content entries**: resources (FR-006), sources (FR-007), stations (FR-008), recipes (FR-009/FR-011) — declarative data riding the existing seams.
- **Facts**: 24 new quest ids (`q-t0-*`) in `state.facts`; no non-goal facts are emitted (tool crafts emit nothing — the tools quest fact gates grinding instead).
- **Milestone quests**: zero-objective quests (4) that auto-complete on unlock.

## The 24 Quests — data model table

Depth = GTNH depth order. Prereq column lists prerequisite **fact ids** (existing quests by bare id, new quests by `q-t0-` id). "Required" marks each item/mechanic **(E)** = exists today, **(N)** = added by this feature. Targets are game-scale adaptations of the GTNH counts (tuning constants — see Open Questions).

| # | Depth | id | GTNH title | Prereq | Required (GTNH → adapted) | Reward text | Glyph |
|---|---|---|---|---|---|---|---|
| 1 | 0 | `q-t0-sand` | Sand: The Gathering | — | sand ×8 (N source `forest-sand`; GT 128) | "8 sand banked — coke oven bricks are within reach." | ore |
| 2 | 0 | `q-t0-clay` | Clay: The Gathering | — | clay ×8 **(E** source `forest-clay`; GT clay_ball 128) | "8 clay banked — bricks, buckets and gloves await." | ore |
| 3 | 1 | `q-t0-coke-oven` | Getting (Char)coal | `q-t0-sand` | install coke-oven ×1 (N bricks ← clay 2 + sand 2; GT: 108+108 bricks, furnace, oven, 25 casings — casings dropped) | "Coke oven installed. Coal smelts into coke." | furnace |
| 4 | 2 | `q-t0-coke-fuel` | Finally, Some Powerful Fuel | `q-t0-coke-oven` | coke ×4 (N recipe `coke-oven-coke` ×4 batches; GT charcoal 4 — game coke fills the fuel role and feeds the PBF) | "4 coke — fuel for the primitive blast furnace." | furnace |
| 5 | 3 | `q-t0-copper-sky` | Copper Sky, Iron Curtain | `q-t0-coke-fuel` | **milestone** (no GTNH tasks) | "The iron curtain lifts — iron can be mined." | ore |
| 6 | 6 | `q-t0-basic-processing` | Basic Processing | `q-t0-copper-sky` | stone ×8 **(E** source `mine-stone`; GT cobblestone 25) | "8 stone banked for the processing works." | ore |
| 7 | 7 | `q-t0-mortar` | Macerator v0.1 Alpha | `q-t0-basic-processing` | craft mortar ×1 (N recipe `craft-mortar`: stone 8 + flint **(N** source `forest-flint`; GT metatool 24) | "Mortar installed — the hand-cranked macerator equivalent." | bench |
| 8 | 8 | `q-t0-barrel` | Something to Carry Liquids | `q-t0-mortar` + `q-t0-clay` | fired clay bucket ×1 (N recipes `craft-clay-bucket` + `fire-clay-bucket`; GT unfired+fired buckets) | "A fired clay bucket — something to carry liquids." | bench |
| 9 | 9 | `q-t0-paper` | Book Parts | `q-t0-barrel` | wood-pulp ×4 (N lathe `lathe-pulp` ×2 batches; GT 64) + paper ×2 (N `craft-paper`; GT 16 from sugar cane — pulp substitutes) | "4 pulp and 2 paper — the book parts are yours." | book |
| 10 | 12 | `q-t0-upgrade` | Upgrade 2.0 | `q-t0-copper-sky` (GT second prereq "Your First Tool" dropped — Tinkers) | stone ×32 **(E** `mine-stone`; GT cobblestone 256) | "32 stone banked for the upgrade works." | ore |
| 11 | 12 | `q-t0-cotton` | Cotton, Cotton and More Cotton | `q-t0-upgrade` (GT prereq "Cow Tipper" dropped) | **milestone** — no farming/fiber system in the game (GT barley 5 + string 3); substitution flagged in Open Questions | "Field notes kept — fiber craft waits for a brighter era." | wood |
| 12 | 13 | `q-t0-iron` | Getting Iron | `q-t0-upgrade` | iron-ingot ×8 (N recipe `smelt-iron` **(E** furnace; iron ×8 via `mine-iron` — gate extended by FR-010; GT 72) | "8 iron ingots — the tool metal is secured." | ingot |
| 13 | 13 | `q-t0-zinc` | Options For Finding Zinc | `q-t0-upgrade` | **milestone** (no GTNH tasks; no zinc in the game's material table — out of scope, documented) | "Guidance noted — zinc lies beyond the Stone Age." | ingot |
| 14 | 13 | `q-t0-redstone` | Redstone | `q-t0-upgrade` | redstone-ore ×8 + cinnabar ×4 + ruby ×2 (N sources `mine-redstone`/`mine-cinnabar`/`mine-ruby`; GT raw 64/32/16 + ore blocks dropped) | "8 redstone ore, 4 cinnabar and 2 ruby gathered." | ore |
| 15 | 13 | `q-t0-copper` | Copper | `q-t0-upgrade` | copper-ingot ×8 **(E** recipe `smelt-copper` **(E** `mine-copper`; GT 48) | "8 copper ingots from the smelts." | ingot |
| 16 | 13 | `q-t0-tin` | Tin | `q-t0-upgrade` | tin-ingot ×4 **(E** recipe `smelt-tin` **(E** `mine-tin`; GT 16) | "4 tin ingots from the smelts." | ingot |
| 17 | 13 | `q-t0-gloves` | Don't Burn Your Fingers! | `q-t0-cotton` | oven-gloves ×1 (N recipe `craft-oven-gloves`: clay 2 + gravel 2 — GT leather/string/woven-cotton unavailable in-game; substitution flagged in Open Questions) | "Oven gloves crafted — hot brick handling is safe." | bench |
| 18 | 14 | `q-t0-bronze` | Making Bronze | `q-t0-copper` + `q-t0-tin` | bronze-ingot ×4 **(E** recipe `alloy-bronze` 1 batch; GT mortar dust 32 + PBF ingots 32 — simplified to the existing furnace alloy) | "4 bronze ingots from the alloy batch." | ingot |
| 19 | 14 | `q-t0-tools` | Important Tools | `q-t0-iron` | hammer + wrench + file + screwdriver + saw ×1 each (N: 5 workbench recipes, iron-ingot 2 + wood 2, single-step — no GT head pipeline; five objective rows) | "Hammer, wrench, file, screwdriver and saw crafted." | pick |
| 20 | 15 | `q-t0-redstone-grind` | Redstone, Early Game Processing | `q-t0-tools` + `q-t0-redstone` | redstone-dust ×8 (N recipe `grind-redstone` — hammer grinding in the crafting grid, gated on `q-t0-tools`; GT: crushed 64 + impure 64 + dust 64 + cauldron/water-bucket — crushed/impure/cauldron steps dropped) | "8 redstone dust ground from ore." | furnace |
| 21 | 15 | `q-t0-hammer` | When All You Have is a Hammer... | `q-t0-tools` | **milestone** (no GTNH tasks) | "Milestone noted — the hammer is in hand." | pick |
| 22 | 15 | `q-t0-crowbar` | Got a Flat Tire? | `q-t0-tools` | crowbar ×1 (N workbench recipe, iron-ingot 2 + wood 2; no tires exist in-game — flavor kept) | "Iron crowbar crafted." | pick |
| 23 | 15 | `q-t0-coins` | Coins! Coins! Coins! | `q-t0-tools` | **milestone** — no vending/economy in the Steam MVP (GT vending machine + 5 casings); substitution flagged in Open Questions | "Ledger noted — commerce waits for a market era." | ingot |
| 24 | 16 | `q-t0-proceed` | You Shall Proceed | `q-t0-bronze` + `q-t0-tools` + `q-t0-hammer` | install primitive-blast-furnace ×1 (N: `fire-brick` furnace recipe → brick 8 + iron-ingot 2 → `build-primitive-blast-furnace`; GT task list includes the PBF itself — bricks/plates/macerator-casing tasks dropped) | "Primitive blast furnace installed — Tier 0 complete; the steam era awaits." | book |

**Chapter placement**: the Stone Age block is inserted in `QUESTS` **after the four Metallurgy quests and before the four Steam Power quests** (GTNH-faithful: Tier 0 completes before the steam era; "You Shall Proceed" hands off to Steam Power). Chapters derive from first-appearance order, so the nav reads Handwork → Metallurgy → Stone Age → Steam Power. The table order above is the order **within** the Stone Age block; the block's position in `QUESTS` is the placement decision (Open Question 1).

**Quest descriptions (adapted, one sentence each — the `description` field of the data model)**:

1. `q-t0-sand`: "Sand is the Stone Age's root — gather it from the forest floor for bricks and glasswork."
2. `q-t0-clay`: "Clay lines the riverbanks. Dig it for bricks, buckets and heat-proof gloves."
3. `q-t0-coke-oven`: "Fire clay-and-sand bricks and build the Coke Oven — the dreamcraft chain that turns coal into fuel."
4. `q-t0-coke-fuel`: "Run coke batches in the oven. Coke burns hotter than charcoal and feeds the blast furnace."
5. `q-t0-copper-sky`: "Word travels: with fuel banked, the curtain on iron lifts. Copper and tin await the pick."
6. `q-t0-basic-processing`: "Bank loose stone from the pit face — every Stone Age machine starts as rubble."
7. `q-t0-mortar`: "Carve a mortar from stone and flint — the hand-cranked equivalent of a macerator."
8. `q-t0-barrel`: "Shape a clay bucket and fire it in the furnace to finally carry liquids."
9. `q-t0-paper`: "Turn wood into pulp at the lathe and press paper — the parts of a book."
10. `q-t0-upgrade`: "Haul bulk stone for the upgrade works. The crafting table wants a wider bench."
11. `q-t0-cotton`: "Field notes: fiber and cotton belong to a farming era this world has not yet reached."
12. `q-t0-iron`: "Smelt iron ore into ingots — the metal of tools, crowbars and blast-furnace bricks."
13. `q-t0-zinc`: "Guidance: zinc lies beyond the Stone Age. Prospect later, when the veins run deeper."
14. `q-t0-redstone`: "Mine redstone ore, cinnabar and ruby — the deep veins' glittering trio."
15. `q-t0-copper`: "Smelt copper ore into ingots. The first half of bronze starts here."
16. `q-t0-tin`: "Smelt tin ore into ingots. The second half of bronze starts here."
17. `q-t0-gloves`: "Craft clay-and-grit mitts so hot Coke Oven bricks can be handled safely."
18. `q-t0-bronze`: "Alloy copper and tin into bronze — the age's first true metal."
19. `q-t0-tools`: "Forge the five hand tools — hammer, wrench, file, screwdriver and saw — from iron and wood."
20. `q-t0-redstone-grind`: "Grind redstone ore at the crafting table, hammer in hand, into fine dust."
21. `q-t0-hammer`: "A milestone: with a hammer in hand, every grinding recipe opens."
22. `q-t0-crowbar`: "Forge an iron crowbar. No tires exist here yet — but something will need prying someday."
23. `q-t0-coins`: "Ledger notes: coins and commerce belong to a market era this world has not yet reached."
24. `q-t0-proceed`: "Fire bricks, build the Primitive Blast Furnace and pass the Tier 0 gate. The Steam Age awaits."

**Simplified pickaxe recipes (owner directive #2 — content, not quest objectives)**: `craft-flint-pick` (flint 3 + wood 2) and `craft-copper-pick` (copper-ingot 3 + wood 2) at the workbench — the GTNH "material head row + sticks" shape (`MMM / S / S`) collapsed to a single step with `wood` as the stick material. Tier 0 order: Flint first, then Copper, matching the vein ladder's first two rungs (Flint pickaxe "01-Copper", Copper pickaxe "02-Iron"). No pickaxe quest exists (the GTNH tool quest was Tinkers' and is removed).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh profile's quest book shows 36 quests across 4 chapters; the Stone Age chapter lists exactly 24 rows in table order with counts `0/24`, and the two root quests Available while the other 22 are Locked with correct required titles.
- **SC-002**: A scripted fresh-profile run completes all 24 quests with zero dead ends: every quest's prerequisite chain is provable and every objective's source/recipe/station is reachable from an empty profile (content validators return `[]`).
- **SC-003**: Zero Tinkers' Construct strings, items or stations exist in the registry, content or rendered UI (grep + combat/Tinkers regex gate green).
- **SC-004**: The 12 existing quests are byte-identical after the change (registry diff limited to additive entries + the FR-010 gate term), and a pre-feature v22 save loads with zero console warnings and unchanged facts.
- **SC-005**: The element-by-element mockup fidelity check (FR-016) passes at 1440 / 959 / 470 / 365 px with the Stone Age chapter integrated; no horizontal overflow anywhere.
- **SC-006**: Tier 0 content contains no powered machine (zero references to macerator/assembler/electric-furnace/electric-blast-furnace/mixer stations or recipes) and no new utility.
- **SC-007**: A player walking the chain from a fresh profile reaches 24/24 without guidance outside the quest book (objectives visible from frame one — no buried goals or countdowns).

## Assumptions

- **GTNH bulk counts are rescaled to game scale**: existing quest targets are 1–2 items; the adapted targets in the table (2–32) keep the "bank a bulk material" feel without GTNH grind lengths. All targets are tuning constants in content data, adjustable in one place.
- **Substitutions for unavailable systems**: the game has no farming, mobs, leather, fiber or vending economy. Cotton/Coins become milestones; gloves are clay-and-gravel mitts; paper comes from wood pulp (lathe) instead of sugar cane; the crowbar is flavor only. These are the minimal honest adaptations — flagged for owner confirmation.
- **Milestones use the engine's existing zero-event auto-complete behavior**; no engine change is made to support them.
- **Hammer gating rides the `q-t0-tools` fact** (all five tools crafted) rather than a hammer-only fact, because `emitsFactIds` is validated against goal ids and tool crafts are not quests.
- **Bronze reuses the existing furnace `alloy-bronze`** rather than adding the GTNH mortar-dust + PBF two-step; the Mortar ships as the Macerator-quest station (install-only in Tier 0), and the PBF ships at the capstone with its bulk-iron recipe as the coke consumer.
- **Vein-side content is untouched**: the coal-era pickaxe ladder, vein materials and Forest vein rows keep their current behavior; all new content is steam-side.
- **Glyph reuse only**: no new glyph art is authored; the 8 existing masks cover the 24 quests (assignment in the table; implementer may swap within the existing set).
- **Tests are authored for CI only** (owner policy); no local test runs. Zero code comments (owner rule).

## Open Questions for Owner

1. **Chapter placement**: insert "Stone Age" between Metallurgy and Steam Power (proposed — GTNH-faithful handoff at "You Shall Proceed"), or append it after Steam Power (zero nav churn for existing chapters)? Registry order controls the nav.
2. **Cotton / Gloves / Coins substitutions**: proposed — Cotton and Coins become zero-objective milestones; oven gloves become a clay+gravel craft. Alternative for Coins: a copper-coin craft at the lathe. Confirm or redirect.
3. **Target numbers**: proposed game-scale targets (sand 8, clay 8, stone 8/32, coke 4, copper 8, tin 4, iron 8, redstone ore 8/4/2, dust 8, pulp 4, paper 2). Keep, or supply owner numbers?
4. **Simplified pickaxes**: should `craft-flint-pick` / `craft-copper-pick` gate anything (today the steam mine sources gate on the stone-pick fact `q-pick`), or ship as optional crafts only? And confirm the 3-material + 2-wood shape vs the vein ladder's existing 5-material inputs (vein side stays untouched either way).
5. **Spec number collision**: `033-furnace-pure-a-recipes` already exists on `main`; this spec took `033` per the dispatch instruction (the repo has duplicate-number precedent: two `031` specs). Rename to the next free number if the owner prefers.