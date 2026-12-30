# Feature Specification: Gathering Screen "Hand" Tab — Friendly Animal Units

**Feature Branch**: `HOT5/238-specify`

**Created**: 2026-12-30

**Status**: Draft

**Input**: User description: "Gathering screen: new 'hand' tab — friendly animal units (cow, pig, sheep, chicken, slime, bat), hit action drops researched resources at researched chances/amounts"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find the animals and hit one for drops (Priority: P1)

The player opens the Gathering screen and sees a new "Hand" location tab next to Forest and Mine. Selecting it shows the friendly animal units — cow, pig, sheep, chicken, slime, bat — each with a Hit action. Hitting an animal immediately drops the resources from its researched drop table (e.g. a cow hit yields raw beef and leather within the researched ranges and chances).

**Why this priority**: This is the entire point of the item — a new gathering surface that turns the researched animal table into playable drop sources. Without it nothing else matters.

**Independent Test**: Open the gathering screen, select the Hand tab, hit each animal once, and verify its inventory gains match its researched drop table (bounds respected). Deliverable standalone: the tab exists and every listed animal yields drops.

**Acceptance Scenarios**:

1. **Given** the gathering screen is open on any location, **When** the player selects the Hand tab, **Then** all six friendly animal units (cow, pig, sheep, chicken, slime, bat) are listed with a Hit action each.
2. **Given** the Hand tab is open, **When** the player hits a cow, **Then** the cow's drop table is rolled once and any gains (raw beef, leather) are added to the inventory within the researched ranges.
3. **Given** the player hits a bat, **When** the hit resolves, **Then** no resources are dropped (the research note lists the bat with no drops).
4. **Given** the Hand tab is open on a fresh save, **When** the player looks at the tab, **Then** no research gate, quest gate, or tool requirement blocks any of the six animals (they are baseline friendly units, like the Forest edge rows).

---

### User Story 2 - Drops honour the researched table, deterministically (Priority: P1)

Every animal's drops follow the researched table from the owner-sanctioned Obsidian note: each drop entry has an authored min–max amount and a researched chance; results never exceed the authored range. The same seed and the same sequence of hits always produce the same drops — the simulation stays pure and clock-free.

**Why this priority**: The constitution requires random rewards to be bounded by authored min–max ranges and deterministic under a seeded RNG. Unbounded or non-reproducible drops would violate Principles III–IV and make the feature unshippable.

**Independent Test**: Replay the same hit sequence from the same seed twice and compare inventories for equality; run a long simulated hit sequence and assert every drop stays within its entry's min–max.

**Acceptance Scenarios**:

1. **Given** a fixed seed, **When** the same sequence of animal hits is replayed from a fresh state, **Then** the resulting inventories are identical.
2. **Given** any hit on any animal, **When** drops resolve, **Then** each entry's gained amount is within its authored min–max range and chances marked `~` in the research note are treated as loot-table approximations, never as exact guarantees.
3. **Given** the engine resolves a hit, **When** inspected, **Then** no unseeded randomness source is used (the existing seeded-RNG discipline holds; no wall-clock input affects the outcome).

---

### User Story 3 - New resources behave like every other resource (Priority: P2)

The animal drops introduce new items (raw beef, raw porkchop, raw mutton, raw chicken, feathers, egg, slimeball — leather and wool already exist). Each new item appears in the inventory with a display name, is findable by the inventory name filter, and has a pixel icon in the existing stock-pixel art style; the six animals get their own pixel icons for the Hand rows.

**Why this priority**: Drops are only useful if they are legible — named, searchable, iconified like every other resource. This is polish that makes P1 real for the player.

**Independent Test**: Gain each new item from a hit, find it in the inventory by name, and confirm its icon renders in rows and inventory.

**Acceptance Scenarios**:

1. **Given** a hit dropped raw beef, **When** the player opens the Inventory tab, **Then** "Raw beef" is listed with its amount and pixel icon, and the name filter finds it.
2. **Given** the Hand tab rows, **When** rendered, **Then** each animal row shows a distinct pixel icon in the stockPixels style.

---

### User Story 4 - Old saves survive; the tab is keyboard-reachable (Priority: P2)

Existing steam saves (v29) load unchanged: the new animals and resources are purely additive, no saved progress is lost, and the gathering rail's keyboard navigation (arrow keys, Home/End) includes the new Hand location alongside Forest and Mine.

**Why this priority**: Save compatibility is a constitution-level invariant (Principle V/IX), and the rail is an existing accessible control that gains a third stop.

**Independent Test**: Load a pre-change v29 save, confirm zero console errors and unchanged inventory/quest state, select the Hand tab via keyboard, and hit an animal.

**Acceptance Scenarios**:

1. **Given** a v29 save written before this change, **When** the game loads it, **Then** the save loads with no errors, inventory/facts/counters are preserved, and the Hand tab is available.
2. **Given** the gathering rail has focus, **When** the player presses arrow/Home/End keys, **Then** focus moves across all three locations (Forest, Mine, Hand) and the selection follows.

---

### Edge Cases

- **Zero-drop outcomes**: chance-based entries (e.g. chicken raw chicken ~0.75, egg 1/64) frequently resolve to nothing; a hit that drops nothing must still read as a valid action outcome (an announcement saying what was gained, or a clear "nothing" result), not an error or a silent dead button.
- **Bat**: listed and hittable, but its researched drop table is empty — the row must not look broken.
- **Fractional chances vs Decimal quantities**: chances are authored ratios; gained amounts are whole-number Decimal quantities. No fractional resource amounts are ever persisted from a hit.
- **Inventory growth**: seven new resource keys enter the inventory space; the inventory list, admin catalog, and export must handle them like any other resource (lenient map — missing keys read as zero).
- **Rail keyboard wrap**: the existing rail key handler toggles Forest/Mine only; with three locations it must cycle/stop correctly at the new boundary instead of dead-ending.
- **Quest counters**: existing `field-scavenge` quests (leather ×3, wool ×3) keep their source ids and targets; the new hand-* sources start at counter zero and cannot corrupt in-progress quest proof.
- **Rapid repeated hits**: each Hit is one independent resolution; spamming hits cannot produce out-of-range gains or desync the store.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The gathering screen MUST gain a third location tab labeled "Hand" in the existing locations rail, after Forest and Mine, listing exactly the six friendly animal units from the research note's PEACEFUL ANIMALS table: cow, pig, sheep, chicken, slime, bat.
- **FR-002**: Each animal unit MUST have a Hit action that resolves its researched drop table once per hit and adds the resulting amounts to the inventory. The researched table (HP listed as authored data, drops with chances/amounts) is:
  - Cow — raw beef 0–2 (~50% per item), leather 0–2 (~50%)
  - Pig — raw porkchop 1–3
  - Sheep — wool 1, raw mutton 1–2 (~1)
  - Chicken — raw chicken ~0.75, feathers 0–2 (~0.75), egg independent 1/64 roll
  - Slime — slimeball 0–2 (~50% per roll)
  - Bat — no drops
  Chances marked `~` are loot-table approximations from the owner-sanctioned research note, not datafile-verified values.
- **FR-003**: The game MUST define the new dropped items as content resources with display names — raw beef, raw porkchop, raw mutton, raw chicken, feathers, egg, slimeball (ids follow the existing naming convention) — registered so the content validator, inventory, admin catalog, and export pick them up automatically. Leather and wool already exist and are reused as-is.
- **FR-004**: Drop resolution MUST be data-driven: the animal drop tables are declarative content entries, and the resolution path is at most one small pure handler in the existing extraction/command pipeline (Constitution II/XI). Adding a future animal or changing a chance is a data edit, never a resolver edit.
- **FR-005**: Drop rolls MUST be deterministic: same seed + same action sequence → same gains (Constitution IV). No unseeded randomness and no clock input may affect outcomes. If the implementation needs new persisted state to carry randomness, it MUST bump the steam save version and ship a forward migration; reusing existing persisted state (e.g. the per-source gather counters) avoids the bump — the plan chooses, the invariant holds either way.
- **FR-006**: Every gained amount MUST stay within its entry's authored min–max range; chances bias the roll but never exceed the bounds (Constitution III/IV). All quantities are Decimal via the project's decimal wrapper.
- **FR-007**: The Hand tab layout MUST follow the Forest order: title → scene → content. The scene presents the animal units visually; the content lists the animal rows with Hit actions, gain readouts, and result announcements in the existing row/announcement patterns.
- **FR-008**: The six animals and the seven new items MUST each get a pixel icon in the existing stockPixels style (8×8 pixel-string art), used by the animal rows and by the resource icon wherever the item appears.
- **FR-009**: The gathering rail's keyboard navigation (arrows, Home, End) MUST cover all three locations, and the Hand tab MUST expose the same tablist/panel ARIA pattern as Forest and Mine.
- **FR-010**: All rendered text on the Hand surface MUST pass the combat-regex gate (no HP/attack/defence/enemy-style vocabulary in the UI); the smoke gate's panel list MUST be extended to include the Hand panel. The animals are friendly units and the action is a gather-style hit — no combat system, health bars, or enemy behaviour is introduced anywhere.
- **FR-011**: Existing quests and their ids/targets/events MUST NOT change. The `field-scavenge` leather/wool quests stay keyed to `field-scavenge`; the new hand-* gather sources integrate with the existing quest-event machinery (a future quest can target them by source id) but no new quest ships with this item.
- **FR-012**: Old v29 steam saves MUST load unchanged (additive content; lenient inventory map). If and only if new persisted state is introduced, a forward migration to the bumped steam save version MUST ship with no data loss.
- **FR-013**: Tests MUST cover: each animal's hit resolves drops within researched bounds; determinism (same seed + same hits → identical inventory); empty-drop animals (bat, chicken egg misses) resolve cleanly; content validation accepts the new sources/drop entries; new resource names/icons are registered; the rail includes the Hand tab with working keyboard navigation; the combat gate covers the Hand panel; a pre-change save loads cleanly. Stale assertions encoding the two-location rail or exact source-id lists MUST be updated in the same change.
- **FR-014**: The implement step MUST add no code comments (owner rule — the owner never reads code), MUST NOT run tests locally (owner rule — CI is the verification authority), MUST use npm (never pnpm), and MUST invoke the frontend-design gate before touching the Hand-tab visual/interactive surface (Constitution XII; the scene and row design decisions belong to that gate at plan/implement time).

### Key Entities *(include if feature involves data)*

- **Animal unit** (new content concept): an id, display name, pixel icon, authored toughness value carried from the research note (cow 10, pig 10, sheep 8, chicken 4, slime 4, bat 6 — recorded as data; this item does not gate drops on it), and a drop table of entries {resource, min, max, chance}.
- **Drop entry**: {resource id, min amount, max amount, researched chance}. `~`-marked chances are approximations. Amounts resolve within [min, max]; a chance of 0-range entries (bat) yields nothing.
- **New resources**: rawBeef, rawPorkchop, rawMutton, rawChicken, feathers, egg, slimeball (final ids per existing naming convention). Reused: leather, wool.
- **Contracts touched**:
  - *content-schema* — `src/content/steam.ts`: new resources, new "Hand"-tab gather sources with drop tables (existing fixed-gain sources keep their shape); `src/content/quest-book.ts`: untouched.
  - *engine* — the gather/command path gains one pure probabilistic-drop handler under the seeded-RNG discipline; `src/engine/steam.ts` currently has no RNG threading, so the plan decides how randomness enters (threaded seed vs counter-derived determinism) without breaking purity.
  - *save-schema* — `src/engine/save/schema.ts`: no change expected if the implementation reuses existing persisted state; otherwise `STEAM_SAVE_VERSION` bumps with a forward migration.
  - *state/UI* — `src/state/steam-selectors.ts` (resource names, source labels, tab plumbing), `src/ui/screens/steam/shared.ts` (`LOCATIONS` gains "hand"), `src/ui/screens/steam/` (a Hand panel following the ForestPanel pattern), `src/ui/screens/SteamMvpScreen.tsx` (rail/tab wiring), `src/ui/components/stockPixels.ts` (13 new pixel icons).
  - *tests* — `tests/unit/content/steam-content.test.ts` (source/resource lists), `tests/unit/ui/SteamMvpScreen.test.tsx` (rail tabs), `tests/smoke/app.test.tsx` (combat-gate panel list), plus new unit tests for drop bounds/determinism and save-loading.
- **Research provenance**: the drop table comes from the Obsidian note `Animals - MC 1.7.10 & GTNH.md` (owner-sanctioned, dated 2026-12-29). Cross-check against the gtnh-recipe-browser committed datasets was performed: the 2.9.3 store data files and the GTNL questbook archive contain no animal-drop entries, so the note governs; `~` values remain flagged as approximations.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The Hand tab lists exactly 6 animal units, each with a working Hit action; in a 1,000-hit simulated run per animal, 0% of drops fall outside the researched min–max range for their entry.
- **SC-002**: Replaying the identical hit sequence from the same seed twice yields byte-identical inventories (100% determinism), and no drop outcome depends on wall-clock time.
- **SC-003**: A v29 save written before the change loads with zero console errors and unchanged inventory, facts, counters, and quest state.
- **SC-004**: All 7 new items appear in the inventory with display names and pixel icons, and the inventory name filter finds each by name.
- **SC-005**: Keyboard navigation reaches all 3 gathering locations, and the combat-regex gate passes on the Hand panel (zero forbidden words in rendered text).
- **SC-006**: All quality gates pass in CI on the pushed branch (typecheck, lint, full test suite) — per owner rule, CI is the verification authority.

## Assumptions

- **Per-hit roll model** (adopted default, flagged for the owner to reject): each Hit is one independent drop-table roll, matching the item's done-means ("a hit action that drops its resources at the researched chances/amounts") and the existing click-to-gather pipeline. The note's HP values are recorded as authored data but do NOT gate drops; a hits-to-defeat / respawn mechanic is a possible future item, not this one.
- **Slime is one unit** using the big-size table (slimeball 0–2, ~50% per roll); the note's size variants (medium 0–1, small none) are not modelled — three slime rows would be scope creep for an idle drop source.
- **Bat ships with an empty drop table** because the note lists it with no drops; it stays in the list as a friendly unit per the item's "lists the friendly animal units" wording.
- **Cooked porkchop is excluded**: the note ties it to fire/lava kills and no fire mechanic exists here. Meat cooking at the furnace is a candidate for a future item, not this one.
- **Sheep wool drops 1 per hit without a shears/regrow mechanic**: shears are not in the game; wool already exists as a resource, so the sheep row simply yields it.
- **No new quest ships**: the done-means says quests update "as needed"; nothing is needed — the existing leather/wool quests keep working untouched, and the quest-event machinery already supports hand-* source ids for a future quest.
- **field-scavenge stays as-is** despite the fiction overlap (it also yields leather/wool); removing or repointing it would break quest counters for in-progress saves and is not asked for.
- The animals are ungated (no research/tool/quest requirement), like the Forest edge rows — they are baseline friendly units present from a fresh save.
- The frontend-design gate has not been run at specify time (per task instruction); it is mandatory at plan/implement for the scene and row design.
- Tests run in CI only (owner rule); this spec does not ask for local test runs.

## Out of Scope

- **Tameable / animal-like mobs**: horse, wolf, ocelot, villager, mooshroom — explicitly out of scope for this item (coordinator scope decision; the research note lists them separately from the peaceful-animals table).
- **GTNH rabbit** (etfuturum) and any other GTNH-added creature — out of scope.
- **Hostile mobs** (zombies, skeletons, creepers, spiders, etc.) — the game has no combat anywhere; nothing hostile is added.
- **Combat mechanics of any kind**: no health bars, no damage systems, no hits-to-kill defeat/respawn loops, no enemy AI. The Hit action is a gather-pipeline interaction only.
- **Meat cooking** (furnace recipes for raw meat → cooked variants) and **shears/wool-regrow mechanics**.
- **Breeding, taming, riding, or animal husbandry** of any kind.
- **New quests** tied to the Hand tab (the machinery supports it; a future item can add one).
## Approved close-up revision to T010

Replace the strip and per-row actions with one pinned portrait and six selection buttons. Start on Cow. Selection alone changes the portrait and drop preview. Repeated Hit keeps focus and reports actual gains or the empty outcome. Stack the portrait above the list on narrow screens.
