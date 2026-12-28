# Feature Specification: Admin Grant Catalog (Cheat Section in Settings)

**Feature Branch**: `202-admin-cheat-panel`

**Created**: 2026-12-28

**Status**: Draft

**Input**: User description: "An admin/cheat section accessible from the in-game Settings screen. It shows everything obtainable in the game (resources, items, pickaxe tiers/upgrades, research, quests and any other collectible content) organized like a quest book: categorized tabs/sections, quest-book visual style consistent with the existing UI. Actions: grant per category and grant everything at once."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the grant catalog from Settings (Priority: P1)

The player opens the Settings popover in the top bar of the Steam Age screen and selects the new admin section. A panel opens styled like the existing Quest Book: a categorized navigation (one section per grantable category), a list of every obtainable entry in the selected category with its current owned/held state, and a detail pane for the selected entry. Every entry that exists in the game's content is visible; nothing obtainable is hidden.

**Why this priority**: Without a visible, complete catalog there is nothing to grant from; this is the MVP slice and delivers value on its own as a "what can I get / what do I have" reference.

**Independent Test**: Open Settings, enter the admin section, and page through every category; confirm each category lists its full content set and reflects live owned/held counts. Deliverable without any grant action working.

**Acceptance Scenarios**:

1. **Given** a fresh Steam Age profile, **When** the player opens the admin section, **Then** all categories are listed and each shows its complete catalog (resources, vein materials, stations, pickaxes, quests) with owned/held state.
2. **Given** the player has gathered wood, **When** they view the Resources category, **Then** the wood entry shows its current held amount and the rest show zero/none.
3. **Given** the Quest Book is open, **When** the player closes it and opens the admin section, **Then** the admin panel presents the same quest-book visual language (chapter-style navigation, list, detail pane) without reusing quest state.

---

### User Story 2 - Grant a single category (Priority: P2)

From within the admin section, the player presses the category's grant action. Every entry in that category is granted at once: resources are added to the inventory at the standard grant amount, stations are installed (when not already installed), pickaxe tiers are acquired in prerequisite order, and quests in the category are completed in prerequisite order. The result is consistent: after the grant, the game state remains valid, the quest book reflects newly completed quests, and locked content whose gates are now met becomes available.

**Why this priority**: Granting is the core action; per-category granularity lets the player unblock a specific progression stage (e.g. all quests of one chapter) without completing everything.

**Independent Test**: On a fresh profile, grant the Tutorial quest category and the Resources category; verify the quest book shows the 7 tutorial quests completed, the inventory holds the standard amount of each resource, and the save round-trips (export → reload) with the granted state intact.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **When** the player grants the Resources category, **Then** every steam resource entry shows the standard grant amount in the inventory panel.
2. **Given** a fresh profile, **When** the player grants the Tutorial quest category, **Then** all 7 tutorial quests show as completed in the Quest Book and their reward-gated content (e.g. stone gathering) becomes available.
3. **Given** the Stations category where the workbench is already installed, **When** the player grants the category, **Then** the already-installed station is unchanged (no duplicate) and the remaining stations are installed.
4. **Given** a profile with no pickaxes, **When** the player grants the Pickaxes category, **Then** all three tiers are owned in prerequisite order (Flint, then Copper, then Iron).
5. **Given** any grant action, **When** it completes, **Then** the granted state persists through reload and survives save export/import unchanged.

---

### User Story 3 - Grant everything at once (Priority: P3)

The player presses a single "Grant everything" action. All categories are granted in dependency order: resources and materials first, then stations, then pickaxes, then quests chapter-by-chapter in prerequisite order. After the action the profile holds the complete catalog: full inventory, all stations installed, all pickaxe tiers owned, and all 35 quests completed. A confirmation step protects against accidental activation.

**Why this priority**: This is the terminal convenience action; it depends on the per-category grant semantics being correct (US2) and on the catalog being visible (US1).

**Independent Test**: On a fresh profile, confirm and run Grant everything; verify inventory, station, pickaxe, and quest-book state all show the complete catalog, and the game remains playable with no blocked or inconsistent state.

**Acceptance Scenarios**:

1. **Given** a fresh profile, **When** the player confirms Grant everything, **Then** all 35 quests are completed, all 8 stations are installed, all 3 pickaxe tiers are owned, and every resource/material entry holds the standard grant amount.
2. **Given** a partially progressed profile, **When** the player confirms Grant everything, **Then** already-owned/installed/completed entries are unchanged and the remaining ones are granted; no state is lost or duplicated.
3. **Given** the confirmation dialog is open, **When** the player cancels, **Then** nothing changes.

---

### Edge Cases

- Granting a category whose entries are already fully granted is a no-op (idempotent); no duplicate stations, no negative or doubled inventory.
- Granting quests out of prerequisite order (e.g. Grant everything on a fresh profile) must complete quests in dependency order so intermediate gates (station installs, fact requirements) are satisfied before dependent quests.
- The proof quest (`q-first-steam`, multi-stage: batches, ticks, ingot output) must be completed consistently — its objective state and proof counters must agree with a completed quest, not be left half-satisfied.
- Quests whose prerequisites reference removed goal ids (`REMOVED_GOAL_IDS`) or legacy coal access must not block or break a grant.
- Granting while a machine batch or furnace batch is running must not corrupt the running batch; the grant applies and the batch continues or completes normally.
- Grant everything on a profile with a legacy coal carry-over must not corrupt the legacy state (generators, drills, labs, science, researched ids).
- Importing a save that was exported after a grant must reproduce the granted state exactly; a malformed or older-version save must still load without crashing (existing save-compatibility rules).
- The admin section must not appear in the dormant coal-era `MineScreen` shell; it belongs to the routed Steam Age screen only.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Settings popover MUST contain an entry point (button) that opens the admin grant catalog panel.
- **FR-002**: The admin panel MUST present the grantable content organized into categorized sections/tabs: Resources (steam inventory resources), Vein Materials (mineable ore materials), Stations (buildable machines), Pickaxes (tool tiers), and Quests (grouped by quest-book chapter).
- **FR-003**: The catalog MUST list every obtainable entry from the game's content definitions: all 42 steam resources (wood, stone, copper, tin, iron, coal, water, clay, gravel, coal-dust, dirt, charcoal, copper ingot, tin ingot, bronze ingot, gold, science, sand, flint, coke, creosote, wood-pulp, paper, unfired clay bucket, clay bucket, oven gloves, iron ingot, brick, redstone ore, redstone dust, cinnabar, ruby, hammer, wrench, file, screwdriver, saw, crowbar, cotton, leather, string, wool); all 60 vein materials defined in the vein content; all 8 stations (workbench, furnace, steam boiler, steam processor, coke oven, mortar, lathe, primitive blast furnace); all 3 pickaxe tiers (Flint, Copper, Iron); and all 35 quests across the 3 chapters (Tutorial 7, Stone Age 24, Steam Power 4).
- **FR-004**: Each category MUST expose a single "grant category" action that grants every entry in that category at the standard grant amount (see Assumptions).
- **FR-005**: The panel MUST expose a single "Grant everything" action that grants all categories in dependency order (materials → stations → pickaxes → quests by chapter/prerequisite order), behind a confirmation step.
- **FR-006**: Granting a resource or material MUST add the standard grant amount to the player's inventory using the existing inventory state; it MUST NOT remove or overwrite existing holdings beyond adding.
- **FR-007**: Granting a station MUST mark it installed (respecting per-station install limits; an already-installed station is left unchanged). Granting a furnace MUST ensure at least one furnace slot exists.
- **FR-008**: Granting pickaxes MUST acquire tiers in prerequisite order; granting the Pickaxes category owns all three tiers.
- **FR-009**: Granting quests MUST complete them in prerequisite order so that every quest's gates (prerequisite facts, station installs, gather/recipe/pickaxe/proof objectives) end in a consistent completed state; the Quest Book MUST reflect the newly completed quests immediately.
- **FR-010**: All grant effects MUST flow through the existing pure engine command pipeline and the existing save pipeline (autosave on dispatch), so granted state persists and survives export/import with no save-schema change.
- **FR-011**: The admin panel MUST use the quest-book visual style (same panel/chapter-nav/list/detail language and styling family as the existing Quest Book) consistent with the existing UI.
- **FR-012**: The admin section MUST be reachable only from the Settings popover on the routed Steam Age screen; it MUST NOT be exposed in normal gameplay surfaces or the dormant coal screen.
- **FR-013**: Grant actions MUST be deterministic and side-effect free outside the engine state (no randomness, no clock reads inside the engine); repeated identical grants on identical state MUST produce identical results.
- **FR-014**: The catalog content MUST be derived from the game's content definitions (the same declarative data the game simulates from), so adding content to the game automatically appears in the catalog without editing the admin panel.

### Key Entities

- **Catalog entry**: one obtainable thing (resource, material, station, pickaxe tier, quest) with its identity, display name, category, and current owned/held/completed state.
- **Category**: a named group of catalog entries with its own grant action (Resources, Vein Materials, Stations, Pickaxes, Quests; quests sub-grouped by chapter).
- **Grant action**: a pure state transition that applies a category's (or everything's) effect to the game state; idempotent per entry.
- **Quest state**: completion facts, per-objective counters, and proof progress that the quest book reads; grants must leave it consistent.
- **Station state**: installed flag and furnace slots; grants must respect install limits.
- **Pickaxe ownership**: the owned-tier set with prerequisite chaining.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening Settings, a player reaches the catalog and grants any single category in 3 or fewer interactions (open section → pick category → grant).
- **SC-002**: Grant everything on a fresh profile completes all 35 quests, installs all 8 stations, owns all 3 pickaxe tiers, and stocks every resource/material entry in one confirmed action, with zero console errors.
- **SC-003**: 100% of catalog entries are derived from game content: a content addition (new resource, recipe output resource, station, quest) appears in the catalog without editing admin-panel code.
- **SC-004**: After any grant, reloading the page or exporting then importing the save reproduces the granted state exactly (no loss, no duplication).
- **SC-005**: Granting an already-granted category twice changes nothing (idempotency verified on stations, pickaxes, and quests).
- **SC-006**: The admin panel is visually consistent with the Quest Book: same navigation pattern, same panel framing, no layout overflow inside the fixed 1280×720 viewport.

## Assumptions

- **Grant amount**: the standard per-entry grant is a fixed generous bundle — 100 of each resource/material per category grant — defined as content data, not hardcoded in the panel. Grant everything uses the same bundle. (Tunable later; a single constant covers all current content.)
- **Station grant count**: one unit of each station (furnace: one additional slot when none exists). Players can build more manually; the admin grant is a floor, not a cap.
- **Quest grant = completion**: completing quests IS the grant; the game has no achievement system separate from quests, so quest completion is the intended "achievement pollution" and is accepted as the feature's purpose.
- **Research scope**: in the Steam Age cohort, progression research IS the quest book; the legacy coal-research trio (better engine, better drill bit, steelworks) belongs to the dormant coal-era/legacy carry-over state and is out of scope for this panel.
- **No authentication**: this is a single-player local game; "admin only" means the section is tucked inside Settings (not a gameplay surface) plus a confirmation on Grant everything. No login, no flag file, no hidden keybind required.
- **No save-version bump**: grants write only into already-existing persisted fields (inventory, machines, facts, counters, proof, pickaxe ownership), so the current save schema (steam v28, coal v21, vein) is unchanged.
- **Vein materials included**: mined vein materials enter the same inventory as steam resources, so they are a grantable category; granting them does not discover vein cells or alter vein generation.
- **UI gate**: per Constitution XII the `/frontend-design` skill runs before implementation; this spec fixes only the quest-book-style requirement, not pixel-level design.
- **Tests run in CI only** per owner policy; the suite is never run locally as part of this feature's verification.

## Decisions

- **D1 — Spec directory number**: `202` matches the Orca item and the branch name (`202-admin-cheat-panel`); a plain sequential scan would have yielded `197`. Branch and directory stay consistent per the git extension's convention (empty `branch_prefix` = match spec directory).
- **D2 — Quest completion on grant**: accepted as intended behavior (see Assumptions); no separate "cheat flag" is recorded in the save.
- **D3 — Legacy coal research excluded**: the Steam Age screen is the only routed cohort; legacy researched ids exist only on migrated saves and are not part of the Steam Age catalog.
- **D4 — Vein materials as their own category**: they share the inventory but have a distinct source (vein mining) and display names, so they get their own tab rather than being merged into Resources.
- **D5 — Grant everything ordering**: materials → stations → pickaxes → quests (chapter order, prerequisite order within), because quest gates reference stations and pickaxes.
- **D6 — Idempotency over stacking**: re-granting never duplicates stations or pickaxes and never double-completes quests; resources/materials simply add the bundle again (additive is harmless and simplest).
- **D7 — Confirmation only on Grant everything**: per-category grants are single clicks with no confirmation; the bulk action is the only destructive-ish one.