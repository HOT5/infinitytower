---

description: "Task list for feature 149 — Mine: ore list bounded scroll"
---

# Tasks: Mine — Ore List Scroll

**Input**: Design documents from `/specs/149-mine-ore-scroll/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, contracts/ui-contract.md, quickstart.md

**Tests**: Part of this feature (FR-009, research D4) but **CI-only** — write, never execute locally (owner policy). Local gates are typecheck + lint + build. npm only, never pnpm. Zero code comments (owner rule). `designs/` is read-only. **No vision anywhere** (FR-010): DOM/programmatic verification only, no screenshots, no image reads.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Exact file paths in descriptions
- Constraint citations point at `data-model.md` / `contracts/ui-contract.md` / `research.md` — the canonical sources; do not restate their rules here

## Path Conventions

Single web app (Vite + React): `src/`, `tests/` at repository root. Four-layer architecture `content/ → engine/ → state/ → ui/` — this diff lives entirely in `src/ui/styles.css` and `tests/`. Settled plan decisions the tasks must not re-litigate: pure-CSS bound with the ">3 rows" trigger emerging from geometry (research D1), per-breakpoint measured px constants (research D2), native focus auto-scroll with no TSX change unless the measured fallback fires (research D3), the three-layer test split (research D4), rule placement beside the `#mine-controls`/`#vein-counter` id rules (research D5).

## Seeding decision (tasks-step choice, quickstart "Seeding multi-row states")

- **Unit tests** (`tests/unit/ui/SteamMvpScreen.test.tsx`): **direct state seeding** — set `identified: true` on N cells via `store.getVein()`. The assertions are structural (ids/order/non-mutation), not end-to-end, so the faster deterministic path wins; row order is cell-index order, unchanged.
- **Headless DOM verification** (T003/T007/T008): **gameplay loop** (smoke `steam-mvp.test.tsx:79-93` precedent — craft a pickaxe, then repeat discover-vein / mine-block until the identified count reaches 0/3/4/10). The app exposes no store hook (`window` grep-verified), so no debug hook may be added — zero TSX changes hold.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the workspace is ready and lock the frozen sweep list.

- [ ] T001 Confirm branch `HOT5/149-mine-ore-scroll` is checked out with a clean tracked tree (untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` stay untouched; npm only, never pnpm); run baseline `npm run typecheck`, `npm run lint`, `npm run build` and confirm all green before starting; then **re-verify the sweep exhaustively** (FR-009 tasks-step duty): every Mine-tab assertion in `tests/unit/ui/SteamMvpScreen.test.tsx` (`:42-53`, `:219-228`, `:339-373`, `:376-464` incl. the `:411-413` single-button contract and the `:433-441` scene scope) and `tests/smoke/steam-mvp.test.tsx` (`:77-110`, `:113-134`, `:163-174`) — confirm none asserts `#vein-list` attributes/styles or compact-row metrics today, so the sweep is additive-only and the frozen list above is exact

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The design gate every implement task consumes.

**⚠️ CRITICAL**: No implementation (T003+) can begin until T002 is complete.

- [ ] T002 Invoke `/frontend-design` as the first implement-step task (Constitution XII, plan §Constitution-Check XII): **structural review only** (DOM/CSS) — confirm the research D2 per-breakpoint bound derivation against the `.compact-row` metric rules (`src/ui/styles.css:1492-1513`, data-model.md §2) and the research D3 native-focus decision against the `.summary` bounded-scroll precedent (`styles.css:1122`, `:1140`) and the DOM contract in `contracts/ui-contract.md` C1/C2. **NO screenshots, NO image reads, never visual** (FR-010 — owner removed vision); `designs/` stays read-only

**Checkpoint**: Design gate cleared; implementation can begin.

---

## Phase 3: User Story 1 — The ore list stays bounded as ores accumulate (Priority: P1) 🎯 MVP

**Goal**: Once more than three ore/vein rows are identified, `#vein-list` becomes a scrollable region about three rows tall and the Mine panel stops growing the page; at three rows or fewer the tab renders exactly as today.

**Independent Test**: Seed four or more identified veins, open the Mine tab, and the region is scrollable (content taller than the region) with every row reachable by scrolling; drop back to three or fewer rows and the region renders unbounded with no scrollbar — fully DOM-measurable with zero gameplay prerequisites beyond seeding vein state.

### Implementation for User Story 1

- [ ] T003 [US1] **Lock the bound constants** (research D2; quickstart step 2): start the dev server on a non-5173 temp port, seed the Mine tab with four identified veins via the gameplay loop, measure one rendered `.compact-row` height at **320px** (worst copy wrapping) and **1440px** (two-column copy), then compute `<bound> = 3 × rowHeight(320) + slack` and `<bound-wide> = 3 × rowHeight(1440) + slack` with **slack ≤2px** per data-model.md §3 "Scroll bound constants" (metric inputs per data-model.md §2); kill the server. Constraint: the bound must never clip the third full row at any reference width (data-model.md "Validation rules"; FR-003)
- [ ] T004 [US1] Write the two CSS rules in `src/ui/styles.css` per `contracts/ui-contract.md` C2 (placement per research D5): base `.steam-screen #vein-list { max-height: <bound>; overflow-y: auto; scrollbar-width: thin; }` adjacent to the existing `#mine-controls`/`#vein-counter` id rules (`~styles.css:1220-1222`), and a small `@media (min-width: 660px) { .steam-screen #vein-list { max-height: <bound-wide>; } }` block right below it. Uses T003's locked constants. Zero code comments; no new ids; no inline styles; no other selector touched. FR-001/FR-002 hold by `max-height` geometry (research D1); FR-007 via `scrollbar-width: thin`; FR-005 by placing the region below `#mine-controls`/`#mine-actions` only (DOM untouched)

### Tests for User Story 1 (CI-only — write, do not run locally)

- [ ] T005 [P] [US1] Additive assertions in `tests/smoke/steam-mvp.test.tsx` (research D4 layer 1; raw-text `steamStyles` `toContain` precedent `:113-134`): the new base rule carries `max-height`, `overflow-y: auto`, `scrollbar-width: thin`; the `min-width: 660px` override carries `max-height`; no `scroll-behavior: smooth` and no animation/transition on `#vein-list` (reduced-motion block `:163-174` stays green); no new ids anywhere (id-uniqueness `:131-132`). No existing assertion edited; lands in the same change as T004
- [ ] T006 [P] [US1] Add one additive `describe` to `tests/unit/ui/SteamMvpScreen.test.tsx` (research D4 layer 2; existing idiom: `render` + `store.getSteam()`/`store.getVein()` reads): structural non-mutation with **direct state seeding** (seeding decision above) at 3-, 4-, and 10-row states — rows render with unchanged ids `mine-vein-<n>` and cell-index order; `#vein-list` gains **no attributes and no inline style** (contract C1 — the diff is CSS-only); `#mine-actions` still holds exactly one button at 10+ rows (`:411-413` contract; the FR-005 DOM-visible half); row-button reachability order preserved. No existing test edited (T001 sweep locked)

### Verification for User Story 1 (FR-010 headless DOM — no vision)

- [ ] T007 [US1] Boundary sweep DOM verification (quickstart step 3; `/web-game-playtest`, structural checks only, text-only verdicts, non-5173 temp port killed when done): seed 0/3/4/10 identified veins via the gameplay loop at each reference viewport (320/390/1440; spot-check 959/470/365) and measure on `#vein-list` — 0 and 3 rows: `scrollHeight <= clientHeight` (no scrollbar) and the rendered layout matches the pre-change render (no reserved space, no chrome — SC-001); 4 rows: `scrollHeight > clientHeight` and the fourth row reachable by scrolling; 10 rows: `offsetHeight` within bound + tolerance while `scrollHeight` grows, and `section#mine` height stops scaling with the row count (SC-002). Depends on T004

**Checkpoint**: US1 shippable — bound CSS landed, CSS contract and structural invariance asserted in CI, boundary measured. MVP done.

---

## Phase 4: User Story 2 — Controls and the always-available action stay visible and reachable (Priority: P1)

**Goal**: With the list bounded, `#mine-controls` and the `#mine-actions` Dig stone row stay in normal flow, visible and operable; every ore row's Mine button stays keyboard- and touch-reachable with 44px targets, no horizontal overflow at reference widths, and native instant scrolling. Implementation rides T004's CSS — no separate code task unless the T009 fallback fires.

**Independent Test**: With ten or more seeded veins at the reference viewports (320/390/1440), `#mine-controls` and `#mine-actions` sit outside the scroll region in normal flow and their buttons are visible and operable; Tab reaches every row button in the existing order; no horizontal overflow; 44px targets intact.

### Verification for User Story 2 (FR-010 headless DOM — no vision)

- [ ] T008 [US2] Reachability + responsive DOM verification (quickstart steps 4–5; `/web-game-playtest`, structural checks only, text-only verdicts, non-5173 temp port killed when done; same session as T007): seed 10 identified veins via the gameplay loop, then at 320/390/1440 — `#mine-controls` and `#mine-actions` sit outside the scroll region in normal flow and their buttons hit-test and click (FR-005); Tab reaches every row Mine button in the existing order; focusing a row button outside the visible bound scrolls it into view (`#vein-list.scrollTop > 0`) with no focus trap (FR-006/SC-003); `document.scrollWidth <= window.innerWidth` with 10 rows (SC-004); row buttons keep ≥44px height (global `.button` `styles.css:1363-1366` untouched); zero console errors; scrolling is native/instant (no smooth-scroll introduced)
- [ ] T009 [US2] Decide the research D3 fallback **from T008's measurement only**: if a target browser fails to auto-scroll the container on focus, add exactly `tabindex="0"` to `#vein-list` in `src/ui/screens/SteamMvpScreen.tsx:1628` with an accessible name reusing the on-screen "prospected veins" wording (contract C1 fallback clause; FR-006 — no new player-facing copy, one tab stop); otherwise ship zero TSX change (the expected path)

**Checkpoint**: US2 independently verified — controls reachable, keyboard outcome proven or fallback decided from measurement.

---

## Phase 5: User Story 3 — Nothing else moves: contracts, neighbors, and the suite stay green (Priority: P2)

**Goal**: Presentation-only invariance — the vein engine, economy, gather mechanics, quest book (144), canvas contracts (116), tab order (118), dig-stone row (145), other tabs' lists, and the save schema keep their exact current behavior.

**Independent Test**: Save round-trip identical (v22/v21, no migration); all frozen sweep assertions unedited and passing in CI; gates green; zero comments, zero new ids, zero new dependencies; `designs/` zero diff.

### Verification for User Story 3

- [ ] T010 [US3] Save check (quickstart "Save check"; FR-008/SC-005): load a pre-feature steam save (v22) with identified veins in the headless DOM → rows rebuild from the restored state and the bound applies from the first render; save round-trip identical (autosave → reload → same state); confirm zero diff under `src/engine/save/` and no version bump (steam v22 `STEAM_SAVE_KEY` / coal v21 `SAVE_KEY`, no migration)
- [ ] T011 [US3] Diff invariants review: zero code comments anywhere in the diff (owner rule); no new ids; no new dependencies (`package.json` untouched); no inline styles; zero diff under `designs/`, `src/content/`, `src/engine/`, `src/state/`, `src/lib/`, `src/ui/components/`, and `src/ui/screens/SteamMvpScreen.tsx` (unless the T009 fallback fired); zero combat words in any new string (smoke combat-regex gate); every frozen sweep assertion in T001's locked list unedited

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T012 Local gates in order: `npm run typecheck`, `npm run lint`, `npm run build` — all green; do NOT run `npm run test` locally (CI-only; CI is the counting authority); npm only, never pnpm
- [ ] T013 Run `/ponytail-debt` — expect zero debt: the owner's no-comments rule supersedes the `ponytail:` comment convention for this diff (plan §X), so no deferred-work comments exist to harvest
- [ ] T014 Update the Feature Ledger `.specify/memory/roadmap.md` — row 149 status + decision log entry (bound derivation, seeding split, D3 outcome)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (T001)**: No dependencies — start immediately
- **T002 (frontend-design gate)**: After Setup — BLOCKS all implementation (T003+); Constitution XII
- **US1 (Phase 3)**: After T002; T003 → T004 sequential (constants before CSS); T005 ∥ T006 (different files); T007 after T004
- **US2 (Phase 4)**: Rides T004's CSS; T008 shares one playtest session with T007 — run after it; T009 after T008 (decision from measurement)
- **US3 (Phase 5)**: T010/T011 after the implementation lands (T004, and T009 if it fired)
- **Polish (Phase 6)**: After all stories

### Within Each Story

- The shipping diff is one stylesheet (`src/ui/styles.css`) plus two additive test-file changes — T005/T006 are the only parallel pair; everything else is sequential by data flow (measure → write constants → write CSS → verify)
- Tests (CI-only) land in the same change as the code they encode (FR-009); they are never executed locally

### Parallel Opportunities

- T005 (`tests/smoke/steam-mvp.test.tsx`) ∥ T006 (`tests/unit/ui/SteamMvpScreen.test.tsx`) — different files, no shared state
- T010 ∥ T011 — independent verification of the same landed diff

---

## Parallel Example: User Story 1 tests

```bash
# After T004 lands the CSS, the two test-file changes are independent:
Task: "Additive steamStyles raw-text assertions in tests/smoke/steam-mvp.test.tsx"        # T005
Task: "Additive structural non-mutation describe in tests/unit/ui/SteamMvpScreen.test.tsx" # T006
```

---

## Implementation Strategy

### MVP First (US1 — the owner's ask)

1. T001 Setup + sweep lock, T002 frontend-design structural gate
2. T003 measure and lock the bound constants; T004 the ~6-line CSS diff
3. T005/T006 the additive CI assertions
4. **STOP and VALIDATE**: T007 boundary sweep — 4-row scrollable, ≤3-row identical
5. US2 rides the same CSS: T008 reachability verification, T009 fallback decision

### Incremental Delivery

1. US1 = the shippable increment (bound + contract tests)
2. US2 adds the measured reachability proof; US3 the invariance sweep
3. Polish (T012–T014) closes the gates, ponytail debt, and ledger

### Tier routing (plan §IX)

The implementation (T003–T006) is small and unambiguous — route to Sonnet tier; the gate runs (T012, and the T007/T008/T010 checks) route to Haiku tier.

---

## Notes

- Tests run in CI only — write them, never execute locally; CI is the counting authority
- Zero code comments anywhere; npm only; `designs/` read-only
- DOM-only verification everywhere (FR-010): no screenshots, no image reads, text verdicts; dev servers on non-5173 temp ports, killed when done
- Frozen contracts 116/118/143/144/145 preserved (`contracts/ui-contract.md` C3); no combat words in new strings (smoke combat-regex gate)
- Commit after each task or logical group; the branch push happens at the implement step via the `after_implement` git hook — do not push mid-branch
- Scope guard: the diff touches `src/ui/styles.css`, `tests/unit/ui/SteamMvpScreen.test.tsx`, `tests/smoke/steam-mvp.test.tsx` (plus `src/ui/screens/SteamMvpScreen.tsx` only if the T009 fallback fires); no save-schema change (steam v22 / coal v21, no migration)