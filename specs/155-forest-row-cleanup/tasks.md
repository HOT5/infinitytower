# Tasks: Forest Resource Row Cleanup

**Input**: Design documents from `/specs/155-forest-row-cleanup/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/

**Tests**: Included because FR-008 explicitly requires the implement step to sweep stale tests that encode the removed strings and old water yield. Local gates are typecheck + lint only (owner rule: unit tests run in CI).

**Organization**: Tasks are grouped by user story. US1 (clean rows) and US2 (water fix) are both P1; the UI-sweep edits all land in `src/ui/screens/SteamMvpScreen.tsx`, so tasks in that file run sequentially.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)
- Exact file paths included in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Prerequisites check — no new dependencies or modules (plan: none added).

- [X] T001 Verify prerequisites per quickstart.md: branch `155-forest-row-cleanup` checked out, `node_modules` present (`npm install` if absent)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gate that MUST complete before ANY story implementation.

⚠️ **CRITICAL**: No user story work can begin until this phase is complete

- [X] T002 Invoke the `/frontend-design` skill (Constitution XII mandatory gate, plan decision 7) and record the binding decision: pixel-art style, icons, layout, row order, verbs, and interactions stay byte-identical (FR-007); only the specified row strings and the water yield value change

**Checkpoint**: Design gate cleared — story implementation can begin

---

## Phase 3: User Story 1 - Clean resource rows (Priority: P1) 🎯 MVP

**Goal**: No green "Ready" status line and no "By hand"/"by hand" prefix on any resource/gathering row, UI-wide (all rendered occurrences live in `SteamMvpScreen.tsx` per research R6); smelting rows keep their genuine input→output form.

**Independent Test**: Open the Forest screen — Wood/Flint/Dirt and Clay/Gravel rows show `1 <Resource>` with no Ready line and no By-hand prefix; Mine Stone row reads `1 Stone`; smelting rows still read `1 Copper → 1 Copper ingot`; blocked rows keep their hint text; "Complete" status unaffected.

### Implementation for User Story 1

All tasks edit the same file → run sequentially.

- [X] T003 [US1] In `src/ui/screens/SteamMvpScreen.tsx` `renderRow` compact branch (~line 748): change `stateText={reasonText || (complete ? "Complete" : "Ready")}` to render an empty string instead of `"Ready"` (research R1) — `reasonText` precedence and `"Complete"` stay per contracts/ui-row-strings.md
- [X] T004 [US1] In `src/ui/screens/SteamMvpScreen.tsx` `renderVeinRow` (~line 799): change `stateText={reasonText || (showReady ? "Ready" : "")}` to `stateText={reasonText}`; keep the `showReady` parameter, the `data-state="ready"` attribute, and its aria-label use at ~line 806 (research R1 — only the visible string goes)
- [X] T005 [US1] In `src/ui/screens/SteamMvpScreen.tsx` `VeinRow` interface (~line 181): make `inputsText` optional per data-model.md `VeinRow.inputsText`; change `renderVeinRow`'s measure (~line 798) to the filtered join `[row.inputsText, row.outputsText].filter(Boolean).join(" → ")` already used at line 747 (research R2)
- [X] T006 [US1] In `src/ui/screens/SteamMvpScreen.tsx` hand-gathering rows: delete `inputsText` from all 7 rows (~lines 826, 835, 843, 867, 876, 885, 908: wood, flint, dirt, clay, gravel, water, stone) per data-model.md `VeinRow.inputsText`; normalize `mine-stone` `outputsText` `"+1 Stone"` → `"1 Stone"` per data-model.md `VeinRow.outputsText`; `smelt-*` rows keep their `inputsText` (FR-004)

**Checkpoint**: US1 fully functional — every hand-gathering row reads `"<amount> <Resource>"` with no Ready placeholder; independently testable via the static grep in T013 and manual view

---

## Phase 4: User Story 2 - Correct Water gathering (Priority: P1)

**Goal**: Riverbank Water row hint reads `Requires a bucket.` while locked, and one gather yields exactly 1 Water with feedback `Collected 1 water.`; downstream texts derive from content and self-update.

**Independent Test**: Before unlocking bronze, the Water row hint reads `Requires a bucket.` and clicking gathers nothing; after unlocking, one gather increases water by exactly 1, the row reads `1 Water`, and feedback reads `Collected 1 water.`

### Implementation for User Story 2

- [X] T007 [P] [US2] In `src/content/steam.ts` (~line 163, `sources[]` entry `spring-water`): change `gain: { water: d(5) }` → `d(1)` per data-model.md `Water source.gain` (Decimal preserved, Principle III); feedback and compact-row measure derive automatically (research R4 — no code change elsewhere)
- [X] T008 [US2] In `src/ui/screens/SteamMvpScreen.tsx` Riverbank water row (`riverbankVeinRows`, ~line 889): hard-code the blocked reason as `"Requires a bucket."` per data-model.md `VeinRow.reason` (research R3 — do NOT edit `LOCKED_TEXT`, it is shared with the bronze recipe row and compact Power-tab row); change `outputsText` `"5 Water"` → `"1 Water"` (~line 886) per data-model.md `VeinRow.outputsText`. Same file as T003–T006 → run after T006

### Tests for User Story 2 (FR-008 sweep — water-only; no test encodes "Ready" or "By hand" per research R5)

- [X] T009 [P] [US2] In `tests/unit/content/steam-content.test.ts` (~line 185): change the water gain assertion from `d(5)` to `d(1)`
- [X] T010 [P] [US2] In `tests/unit/ui/SteamMvpScreen.test.tsx`: the locked-hint assertion (~line 300, `forest-water-reason`) expects `"Requires a bucket."` instead of `"Alloy bronze to unlock the bucket."`; the five-water test (~lines 306–315) becomes one-water — water increases by 1, feedback reads `"Collected 1 water."`
- [X] T011 [US2] In `tests/unit/steam/fixtures.ts` (~line 43): raise `steamWalkthrough` spring-water gathers from 7 to 35 at 100 ms spacing (75 000…78 400, all before the 82 000 ms machine steps) so the boiler sees the same 35-water supply (research R5 fixture strategy); first confirm gather has no cooldown constraint in `src/engine/steam.ts` — if a minimum spacing exists, use the smallest legal spacing or an alternate seeding approach preserving the same totals
- [X] T012 [US2] In `tests/unit/steam/production.test.ts`: update water-stock and batch assertions to match the 35-gather fixture (~lines 70, 76, 269, 278, 324, 366, 418, 483) and the single-gather assertion (~line 241, `"5"` → `"1"`) and any dry-restart batch-completion expectation that assumed 5-water funding (research R5); seeded-inventory `water: d(5)` setups are starting stock, not yields — leave them; never weaken an assertion to make it pass; if a batch-count assertion shifts despite the fixture adjustment, adjust the fixture counts (depends on T011)

**Checkpoint**: US2 fully functional — locked hint, 1-water yield, and swept tests all consistent; independently testable via the static grep in T013 and a manual playthrough

---

## Phase 5: Polish & Cross-Cutting Concerns

- [X] T013 [P] Static sweep per quickstart.md from repo root: zero hits for `'"Ready"'` and `"By hand"`/`"by hand"` in `src/ui/` (only the out-of-scope `rowDetail` descriptor `"Gather by hand"` may remain); zero hits for `"5 Water"`, `"Collected 5"`, `"Alloy bronze to unlock"` in `tests/`; `src/content/steam.ts` water gain line reads `d(1)`
- [X] T014 [P] Local gates: `npm run typecheck` and `npm run lint` must pass (no local unit test runs — CI owns the suite per owner rule; no code comments introduced per FR-009)
- [X] T015 Run `/web-game-playtest` verification of the quickstart.md manual walkthrough: clean rows on Forest/Mine, blocked-row hints kept (FR-002), water locked hint, unlocked gather +1 with `Collected 1 water.`, smelting rows unchanged, pixel-art style preserved (SC-005)
- [X] T016 Run `/ponytail-debt` (Constitution X, mandatory post-implement) — resolve any `ponytail:` comments introduced (none expected)
- [X] T017 Update Feature Ledger `.specify/memory/roadmap.md`, then commit and push via the `speckit.git.commit-push` post-implement hook

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — T001 only
- **Foundational (Phase 2)**: Depends on T001 — T002 (frontend-design gate) BLOCKS all story work
- **US1 (Phase 3)** and **US2 (Phase 4)**: Both depend on T002; T007 is independent of the UI file and may run any time after T002
- **Polish (Phase 5)**: Depends on all story tasks

### Within Each User Story

- All `SteamMvpScreen.tsx` edits are same-file → sequential: T003 → T004 → T005 → T006 → T008
- T011 → T012 (production assertions follow the fixture change); T009 and T010 are independent files

### Parallel Opportunities

- T007 (content) runs in parallel with any T003–T006 task (different files)
- T009 ∥ T010 (different test files), both independent of the source edits
- T013 ∥ T014 (grep sweep vs gate run)

---

## Parallel Example: User Story 2

```bash
# After T002 and T007, these touch different files and can run together:
Task: "content gain assertion d(5) -> d(1) in tests/unit/content/steam-content.test.ts"   # T009
Task: "hint + five-water sweep in tests/unit/ui/SteamMvpScreen.test.tsx"                  # T010
Task: "content-only yield edit in src/content/steam.ts"                                   # T007
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 → T002 (frontend-design gate)
2. T003–T006 (row-string sweep in `SteamMvpScreen.tsx`)
3. **STOP and VALIDATE**: rows read `1 <Resource>` with no Ready/By-hand anywhere

### Incremental Delivery

1. Setup + Foundational → gate cleared
2. US1 → clean rows everywhere (MVP)
3. US2 → T007 + T008 (behavior), then T009–T012 (test sweep, FR-008)
4. Polish → sweep grep, gates, playtest, ponytail-debt, ledger, commit+push

### Single-Worker Note

One worker executes all tasks sequentially; [P] markers denote file-level parallelism only (relevant if the coordinator splits work).

---

## Notes

- [P] tasks = different files, no dependencies
- No save migration, no engine/state edits, no new deps (plan: 2 source + 4 test files, ~25 edited lines)
- Owner rules reflected: no code comments (FR-009); unit tests CI-only; frontend-design gate before implementation; web-game-playtest for verification