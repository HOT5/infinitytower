# Tasks: Admin Grant Catalog (Cheat Section in Settings)

**Input**: Design documents from `/specs/202-admin-cheat-panel/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/admin-grant.md, quickstart.md

**Tests**: Unit tests ARE requested (research.md R7) but run in **CI only** per owner policy —
never run `npm run test` locally. Local gates are `npm run typecheck` + `npm run lint`;
in-game verification uses `/web-game-playtest`.

**Organization**: Engine/logic phases come first (all UI work is blocked behind them).
UI phases carry the mandatory `/frontend-design` gate (Constitution XII).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

## Global Constraints (apply to every implementation task)

- **No code comments anywhere** in shipped code (owner constraint for this feature).
- **No combat vocabulary** anywhere (CI combat-regex gate fails the build).
- No `Math.random()` / `Date.now()` under `src/engine/` (Constitution IV).
- Grant amounts are `Decimal` via `src/lib/decimal.ts` (Constitution III).
- Ponytail skill active during implementation; `/ponytail-debt` runs after (Constitution X).

## Path Conventions

Single Vite project at repo root: `src/`, `tests/`. Layer order `content/ → engine/ → state/ → ui/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No project initialization needed — this feature extends an existing
TypeScript + React project (plan.md Project Structure). Nothing to set up.

---

## Phase 2: Foundational — Engine & Logic (BLOCKS all UI work)

**Purpose**: The pure engine handler, command variant, content constant, and
catalog selector. ALL UI tasks below depend on this phase completing.

- [X] T001 Add `ADMIN_GRANT_AMOUNT` exported const (`Decimal`, value `d(100)`) to src/content/steam.ts per contracts/admin-grant.md C4 and data-model.md `ADMIN_GRANT_AMOUNT`. No code comment.
- [X] T002 [P] Add `AdminGrantScope` type alias (`"resources" | "materials" | "stations" | "quests" | "all"`) and the `{ kind: "adminGrant"; scope; nowMs }` `SteamCommand` union variant to src/engine/model.ts per contracts/admin-grant.md C1 and data-model.md `AdminGrantScope` / `SteamCommand` variant. No code comment.
- [X] T003 Implement pure `applyAdminGrant(state, scope, content) → Transition` in src/engine/steam.ts and wire it into `applySteamCommand`'s dispatch chain, per data-model.md `applyAdminGrant` (scope-by-scope rules: resources/materials add `ADMIN_GRANT_AMOUNT` to inventory; stations install via `machineDefaults` with installed-skip and furnace `null`-slot push under `maxCount`; quests set `facts[quest.id] = true`, raise `counterKey(goal.id, index)` to `event.target` (max, never reset), raise `proof.batches`/`proof.ticks`/`proof.output[resourceId]` to required values; finish with existing `settleFacts`). Never writes `state.legacy`, `state.manualBatch`, `state.furnaceWork`, or vein cells. Deterministic: no RNG, no clock reads. No code comment.
- [X] T004 [P] Write CI-only unit tests in tests/unit/steam/admin-grant.test.ts covering: grant-all from fresh state (inventory, stations, facts/counters/proof); idempotency on stations/quests (second grant changes nothing); proof-quest (`q-first-steam`) consistency (objective state and proof counters agree); legacy coal state untouched. DO NOT run the suite locally — CI is the verification authority (owner policy).

**Checkpoint**: Foundation ready — engine handler callable via `dispatchSteam({ kind: "adminGrant", ... })`; UI work may now begin.

---

## Phase 3: User Story 1 — Browse the grant catalog from Settings (Priority: P1) 🎯 MVP

**Goal**: Quest-book-styled admin panel listing the full content-derived catalog
(42 resources, 60 vein materials, 8 stations, 3 pickaxes, 35 quests) with live
owned/held state, reachable from the Settings popover on the routed Steam Age screen. No grant action works yet.

**Independent Test**: Open Settings → Admin grants → page through every category; counts match content and owned/held state is live (quickstart.md scenarios 1–2).

### Implementation for User Story 1

- [X] T005 [US1] Add `selectAdminCatalog(steam, vein) → AdminCatalog` selector plus `AdminCatalog` / `AdminCategory` / `AdminCatalogEntry` view-model types to src/state/steam-selectors.ts per data-model.md UI view model section (`AdminCatalogEntry.id/label/category/owned` display strings; quests carry `chapter` from `QUEST_CHAPTERS`). Pure derivation from `steamContent.resources`, `veinContent.materials`, `steamContent.machines`, `veinContent.pickaxes`, `QUESTS` + live `SteamState`/`VeinState` — content additions appear automatically (FR-014, SC-003). No hardcoded catalog contents. No code comment.
- [X] T006 [US1] Invoke the `/frontend-design` skill (MANDATORY Constitution XII gate) BEFORE touching src/ui/components/AdminPanel.tsx: feed it the quest-book visual language requirement (FR-011, SC-006, existing `.quest-book`/`.mast`/`.spread`/`.chapters`/`.ledger` CSS families in src/ui/styles.css, fixed 1280×720 viewport) and record its design decisions as the brief for T007.
- [X] T007 [US1] Create src/ui/components/AdminPanel.tsx (display-only for this story): quest-book-style category nav (Resources, Vein Materials, Stations, Pickaxes, Quests grouped by chapter), entry list with owned state from `selectAdminCatalog`, detail pane for the selected entry, Escape closes (contracts/admin-grant.md C3). Props `{ steam, vein, onClose }` per C3. Grant buttons are NOT wired yet. No new dependency. No code comment.
- [X] T008 [US1] Wire the entry point in src/ui/screens/SteamMvpScreen.tsx: Settings popover gains button `#admin-grants` ("Admin grants"), `adminOpen` state mirroring the existing `bookOpen` pattern, and `AdminPanel` mount (contracts/admin-grant.md C3, FR-001, FR-012 — Steam Age screen only; dormant coal `MineScreen` untouched). No code comment.

**Checkpoint**: US1 complete — catalog browsable end-to-end with no grants working. MVP shippable.

---

## Phase 4: User Story 2 — Grant a single category (Priority: P2)

**Goal**: Each category's "Grant" button applies its effect: resources/materials
add the standard bundle, stations install (idempotent), quests complete
consistently, pickaxes own all three tiers in prerequisite order via the
existing `craftPickaxe` vein command.

**Independent Test**: Fresh profile → grant Tutorial quests + Resources → Quest Book shows 7 completed, inventory holds 100 of each; export → reload → import round-trips (quickstart.md scenario 3).

### Implementation for User Story 2

- [X] T009 [US2] Implement pickaxe grant orchestration: dispatch the existing `{ kind: "craftPickaxe"; tier }` vein command via `store.dispatchVein` for tiers 1 → 2 → 3 in order (contracts/admin-grant.md C2, research.md R4 — zero new engine code; prerequisite chain, owned-skip, input spend and `pickaxeCrafted` mirroring already live in src/engine/vein.ts + src/state/store.ts). Reached from the Pickaxes category grant path wired in T010/T011. No code comment.
- [X] T010 [US2] Add per-category "Grant" action (no confirmation, D7) to src/ui/components/AdminPanel.tsx: Resources / Vein Materials / Stations / Quests dispatch one `dispatchSteam({ kind: "adminGrant", scope, nowMs })`; Pickaxes run the T009 orchestration. `nowMs` integer per contracts/admin-grant.md C1. No code comment.
- [X] T011 [US2] Connect the grant dispatches through src/ui/screens/SteamMvpScreen.tsx (store dispatch plumbing for the `AdminPanel` category actions, mirroring the existing `bookOpen`-era dispatch patterns). No code comment.

**Checkpoint**: US2 complete — every category grants independently and idempotently (SC-005).

---

## Phase 5: User Story 3 — Grant everything at once (Priority: P3)

**Goal**: One confirmed bulk action grants all categories in dependency order
(materials → stations → pickaxes → quests, D5) behind an inline two-click
confirmation.

**Independent Test**: Fresh profile → confirm Grant everything → 35 quests completed, 8 stations installed, 3 pickaxe tiers owned, resources at 100; cancel changes nothing (quickstart.md scenario 4).

### Implementation for User Story 3

- [X] T012 [US3] Add the "Grant everything" button to src/ui/components/AdminPanel.tsx with inline two-click confirmation (first click arms, second confirms, any other interaction cancels — no dialog library, research.md R6) dispatching `adminGrant(scope: "all")` then `craftPickaxe` tiers 1 → 3 (FR-005, D5, D7; reuses T009/T010 dispatch paths). No code comment.

**Checkpoint**: All three stories functional.

---

## Phase 6: Polish & Verification

**Purpose**: Local gates, in-game validation, post-implementation chores, and
final spec conformance check.

- [X] T013 Run local gates `npm run typecheck` and `npm run lint` (quickstart.md) — both must be green. Do NOT run `npm run test` locally (CI-only owner policy).
- [X] T014 [P] Run `/ponytail-debt` to resolve any `ponytail:` comments introduced during implementation (they must all be removed; feature ships comment-free anyway).
- [X] T015 [P] Update the Feature Ledger in .specify/memory/roadmap.md with the shipped feature row per the SDD workflow.
- [X] T016 Validate with `/web-game-playtest` against quickstart.md scenarios 1–7: entry point, catalog completeness (42/60/8/3/35 counts), category grant, grant everything, idempotency (run twice), persistence (export → reload → import + plain reload), visual consistency inside the fixed 1280×720 viewport; zero console errors (SC-002).
- [X] T017 FINAL — Verify the implementation matches spec.md: quest-book-style layout (FR-011, SC-006), grant per category working for all five categories (FR-004, US2 scenarios), Grant everything with confirmation (FR-005, US3 scenarios), admin section reachable from the Settings popover only (FR-001, FR-012 — absent from coal `MineScreen`), catalog fully content-derived (FR-014, SC-003), grants persist through save round-trip with no schema change (FR-010, SC-004). Walk each acceptance scenario in spec.md against the built app and fix any mismatch.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: empty — existing project.
- **Phase 2 (Foundational engine/logic)**: blocks ALL UI work. Within it: T001 ∥ T002 → T003 → (T004 parallel, CI-only).
- **Phase 3 (US1)**: after Phase 2. Within it: T005 ∥ (T006 gate) → T007 → T008. T006 (`/frontend-design`) MUST complete before T007 touches AdminPanel.tsx.
- **Phase 4 (US2)**: after US1 (panel + entry point exist). T009 → T010 → T011.
- **Phase 5 (US3)**: after US2 (reuses its dispatch paths).
- **Phase 6 (Polish)**: after all stories. T013 before T016; T017 last.

### User Story Dependencies

- **US1 (P1)**: Foundational only — the MVP slice, deliverable with grants inert.
- **US2 (P2)**: US1 (needs the visible panel).
- **US3 (P3)**: US2 (reuses per-category grant semantics and pickaxe orchestration).

### Parallel Opportunities

- T001 ∥ T002 (different files); T004 parallel to later engine-adjacent work (test file only).
- T005 ∥ T006 (selector is state-layer, design gate is a skill invocation — no file conflict).
- T014 ∥ T015 (different files).

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Phase 2 engine/logic (T001–T003; T004 tests written, verified in CI).
2. Phase 3 US1: selector → `/frontend-design` gate → display-only panel → Settings entry.
3. **STOP and VALIDATE**: catalog browsable, counts correct, zero grants wired.

### Incremental Delivery

1. Foundational → engine grant callable (verify via CI tests only).
2. US1 → browsable catalog (MVP).
3. US2 → per-category grants.
4. US3 → bulk grant with confirmation.
5. Polish → gates, playtest, ledger, final spec verification.

---

## Notes

- Every task touching shipped code: **no code comments** (owner constraint).
- Tests never run locally; CI is the test authority. Local verification = typecheck + lint + `/web-game-playtest`.
- No save-schema change (steam v28 / coal v21 / vein untouched).
- Commit after each task or logical group; push per the git extension convention after implement.