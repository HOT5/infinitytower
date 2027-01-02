# Feature Specification: MC 1.7.10 Core Engine Rebuild — Vanilla Base Mechanics + GTNH Content Layer

**Feature Branch**: `HOT5/258-mc1710-core-engine`

**Created**: 2027-01-02

**Status**: Draft

**Input**: User description: "MC 1.7.10 core engine rebuild: vanilla base mechanics + GTNH content layer. New core engine written from scratch in staged PRs; vanilla Minecraft 1.7.10 mechanics form the base ruleset, GTNH data sources supply the content (GTNH wins on conflict). Initial scope: crafting table, furnace smelting + fuel, mining with pickaxe tiers/hardness/drop tables, vanilla tools and armor, basic mobs with vanilla loot, inventory/item stacks. Excluded: world generation, redstone, hunger, dimensions. Panel-based combat modeling MC 1.7.10 damage/armor formulas. Progression backbone: the GTNH questbook (3,841 quests, Tier 0 Stone Age → Tier 12). Fullscreen UI rebuild in the current design language (visual mockups pending). Cutover removes the shipped engine, src/engine/next/, and the compat layer; parity is not a goal. New save format, all profiles start fresh."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Mine stone-age resources with vanilla semantics (Priority: P1)

The player opens the game on a fresh profile and mines. Mining obeys vanilla Minecraft 1.7.10 mechanics: a block has a hardness, the equipped pickaxe tier decides whether the block drops anything (stone needs a wooden pickaxe or better, ores need their required tier), and drops follow vanilla drop tables (coal ore drops coal, iron ore drops the ore item, stone drops cobblestone unless shifted by silk-free vanilla rules). Pickaxes wear down: every block broken costs durability, and a broken tool is gone until repaired or replaced.

**Why this priority**: Mining is the entry point of the whole game and the base ruleset everything else stands on. Without vanilla-correct mining semantics — tier gates, hardness, drop tables, durability — there is no Stone Age and no progression.

**Independent Test**: On a fresh profile, hand-mine and tool-mine a set of authored blocks; verify tier gates block drops below the required pickaxe tier, drops match the vanilla drop table for each block, and durability decrements per break until the tool breaks. Deliverable standalone: mining works end to end on its own data.

**Acceptance Scenarios**:

1. **Given** a fresh profile with no tools, **When** the player mines a stone block by hand, **Then** nothing drops (vanilla tier gate: stone requires a pickaxe).
2. **Given** a wooden pickaxe, **When** the player mines stone, **Then** cobblestone drops and the pickaxe loses one durability point.
3. **Given** an iron pickaxe, **When** the player mines iron ore, **Then** the vanilla drop resolves (ore item, not the block) within the authored drop-table bounds.
4. **Given** a pickaxe at 1 durability, **When** the player breaks one more block, **Then** the tool is removed from the inventory and the break still completes.
5. **Given** the same seed and the same mining action sequence, **When** replayed from a fresh profile, **Then** every drop and durability outcome is identical.

---

### User Story 2 - Craft and smelt with vanilla furnace/crafting semantics (Priority: P1)

The player places items in a crafting table and gets vanilla 1.7.10 shaped and shapeless results (planks from logs, sticks, torches, the stone → wooden → stone-tool ladder). The player loads a furnace with ore and fuel; fuel has vanilla burn times (coal smelts 8 items per unit, planks 1.5 items each as fractions of one fuel unit burn), smelting consumes fuel over time, and outputs follow the vanilla smelting table (iron ore → iron ingot, sand → glass). Where GTNH data replaces or overrides a vanilla recipe, the GTNH recipe is what the player gets.

**Why this priority**: Crafting and smelting are the second half of the Stone Age loop and the first GTNH extension surface — the machine/recipe data pipeline must work on vanilla semantics before any GTNH machine tier is added.

**Independent Test**: Author a small vanilla recipe/fuel/smelting table, run the full wood → planks → sticks → crafting ladder and one furnace smelt with a measured fuel burn, and verify results and consumption match the authored 1.7.10 values exactly. Deliverable standalone: the crafting/furnace surface works before any GTNH machine exists.

**Acceptance Scenarios**:

1. **Given** logs in the crafting grid, **When** the shapeless recipe resolves, **Then** planks are produced in the vanilla 1.7.10 count.
2. **Given** a shaped recipe laid out correctly, **When** crafted, **Then** the vanilla result is produced; a wrong layout produces nothing.
3. **Given** iron ore and one coal in a furnace, **When** smelting runs, **Then** one iron ingot is produced and the coal's burn time is consumed proportionally (fractional burn tracked, not per-item granularity).
4. **Given** a recipe where GTNH data conflicts with the vanilla value, **When** the recipe resolves, **Then** the GTNH value wins and the vanilla value is never applied.
5. **Given** fuel runs out mid-smelt, **When** the tick resolves, **Then** smelting pauses with the in-progress item retained and resumes when fuel is added.

---

### User Story 3 - Inventory, item stacks, tools and armor behave like vanilla (Priority: P1)

Items live in stacks with vanilla stacking rules (stack size 64 for most items, 16 for ender pearls-ish exceptions per authored data, tools/armor stack to 1). Every item has an identity: display name, icon, stack size, and — for tools and armor — a durability that decrements on use. Vanilla tool tiers (wooden → stone → iron → diamond → gold, plus GTNH-added materials later) define mining speed gate, harvest tier, and durability per authored data. Armor reduces incoming damage per the vanilla formula once combat is live.

**Why this priority**: Every other system reads and writes the inventory; stack semantics and durability are the substrate the mining, crafting, combat, and loot systems all depend on.

**Independent Test**: Create stacks of each kind (bulk, tools, armor), split/merge them, consume durability to zero on a tool, and verify identity, stack limits, and removal match authored vanilla data. Deliverable standalone: inventory works before any mob or machine exists.

**Acceptance Scenarios**:

1. **Given** 70 identical items in a 36-slot inventory, **When** they are added, **Then** they occupy two stacks (64 + 6) respecting the authored stack size.
2. **Given** two identical tools, **When** they are merged, **Then** tools do not stack (stack size 1) and remain separate entries.
3. **Given** a tool at full durability, **When** it is used to its last point, **Then** it is removed from the inventory on the next use.
4. **Given** an item obtained from two different sources (mine drop, mob loot, craft), **When** both land in the inventory, **Then** they merge into one stack if the item identity matches.

---

### User Story 4 - Progress through the GTNH questbook (Priority: P2)

The Questbook screen lists the GTNH questbook chapters — "Tier 0 - Stone Age" through "Tier 12", 3,841 quests from the committed quest dataset. Quests are always visible (no hidden countdowns or buried goals); completing a quest's objectives (mine X, craft Y, smelt Z) marks it done and unlocks the next quests in the chapter. The questbook is the progression backbone: it tells the player what to build next and gates nothing that is not itself a quest objective.

**Why this priority**: The questbook is the agreed progression backbone (owner decision 2027-01-02) and the source that drives which GTNH machines and tiers get authored next — but the base game must be playable before quest gating matters.

**Independent Test**: Load the committed quest dataset, browse chapters Tier 0 → Tier 12, complete the Stone Age chapter's first quests by performing their objectives in the base systems, and verify completion state persists across a save/reload. Deliverable standalone: quest browsing and completion work against whatever systems exist.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **When** the player opens the Questbook, **Then** all chapters from "Tier 0 - Stone Age" through "Tier 12" are browsable with their quest lists.
2. **Given** a quest whose objective is "craft a crafting table", **When** the player crafts one, **Then** the quest is marked complete without further input.
3. **Given** a completed quest, **When** the profile is reloaded from save, **Then** completion state is preserved.
4. **Given** any quest, **When** displayed, **Then** its objectives and rewards are fully visible (no buried or countdown goals — constitution invariant).

---

### User Story 5 - Fight mobs in panel combat with MC 1.7.10 formulas (Priority: P2)

The Combat screen presents encounters as panels: the player picks a target and attacks (click or auto-attack toggle). Damage per hit follows the MC 1.7.10 model — weapon damage, critical hits, armor reduction — resolved deterministically from the seeded RNG. Mobs have vanilla health, damage, and armor values; killing a mob rolls its vanilla loot table into the inventory. Equipment tiers (weapon/armor the player wears) feed the same formulas. No real-time movement, no world: encounters are authored panels.

**Why this priority**: Owner decision 2027-01-02 confirms panel-based combat as in scope; it is the loot source for early materials (strings, bones, rotten flesh, slimeballs) and the armor/tool consumption sink. It ranks below the base loop because the base systems must exist for combat formulas to read from.

**Independent Test**: Author one passive and one hostile mob with vanilla 1.7.10 stats and loot; run a click-attack encounter and an auto-attack encounter; verify damage numbers against hand-computed 1.7.10 formula values for the equipped weapon/armor, and verify loot rolls land in the inventory within authored bounds. Deliverable standalone: combat works on authored mob data before the full mob roster exists.

**Acceptance Scenarios**:

1. **Given** a wooden sword and a zombie encounter, **When** the player attacks, **Then** each hit's damage matches the 1.7.10 weapon-damage/crit/armor-reduction computation for the authored stats.
2. **Given** auto-attack enabled, **When** the encounter runs, **Then** attacks resolve on the authored tick cadence with no wall-clock dependency.
3. **Given** a mob reduced to zero health, **When** the kill resolves, **Then** its vanilla loot table rolls into the inventory within authored min–max bounds.
4. **Given** the player wears armor, **When** the mob attacks back, **Then** incoming damage is reduced per the vanilla armor formula.
5. **Given** the same seed and action sequence, **When** replayed, **Then** every hit, crit, and loot roll is identical.

---

### User Story 6 - Harvest passive mobs and hostile loot as resource sources (Priority: P3)

Passive mobs (cow, pig, sheep, chicken) drop their vanilla loot (raw meat, leather, wool, feathers, eggs) when killed; hostile mobs (zombie, skeleton, spider, creeper) drop theirs (rotten flesh, bones, string, gunpowder) plus XP-free authored rewards. Mob loot tables are data entries — adding a mob is one data entry plus its icon, never an engine edit.

**Why this priority**: Extends the combat/loot system into a resource channel; valuable early-game food/materials source but not on the critical path of the base loop.

**Independent Test**: Kill one authored passive and one authored hostile mob; verify drops match their vanilla loot tables and that a newly authored mob entry appears with zero engine changes. Deliverable standalone: loot tables work per-mob.

**Acceptance Scenarios**:

1. **Given** a cow encounter resolved, **When** loot rolls, **Then** vanilla cow drops (raw beef, leather) land in the inventory within authored bounds.
2. **Given** a new mob data entry authored, **When** the game runs, **Then** it is available with no resolver or engine edit.

---

### User Story 7 - Start fresh, save, and configure (Priority: P3)

Every profile starts on a brand-new save in the new format — no migration from any old save. A corrupt or unknown save never crashes: the game starts fresh with a console warning. The Settings screen exposes the existing toggles (sound, autosave cadence) adapted to the new build. The fullscreen UI keeps the current game's design language; visual layout is pending the UI designer's mockup selection, and every screen follows Forest order (title → scene → content).

**Why this priority**: Persistence and settings are what make the rebuild a shippable game rather than a demo; they rank last only because the systems they persist must exist first.

**Independent Test**: Play, save, reload, and verify state round-trips; drop a malformed save and verify a fresh start with no crash; toggle settings and verify they persist. Deliverable standalone: save/settings work for whatever state exists at the time.

**Acceptance Scenarios**:

1. **Given** a profile mid-game, **When** the player reloads, **Then** inventory, quest completions, tool durability, and fuel state are exactly restored.
2. **Given** a save in an unknown or corrupt format, **When** the game loads, **Then** it starts a fresh profile with a console warning and no UI error.
3. **Given** an old-format save (coal v21, steam v30, vein v4), **When** the new build loads it, **Then** it is treated as unknown and the player starts fresh (no migration, per owner decision).

---

### Edge Cases

- **Tier gate with no pickaxe at all**: hand-mining any block that requires a tool drops nothing but still consumes the action; the block is not consumed from the mine node.
- **Durability zero mid-action**: the break completes, the tool is removed, and the drop is still granted (vanilla order: drop then break).
- **Fuel fractional burn**: smelting pauses exactly when burn time expires mid-item; the partial item is retained, not lost or doubled.
- **Recipe ambiguity**: if both a vanilla and a GTNH recipe produce the same item from the same inputs, GTNH wins and the vanilla entry is suppressed at data-load time (validator rejects duplicate conflicting entries).
- **Inventory full during drops/loot**: overflow items are either queued per authored rule or dropped (the plan decides; the spec requires the behavior to be authored data, deterministic, and never silently deleted).
- **Auto-attack with no target**: the toggle idles with no RNG consumption (determinism preserved across idle ticks).
- **Quest objective already satisfied before quest visibility**: completing an objective that a later-visible quest requires still counts once the quest is visible (completion is recorded against the objective, not the click).
- **Stack merge across sources**: items from mine, craft, and loot merge by item identity; durability-bearing items never merge.
- **Corrupt save mid-write**: a partially written save loads as unknown → fresh start; the write is atomic enough that a reload never sees a torn state.

## Requirements *(mandatory)*

### Functional Requirements

**Vanilla base ruleset (MC 1.7.10 semantics)**

- **FR-001**: The game MUST implement vanilla MC 1.7.10 crafting: shaped and shapeless recipes with exact 1.7.10 inputs/outputs, resolved deterministically from authored recipe data.
- **FR-002**: The game MUST implement vanilla furnace smelting with fuel burn times: fuel consumes over time at vanilla burn durations, smelt progress is tracked per-item with fractional burn, and outputs follow the vanilla smelting table.
- **FR-003**: The game MUST implement vanilla mining semantics: block hardness governs break effort, pickaxe/material tier gates drops (a block drops nothing below its required tier), and drops follow vanilla drop tables per block.
- **FR-004**: The game MUST implement vanilla tool and armor tiers with durability: tools wear per use and are removed at zero durability; armor pieces reduce incoming damage per the vanilla armor formula.
- **FR-005**: The game MUST implement inventory and item stacks: vanilla stack sizes (64 default, 16 and 1 exceptions per authored data), stack merge/split by item identity, and durability-bearing items never stacking.
- **FR-006**: The game MUST implement basic mobs — passive and hostile — with vanilla 1.7.10 stats (health, damage, armor where applicable) and vanilla loot tables as data entries.
- **FR-007**: The game MUST implement panel-based combat modeling MC 1.7.10 damage formulas: weapon damage, critical hits, and armor reduction, resolved from the seeded RNG; click attack and an auto-attack toggle on an authored tick cadence; no real-time movement or world simulation. Loot on kill rolls the mob's vanilla loot table into the inventory.

**GTNH content layer**

- **FR-008**: GTNH data sources MUST supply content: recipes, machine stats, quests, and ore-processing chains. Where GTNH data conflicts with a vanilla value, GTNH wins; the conflict rule is enforced at data-load validation, not at runtime.
- **FR-009**: GTNH machines and higher tiers MUST be addable progressively after the base set, guided by the questbook: each new machine/tier is a data entry (plus at most one small pure effect handler), never an engine edit (Constitution II).
- **FR-010**: The progression backbone MUST be the GTNH questbook: chapters "Tier 0 - Stone Age" through "Tier 12" (3,841 quests) sourced from the committed quest dataset, with objectives always visible and completions persisted.

**Data sourcing**

- **FR-011**: Recipe and quest content MUST be sourced from the owner-sanctioned datasets: gtnh-recipe-browser committed data (public/store recipe shards decoded via the gtnh-nei decoder; public/quests) and questbook-vault (quests.json, 3,841 quests / 50 chapters). No recipe or quest value may be hand-typed into engine code.
- **FR-012**: The vanilla base set (smelting, fuel burn times, crafting recipes, block hardness, drop tables, tool/armor stats, mob stats and loot) MUST be delivered as curated vanilla 1.7.10 tables committed to the repo, derived from public vanilla references (wiki / decompiled sources) and from GTNH data wherever GTNH simply kept vanilla behavior. This is the main data gap (see Assumptions); the sourcing method MUST be pinned in the plan before implementation tasks are written.
- **FR-013**: All content data MUST be load-time validated: unknown item references, duplicate conflicting recipes, out-of-range values, and mob/loot tables referencing missing items MUST fail validation with a clear error, never silently load.

**Engineering invariants (constitution applies)**

- **FR-014**: The simulation core MUST be pure and deterministic: time arrives as a parameter, randomness only via the seeded RNG threaded through state, no `Math.random()` and no `Date.now()` under the engine (Constitution IV). Same seed + same action sequence → identical outcomes, including combat hits and loot.
- **FR-015**: All unbounded gameplay quantities MUST be Decimal via the project's decimal wrapper (Constitution III).
- **FR-016**: New mechanics MUST land as data + one pure handler behind a generic seam; the resolver/mining loop MUST NOT need editing to add content (Constitution II). The kernel + contracts shape from the Item 247 audit is the reference design input.
- **FR-017**: The rebuild MUST proceed in staged PRs on branches stacked from origin/main, each stage independently shippable and reviewable; the old layers (`src/engine/` shipped, `src/engine/next/`, `src/state/compat.ts`) are removed only at final cutover. Behavior parity with the shipped game is NOT a goal — the parity oracle retires.
- **FR-018**: Saves MUST use a new format with no migration: all profiles start fresh; unknown/corrupt/old-format saves load as a fresh profile with a console warning and never crash the UI (Constitution V/IX adapted to the owner's no-migration decision).

**UI**

- **FR-019**: The UI MUST be a fullscreen rebuild in the current game's design language, defining these screens functionally: Mining, Crafting/Furnace workbench, Combat, Questbook, Inventory, Settings. Visual design is pending mockup selection (UI designer track, 5–6 variants); every screen renders in Forest order (title → scene → content) and passes the element-by-element mockup-vs-game check before done (Constitution IX / owner rule).
- **FR-020**: The combat-regex smoke gate and the constitution's "no combat" clause MUST be reconciled before combat ships: owner decision 2027-01-02 (panel-based combat is in scope) supersedes the legacy clause, and the plan step MUST carry the constitution amendment and gate-wording change as explicit work. Until then, no combat UI text may ship behind the unchanged gate.

### Key Entities *(include if feature involves data)*

- **Item**: An identifiable game object with display name, icon reference, stack size, and optional durability stats. The atomic identity everything else references.
- **ItemStack**: A quantity of one item in the inventory, with durability state when the item is a tool/armor piece. Stacks merge by item identity.
- **Recipe**: A crafting (shaped/shapeless), smelting, or GTNH machine recipe: ordered inputs (items, oredict entries, fluids where applicable) → outputs, with source tag (vanilla | gtnh) and the conflict rule applied at load.
- **Fuel**: An item with a vanilla burn time defining how much smelting it powers; burn is consumed fractionally over ticks.
- **Block**: A mineable entity with hardness, required pickaxe tier, and a drop table (vanilla semantics).
- **Tool / Armor**: An item with tier, durability, and (armor) damage-reduction stats feeding the vanilla formulas.
- **Mob**: A passive or hostile creature with vanilla stats (health, damage, armor) and a loot table; the unit of combat encounters and resource drops.
- **Combat encounter**: An authored panel containing a mob (or group), the player's equipped weapon/armor, and the resolved attack/loot sequence.
- **Quest / Chapter**: A GTNH questbook unit: objectives, completion state, and chapter membership ("Tier 0 - Stone Age" → "Tier 12").
- **Profile / Save**: A fresh-start game state in the new save format: inventory, quest completions, tool durability, fuel/burn state, RNG state, settings.
- **Content catalog**: The committed, load-time-validated data tables (vanilla base tables + GTNH-derived entries) that the engine reads; the single source of truth for all mechanics values.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A fresh profile can complete the full Stone Age ladder — hand-mine wood, craft planks/sticks/table, craft a wooden pickaxe, mine stone, craft stone tools, smelt iron — with 100% of steps matching authored vanilla 1.7.10 values (recipe outputs, tier gates, fuel burn).
- **SC-002**: Replaying any identical seeded action sequence (mining, crafting, smelting, combat, loot) twice yields byte-identical state; 0% of outcomes depend on wall-clock time.
- **SC-003**: Every combat hit's damage matches a hand-computed MC 1.7.10 formula value for the authored weapon/armor/mob stats across 100% of authored test encounters (crits, armor reduction, zero-armor, zero-damage edges included).
- **SC-004**: All 3,841 quests across 50 chapters load from the committed dataset and are browsable in the Questbook with zero hand-typed quest values; load-time validation rejects 100% of injected malformed entries.
- **SC-005**: Adding a new mob, recipe, or machine tier requires zero engine/resolver edits — verified by authoring one of each through data only and observing correct behavior.
- **SC-006**: A corrupt save, an unknown-format save, and an old-format save (coal v21 / steam v30 / vein v4) each load with zero UI errors and a fresh profile plus console warning.
- **SC-007**: All six screens (Mining, Crafting/Furnace, Combat, Questbook, Inventory, Settings) render in Forest order, pass the element-by-element mockup check against the selected design variant, and the full CI gate suite (typecheck, lint, test) is green on the stacked branch.

## Assumptions

- **Owner decisions are settled** (grilling session 2027-01-02): from-scratch rebuild in staged PRs; vanilla base + GTNH content with GTNH winning conflicts; the initial vanilla scope listed in the input; panel-based combat; questbook as progression backbone; fullscreen UI in the current design language; cutover removes old layers; new saves with no migration. This spec does not re-open them.
- **The vanilla data gap is the main risk**: no vanilla MC 1.7.10 smelting/fuel/crafting tables exist locally (GTNH overrides most vanilla recipes; the server jar carries no recipe data). FR-012 pins the sourcing method — curated vanilla tables committed to the repo from public references, cross-checked against GTNH data where GTNH kept vanilla behavior — but the plan step must produce the actual table-extraction work list before tasks are written.
- **Combat supersedes the constitution's no-combat clause**: Constitution v4.0.0 Principle VI forbids combat code and the smoke test gates combat words out of the UI. Owner decision 2027-01-02 explicitly puts panel-based combat in scope. The owner decision wins; FR-020 requires the plan step to carry the constitution amendment and gate-wording reconciliation as explicit work before combat ships. All other constitution invariants (I–IX) apply unchanged.
- **UI visual design is pending**: the UI designer bot is producing 5–6 fullscreen mockup variants (separate track). This spec defines screens functionally only; visual implementation waits for mockup selection, and the Constitution IX gate applies at that point.
- **Excluded scope** (owner decision): world generation, redstone, hunger, dimensions. The game has no world — it is a 2D incremental clicker; mining happens on authored nodes/panels, not a generated terrain.
- **Tests run only in CI** (owner rule): workers never run the suite locally; CI is the counting authority. Every stage's acceptance is verified through CI gates.
- **No code comments anywhere** (owner rule 1): deliberate simplifications are recorded in spec/plan/ledger, never in code.
- **Task decomposition**: per the owner rule, this spec will decompose into many independently implementable tasks (per-system modules, ordered stages), each shippable in its own worker chat. The stage order implied here — inventory/items → mining → crafting/furnace → tools/armor → mobs/loot → combat → questbook → UI screens → save/settings → cutover — is a suggestion for the tasks step, not a constraint.
- **Data sources assumed available and stable**: gtnh-recipe-browser committed datasets (latest manifest 2.9.3-v7, decoded via gtnh-nei), questbook-vault quests.json, and the GTNH 2.9.3 server pack reference at quest-research/serverpack are readable at implementation time.

## Out of Scope

- World generation, terrain, biomes, caves, dimensions — the game has no world.
- Redstone, hunger, thirst, and any real-time movement/combat simulation.
- Migration from any existing save format (coal v21, steam v30, vein v4, envelope v1) — all profiles start fresh.
- Behavior parity with the shipped Steam Age MVP — the parity oracle retires at cutover.
- GTNH machines above the initial vanilla base set — added progressively in later items, guided by the questbook (FR-009).
- Magic systems, bees/forestry/agriculture, space program, and other late GTNH domains beyond the questbook's progression data (per the Item 247 audit verdicts: SKIP/optional ADAPT).
- Visual design implementation — pending mockup selection on the separate UI designer track.