---

description: "Task list for feature 144 — Quest book"
---

# Tasks: Quest Book

**Input**: Design documents from `/specs/144-quest-book/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Tests are part of this feature (FR-012 sweep + new coverage per plan) but run **CI only** — never executed locally (owner policy). Local gates are typecheck + lint + build. npm only, never pnpm. Zero code comments (owner rule). `designs/` is read-only.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths in descriptions
- Constraint citations point at `data-model.md` / `contracts/ui-contract.md` — the canonical sources; do not restate their rules here

## Path Conventions

Single web app (Vite + React): `src/`, `tests/` at repository root. Four-layer architecture `content/ → engine/ → state/ → ui/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the workspace is ready before any change.

- [X] T001 Confirm branch `HOT5/144-quest-book` is checked out with a clean tracked tree (untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untouched per owner rule); run baseline `npm run typecheck`, `npm run lint`, `npm run build` and confirm all green before starting

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The design gate and the two pure data/logic seams both stories consume.

**⚠️ CRITICAL**: No UI code (T006+) can begin until T002 is complete.

- [X] T002 Invoke `/frontend-design` as the first implement-step task (Constitution XII, research D9): structural adaptation review of the designer mock — overlay placement inside the fixed 1280×720 stage, media-query mapping (mock's 950/720 breakpoints vs the game's ≤688/≤470/≤365 rules), touch-target and stacking conformance, token/button bar swap. **DOM/CSS/state checks only — NO screenshots or image reads anywhere** (owner removed vision, FR-013)
- [X] T003 [P] Create `src/content/quest-book.ts` — authored content transcribed verbatim from `designs/quest-book.html` (read-only source): ordered chapter list (3 chapters, per data-model.md `Chapter`), 12 `QuestCopy` entries keyed by goal id (per data-model.md `QuestCopy` — description, objectiveLabels, reward, glyph; mock demo `current` values NOT transcribed), `glyphMasks` (8 entries, per data-model.md "Glyph data"), `glyphPalette`, `statusPixels` + stamp colors. Constraints: data-model.md `Chapter.goalIds` (covers exactly the 12 `steamContent.goals` ids, no duplicates), `QuestCopy.objectiveLabels` (length equals the goal's expanded objective count — proof event counts 3, per research D4), `QuestCopy.glyph` (key resolves in `glyphMasks`). Goal ids/titles reused from `steam.ts` / `GOAL_TITLES`, never duplicated; no imports from `ui/`; no code comments
- [X] T004 [P] Add pure `selectQuestBook(state, content): readonly QuestBookEntry[]` to `src/state/steam-selectors.ts` (per contracts/ui-contract.md "selectQuestBook"): returns entries for **all 12 goals** including locked ones; reuses the module's private `requirementMet` / `eventProgress` / `eventTarget` / `GOAL_TITLES`; derivation exactly per the data-model.md `QuestBookEntry` table — status (fact → completed, prerequisite unmet → locked, else available), objectives with proof event expanded to the batches/ticks/ingots triple (research D4; UI-only `Decimal.toNumber()` formatting per Principle III), `requiredTitles` for the mock's "Requires …" line. `view.goals`/`goalCount` in `selectSteamView` stay unchanged
- [X] T005 Create `tests/unit/steam/quest-book.test.ts` (CI-only — write, do not run locally): selector coverage (fresh profile → 4 Available at 0 progress, 8 Locked with correct requires titles; after the `q-wood` gather fact → completed + Handwork 1/4; proof expansion targets 6/30/12) and content-module coverage per the data-model.md validation rules (12-id chapter partition, `QuestCopy.objectiveLabels` counts, `QuestCopy.glyph` key coverage)

**Checkpoint**: Content + live-data seams exist and are unit-covered; UI stories can now begin.

---

## Phase 3: User Story 1 — Open the quest book from the top bar (Priority: P1) 🎯 MVP

**Goal**: Where the wallet tokens used to be, the bar says "Open quest book"; activating it opens the book overlay; closing returns the player exactly where they were.

**Independent Test**: DOM queries with zero gameplay interaction — `#open-quest-book` present on every tab, zero `#bar-*`/`.wallet` matches; click opens `role="dialog"`, Escape closes with focus restored.

### Implementation for User Story 1

- [X] T006 [US1] Replace the `.wallet` `<div>` and its four `#bar-wood` / `#bar-flint` / `#bar-copper-ingot` / `#bar-iron-ingot` tokens (research D6 locates them at `src/ui/screens/SteamMvpScreen.tsx` ~1748–1785) with a single `<button id="open-quest-book">Open quest book</button>` in the same bar slot (carry over `.wallet`'s `margin-left: auto` placement); brand, `#era`, `#settings-toggle`/`#settings-popover`, and the six-tab rail untouched; ≥44px touch target at every reference width (FR-002)
- [X] T007 [US1] Create `src/ui/components/QuestBook.tsx` — overlay shell per contracts/ui-contract.md "DOM contract — quest book overlay": `role="dialog"` + `aria-modal="true"` labelled "Quest Book", masthead (eyebrow "Infiniti Tower · Steam Age" + `h1`), visible close control, Escape closes, focus moves in on open and returns to `#open-quest-book` on close, Tab trapped while open, mounted only while open (zero nodes when closed). Canvas painter for glyph masks (16×12 backing store, CSS-scaled, `image-rendering: pixelated`, `aria-hidden`, null-`getContext` guard — same idiom as `PixelIcon`, reading T003's `glyphMasks`/`glyphPalette`); session-only selection state, never dispatches game actions. Add `bookOpen` `useState` (default false, session-only per data-model.md "Session state") to `SteamMvpScreen` with the conditional mount; the existing Settings-popover Escape handler (~355–371) stays — when both are open the book closes first (research D7)
- [X] T008 [US1] Add quest-book overlay CSS to `src/ui/styles.css` transcribed from the mock's stylesheet values (book surface, masthead, close control, panel stacking): panels stack vertically at narrow widths without horizontal overflow down to 320px, keyboard order preserved (FR-015); no invented visual rules beyond the mock

**Checkpoint**: Button + working overlay open/close. (Quest ledger content lands with US2.)

---

## Phase 4: User Story 2 — Browse quests by chapter and read quest details (Priority: P1)

**Goal**: The GTNH-style book: chapter list with completion counts, quest ledger with status stamps, detail page per quest with live progress.

**Independent Test**: Open on a fresh profile; DOM text shows 0/4 ×3 chapter counts + 12 quests, first four Available at 0 progress, rest Locked with correct "Requires" lines; all detail fields match the mock's structure.

### Implementation for User Story 2

- [X] T009 [US2] Implement chapter nav + quest ledger in `src/ui/components/QuestBook.tsx` per contracts/ui-contract.md: "All chapters" pseudo-entry (not data) + three chapter buttons each with completion count `n/4` and `aria-pressed` selected semantics; one quest-row button per visible quest (glyph canvas + quest name + status stamp with `aria-current` selection); stamp text exactly "Completed" / "Available" / "Locked" painted from T003's `statusPixels`; chapter counts derived in the component by joining T004 entries to T003 chapter goal ids (single counting path per data-model.md)
- [X] T010 [US2] Implement the detail page in `src/ui/components/QuestBook.tsx`, joining T003 copy + T004 entries by goal id: hero (chapter label, title, status stamp, icon plate), description, "Requires …" line only when locked (incomplete prerequisite titles lowercased, "and"-joined, per mock), Objectives list (label, `current / target`, progress track, met styling when `met`), Rewards paragraph, "Back to quests" control. All text from `src/content/quest-book.ts` and `GOAL_TITLES` — no ad-hoc strings in the component (FR-008)
- [X] T011 [US2] Add ledger/detail CSS to `src/ui/styles.css` transcribed from the mock's stylesheet (chapter tabs, quest rows + selection, status stamps, objectives meters, detail panels); narrow-width stacking consistent with T008

**Checkpoint**: Full book browsable with live statuses/progress. US1 + US2 form the shippable MVP.

---

## Phase 5: User Story 3 — The old quest book display is gone from every screen (Priority: P2)

**Goal**: `questPanel` + `goalsPanel` + pin plumbing removed; top-bar wallet gone; selector signature cleaned; all tests swept in the same change (FR-012).

**Independent Test**: DOM-query every tab for the removed identities (all zero); six-tab rail / 65/35 split / scene column still measure per the 118 contract; Inventory ledger counts still visible.

### Implementation for User Story 3

- [X] T012 [US3] Remove from `src/ui/screens/SteamMvpScreen.tsx` the deletion inventory in data-model.md "Removed state": `questPanel` JSX (~1407–1454), `goalsPanel` JSX (~1522–1546), the `{questPanel}{goalsPanel}` slots (~1873–1874), `pin` state (~240), pin auto-advance/announcement effects (~286–294, ~320–340), `handleGoalClick`, `handleStockJump`, and the `pinWon`/`pinJumpTarget`/`pinJumpHidden`/`pinJumpText`/`pinHelp` derivations (~543–557). Keep `jumpTo`, `view.goals`/`goalCount`, `goalJump`, Inventory ledger rows, Settings chip, tab rail. The unmounted `MineScreen` subtree is NOT touched (dead code, out of scope)
- [X] T013 [US3] Change `selectSteamView` in `src/state/steam-selectors.ts`: delete the 4th `pinnedGoalId` parameter and the `pinnedGoal` / `pinnedHelpBlocker` outputs (~140–141, 750, 863–868, 922–923) per contracts/ui-contract.md "Changed seam"; update all call sites — the 3 in `SteamMvpScreen.tsx` (swept in T012's file edits) and `tests/unit/ui/SteamMvpScreen.test.tsx:175` (4th arg dropped, per research D8); line 191's `view.goals` assertion untouched
- [X] T014 [US3] Remove the old CSS from `src/ui/styles.css`: `.steam-screen .quest*` / `.quest-row` / `.quest-list` / `.quest-links` / `#pin-*` / `#quest-*` rules and the wallet/token rules, including responsive variants (deletion inventory in data-model.md "Removed state" with research D5 line ranges ~1083–1178, 1247, 1020–1023, 1127–1135, 1269, 1281–1285)
- [X] T015 [US3] Test sweep (CI-only edits): in `tests/smoke/steam-mvp.test.tsx` re-base line 106 `.quest` count to 0 (book closed by default, old panel gone) and add open/close coverage — click `#open-quest-book` → 12 quest rows, Escape → closed + `document.activeElement` is `#open-quest-book`; keep the adjacent global id-uniqueness assertion (~line 108) green. Re-verify the exhaustive grep sweep across `tests/` for `#bar-wood|#bar-flint|#bar-copper-ingot|#bar-iron-ingot`, `#pin-*`, `#quest-title|#quest-total|#quest-goals|#goal-details|#goal-*`, `stock-jump`, `.quest-row|.quest-list|.quest-links`, `handleStockJump|handleGoalClick`, `pinnedGoal|pinnedHelpBlocker` — tasks step re-verified: the current tree matches ONLY the two files above (research D8)

**Checkpoint**: Old surfaces gone everywhere; contracts 116/118/136/137/138/140 preserved (FR-011); saves load unchanged (v21/v22, no migration).

---

## Phase 6: User Story 4 — Visual parity with the designer's quest book (Priority: P2)

**Goal**: The implemented book reads as the designer's mock — every pixel derived from `designs/`, zero invented art.

**Independent Test**: DOM-structural comparison against `designs/quest-book.html` + text diff of art constants; no screenshots or image reads.

- [X] T016 [US4] Parity audit (DOM-only): field-by-field comparison against `designs/quest-book.html` — chapter list, completion counts, quest names, stamp words, detail sections (hero/description/requires/objectives/rewards/back) present with mock wording; art-source audit: `src/content/quest-book.ts` masks/palette/stamps match the mock constants verbatim (text diff); fix any drift found (fixes go into the feature's own transcription, never into `designs/` — read-only)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T017 Local gates in order: `npm run typecheck`, `npm run lint`, `npm run build` — all green; confirm zero code comments introduced anywhere in the diff (owner rule; npm only, never pnpm)
- [X] T018 Run `specs/144-quest-book/quickstart.md` DOM-only validation on a temporary port that is NOT 5173 (e.g. `npm run dev -- --port 5199 --strictPort`, background): checks 1–8 (bar swap, removal, open/close, fresh-profile statuses, live progress, parity, contracts + responsive at 1440/959/470/365, save integrity); verdicts recorded as text only; kill the dev server after and confirm the port is released
- [X] T019 Scope-guard diff review (FR-011 + contracts/ui-contract.md "Scope guards"): zero diff under `designs/`, `src/engine/`, `src/lib/`, `src/content/steam.ts`, `src/content/mining.ts`; `MineScreen` subtree untouched; save schema untouched (steam v22 / coal v21, no migration); no resolver/tick/economy/dispatch change; smoke combat-regex gate green (transcribed copy contains no banned words)
- [X] T020 `/ponytail-debt` — resolve any `ponytail:` comments introduced during implement (they must all be removed before done)
- [X] T021 Update the Feature Ledger `.specify/memory/roadmap.md` — row 144 status + decision log entry

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **T002 (frontend-design gate)**: After Setup — BLOCKS all UI code (T006+); Constitution XII
- **T003/T004 (content + selector)**: After T002 may start in parallel; they block US2 (T009/T010 consume them) and US1's overlay renders their data
- **T005**: Depends on T003 + T004
- **US1 (Phase 3)**: After T002 (and effectively after T003 for the glyph painter)
- **US2 (Phase 4)**: Depends on US1's overlay shell (T007) + T003/T004 — same component file, so sequential
- **US3 (Phase 5)**: T012 removal is independent of US1/US2 UI work but touches `SteamMvpScreen.tsx` (same file as T006/T007 — run after them to avoid conflicts); T015's smoke re-base assumes the book exists (US1/US2 done)
- **US4 (Phase 6)**: After US1/US2 (needs the rendered book)
- **Polish (Phase 7)**: After all stories

### Within Each Story

- Content/data seams before the component that renders them; shell before ledger before detail; CSS alongside its JSX
- Test edits (CI-only) land in the same change as the code they encode (FR-012)

### Parallel Opportunities

- T003 and T004 touch different files and can run in parallel after T002
- T018's eight quickstart checks are independent DOM queries against one server session
- Everything else is single-worktree sequential (shared files: `SteamMvpScreen.tsx`, `styles.css`, `QuestBook.tsx`)

---

## Parallel Example: Foundational

```bash
# After the T002 design gate:
Task: "Create src/content/quest-book.ts (transcribed content data)"   # T003
Task: "Add selectQuestBook to src/state/steam-selectors.ts"           # T004
# Then:
Task: "Create tests/unit/steam/quest-book.test.ts"                    # T005
```

---

## Implementation Strategy

### MVP First (US1 + US2 — both P1)

1. T001 Setup, T002 frontend-design gate
2. T003/T004/T005 content + selector seams
3. T006–T008 top-bar button + overlay shell
4. T009–T011 chapter nav + ledger + detail page
5. **STOP and VALIDATE**: DOM checks per US1/US2 independent tests — the owner's feature is reachable end-to-end

### Incremental Delivery

1. US3 (T012–T015) removes the old surfaces and sweeps tests — the contract half
2. US4 (T016) proves parity with the designer mock
3. Polish (T017–T021) closes the gates, quickstart, ponytail debt, and ledger

---

## Notes

- [P] tasks = different files, no dependencies
- Tests run in CI only — write them, never execute locally; local gates are typecheck/lint/build
- Zero code comments; npm only; `designs/` read-only; `MineScreen` dead code untouched
- DOM-only verification everywhere (FR-013): no screenshots, no image reads, text verdicts
- Commit after each task or logical group; the branch push happens at the implement step (do not push mid-branch)