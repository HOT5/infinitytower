# Tasks: Inventory Search

**Input**: Design documents from `/specs/228-inventory-search/`

**Prerequisites**: plan.md, spec.md, checklists/requirements.md (no research.md / data-model.md / contracts/ — plan-only convention per spec 202).

**Tests**: Unit tests ARE requested (plan.md Testing) but run in **CI only** per owner policy —
never run `npm run test` locally. Local gates are `npm run typecheck` + `npm run lint`;
in-game verification uses `/web-game-playtest`.

**Organization**: Single-component change (US1 filter, then US2 empty/no-match states on the
same file). UI phases carry the mandatory `/frontend-design` gate (Constitution XII).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)

## Global Constraints (apply to every implementation task)

- **No code comments anywhere** in shipped code (repo rule).
- **No new dependencies or abstractions** (FR-009) — reuse `useFilteredPagination` and the existing search-input pattern (`FurnaceWorkbench.tsx` fuel search).
- No engine, state, content, or save changes (FR-008); no save-version bump.
- No combat vocabulary anywhere (CI combat-regex gate stays green).
- Ponytail skill active during implementation; `/ponytail-debt` runs after (Constitution X).

## Path Conventions

Single Vite project at repo root: `src/`, `tests/`. Layer order `content/ → engine/ → state/ → ui/`; this feature touches only `src/ui/` and `tests/unit/ui/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No project initialization needed — existing TypeScript + React project.

**Base state (done before this step)**: the branch has been rebased onto `origin/main`
(`b3034bf`, PR #152 / item 227 — shared `ResourceIcon` resolver), satisfying plan.md's
pre-implementation rebase requirement. No further merge work.

---

## Phase 2: Foundational — Design Gate (BLOCKS all UI work)

**Purpose**: Constitution XII mandates the frontend-design gate before any visual change.

- [ ] T001 [P] Invoke the `/frontend-design` skill (MANDATORY Constitution XII gate) BEFORE touching src/ui/components/InventoryGrid.tsx: decide the search input's placement, width, and styling inside the `#stock` panel (bare `<input type="search">` vs the `.search` wrapper family in src/ui/production.css; the furnace fuel drawer is the in-repo precedent). Behaviour, the accessible label, and the empty-state contract are already fixed by spec.md — the gate decides pixels only. Record its decisions as the brief for T003. No file changes.

**Checkpoint**: Design decisions recorded — UI implementation may begin.

---

## Phase 3: User Story 1 — Find an item in the inventory by name (Priority: P1) 🎯 MVP

**Goal**: A search field above the stock grid filters slots live by displayed name
(case-insensitive substring); clearing restores the full grid.

**Independent Test**: On a profile with several owned resources, open the Inventory tab,
type a name fragment, confirm only matching slots remain; clear, confirm the full grid
returns. No change to how items are gathered, stored, or displayed.

### Tests for User Story 1 (CI-only — write first, do NOT run locally)

- [ ] T002 [US1] Write failing CI-only tests in the "inventory composition" describe block of tests/unit/ui/SteamMvpScreen.test.tsx covering US1 acceptance scenarios, reusing the file's existing walkthrough-seeding helpers (`runSteamWalkthrough`, `seedSteam`, `d`): (1) seeded inventory + query "limon" → only the Brown Limonite slot renders (FR-001, SC-001); (2) "LIMON" and "lim" also match it (case-insensitive substring, FR-002/SC-002); (3) clearing the field restores every owned slot (FR-004, US1 scenario 3); (4) a whitespace-only query shows every slot (edge case); (5) the input is keyboard-focusable with an accessible label, e.g. `getByRole("searchbox")` (FR-006, SC-004); (6) filtering preserves the existing slot order (FR-007). CI is the verification authority.

### Implementation for User Story 1

- [ ] T003 [US1] Implement the live filter in src/ui/components/InventoryGrid.tsx per the T001 design brief and plan.md Implementation note 3: `const [query, setQuery] = useState("")`; `useFilteredPagination(rows, { text: query, name: row => row.name })` from src/ui/hooks/useFilteredPagination.ts (no `pageSize` → no pagination); render `visible` (not `rows`) in the existing `#ledger` list; `<input type="search">` above the grid following the established pattern in src/ui/components/FurnaceWorkbench.tsx line ~122 (`value`, `placeholder`, `aria-label` "Search inventory by name", `onChange`). Match target is `row.name` — the displayed name already resolved for vein materials by the stockRows selector (FR-002/FR-003: query "limonite" matches "Brown Limonite"; the id "brown-limonite" does not). Filtering only narrows the shown slots — no reorder, regroup, paginate; counts/reservations/rates untouched (FR-007, FR-008). Keep the tooltip/active-row logic working against the filtered list. No new dependency. No code comment.

**Checkpoint**: US1 complete — live name search works; MVP shippable.

---

## Phase 4: User Story 2 — Clear empty and no-match states (Priority: P2)

**Goal**: An honest "No matching items." message when a query matches nothing; the search
input hidden when the whole inventory is empty; existing "Inventory is empty." unchanged.

**Independent Test**: Type a query matching no owned item → clear "no matching items"
message with zero slots; empty inventory → "Inventory is empty." with no search field.

### Tests for User Story 2 (CI-only — write first, do NOT run locally)

- [ ] T004 [US2] Write failing CI-only tests in the same describe block of tests/unit/ui/SteamMvpScreen.test.tsx covering US2 acceptance scenarios: (1) non-matching query ("iron" on an inventory without iron) → "No matching items." message shown and zero `#ledger` slots (FR-005, SC-003); (2) empty inventory → "Inventory is empty." still shown and the search input is absent/hidden (FR-010, US2 scenario 2); (3) editing a no-match query into a matching one restores the slots without remounting (US2 scenario 3).

### Implementation for User Story 2

- [ ] T005 [US2] Add the empty/no-match states in src/ui/components/InventoryGrid.tsx: hide the search input when `rows.length === 0` (decision FR-010 — hidden beats inert); keep the existing `rows.length === 0 → "Inventory is empty."` check against the **unfiltered** rows; when `rows.length > 0 && visible.length === 0`, render "No matching items." (spec wording; same shape as the furnace drawer's "No matching fuel in inventory.") with zero slots. No state written anywhere (FR-008). No code comment.

**Checkpoint**: US1 + US2 both functional — feature complete.

---

## Phase 5: Polish & Verification

- [ ] T006 Run local gates `npm run typecheck` and `npm run lint` — both must be green. Do NOT run `npm run test` locally (CI-only owner policy); CI runs the T002/T004 tests.
- [ ] T007 [P] Run `/ponytail-debt` to resolve any `ponytail:` comments introduced during implementation (none expected in a diff this small — they must all be removed; feature ships comment-free anyway).
- [ ] T008 [P] Update the Feature Ledger in .specify/memory/roadmap.md with the shipped feature row per the SDD workflow.
- [ ] T009 Validate with `/web-game-playtest` against `npm run dev` per plan.md Validation: profile owning several resources → Inventory tab → type "limon" → only Brown Limonite remains; type "zzz" → "No matching items."; clear → full grid returns; fresh profile → "Inventory is empty." with no search field; leave the tab and return → query is empty (transient remount); console clean (SC-005).
- [ ] T010 FINAL — Verify the implementation matches spec.md: live substring filter on displayed name (FR-001–FR-004), vein-material name resolution via item 227 (FR-003), no-match + empty states (FR-005, FR-010), accessible labelled input (FR-006), order preserved (FR-007), pure view-layer with no save/schema/state change (FR-008, SC-005), no new dependencies (FR-009). Walk every acceptance scenario in spec.md against the built app and fix any mismatch.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: nothing to do — base rebase already done.
- **Phase 2 (Foundational)**: T001 design gate blocks ALL UI work.
- **Phase 3 (US1)**: after T001. Within it: T002 (tests, CI-only) → T003 (implementation).
- **Phase 4 (US2)**: after US1 (same file — strictly sequential, no parallelism with Phase 3). Within it: T004 → T005.
- **Phase 5 (Polish)**: after all stories. T006 before T009; T010 last. T007 ∥ T008.

### User Story Dependencies

- **US1 (P1)**: Foundational only — the MVP slice.
- **US2 (P2)**: US1 (needs the filter and input to exist).

### Parallel Opportunities

- T001 stands alone (skill invocation, no file conflict).
- T007 ∥ T008 (different concerns, no file conflict).
- Everything else is sequential — US1 and US2 edit the same component file.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 design gate.
2. T002 tests (CI-only, not run locally) → T003 filter + input.
3. **STOP and VALIDATE**: type-to-filter works end-to-end; empty states deferred.

### Incremental Delivery

1. Design gate → US1 live search (MVP).
2. US2 empty/no-match states.
3. Polish → gates, playtest, ledger, final spec verification, commit + push via the `speckit.git.commit-push` git extension hook (after_implement).

---

## Notes

- Every task touching shipped code: **no code comments** (repo rule).
- Tests never run locally; CI is the test authority. Local verification = typecheck + lint + `/web-game-playtest`.
- No save-schema change (steam v29 / coal v21 / vein v4 untouched).
- The transient-query edge case needs zero code: `SteamMvpScreen.tsx` unmounts `InventoryGrid` on tab change — verify it in T009, don't build for it.
- Commit after each task or logical group; push handled by the coordinator/git extension after implement.