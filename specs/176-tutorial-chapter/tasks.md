# Tasks: Tutorial Chapter Before Stone Age

**Input**: Design documents from `specs/176-tutorial-chapter/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/quest-content.md, quickstart.md

**Tests**: Requested by the spec (FR-011 validators; FR-007 old-save safety). Per owner policy
the suite runs in **CI only** — no local test runs; test tasks below are assertion touch-ups
committed for CI.

**Organization**: grouped by user story. This is a content-data feature (~3 file edits, zero
engine change). T001 (frontend-design gate, Constitution XII) binds everything because the
sidebar gains a chapter row and the default selection shifts.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no dependency on an incomplete task
- **[Story]**: US1 / US2 / US3
- Constraints carried from plan + coordinator: no Tinkers content, no combat framing,
  **no code comments in any shipped diff** (owner rule), `STEAM_SAVE_VERSION` stays **23**,
  npm not pnpm.

## Path Conventions

Single project: `src/`, `tests/` at repository root (plan.md Structure Decision).

---

## Phase 1: Setup (Design Gate)

**Purpose**: the `/frontend-design` gate that binds every UI-affecting decision before
implementation begins (Constitution XII / FR-009).

- [x] T001 Invoke the `/frontend-design` skill gate for the quest-book sidebar delta: a third
      chapter row (Tutorial) and a shifted default selection (`q-tut-flint` becomes
      `QUEST_CHAPTERS[0].goalIds[0]`). Expected outcome per plan.md Phase B: "no component
      change — `src/ui/components/QuestBook.tsx` renders generically and needs no edit" or a
      justified minimal delta recorded as the gate decision. The gate decision is the baseline
      for T013's fidelity check. Blocks all implementation tasks.

**Checkpoint**: gate cleared → content tasks may begin.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: the `src/content/steam.ts` + label deltas both stories consume. All tutorial
objectives reference these resources/recipes; no story can complete without them.

- [x] T002 Apply the steam content deltas in `src/content/steam.ts` per `data-model.md` §3:
      (a) resources `wool`, `wooden-pickaxe`, `wooden-axe` added (Decimal via `d()`);
      (b) `data-model.md` §3 `sources.field-scavenge.gain` becomes
      `{ cotton: d(1), leather: d(1), string: d(1), wool: d(1) }`;
      (c) recipes `craft-wood-pick` and `craft-wood-axe` appended, each per `data-model.md` §3
      `recipes.craft-wood-pick` / `recipes.craft-wood-axe`: stationId `workbench`, input
      `{ wood: d(3) }`, output `d(1)` of the respective resource, `durationTicks: 1`,
      requirement `EMPTY` (no shovel/hoe recipes — spec FR-002 assumption);
      (d) `build-furnace.requirement` relaxed from `{ kind: "fact", id: "q-t0-coke-oven" }` to
      `EMPTY` (`data-model.md` §3 `recipes.build-furnace` — the only gate change; no other
      recipe/machine/source requirement is touched);
      (e) `data-model.md` §3 `machines.workbench.allowedRecipeIds` += `craft-wood-pick`,
      `craft-wood-axe`. No code comments.
- [x] T003 [P] Add display labels in `src/state/steam-selectors.ts` per `data-model.md` §4:
      `RESOURCE_NAMES` entries `wool: "Wool"`, `"wooden-pickaxe": "Wooden pickaxe"`,
      `"wooden-axe": "Wooden axe"`; `RECIPE_LABELS` entries `"craft-wood-pick": "Craft wooden
      pickaxe"`, `"craft-wood-axe": "Craft wooden axe"` (display only — `data-model.md` §4).

**Checkpoint**: steam content + labels complete → tutorial quest entries can reference them.

---

## Phase 3: User Story 1 - New player completes the tutorial chapter (Priority: P1) 🎯 MVP

**Goal**: exactly 7 tutorial quests (GTNH "And So, It Begins" adapted), chapter listed first,
linear prerequisite chain, every objective bound to an existing gather/install/recipe event.

**Independent Test**: fresh game, quest book open → Tutorial first with "Where's the Flint?"
selected; complete all 7 quests with in-game actions only (quickstart Scenario 1); chapter
reaches 7/7.

### Implementation for User Story 1

- [x] T004 Prepend 7 `QuestDef` entries to `QUESTS` in `src/content/quest-book.ts` (before
      `q-t0-sand`, so chapter "Tutorial" derives first via `QUEST_CHAPTERS`), exactly per
      `data-model.md` §1: ids `q-tut-flint`, `q-tut-table`, `q-tut-tools`, `q-tut-stone`,
      `q-tut-leather`, `q-tut-wool`, `q-tut-fire`; glyph and objective events per the §1 table
      (`data-model.md` §1 `QuestDef.prerequisite`: EMPTY for `q-tut-flint`, `{ kind: "fact",
      id: <prev> }` linearly through the chain — FR-003); titles/descriptions/rewards per the
      §1 authoring table (Cotton-quest tone; `q-tut-leather`/`q-tut-wool` carry the §1
      placeholder wording — mock quests, no combat/mob wording per FR-010; halved counts per
      FR-005). No Tinkers content, no code comments.
- [x] T005 [P] [US1] In `tests/unit/content/steam-content.test.ts`, ensure the
      `validateSteamContent` assertion still expects `[]` with the tutorial content included
      (contract `contracts/quest-content.md` §Gate invariants rule 2: all 35 goals reachable,
      workbench allows both new recipes, no gate cycle); update any count/order assumptions to
      the new content. CI-only — do not run locally.
- [x] T006 [P] [US1] In `tests/unit/steam/quest-book.test.ts`, update any hard-coded QUESTS
      length / chapter-list / order assumptions (plan risk "CI tests hard-code QUESTS
      length/order") so registry validation covers 7 tutorial + 24 Stone Age + 4 Steam goals
      with Tutorial first; `validateQuestRegistry` must return `[]` (contract rule 1). CI-only.

**Checkpoint**: fresh game plays the full tutorial end-to-end (quickstart Scenario 1).

---

## Phase 4: User Story 2 - Stone Age chains from tutorial completion (Priority: P1)

**Goal**: `q-t0-sand` and `q-t0-clay` gate on `q-tut-fire`; old saves load losslessly with no
migration and version unchanged.

**Independent Test**: fresh game — both Stone Age roots show Locked naming "Fire, Fire,
Grandpa!" until `q-tut-fire` completes, then Available; a pre-176 save loads with all
progress intact and tutorial facts false.

### Implementation for User Story 2

- [x] T007 Re-point the Stone Age roots in `src/content/quest-book.ts` per `data-model.md` §2:
      `q-t0-sand.prerequisite` and `q-t0-clay.prerequisite` from `EMPTY` to `{ kind: "fact",
      id: "q-tut-fire" }`. Locked-state UI already names the gate via `requiredTitles` — no
      component change. (Depends on T004 — same file.)
- [x] T008 [P] [US2] Old-save seeding verification in
      `tests/unit/steam/persistence.test.ts`: assert a pre-176 v23 save (with completed Stone
      Age facts and inventory) deserializes with (a) `STEAM_SAVE_VERSION` still **23** — no
      migration path added or changed in `src/engine/save/` (contract
      `contracts/quest-content.md` §Save contract); (b) the 7 `q-tut-*` facts absent from the
      save read `false`; (c) `wool` / `wooden-pickaxe` / `wooden-axe` inventory seeds `0`;
      (d) all saved true facts stay true. Covers SC-003 / FR-007. CI-only.

**Checkpoint**: tutorial is a genuine onboarding gate; save compatibility proven without a
version bump.

---

## Phase 5: User Story 3 - Sidebar shows three chapters with correct counts (Priority: P2)

**Goal**: sidebar renders "All chapters" + Tutorial (0/7), Stone Age (0/24), Steam Power
(0/4); default selection `q-tut-flint`; layout faithful to the approved mockup.

**Independent Test**: open the quest book at 1280×720 on a fresh game and compare against
`designs/quest-book.html`.

### Verification for User Story 3

- [x] T009 [US3] Visual fidelity check (after T004 and the T001 gate): open the quest book at
      1280×720 (`npm run dev`) and verify the sidebar matches `designs/quest-book.html` —
      rows `["All chapters", Tutorial, Stone Age, Steam Power]` with counts 0/7, 0/24, 0/4
      (SC-002), selected quest `q-tut-flint`, tutorial rows styled identically to Stone Age
      rows, no scroll/layout regression with four rows. Expected: no `QuestBook.tsx` edit;
      any delta must match the T001 gate decision (justify or fix). Delegate screenshot
      review to a subagent returning a text-only verdict (owner memory rule) and record the
      verdict in the commit message or ledger row.

**Checkpoint**: all stories independently verified.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T010 Run local gates in order (`run-gates`): `npm run typecheck` then
      `npm run lint` — both green with the tutorial content included (SC-005). No local test
      runs (owner policy; CI is the suite authority).
- [x] T011 [P] In-browser validation via `/web-game-playtest` of quickstart Scenarios 1–3:
      fresh-game tutorial playthrough (SC-001/SC-004), Stone Age gate lock/unlock, and
      old-save reload with zero console errors/warnings; save envelope still reports version
      23. Console must stay error-free.
- [x] T012 Run `/ponytail-debt`: resolve every `ponytail:` comment introduced (owner rule
      forbids code comments anyway — verify the diff contains none) and confirm reuse-only
      (no new modules, no new event kinds, no engine edit).
- [x] T013 Update the Feature Ledger row in `.specify/memory/roadmap.md` (tutorial chapter
      entry: content-only diff, no save migration, v23 unchanged) and refresh
      `.specify/feature.json` if it tracks the active step.
- [x] T014 Commit the feature on `HOT5/tutorial-before-stone-age` with explicit `git add` of
      touched paths (no `-A`); do NOT push — the coordinator handles the PR flow.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 gate — runs first, blocks all implementation (Constitution XII).
- **Foundational (Phase 2)**: T002 ∥ T003 (different files); both block the story phases.
- **US1 (Phase 3)**: T004 after T001+T002+T003; T005 ∥ T006 after T004.
- **US2 (Phase 4)**: T007 after T004 (same file as T004); T008 after T002 — can run in
      parallel with T007 (different file).
- **US3 (Phase 5)**: T009 after T004 + all content tasks (needs final rendering).
- **Polish (Phase 6)**: after all stories; T010 → T011 → T012 → T013 → T014 sequentially
      (gates in order, wrap-up last).

### Within Each User Story

- Content data before validator/test touch-ups (tests assert the shipped data).
- Same-file tasks (T004 → T007 in `quest-book.ts`) are serialized; never parallel.

### Parallel Opportunities

- T002 ∥ T003 (different files).
- T005 ∥ T006 (different test files).
- T007 ∥ T008 (content vs persistence test, different files).

---

## Parallel Example: Foundational + US2 test

```bash
Task: "Apply steam content deltas in src/content/steam.ts (T002)"
Task: "Add display labels in src/state/steam-selectors.ts (T003)"
# then, once T002/T004 land:
Task: "Re-point q-t0-sand/q-t0-clay prerequisites in src/content/quest-book.ts (T007)"
Task: "Old-save seeding assertions in tests/unit/steam/persistence.test.ts (T008)"
```

---

## Implementation Strategy

### MVP First (US1 — the tutorial is playable)

1. T001 gate → 2. T002 + T003 → 3. T004 (+ T005/T006 test touch-ups) → **STOP and validate**:
   quickstart Scenario 1 on a fresh game. The feature's core value is a completable, first
   chapter.

### Incremental Delivery

1. Setup + Foundational → content deltas ready.
2. US1 → tutorial playable (MVP).
3. US2 → tutorial gates Stone Age; old-save safety proven.
4. US3 → sidebar fidelity confirmed.
5. Polish → gates, playtest, ledger, commit.

---

## Notes

- [P] tasks = different files, no dependencies on an incomplete task.
- No code comments anywhere in the shipped diff (owner rule); no Tinkers content; no new
  engine code or event kinds; `STEAM_SAVE_VERSION` stays 23.
- Tests are CI-only; locally run only `npm run typecheck` / `npm run lint` (T010).
- Avoid: editing `src/engine/` or `src/ui/components/QuestBook.tsx` — plan.md verified both
  are unchanged by this feature; if either needs an edit, the seam assumption is wrong —
  stop and escalate.