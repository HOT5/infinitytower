---

description: "Task list for feature 151 — Audit cleanup (Orca Item 153)"
---

# Tasks: Audit Cleanup (Orca Item 153)

**Input**: Design documents from `/specs/151-audit-cleanup/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/storage-clock.md, quickstart.md

**Tests**: CI-only per owner policy — update the two known call-site/assertion files, never run the suite locally; local signal is targeted typecheck + lint + build. npm only, never pnpm. Zero code comments anywhere (FR-009 / owner rule). **No vision** (owner rule): DOM/programmatic verification only, no screenshots, no image reads; the frontend-design gate (Principle XII) runs structurally. `designs/` is read-only. No new dependencies. Minimal diff (ponytail, Constitution X). No save-format change (FR-004).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths in descriptions
- Constraint citations point at `data-model.md` / `contracts/storage-clock.md` / `research.md` — the canonical sources; do not restate their rules here

## Path Conventions

Single web app (Vite + React): `src/`, `tests/` at repository root. Four-layer architecture `content/ → engine/ → state/ → ui/` — code edits live in `src/ui/screens/SteamMvpScreen.tsx`, `src/engine/save/storage.ts`, `src/state/store.ts` plus two test files; the docs stories touch `.specify/memory/roadmap.md`, `CLAUDE.md`, and `specs/142|145|136|137` docs only. Settled plan decisions the tasks must not re-litigate: the unified string is the ONE `LOCKED_TEXT` entry edited in place — no new constant (research D3); the Forest water row routes through the shared `describeBlocker` path — its ternary is deleted, not rewritten (research D3); autosave starters take a `now: () => number` callback, one-shot helpers take plain `nowMs: number` (research D1/D2); the pre-bronze iron gather row reading the bucket sentence is an accepted consequence (spec Edge Cases) — do not "fix" it back; `startSteamAutosave` keeps its export (contract invariant 4).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the workspace and clear the mandatory UI gate before any visual-surface edit.

- [X] T001 Confirm branch `HOT5/151-audit-cleanup` is checked out with a clean tracked tree (untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untouched and uncommitted; npm only, never pnpm); then invoke `/frontend-design` (structural only — the design is frozen by spec/plan: one copy-string swap plus one branch deletion, zero layout/CSS/interaction change; no vision, `designs/` read-only) before the FR-001 edit (Principle XII), and record its confirmation under this task
  - Gate confirmation (2026-12-27): branch verified, tracked tree clean; `/frontend-design` ran structurally — LOCKED_TEXT single-source and describeBlocker shared-path routing verified in code, zero layout/CSS/interaction change; PASS.

---

## Phase 2: User Story 1 — One bronze-gate sentence everywhere (Priority: P1) 🎯 MVP

**Goal**: Every rendered reason and every press announcement for the bronze gate reads the single string "Alloy bronze to unlock the bucket.", defined exactly once in `LOCKED_TEXT`.

**Independent Test**: grep sweep for both old copies returns zero matches in `src/` + `tests/`; the unified string appears exactly once in shipped code; the Forest water row renders and announces through the shared path (DOM/programmatic check only).

### Implementation for User Story 1

- [X] T002 [US1] Edit the `LOCKED_TEXT["recipe-alloy-bronze"]` entry value at `src/ui/screens/SteamMvpScreen.tsx:85` to "Alloy bronze to unlock the bucket." per FR-001 / data-model.md §1 entity `LOCKED_TEXT."recipe-alloy-bronze"` / research D3 — the single definition, edited in place; no new constant, no second copy anywhere. Zero code comments
- [X] T003 [US1] Delete the Forest riverbank water row's special-case ternary at `src/ui/screens/SteamMvpScreen.tsx:931-935` and collapse it to the shared path per FR-001 / data-model.md §1 (Forest water row entity): `reason: riverWater?.blocker == null ? "" : describeBlocker(riverWater.blocker)` — row identity, verb ("Fill bucket"), outputs and click behavior unchanged. Zero code comments. Same file as T002 — sequential after it
- [X] T004 [P] [US1] Update the two expected strings in `tests/unit/ui/SteamMvpScreen.test.tsx` per FR-002: :302 (Forest row reason, old "Alloy bronze to unlock water.") and :304 (press announcement, old "Alloy bronze to unlock this.") both become the unified string. CI-only — write, never run locally. Zero code comments
- [X] T005 [US1] Copy sweep per SC-001 / quickstart §1: grep `src/` and `tests/` for "Alloy bronze to unlock water." and "Alloy bronze to unlock this." → zero matches; grep `src/` for the unified string → exactly one definition (`SteamMvpScreen.tsx` `LOCKED_TEXT`). `designs/` untouched (read-only, not a sweep site)

**Checkpoint**: US1 complete — one sentence everywhere, sweep green; testable independently of US2–US5

---

## Phase 3: User Story 2 — Engine save code is clock-free (Priority: P2)

**Goal**: `src/engine/` contains zero `Date.now()` call sites; the six storage entry points take the clock from callers; autosave/export/import semantics and every save envelope are unchanged.

**Independent Test**: grep `Date.now(` across `src/engine/` returns zero call sites; `git diff` shows zero changes under `schema.ts` / `migrate.ts` and no version constant touched; typecheck/lint/build green (save round-trip behavior verified in CI + quickstart §5).

### Implementation for User Story 2

- [X] T006 [US2] Rewrite the six storage entry-point signatures in `src/engine/save/storage.ts` per contracts/storage-clock.md call contract and data-model.md §2 signature table, replacing all ten `Date.now()` sites: the three autosave starters (`startAutosave`, `startSteamAutosave`, `startVeinAutosave`) gain `now: () => number` BEFORE the optional `intervalMs` (research D1 — callbacks fire post-registration, a static value would freeze timestamps); the three one-shot helpers (`exportSave`, `importSave`, `exportSteamSave`) take plain `nowMs: number`, with `importSave(text, nowMs, content)` mirroring sibling `importSteamSave` order (research D2). Untouched siblings keep their existing signatures; no defaulting inside the engine (data-model.md §2 validation rule); `startSteamAutosave` keeps its export (contract invariant 4). Zero code comments
- [X] T007 [US2] Pass the clock at the six `src/state/store.ts` call sites per plan FR-003 section: :250 `exportSteamSave(fresh, now)` reusing the `Date.now()` value already computed for the paired `importSteamSave`; :297 `exportSaveString(state, Date.now())`; :299 `importSaveString(text, Date.now(), content)`; :304/:305 `startAutosave(() => state, () => Date.now())` / `startVeinAutosave(() => veinRuntime.state, () => Date.now())`; :315 `exportSteamSave(steamRuntime.state, Date.now())` — store public API unchanged (contract §call contract). Sequential after T006 (new signatures). Zero code comments
- [X] T008 [P] [US2] Update the one direct test call site in `tests/unit/steam/persistence.test.ts:222` per FR-003 / plan FR-003 section: `exportSteamSave(state, <fixed ms>)` against the frozen contract signature. No other test calls the six directly — all other save tests go through store methods, whose public signatures do not change. CI-only — write, never run locally. Zero code comments
- [X] T009 [US2] Clock + save-safety sweep per SC-002 / SC-003 / FR-004 / quickstart §2+§4: grep `Date.now(` in `src/engine/` → zero call sites (pre-existing prose mentions in untouched files aside; no new comments); `git diff --stat` shows zero changes under `src/engine/save/schema.ts` and `src/engine/save/migrate.ts`; no `SAVE_KEY`/`STEAM_SAVE_KEY`/`VEIN_SAVE_KEY`/`*_VERSION`/`CURRENT_SAVE_VERSION` constant touched; no migration added. Sequential after T006–T008

**Checkpoint**: US2 complete — engine clock-free, saves byte-identical for equal timestamps; independent of US1 and the docs stories

---

## Phase 4: User Story 3 — The ledger tells the truth (Priority: P3)

**Goal**: Feature Ledger header names the latest shipped feature (150) with the current date; the decision log has a row for every shipped feature 136–150 and records the 148 supersession.

**Independent Test**: read `.specify/memory/roadmap.md` — header "Last updated" names 150 with today's date; decision log contains the retroactive 140 row and the 148-supersedes-FR-010 row; log no longer jumps 138 → 141.

- [X] T010 [US3] Update `.specify/memory/roadmap.md` per FR-005 / SC-004: refresh the header `Last updated` line to `2026-12-27 · 150 — Reset progress` with a concise summary in the existing header style; append a retroactive decision-log row for feature **140** (Forest river water flow unified to one downstream current, shipped `9497a57` / PR #100); append a supersession row recording that **148** removed the **142** FR-010 Forest panel explanatory copy — including the `#forest-water-requirement` sentence — without recording it at the time

**Checkpoint**: US3 complete — no gaps 136–150, supersession recorded

---

## Phase 5: User Story 4 — CLAUDE.md matches main (Priority: P4)

**Goal**: CLAUDE.md references no deleted engine file and describes the single playable cohort that `main` actually routes.

**Independent Test**: every file path referenced in CLAUDE.md exists on `main` (spot-check against the `src/engine/` listing); the Current State prose describes Steam-only routing, not "two playable cohorts".

- [X] T011 [US4] Fix `CLAUDE.md` per FR-006 / SC-005: in the Architecture section, replace the deleted-file prose (`src/engine/mining/resolver.ts`, `src/engine/mining/stages/extract.ts` — gone in the 070 cleanup) with the actual `src/engine/` layout (`state.ts`, `steam.ts`, `vein.ts`, `power.ts`, `model.ts`, `rng.ts`, `legacy.ts`, `utility.ts`, `save/{schema,migrate,storage}.ts`); in Current State, replace "two playable cohorts" with the single-cohort truth (`App.tsx` routes every profile to `SteamMvpScreen`; the coal `MineScreen` shell is unrouted/dormant). Everything else stays unless wrong about the same facts

**Checkpoint**: US4 complete — onboarding docs match `main`

---

## Phase 6: User Story 5 — Contract docs annotated where 148 superseded them (Priority: P5)

**Goal**: Every stale MUST in the 142/145/136/137 docs carries a short supersession annotation (history preserved, not rewritten), each stating that restyling the other screens like Forest is a separate design track (Orca Item 154), out of this feature's scope; the roadmap decision log records the annotation pass.

**Independent Test**: read each annotated doc — every superseded claim is marked with the current behavior named; the roadmap decision log contains the annotation-pass row; zero code diff comes from this story.

### Implementation for User Story 5

- [X] T012 [P] [US5] Annotate `specs/142-riverbank-fidelity/contracts/ui-contract.md` per FR-007: short supersession notes beside each stale claim — water button label "Fill up bucket" → "Fill bucket", `.row.action-row` layout → compact row, tool-stamp inside the button removed, panel order changed, `#forest-water-requirement` sentence removed by 148 — each naming the current behavior and stating that restyling the other screens like Forest is a separate design track (Orca Item 154), out of this feature's scope. Annotation text only; no history rewrite
- [X] T013 [P] [US5] Annotate `specs/145-dig-stone/contracts/ui-contract.md` per FR-007 with the same treatment for the claims 148 superseded there (label, layout, tool-stamp, panel order, panel copy), including the Orca Item 154 scope note. Annotation text only
- [X] T014 [P] [US5] Annotate the stale "all six tabs identical squares / nothing cropped" claims in `specs/136-screen-sizes/` and `specs/137-square-scenes/` docs (grep both directories for the claim text; annotate wherever it lives — spec.md/plan.md) per FR-007: Forest's CSS crop is owner-approved; restyling the other screens like Forest is a separate design track (Orca Item 154), NOT this feature. Annotation text only
- [X] T015 [US5] Append the annotation-pass row to the `.specify/memory/roadmap.md` decision log per FR-007 / US5 scenario 3, recording the 142/145/136/137 supersession annotations. Depends on T012–T014 (records the finished pass) and is serialized with T010 (same file — decision-log rows append in order)

**Checkpoint**: all five stories complete — copy unified, engine clock-free, docs truthful

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Quality gates, debt sweep, runtime validation, ledger row, and the local implementation commit.

- [X] T016 Local gates per SC-003 / quickstart §3: `npm run typecheck`, `npm run lint`, `npm run build` — all green. Do NOT run `npm test` locally (CI is the counting authority); npm only, never pnpm; no screenshots or image reads anywhere
- [X] T017 [P] Run `/ponytail-debt` — expect zero introduced markers (the zero-code-comments owner rule supersedes the `ponytail:` marker convention per plan Constitution X; nothing here is a deliberate shortcut)
- [X] T018 Run quickstart §5 runtime validation on the dev server — DOM/programmatic assertions only (locked Forest water row reason + `#feedback` announcement both read the unified string; autosave/export/import round-trip loads identically with no console errors); no vision, no screenshots
- [X] T019 Update the Feature Ledger (`.specify/memory/roadmap.md`) with the feature 151 row per ledger convention, then commit the implementation locally on `HOT5/151-audit-cleanup`. Stage only feature files — never the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` (npm owner rule); push per the owner's normal speckit flow

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — gate first, immediately
- **No Foundational phase**: the five stories touch disjoint files and share no blocking prerequisite — they may proceed in any order or in parallel (if staffed)
- **US1 (Phase 2)**: depends on T001 (frontend-design gate must precede the UI edit)
- **US2 (Phase 3)**: no dependencies on other stories — starts after T001 (same branch); internal order T006 → T007 → T009, with T008 parallelizable
- **US3 (Phase 4)**: independent; T010 serialized with T015 (same file, `roadmap.md`)
- **US4 (Phase 5)**: independent — any time
- **US5 (Phase 6)**: T012–T014 parallel; T015 after them and after T010
- **Polish (Phase 7)**: depends on all stories complete

### Within User Story 1

- T001 gate → T002 (entry value) → T003 (ternary deletion, same file) → T004 (test strings, different file — may run alongside T002/T003) → T005 (sweep last)

### Within User Story 2

- T006 (signatures + ten sites) → T007 (store call sites) → T009 (sweeps); T008 (test call site) can run in parallel with T006/T007 against the frozen contract signature

### Parallel Opportunities

- Cross-story: US2/US3/US4/US5 run in parallel with US1 (disjoint files) if staffed; within US5, T012/T013/T014 are all [P]
- Single implementer walks T001 → T019 sequentially; only the [P]-marked tasks are parallelizable
- `roadmap.md` is the one shared file across stories — T010 and T015 serialize; everything else is conflict-free

---

## Parallel Example: User Story 5

```bash
# Launch the three annotation tasks together (disjoint docs):
Task: "Annotate specs/142-riverbank-fidelity/contracts/ui-contract.md"
Task: "Annotate specs/145-dig-stone/contracts/ui-contract.md"
Task: "Annotate stale claims in specs/136-screen-sizes/ + specs/137-square-scenes/"
# Then, after all three: append the annotation-pass row to roadmap.md
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 frontend-design structural gate
2. T002 + T003 copy unification → T004 test strings → T005 sweep
3. **STOP and VALIDATE**: one sentence everywhere, zero old copies in `src/`+`tests/`

### Incremental Delivery

1. US1 → owner-visible copy fix (MVP)
2. US2 → Constitution IV compliance, zero player-visible change
3. US3 + US4 + US5 → docs truthfulness (ledger, CLAUDE.md, annotations)
4. Polish → gates, debt sweep, runtime check, ledger row, local commit

### Notes

- Zero code comments in every diff (FR-009 / owner rule) — no `ponytail:` markers either (T017)
- Tests are CI-only: update the two known files, never run the suite locally; local signal is typecheck + lint + build
- Save format is sacred (FR-004): T009 is the guard — `schema.ts`/`migrate.ts`/version constants byte-unchanged
- The iron-row bucket sentence is accepted (spec Edge Cases) — do not re-litigate it during T003/T005
- `designs/` is read-only: old copies inside mockups stay and are not sweep sites
