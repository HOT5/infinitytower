# Tasks: Forest Trees â€” Multi-Direction Fall & Density

**Input**: Design documents from `specs/138-forest-trees/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/forest-scene-module.md, quickstart.md â€” all FINAL; scope is not revisited here.

**Tests**: Unit additions in `tests/unit/ui/forestScene.test.ts` are explicitly requested by the plan (Â§4) and quickstart; they run CI-counted per owner policy. No new test files.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1 = multi-direction fall (P1), US2 = density (P2), US3 = regression slice (P3)
- All paths are repository-root relative

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace readiness â€” the project already exists; nothing to scaffold.

- [X] T001 Verify branch `HOT5/138-forest-trees` is checked out at plan commit `3815c1d` (`git log -1`), then `npm install` (npm only, never pnpm)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Mandatory gate + the shared direction plumbing both stories build on.

**âš ï¸ CRITICAL**: No source-file edit begins until this phase is complete.

- [X] T002 Invoke the `/frontend-design` skill (MANDATORY gate, Constitution XII) against the Forest scene's visual/interactive surface before ANY art/renderer edit; confirm standing poses stay pixel-identical and the denser roster reads as the established forest look (plan.md Â§Constitution Check row XII); record the gate outcome in the implement commit
- [X] T003 In `src/ui/components/forestSceneArt.ts`: add `export const FALL_DIRS` and `export const fallDir` and move `treeSeed` here from `src/ui/components/ForestScene.tsx` â€” per `contracts/forest-scene-module.md` and `data-model.md` "Fall direction (new module constants)": `FALL_DIRS` exactly `[[1, 0], [-1, 0], [-0.72, 0.694]]` (order fixed, index = hash residue), `treeSeed` formula unchanged (`Math.floor(xÂ·853 + yÂ·43)`, audio-pitch values identical), `fallDir(shape)` = `FALL_DIRS[treeSeed(shape) % 3]`. Remove the original `treeSeed` from `ForestScene.tsx` and re-point its audio call sites at the moved export

**Checkpoint**: Direction plumbing exists; story phases can proceed.

---

## Phase 3: User Story 1 â€” Trees fall in varied directions (Priority: P1) ðŸŽ¯ MVP

**Goal**: Every struck tree falls in one of three deterministic directions (right / left / down-left diagonal) drawn from its authored placement; standing, regrow, timings, audio, particles, and yield unchanged.

**Independent Test**: Scripted wood harvests on the Forest tab with the in-page readout (T010) show â‰¥2 distinct recorded directions across â‰¥6 harvests, and a re-struck tree records the same direction after regrow.

### Implementation for User Story 1

- [X] T004 [P] [US1] In `src/ui/components/ForestScene.tsx`: `treeShape()` overrides the returned shape's `ux/uy` with `fallDir(tree.shape)` **iff** `tree.fall.phase âˆˆ {fall, bounce, down}`; every other phase returns the shape's own `ux/uy` untouched â€” per `contracts/forest-scene-module.md` invariants 1â€“3 and `data-model.md` "State transitions (render pose selection)". Do not touch `stepFall`, `strikeFall`, `fell()`, `DOWN_REST_SECONDS`, `GROW_SECONDS`, or audio seeds (FR-004) (depends on T003)
- [X] T005 [US1] In `tests/unit/ui/forestScene.test.ts`: add `fallDir` checks per quickstart.md "Unit checks" â€” pure and stable (same shape â‡’ same vector), band residues cover all 3 `FALL_DIRS` entries, and standing invariance (a `ready` shape's drawn vector equals its own `ux/uy`; direction applies only in `fall`/`bounce`/`down`), citing `data-model.md` "Fall direction" (depends on T003, T004)

**Checkpoint**: US1 fully functional â€” direction variety observable, standing poses untouched.

---

## Phase 4: User Story 2 â€” A visibly fuller forest (Priority: P2)

**Goal**: Roster grows 12 â†’ 26 trees (12 inside the harvest band x âˆˆ [68, 318]) with all existing art, square fill, and placement rules intact.

**Independent Test**: At scene start the roster readout shows total â‰¥ 24 and band count â‰¥ 8; harvests still work end to end; the passive tiled region stays tree-free.

### Implementation for User Story 2

- [X] T006 [P] [US2] In `src/ui/components/forestSceneArt.ts`: extend `BACKDROP_TREES` from 11 to 25 entries with the 14 authored `shape(x, y, h, r)` placements from the plan.md Â§2 table (default standing vector; totals 26 trees, 12 in band; all 3 directions represented among band trees). Every entry must satisfy `data-model.md` "Forest tree roster entry" validation rules â€” river clearance `|x âˆ’ riverY(y)| â‰¥ 56`, path clearance `â‰¥ 14` where on land, bridge rects `[121..148]Ã—[170..174]` and `[279..304]Ã—[164..168]` clear, pairwise trunk distance `â‰¥ 24`, tile margins `y âˆ’ h â‰¥ 2`, `4 â‰¤ x â‰¤ 396`, `y â‰¤ 246`, and the band edge rule `36 + x + uxÂ·h Â± 0.15h âˆˆ [0, 500]` / `116 + y + 0.59Â·|uy|Â·h + 0.15h â‰¤ 500` (plan.md "Counts" in `data-model.md`); re-run the same checks after any Â±few-px nudge; `HERO` unchanged (depends on T003 â€” same file)
- [X] T007 [US2] In `tests/unit/ui/forestScene.test.ts`: add roster-count assertions per quickstart.md "Unit checks" â€” `[HERO, ...BACKDROP_TREES]` length â‰¥ 24 and band entries (`x âˆˆ [68, 318]`) count â‰¥ 8, citing `data-model.md` "Counts". Same file as T005 â€” run after it (depends on T006, T005)

**Checkpoint**: US1 + US2 both functional and independently testable.

---

## Phase 5: User Story 3 â€” Everything else stays as it is (Priority: P3)

**Goal**: The regression slice proving the two changes above disturb nothing else â€” no engine, save, resolver, or content-schema file touched, no save version bump, existing tests pass.

**Independent Test**: The existing Forest-scene and steam-screen suites pass unmodified apart from the planned additions; diff inspection confirms the touched-file set.

- [X] T008 [US3] Test sweep per plan.md Â§4: confirm no stale assertions in `tests/unit/ui/forestScene.test.ts` (backdrop-paint iteration, direction-agnostic fall-cycle test, geometry tests all unaffected), then run `tests/unit/ui/forestScene.test.ts`, `tests/unit/ui/SteamMvpScreen.test.tsx`, `tests/smoke/app.test.tsx`, `tests/smoke/steam-mvp.test.tsx` (local run for feedback; CI is the counting authority); inspect the diff â€” only `src/ui/components/forestSceneArt.ts` and `src/ui/components/ForestScene.tsx` change under `src/`, no save-schema/resolver/engine file, no version bump (FR-008, US3 AS2) (depends on T004, T006)

**Checkpoint**: All three stories complete.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Gates, text-only in-app verification, and the post-implement obligations.

- [X] T009 [P] Run static gates in order: `npm run typecheck`, `npm run lint`, `npm run test`; inspect the full diff for zero code comments (FR-009 â€” owner rule; the plan's ponytail shortcut note stays in plan.md, not in code)
- [X] T010 Establish the in-page text readout for the Forest scene per quickstart.md "In-app text-only pass" step 2 (precedent: 137's canvas digest): expose roster total, band count, and the last N recorded fall directions (direction = `fallDir` of the struck tree, readable without pixels), in `src/ui/components/ForestScene.tsx`
- [X] T011 [US1] Playwright text-only verification pass per quickstart.md (no screenshots â€” owner rule): SC-002 readout at scene start (total â‰¥ 24, band â‰¥ 8); SC-001 â‰¥ 6 consecutive scripted wood harvests record â‰¥ 2 distinct directions, plus strike â†’ regrow (~2s rest + 1.1s grow) â†’ re-strike records the same direction; SC-004 wood count increases per harvest and the tree returns to standing; SC-003 at viewports 1440/959/470/365 the scene panel bounding box is square, `#forest-scene` keeps `width=500 height=500`, and the passive border seam is unchanged; `prefers-reduced-motion: reduce` emulation suppresses the fall animation (FR-010) (depends on T010, T004, T006)
- [X] T012 [P] Visual sanity delegated to a subagent returning a text-only verdict (never read screenshots in the main context): crown collisions and edge clipping in the denser forest at default and narrow breakpoints (depends on T006, T010)
- [X] T013 Resolve all `ponytail:` items via `/ponytail-debt` (the T003 hash-vs-authored-field shortcut is recorded in plan.md, so no code comments should exist to clear â€” verify), and update the Feature Ledger row 138 in `.specify/memory/roadmap.md`
- [ ] T014 Commit and push via the mandatory `speckit.git.commit-push` hook: commit on `HOT5/138-forest-trees`, push to `origin/HOT5/138-forest-trees`, then verify with `git show --stat` that only intended files landed (`src/ui/components/forestSceneArt.ts`, `src/ui/components/ForestScene.tsx`, `tests/unit/ui/forestScene.test.ts`, spec artifacts, ledger)

---

## Dependencies & Execution Order

- **Setup (T001)**: no dependencies
- **Foundational (T002 â†’ T003)**: T002 blocks ALL source edits; T003 blocks both stories (shared direction plumbing)
- **US1 (T004 â†’ T005)**: starts after T003; T004 and T006 run in parallel (different files)
- **US2 (T006 â†’ T007)**: starts after T003 (same file as T003 â€” sequential); T007 after T005 (same test file)
- **US3 (T008)**: after T004 and T006
- **Polish**: T009 after all code tasks; T010 after T004; T011 after T010/T004/T006; T012 after T006/T010; T013/T014 last

### Parallel Opportunities

- T004 âˆ¥ T006 (different source files) after T003
- T009 âˆ¥ nothing else starts before it completes the gate order; T012 can run alongside T011 once its inputs exist

## Parallel Example: after T003

```text
Worker A: T004 treeShape() direction injection in src/ui/components/ForestScene.tsx
Worker B: T006 roster entries in src/ui/components/forestSceneArt.ts
```

## Implementation Strategy

### MVP First (US1 only)

1. T001â€“T003 (setup + gate + plumbing)
2. T004, T005 â†’ direction variety observable; standing poses untouched
3. STOP and validate: scripted harvests record â‰¥2 directions

### Incremental Delivery

1. Foundational â†’ plumbing ready
2. US1 â†’ validate direction behavior independently
3. US2 â†’ validate density independently (roster counts, placements)
4. US3 + Polish â†’ regression proof, gates, text-only verification, ledger, commit/push

## Notes

- No code comments anywhere in shipped code (FR-009); decisions live in spec artifacts
- No save, engine, resolver, or content-schema file is touched; no save version bump (FR-008)
- Tests are CI-counted per owner policy; local runs are for immediate feedback only
- Final roster coordinates may be nudged Â±few px if T002/T012 flag a collision â€” re-run the `data-model.md` validation rules after any nudge


