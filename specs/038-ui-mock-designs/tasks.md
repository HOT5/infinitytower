---
description: "Task list for feature 038-ui-mock-designs (UI mock redesign, three independent design directions)"
---

# Tasks: UI Mock Redesign, Three Independent Design Directions

**Input**: Design documents from `specs/038-ui-mock-designs/` (spec.md, plan.md, research.md, data-model.md, contracts/ui-mock-contract.md, quickstart.md)

**Tests**: None. The spec requests no test tasks; this feature ships static deliverables and validation is the quickstart guide (observational checks, not test suites). No local test runs (CI-only rule); `src/` is untouched so CI stays green by construction.

**Organization**: Tasks are grouped by user story from spec.md: US1 (P1) three divergent directions, US2 (P2) per-direction branding, US3 (P3) copy and juice quality.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3 per spec.md user stories
- Exact file paths included; deliverable root is `docs/mocks/038/`

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace readiness. No project scaffolding: the deliverable is plain files under `docs/mocks/038/`, directories materialize with their first file.

- [ ] T001 Verify workspace: `git fetch --all --prune`, branch `HOT5/038-ui-mock-designs` fresh off latest `origin/main`, clean tree, `npm install` if node_modules missing (Playwright is already a devDependency; no new dependencies are added by this feature)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The frontend-design token plans (research R1/R2, Principle XII gate) and the real game data reference. No direction HTML may be built before this phase completes.

- [ ] T002 Compile the game data cheat sheet: read `src/content/mining.ts` and the current screens (`src/ui/screens/*.tsx`, `src/ui/components/*`) and record real data shapes for mock content in `specs/038-ui-mock-designs/mock-data-notes.md`: ore types, bars, pickaxe tiers with durability, shafts with richness tiers, research nodes and costs, credits/research-point values, compact-notation number examples (FR-011 source material)
- [ ] T003 [P] Write direction A token plan per frontend-design skill (4-6 named hex colours, display/body/utility type roles, one-sentence layout concept with ASCII wireframe, one signature element) and self-critique it against the three known AI-design defaults and the current Charcoal Forge baseline (research R2); record plan plus critique outcome in `docs/mocks/038/<slug-a>/brand/NOTES.md` (data-model.md `Design Direction.token_plan`); slug named from the direction identity (research R10 seeds are non-binding)
- [ ] T004 [P] Write direction B token plan and self-critique, recorded in `docs/mocks/038/<slug-b>/brand/NOTES.md` (same contract as T003; data-model.md `Design Direction.token_plan`)
- [ ] T005 [P] Write direction C token plan and self-critique, recorded in `docs/mocks/038/<slug-c>/brand/NOTES.md` (same contract as T003; data-model.md `Design Direction.token_plan`)
- [ ] T006 Cross-check the three recorded token plans side by side for independence (data-model.md `Design Direction.independence`): no shared palette family, typeface role, layout skeleton, or brand concept; rework the weaker plan and re-record `brand/NOTES.md` until the pair is distinct (contracts/ui-mock-contract.md items 13-15)

**⚠️ CRITICAL**: No user story HTML build starts before T006 passes.

**Checkpoint**: Foundation ready, three binding and mutually distinct token plans on disk.

---

## Phase 3: User Story 1 - Compare Three Divergent Directions (Priority: P1) 🎯 MVP

**Goal**: Three complete, mutually unrelated full-app mock directions, each covering all 11 surfaces, walkable game loop, opens with no build step.

**Independent Test**: Open each direction's `index.html` from the filesystem; every surface renders, the mine-smelt-sell-research-upgrade loop is legible, and side-by-side comparison yields at least three named differences per pair (spec US1 scenarios 1-3).

### Implementation for User Story 1

- [ ] T007 [P] [US1] Build direction A `docs/mocks/038/<slug-a>/index.html`: all 11 surfaces (`#mine`, `#inventory`, `#equipment`, `#shop`, `#market`, `#furnace`, `#research`, `#shell`, `#settings`, `#dialogs`, `#admin`) via a few lines of vanilla hash navigation; 1280×720 landscape stage scaled to fit the window; inline mock data taken from `specs/038-ui-mock-designs/mock-data-notes.md` in compact notation (FR-011); design follows direction A `brand/NOTES.md` token plan exactly (FR-009); light CSS motion only where the direction's signature calls for it; zero combat content (FR-003); unslop-passed strings (FR-008); no files outside this direction's directory
- [ ] T008 [P] [US1] Build direction B `docs/mocks/038/<slug-b>/index.html` (same contract as T007, direction B token plan and slug)
- [ ] T009 [P] [US1] Build direction C `docs/mocks/038/<slug-c>/index.html` (same contract as T007, direction C token plan and slug)
- [ ] T010 [US1] Walk the game loop per direction (quickstart.md section 2): mine, inventory, furnace, market, research, equipment/shop progression legible end to end in each of the three pages; fix gaps found in `docs/mocks/038/*/index.html` (depends on T007-T009)
- [ ] T011 [US1] Run the independence side-by-side check (quickstart.md section 3, spec US1 scenario 2) on the three built pages: name at least three concrete differences per pair; if any pair converges, rework the weaker direction's page to its token plan (depends on T007-T009)

**Checkpoint**: US1 complete. The three-direction comparison set is reviewable on its own (MVP).

---

## Phase 4: User Story 2 - Judge Each Direction's Brand (Priority: P2)

**Goal**: One logo concept per direction: symbol plus wordmark lockup, legible at 16 px in one colour, distinct across directions and from the current app brand.

**Independent Test**: Open `brand/symbol.svg` and `brand/lockup.svg` per direction; each mark stays readable at true 16 px and one colour and is distinguishable from the other two and from the current top-bar pickaxe glyph (spec US2 scenarios 1-2).

### Implementation for User Story 2

- [ ] T012 [P] [US2] Design direction A brand concept with the logo-design skill fast track: `docs/mocks/038/<slug-a>/brand/symbol.svg` (`viewBox="0 0 256 256"`, path-constructed letterforms, no live `<text>`, no rasters/filters) and `brand/lockup.svg` (horizontal lockup); run the skill's audit and preview scripts (`python` on Windows) and pass the true-16px and one-colour tests; colour from direction A palette, 1-2 colours (contracts items 10-12; data-model.md `Brand Concept`)
- [ ] T013 [P] [US2] Design direction B brand concept, same contract as T012 in `docs/mocks/038/<slug-b>/brand/`
- [ ] T014 [P] [US2] Design direction C brand concept, same contract as T012 in `docs/mocks/038/<slug-c>/brand/`
- [ ] T015 [US2] Run the brand distinction check (quickstart.md section 4, SC-004) across the three marks plus the current app brand; rework any mark that fails distinction or small-size legibility (depends on T012-T014)

**Checkpoint**: US1 and US2 both functional; every direction carries its own tested brand.

---

## Phase 5: User Story 3 - Trust the Copy and the Juice (Priority: P3)

**Goal**: Zero unslop violations in all mock copy, and a pixelfx-informed effects note per direction.

**Independent Test**: The banned-pattern grep over `docs/mocks/038/` returns zero hits (dash scan; AI-vocabulary scan), and each direction carries an effects note naming treatments for the four key moments (spec US3 scenarios 1-2).

### Implementation for User Story 3

- [ ] T016 [P] [US3] Write direction A effects note in `docs/mocks/038/<slug-a>/brand/NOTES.md` (data-model.md `Design Direction.effects_note`): treatment for swing hit, smelt completion, sale payoff, mine level-up in direction A's visual language, using pixelfx vocabulary (hard ramp steps, one focal point, fast-in/slow-out timing, no `Math.random()` in motion); align any existing CSS motion in `index.html` with the note
- [ ] T017 [P] [US3] Write direction B effects note, same contract as T016
- [ ] T018 [P] [US3] Write direction C effects note, same contract as T016
- [ ] T019 [P] [US3] Unslop copy pass per direction: scan every user-facing string in `docs/mocks/038/*/index.html` against the unslop rule list (rules 3, 5, 7-19, 22-33) and rewrite violations in place; keep meaning and each direction's voice
- [ ] T020 [US3] Final copy scan over all of `docs/mocks/038/` using the quickstart.md section 5 greps; zero hits required before this phase closes (SC-005) (depends on T016-T019)

**Checkpoint**: All three stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T021 [P] Create the entry page `docs/mocks/038/index.html`: three direction cards (name, one-line idea, working link), nothing else (contracts item 1)
- [ ] T022 [P] Render direction A PNGs: one 1280×720 screenshot per surface into `docs/mocks/038/<slug-a>/renders/` via Playwright (already installed; `npx playwright screenshot` against the local file or a throwaway node script per quickstart.md section 7) (FR-005, contracts item 19)
- [ ] T023 [P] Render direction B PNGs into `docs/mocks/038/<slug-b>/renders/` (same contract as T022)
- [ ] T024 [P] Render direction C PNGs into `docs/mocks/038/<slug-c>/renders/` (same contract as T022)
- [ ] T025 Run the full quickstart.md validation (sections 1-8) and record results in the task note; fix anything that fails (depends on all phases)
- [ ] T026 Scope proof (FR-010, SC-006): `git diff --stat origin/main...HEAD -- src/ tests/` is empty and `git status --short` shows only `docs/mocks/038/` and `specs/038-ui-mock-designs/` paths
- [ ] T027 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced by the mocks (Principle X); mocks may carry at most a note that hash navigation is a deliberate ceiling with an upgrade path
- [ ] T028 Update the Feature Ledger `.specify/memory/roadmap.md` with the 038 story outcome (decision log entry: three directions delivered, owner picks next)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 only; no dependencies
- **Foundational (Phase 2)**: T002 independent; T003-T005 parallel after workspace ready; T006 blocks all user story work
- **US1 (Phase 3)**: T007-T009 parallel after T006; T010, T011 after their builds
- **US2 (Phase 4)**: T012-T014 parallel (brand files live beside direction pages; can start once each direction's token plan exists, i.e. after T006); T015 after all three
- **US3 (Phase 5)**: T016-T019 parallel after the relevant direction page exists; T020 after all
- **Polish (Phase 6)**: T021-T024 parallel after US1/US2 pages are final; T025-T028 after everything

### User Story Dependencies

- **US1**: Needs Phase 2 only; the three direction builds are independent of each other
- **US2**: Needs Phase 2 token plans (palettes bind the marks); independent of US1's other directions
- **US3**: Needs US1 pages for copy scan and motion alignment; independent per direction

### Within Each User Story

- Token plan before page build (frontend-design gate, Principle XII)
- Page build before loop walk, independence check, copy scan, renders
- Logo symbol before lockup; per-direction build before distinction check

### Parallel Opportunities

- T003/T004/T005 in parallel (one NOTES.md per direction)
- T007/T008/T009 in parallel (one index.html per direction)
- T012/T013/T014 in parallel; T016/T017/T018 in parallel; T019 split per direction
- T021/T022/T023/T024 in parallel

---

## Parallel Example: User Story 1

```bash
# After T006 passes, the three direction builds touch disjoint files and can run together:
Task: "Build direction A docs/mocks/038/<slug-a>/index.html (T007)"
Task: "Build direction B docs/mocks/038/<slug-b>/index.html (T008)"
Task: "Build direction C docs/mocks/038/<slug-c>/index.html (T009)"
```

Note: this session runs the cycle sequentially per the owner rule (one task = one chat), so parallelism is an ordering note, not a staffing plan.

---

## Implementation Strategy

### MVP First (User Story 1)

1. T001 workspace, T002 data cheat sheet, T003-T006 token plans (foundational gate)
2. T007-T009 three direction pages, T010-T011 loop walk and independence check
3. STOP and validate: the comparison set is reviewable by the owner on its own

### Incremental Delivery

1. Foundational complete → three binding, distinct token plans
2. US1 → full comparison set (MVP)
3. US2 → each direction carries a tested brand
4. US3 → copy and juice quality gate
5. Polish → entry page, renders, validation, ledger

### Gates Before the Build

- Principle XII: no direction HTML before its token plan passes the frontend-design self-critique (T003-T006)
- FR-010/SC-006: T026 proves `src/` and `tests/` untouched
- No local test runs at any point; validation is quickstart.md

---

## Notes

- [P] tasks = different files, no dependencies
- Each user story is independently completable and testable
- Commit after each task or logical group via the speckit commit-push wrapper; verify by hand afterwards (wrapper trips on git stderr under PowerShell 5.1)
- Slugs (`<slug-a/b/c>`) are fixed by the T003-T005 token plans and used verbatim in later paths
- Avoid: shared CSS or assets between directions, any file outside `docs/mocks/038/` and `specs/038-ui-mock-designs/`, combat vocabulary, AI-design defaults without recorded justification