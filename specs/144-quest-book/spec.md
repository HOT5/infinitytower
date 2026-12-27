# Feature Specification: Quest Book

**Feature Branch**: `HOT5/144-quest-book`

**Created**: 2026-12-27

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner request (Orca item 145): "remove quest book from all the screens; instead of displaying on the top bar the number of resources, it should say 'open quest book'. The UI designer draws the quest book like GTNH but without party and other stuff — only where quests are; creates a Pixelorama UI for it, gives the PR — then implement it." The designer's quest book is now in `main` as a read-only reference: `designs/quest-book.html` (offline mockup, verified in Edge 320–1200px, keyboard + touch), `designs/quest-book.pxo` (Pixelorama 1.2.5 project, 1 frame, 10 named layers), indexed by `designs/README.md`.

## Background — what exists today (frozen inventory)

### Quest book display sites (exhaustive)

`App.tsx` renders only `SteamMvpScreen`; the whole `MineScreen` subtree is unmounted dead code (out of scope, same finding as specs 143/118). An exhaustive scan of `src/` found the quest book rendered in exactly **two places, both inside `SteamMvpScreen`'s right summary column** (`<aside className="summary">`):

| # | Site | What it is | Rendered at |
|---|---|---|---|
| 1 | `questPanel` (`SteamMvpScreen.tsx`) | "Quest Book" heading (PixelIcon `quest` glyph + completion counter), pinned quest name, pinned progress meter, jump buttons (pinned-quest jump + **Stockpile** jump), pinned help line | side ledger, above `goalsPanel` |
| 2 | `goalsPanel` (`SteamMvpScreen.tsx`) | Collapsible "Quest goals" `details` list — one row per reachable goal (title · current/target, Pin/View button) | side ledger, under `questPanel` |

Supporting surfaces: CSS rules for `.quest-row`, `.quest-list`, `.quest-links`, `#pin-*`, `#quest-*` in `src/ui/styles.css`; the session-only pinned-goal state (`useState` pin, default `q-wood`) and its click/pin handler live in `SteamMvpScreen`. No other screen, component, or route renders a quest book, goals list, or pinned quest.

### Top bar inventory (exhaustive)

`SteamMvpScreen`'s `<header>` → `.bar` contains, left to right: pixel mark, brand ("Infinity Miner"), era text (`#era`), **wallet** — four resource-count tokens (`#bar-wood` Wood, `#bar-flint` Flint, `#bar-copper-ingot` Cu ingot, `#bar-iron-ingot` Fe ingot), and the Settings chip top-right (export/import/reset, present on every tab per 118 D4). Below the bar: the six-tab worksite rail (Forest-first, Inventory-last). Responsive rules (118): ≤688 hides era + wallet labels, ≤470 compact rail, ≤365 minimal bar; the bar itself is never hidden. Resource counts also live in the Inventory tab's ledger rows — those are **not** top bar and stay untouched.

### Quest data (game side)

The Steam Age content (`src/content/steam.ts`) authors exactly **12 goals** with prerequisite chains and progress events. Titles live in `GOAL_TITLES` (`src/state/steam-selectors.ts`); completion is `state.facts[goal.id] === true`; per-event progress is `state.counters["<goal.id>#<eventIndex>"]`; availability is `requirementMet(state, goal.prerequisite)` (the current selector view **hides** goals whose prerequisite is unmet — the new book must show all 12, including Locked ones). Progress is persisted in the Steam save (**v22**); no save schema change is expected for a display-only feature.

### The designer mock (frozen facts)

`designs/quest-book.html` — three-panel desktop layout (chapter nav | quest ledger | detail article), stacked vertically at narrow widths; header "Infiniti Tower · Steam Age / Quest Book"; chapter buttons carry per-chapter completion counts ("All chapters" pseudo-entry included); quest rows carry a glyph, name, and a status stamp; the detail page carries a hero (chapter label, title, status stamp, icon plate), description, a "Requires …" line when prerequisites are missing, an Objectives list (label, `current / target`, progress track), a Rewards paragraph, and a "Back to quests" link. Statuses: **Completed** (all objectives met) / **Locked** (any required quest incomplete) / **Available**. The 12 mock quests map **1:1 by id and title** to the game's 12 goals (table below); the mock's per-objective `current` values are demo placeholders — the game shows live counters. Glyphs are 12×12 pixel masks in the same style as the game's existing icon set.

`designs/quest-book.pxo` — Pixelorama 1.2.5, 1 frame, 10 named layers: *Frame and book surface · Chapter tabs · Quest rows and selection · Detail panels and meters · Authored pixel illustrations · Quest status stamps · Book and chapter lettering · Quest list lettering · Detail lettering · Status lettering* (text rasterized on separate layers).

### Quest → chapter mapping (verified 1:1)

| Goal id | Mock title | Chapter | Events (target) | Prerequisite |
|---|---|---|---|---|
| `q-wood` | Gather two wood | Handwork | gather forest-wood ×2 | — |
| `q-stone` | Collect two loose stone | Handwork | gather mine-stone ×2 | — |
| `q-bench` | Install a workbench | Handwork | install workbench ×1 | — |
| `q-pick` | Craft a stone pick | Handwork | craft stone pick ×1 | q-bench |
| `q-ore` | Gather copper and tin | Metallurgy | gather copper ×1 + tin ×1 | q-pick |
| `q-charcoal` | Make charcoal | Metallurgy | charcoal batch ×1 | q-pick |
| `q-ingots` | Smelt copper and tin | Metallurgy | copper smelt ×1 + tin smelt ×1 | q-pick |
| `q-bronze` | Alloy bronze | Metallurgy | bronze batch ×1 | q-pick |
| `q-boiler` | Install a Steam boiler | Steam Power | install boiler ×1 | q-bronze |
| `q-processor` | Install a Steam processor | Steam Power | install processor ×1 | q-bronze |
| `q-first-steam` | Finish a Steam batch | Steam Power | steam copper batch ×1 | q-boiler + q-processor |
| `q-steam-proven` | Sustain Steam production | Steam Power | proof: 6 batches / 30 ticks / 12 copper ingots | q-first-steam |

Chapters: **Handwork** (4), **Metallurgy** (4), **Steam Power** (4). The mock's prerequisite edges mirror the game's `GoalDef.prerequisite` fact chains exactly.

### Tests encoding the old surfaces (sweep targets)

- `tests/smoke/steam-mvp.test.tsx:106` — asserts exactly one `.quest` element (the old quest panel). **Stale after this feature.**
- No test asserts the top-bar wallet token ids (`#bar-wood` etc.) or the old panel ids (`#pin-*`, `#quest-*`, `#goal-*`) — verified by exhaustive grep of `tests/`. The tasks step must re-verify the full sweep (recurring CI-breakage class per Feature Ledger).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Open the quest book from the top bar (Priority: P1)

The player no longer watches resource counts in the top bar. Where the wallet tokens used to be, the bar now says "Open quest book". Tapping/clicking it opens the quest book over the current screen; closing it returns the player to exactly where they were.

**Why this priority**: This is the owner's entry point — without the button and the book it opens, nothing else in this feature is reachable. It replaces a display the owner explicitly wants gone.

**Independent Test**: Load the game on any tab; the top bar shows the "Open quest book" button and no resource-count tokens; activating it opens the quest book; closing it restores the previous view. Fully testable via DOM queries with zero gameplay interaction.

**Acceptance Scenarios**:

1. **Given** a fresh or existing profile on any of the six tabs, **When** the screen renders, **Then** the top bar contains an "Open quest book" button and contains no resource-count tokens (wood/flint/ingot counts absent from the bar).
2. **Given** any open tab, **When** the player activates "Open quest book", **Then** the quest book appears with all 12 Steam Age quests, and the underlying screen state (tab, scene, stock) is untouched.
3. **Given** the quest book open, **When** the player closes it (close control or Escape), **Then** it disappears and focus returns to the activating button.
4. **Given** a narrow viewport (down to 365px), **When** the bar renders, **Then** the "Open quest book" button remains reachable with a ≥44px touch target and no horizontal overflow.

---

### User Story 2 - Browse quests by chapter and read quest details (Priority: P1)

The player browses the quest book like the designer's GTNH-style mock: a chapter list (Handwork, Metallurgy, Steam Power) with completion counts, a quest ledger with status stamps, and a detail page per quest showing title, description, objectives with live progress, rewards, and prerequisite requirements.

**Why this priority**: This is the feature's core value — the quest book the owner asked for. It carries all 12 Steam Age quests and their real progress.

**Independent Test**: Open the book on a fresh profile; navigate chapters and quests; verify each detail page shows the mock's fields and that statuses/progress match game state (fresh profile: first quests Available with 0 progress, later quests Locked). Testable purely through the DOM.

**Acceptance Scenarios**:

1. **Given** the quest book open on a fresh profile, **When** the chapter list renders, **Then** it shows Handwork (0/4), Metallurgy (0/4), Steam Power (0/4) plus an all-chapters view of 12 quests.
2. **Given** the fresh profile, **When** the player opens "Gather two wood", **Then** the detail page shows the chapter label, title, Available status stamp, description, the objective "Gather wood in the Forest" at 0/2, and the reward text from the mock.
3. **Given** the fresh profile, **When** the player opens "Alloy bronze", **Then** the status is Locked and a "Requires craft a stone pick." line is shown.
4. **Given** a profile that has gathered 2 wood, **When** the quest book renders, **Then** "Gather two wood" shows 2/2 progress, a Completed stamp, and the Handwork count reads 1/4.
5. **Given** the quest book open, **When** the player selects any quest, **Then** the detail page matches the mock's structure: hero (chapter, title, stamp, icon plate), description, optional prerequisite line, objectives with `current / target` and progress track, rewards paragraph, and a back-to-quests link.
6. **Given** the quest book open on a narrow viewport (320px), **When** it renders, **Then** the three panels stack vertically without overflow and remain keyboard- and touch-operable (matching the mock's verified 320–1200px behavior).

---

### User Story 3 - The old quest book display is gone from every screen (Priority: P2)

The quest panel and goals list disappear from the Steam screen's side column; the top bar no longer shows resource counts. The rest of the shell — six-tab rail, 65/35 split, persistent scene column, scene caption, Inventory ledger, Settings chip — is untouched.

**Why this priority**: The owner asked for removal explicitly; it is the contract half of the same change, but the feature still delivers value through US1/US2 alone.

**Independent Test**: DOM-query every rendered screen for the old quest panel/goals ids and the wallet token ids; all absent. Measure the six-tab rail, 65/35 split, and scene column to confirm the 118/136 contracts still hold.

**Acceptance Scenarios**:

1. **Given** any tab, **When** the screen renders, **Then** no element carries the old quest-panel or goals-list identity (Quest Book heading, pinned quest, goal rows), and the side column shows only the scene caption, scene surface, and its existing companions.
2. **Given** the Inventory tab, **When** it renders, **Then** resource counts are still visible in the ledger rows (removal is top-bar only).
3. **Given** any tab, **When** measured, **Then** the six-tab rail order, the desktop 65/35 split, and the persistent scene column are unchanged from the 118 contract.
4. **Given** a save from before this feature, **When** the game loads, **Then** progress is intact (no save version bump; steam v22 / coal v21 unchanged).

---

### User Story 4 - Visual parity with the designer's quest book (Priority: P2)

The implemented quest book reads as the designer's mock: same book surface, chapter tabs, quest rows with selection, status stamps, pixel illustrations, and lettering placement — drawn from the designer's sprites, not invented.

**Why this priority**: The owner's standard is the mock; parity is the acceptance bar for every pixel. It rides on US1/US2 rather than blocking them.

**Independent Test**: DOM-structural comparison against `designs/quest-book.html` (panel order, labels, statuses, fields) plus a designer/owner review of the rendered book; no screenshots or image reads anywhere (owner removed vision capability).

**Acceptance Scenarios**:

1. **Given** the implemented quest book, **When** compared field-by-field against the mock, **Then** every text field, status, chapter grouping, and detail-page section from the mock is present with the mock's wording.
2. **Given** the implementation, **When** its art sources are audited, **Then** every sprite derives from the designer's `quest-book.pxo` illustrations / mock glyphs — zero invented art.
3. **Given** the implemented book, **When** reviewed by the owner/designer, **Then** it is accepted as matching the GTNH-style mock (minus party and other non-quest elements, per the owner).

---

### Edge Cases

- **All 12 quests completed**: the book shows 12/12 everywhere; chapter counts read full; the Steam Age victory notice behavior elsewhere in the game is unchanged.
- **Locked quest selected**: detail page shows the "Requires …" line listing incomplete prerequisite quest titles (lowercased, "and"-joined, exactly as the mock) and 0-progress objectives; the quest is still readable.
- **Quest with multiple objectives** (q-ore, q-ingots, q-steam-proven): each objective row carries its own label, `current / target`, and track; the stamp is Completed only when every objective is met.
- **Proof quest (q-steam-proven)**: objectives are batches (6), supplied ticks (30), copper ingots (12) — labels per the mock; the victory notice in the Tower panel is untouched.
- **Book opened mid-animation** (tree falling, steam running): opening pauses nothing; the game keeps ticking behind the book exactly as it does today; closing shows updated progress.
- **Narrow viewport (320–365px)**: panels stack, no horizontal overflow, touch targets ≥44px, keyboard order preserved.
- **Reduced motion**: the book respects the game's existing reduced-motion handling; no new animation is introduced beyond the mock's static presentation.
- **Old save with pinned quest state**: the session pin was never persisted; nothing to migrate. Old saves load unchanged (v22).
- **Accessibility**: the book is keyboard-operable (arrow/Tab navigation per the mock's verification), announces status changes, and traps/restores focus around open/close like the mock's `aria-current`/`aria-pressed` pattern.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The quest book display MUST be removed from every rendered screen. Removal sites (exhaustive, verified): the `questPanel` section (Quest Book heading, pinned quest, progress meter, jump buttons, help line) and the `goalsPanel` section (Quest goals collapsible list) in `SteamMvpScreen`'s side column, their supporting CSS, and the session pin state/handler. The unmounted `MineScreen` subtree is out of scope (dead code).
- **FR-002**: The top bar wallet MUST be replaced by a single "Open quest book" button in the same bar position. Brand, era text, and the Settings chip (top-right, every tab) are preserved unchanged.
- **FR-003**: Resource counts MUST remain visible in the Inventory tab's ledger rows; the removal is top-bar only.
- **FR-004**: The "Open quest book" button MUST open the quest book over the current screen without altering tab selection, scene state, or stock, and MUST be closable (close control and Escape) with focus restored to the button.
- **FR-005**: The quest book MUST present all 12 Steam Age quests (ids and titles per the mapping table) grouped into the three designer chapters — Handwork, Metallurgy, Steam Power — with per-chapter and total completion counts, following the mock's chapter-nav / quest-ledger / detail structure.
- **FR-006**: Each quest detail page MUST show: chapter label, title, status stamp, pixel icon plate, description, prerequisite line when locked, objectives with live `current / target` and progress tracks, rewards text, and a back-to-quests link — matching the mock's fields and wording.
- **FR-007**: Quest status MUST be derived from game data, never hardcoded: Completed when the goal fact is true; Locked when the goal's prerequisite is unmet; Available otherwise. Objective progress MUST read the persisted per-event counters. The book MUST show all 12 quests including Locked ones (the current selector view hides prerequisite-unmet goals; the display surface must expose the full set).
- **FR-008**: Display copy that does not exist in game data today (chapter names, quest descriptions, rewards text, objective labels) MUST be authored as declarative content data (Constitution II), transcribed from the designer mock — not embedded in components as ad-hoc strings. Goal ids/titles already exist and are reused.
- **FR-009**: Art MUST come from the designer sources (`designs/quest-book.pxo` illustrations and the mock's pixel glyphs/stamps); no invented art. The integration approach (sprite atlas, CSS, or canvas) is deferred to the plan step; the spec requires visual parity with the mock (US4).
- **FR-010**: NO gameplay or economy changes: no resolver/engine behavior change, no save schema change (steam v22 / coal v21 unchanged, no migration), no content balance edits, no combat of any kind (smoke combat-regex gate must stay green).
- **FR-011**: Frozen contracts MUST be preserved: 116 (mine field art frozen), 118 (six-tab Forest-first rail, desktop 65/35 split, persistent right scene column, Settings chip on every tab, ≥44px touch targets, responsive bar rules), 136/137 (square scene surface, 500×500 Forest/Mine canvases), 138 (forest trees), 140 (river flow). The side column keeps its scene caption and scene surface; only the quest panels are removed from it.
- **FR-012**: Tests encoding the old quest book display or the top-bar resource counts MUST be swept in the same change, not left broken (recurring CI-breakage class). Known stale site: `tests/smoke/steam-mvp.test.tsx:106` (`.quest` count assertion). The tasks step re-verifies the sweep exhaustively.
- **FR-013**: Verification is DOM-only (owner removed vision capability): no screenshots and no image reads anywhere in the workflow; the playtest verdict is text-only (structure, text, status, measurements, console errors).
- **FR-014**: Owner rules apply: zero code comments; tests run in CI only (never locally); npm only (never pnpm); `designs/` is read-only.
- **FR-015**: The quest book MUST be keyboard- and touch-operable at 320–1200px, matching the mock's verified behavior, with accessible names for statuses, progress, and controls.

### Key Entities

- **Quest**: one of the 12 Steam Age goals — id, title, chapter, description, objectives (label + target), rewards, prerequisite quests, live progress, status (Completed/Available/Locked).
- **Chapter**: Handwork / Metallurgy / Steam Power — groups 4 quests each; carries a completion count.
- **Objective**: one progress event of a quest — label, target, current (from persisted counters), met flag.
- **Top-bar button**: "Open quest book" — replaces the four wallet tokens; the book's single entry point.
- **Designer sources**: `designs/quest-book.html`, `designs/quest-book.pxo`, `designs/README.md` — read-only art/UX reference standard.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: DOM queries on every rendered tab return zero elements for the old quest panel/goals surfaces and zero wallet resource-count tokens; the "Open quest book" button is present on every tab.
- **SC-002**: A player reaches any of the 12 quest detail pages in ≤3 activations from any tab (open book → chapter → quest), and a full browse of all 12 quests is possible without leaving the book.
- **SC-003**: On a fresh profile the book shows 0/12 completed, the first four quests Available at 0 progress, and the remaining eight Locked with correct "Requires" lines; after gathering 2 wood the Handwork count reads 1/4 and the quest stamps Completed — verified by DOM text against live state.
- **SC-004**: Field-by-field DOM comparison against `designs/quest-book.html` shows 100% of the mock's quest-book fields (chapters, counts, statuses, detail sections, labels) present with mock wording; art-source audit finds zero invented sprites.
- **SC-005**: Contract measurements unchanged: six-tab rail order, 65/35 desktop split, persistent scene column, square scene surfaces at all four reference viewports (1440/959/470/365), no horizontal overflow at 365, zero console errors.
- **SC-006**: typecheck, lint, and build green; the swept test files pass in CI; zero code comments introduced.
- **SC-007**: Saves before and after load identically (steam v22 / coal v21, no migration, progress intact); a pre-feature save opens the book with its true statuses.

## Assumptions

- The pinned-quest affordances (pin, pinned progress, pinned jump) and the Stockpile jump button disappear with the old panels — the owner asked for removal without naming a replacement, and the Inventory tab already hosts the stockpile (reachable via the rail). The pin was session-only state; nothing is persisted.
- The quest book opens as an overlay within the existing fixed viewport (not a new route or tab) — the six-tab rail contract stays frozen.
- The mock's 12 quests are the complete set; no new quests are authored, and the mock's demo `current` values are placeholders replaced by live game counters.
- Mock reward texts describe gameplay outputs/unlocks already true of the content (e.g., "2 wood from gathering", "Opens access to copper, tin and coal") and are transcribed verbatim as authored copy.
- Brand, era text, and Settings chip stay in the bar; only the wallet tokens are replaced.
- The designer sources in `designs/` are frozen for this feature (read-only); any art fix goes back to the designer PR, not into this change.
- `designs/quest-book.pxo` layer names (10, listed in Background) are the art reference for integration; which layers become which runtime asset is a plan-step decision.