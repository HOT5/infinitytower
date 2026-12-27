# Tasks: Quest Progress Clamping + Quest Contract Hardening

**Input**: Design documents from `specs/159-quest-clamp-contract/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/quest-registry.md, quickstart.md

**Tests**: Included — the spec's SC-003 (validation fault classes) and the clamp logic require runnable checks; the repo runs tests in CI only, so test tasks verify locally with `npx vitest run <file>`.

**Organization**: Foundational shared renderer → US1 quest-row clamp → US2 proof-meter clamp → US3 registry migration → Polish.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1/US2/US3 map to spec user stories
- Exact file paths included; **no code comments anywhere in the diff** (owner rule)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: None — branch `169-quest-progress-clamp` exists from `origin/main` (d8ac2c8), dependencies installed (npm). No setup tasks.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The shared clamped renderer every consumer routes through (FR-007). MUST complete before story work.

- [X] T001 Create tests/unit/ui/progress-meter.test.tsx covering the clamped-progress contract from data-model.md "Progress display model": width `min(current/target, 1)*100%` for below/at/above target, "Completed" label when `met`, `"{clamped} / {target}"` otherwise, `clampCurrent` returns `min`. Test must fail before T002 exists.
- [X] T002 Create src/ui/components/ProgressMeter.tsx exporting `ProgressBar({ current, target, met })` and `clampCurrent(current, target)` per contracts/quest-registry.md; the component owns all row progress math (data-model.md "Progress display model"). T001 must pass.

**Checkpoint**: Renderer unit check green; no consumer written yet.

---

## Phase 3: User Story 1 - Completed objective stops overflowing the quest book (Priority: P1) 🎯 MVP

**Goal**: Quest-book objective rows clamp at 100% and read "Completed" (green) at/above target; no overflow of the objective box or panel.

**Independent Test**: Fresh profile → Mine → gather stone past the quest target → open quest book → "Collect two loose stone" row shows full bar inside the panel and "Completed".

### Implementation for User Story 1

- [X] T003 [US1] In src/ui/components/QuestBook.tsx replace the hand-rolled objective row math (width `(current/target)*100%`, raw `{current} / {target}` count) with `ProgressBar` from src/ui/components/ProgressMeter.tsx, passing `objective.current`, `objective.target`, `objective.met`; keep the existing objective list markup/classes intact.
- [X] T004 [US1] In src/ui/styles.css add the completed-state count rule: `.quest-book .progress-count.done { color: var(--green); }` (reuse existing `--green` token as used by `.fill.met`; no CSS comments).

**Checkpoint**: SC-001 reproducible in the running game (verified in Polish T012).

---

## Phase 4: User Story 2 - No progress display anywhere can overflow (Priority: P2)

**Goal**: The only other unclamped display (Tower proof meters) clamps its counts and values; safe-by-construction displays documented, untouched.

**Independent Test**: Tower tab with repeat batches running past proof targets → `proof-label` / `proof-batches` counts never exceed targets; bars stay full; console clean.

### Implementation for User Story 2

- [X] T005 [US2] In src/ui/screens/SteamMvpScreen.tsx clamp the proof display via `clampCurrent` from src/ui/components/ProgressMeter.tsx: `proof-label` text, `proof-meter` value, `proof-batches` text (ids and `<progress>` structure frozen per contracts/quest-registry.md). No changes to manual/processor meters, identification samples, or chapter counts — safe by construction per research.md R1.

**Checkpoint**: All routed progress displays clamped or documented safe.

---

## Phase 5: User Story 3 - One quest definition, checked at build time (Priority: P3)

**Goal**: Single `QUESTS` registry replaces the four scattered tables; labels bound to events; `validateQuestRegistry` rejects the four owner fault classes; 12 quests migrated byte-identically.

**Independent Test**: `npx vitest run tests/unit/steam/quest-book.test.ts tests/unit/content/steam-content.test.ts` green; corrupted registry copies fail validation naming the quest.

### Implementation for User Story 3

- [X] T006 [US3] In src/content/quest-book.ts add the registry per contracts/quest-registry.md and data-model.md: `QuestObjective { label, event }`, `QuestDef` (fields per data-model.md "QuestDef" — `id`, `title`, `description`, `reward`, `glyph`, `chapter`, `prerequisite`, `objectives`), shared `STEAM_PROOF` event const, `QUESTS` with all 12 migrated quests (strings byte-identical to today's GOAL_TITLES/QUEST_COPY/QUEST_CHAPTERS), `QUEST_CHAPTERS` derived in first-appearance order, `questTitle(id)`, and `validateQuestRegistry(quests)` implementing the five rules in data-model.md "Validation rules". Delete `QUEST_COPY`/`QuestCopy`; keep glyph art exports. Imports from content/steam.ts are `import type` only.
- [X] T007 [US3] In src/content/steam.ts derive `steamContent.goals` from the imported `QUESTS`: `events` = objective events deduped by reference (contracts/quest-registry.md); GoalDef type, counter keys, and `validateSteamContent` unchanged.
- [X] T008 [US3] In src/state/steam-selectors.ts delete `GOAL_TITLES` (route lookups through `questTitle`), add `label: string` to `QuestBookObjective`, and build `selectQuestBook` rows from registry objectives (proof-group labels map positionally to batches/ticks/ingots; raw `{ current, target, met }` unchanged — data-model.md "Derived shapes").
- [X] T009 [US3] In src/ui/components/QuestBook.tsx source description/reward/glyph/chapter labels from the registry (QUESTS lookup / `questTitle`) and render `objective.label` instead of `copy.objectiveLabels[index]`; remove QUEST_COPY imports.
- [X] T010 [US3] Rewrite tests/unit/steam/quest-book.test.ts against the registry: bound labels, derived chapters (same partition/order), `validateQuestRegistry(QUESTS)` ⇒ `[]`, selector contracts (status, requiredTitles, proof expansion with labels), plus one fault-injection case per data-model.md validation rule class (duplicate id, unknown glyph, empty title, label-count mismatch) asserting the message names the quest.
- [X] T011 [P] [US3] In tests/unit/content/steam-content.test.ts assert `validateQuestRegistry(QUESTS)` is `[]` and that derived goals keep today's ids, order, and event targets.

**Checkpoint**: All 12 quests render byte-identical text; validation green; no save-format change.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T012 Run `npm run typecheck`, `npm run lint`, and `npx vitest run tests/unit/ui/progress-meter.test.tsx tests/unit/steam/quest-book.test.ts tests/unit/content/steam-content.test.ts tests/smoke/steam-mvp.test.tsx`; grep the full diff for added code/CSS comments and remove any (owner rule).
- [X] T013 Run quickstart.md playtest via the web-game-playtest skill: dev server detached (log %TEMP%\it-dev.log), 4/2 stone scenario at 1116 px and 390 px, proof-meter past-target check, console clean (SC-001, SC-005).
- [X] T014 Run /ponytail-debt (resolve any `ponytail:` comments introduced — expected: none) and update the Feature Ledger row for item 169 in .specify/memory/roadmap.md.
- [X] T015 Commit + push via the speckit git hooks (after_implement forced hook), then open the PR to main (no merge; no confidence labels) and verify remote state by hand if the push wrapper trips on git stderr.

---

## Dependencies & Execution Order

- Phase 2 (T001→T002) blocks all stories — every consumer imports ProgressMeter.
- US1 (T003, T004) after Phase 2; US2 (T005) after Phase 2, independent of US1.
- US3 (T006→T007→T008→T009, tests T010/T011) after US1 (QuestBook.tsx overlap: T009 builds on T003); T011 parallel with T010 (different files).
- Polish after all stories.

### Parallel Opportunities

- T004 (styles.css) parallel with T003 after T002.
- T005 independent of US1/US3 files except the ProgressMeter import.
- T010 / T011 parallel (different test files).

## Implementation Strategy

MVP = Phase 2 + US1: the owner-reported overflow is fixed and verifiable in the running game before any schema work lands. US2 then closes the game-wide sweep; US3 hardens the contract on the migrated registry. Each phase keeps typecheck/lint green.