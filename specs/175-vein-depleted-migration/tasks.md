# Tasks: Vein Depleted Migration (Mine Bug Fix)

**Input**: Design documents from `specs/175-vein-depleted-migration/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Tests**: Requested by the spec (FR-011): targeted migration + block-reason tests. Per
owner policy the full suite runs in CI only — locally run **only** the touched test files.

**Organization**: grouped by user story. US1 (migration) is engine-only and independent;
US2 (block-reason) and US3 (text cleanup) are UI and require the T001 design gate.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: different files, no dependency on an incomplete task
- **[Story]**: US1 / US2 / US3
- No code comments in any shipped diff (task constraint). npm, not pnpm.

## Path Conventions

Single project: `src/`, `tests/` at repository root (see plan.md Structure Decision).

---

## Phase 1: Setup (Shared Prerequisite)

**Purpose**: the design gate that binds every UI decision before component code is written.

- [X] T001 Invoke the `/frontend-design` skill gate (Constitution XII) to finalize the
      Mine-row design decisions for `src/ui/components/VeinDepthRow.tsx` and
      `src/ui/screens/SteamMvpScreen.tsx`: (a) depleted-layer note behavior after
      removing "Layer depleted." (depletion stays conveyed by the "Depleted" block count +
      depth-mark state; Mine button must not gain a false affordance), (b) tool-gap
      block-reason message copy + placement, (c) tool-state label without "· equipped",
      (d) note/result slot height stability (no collapse/jump at 1116px and 390px). This
      gate blocks US2/US3 UI code; US1 (engine) does not wait on it.

---

## Phase 2: Foundational (Blocking Prerequisites)

No cross-story foundational tasks. US1 is engine-only and independent; US2/US3 depend on
the T001 gate. **Checkpoint**: gate cleared → UI stories may begin.

---

## Phase 3: User Story 1 - Old saves load with playable veins (Priority: P1) 🎯 MVP

**Goal**: a one-time v2→v3 vein-save migration refills reachable layers to the current
budget while preserving all player data, so a pre-budget-increase save no longer spawns
"already depleted" veins.

**Independent Test**: load a v2 envelope with pre-x5 remainders; reachable layers refill
to `layerBlockBudget`; depth/identification/stock/rng/pickaxes/characterCell intact; a v3
envelope loads unchanged.

### Implementation for User Story 1

- [X] T002 [US1] Bump `VEIN_SAVE_VERSION` 2→3 in `src/engine/save/schema.ts`; the
      `deserializeVein` version gate now requires 3.
- [X] T003 [US1] Add `migrateVeinV2ToV3(raw, content)` in `src/engine/save/migrate.ts`:
      validate each cell via the existing `deserializeVeinCell` (do not reimplement), then
      refill per `data-model.md` → *v2→v3 refill rule*: for `VeinCell.remainders`, layers
      `>= VeinCell.layerIndex` → `d(layerBlockBudget(mix))`, layers `< layerIndex` keep
      their stored value; preserve `VeinCell.layerIndex`, `VeinCell.identified`,
      `VeinCell.discoveredProgress`, plus `rng`, `stock`, `pickaxesOwned`, `characterCell`;
      return `version = VEIN_SAVE_VERSION`.
- [X] T004 [US1] Update the v1 migration path in `src/engine/save/migrate.ts`
      (`migrateVeinV1ToV2`) to emit the current version — its regenerated field is already
      healthy at the current budget; rename to reflect the emitted version if clearer.
- [X] T005 [US1] Update `loadVeinGame` in `src/engine/save/storage.ts`: dispatch
      `version===1`→regenerate, `version===2`→`migrateVeinV2ToV3`, else→`deserializeVein`;
      keep the catch → `freshVeinState` + one `console.warn` (never throws, FR-010).

### Tests for User Story 1 (FR-011a)

- [X] T006 [US1] Add the migration test in `tests/unit/mining/vein-save.test.ts`: a v2
      envelope with pre-x5 remainders loads to v3 with reachable layers refilled to
      `layerBlockBudget` and every preserved field byte-identical (no data loss). Cite
      `data-model.md` *v2→v3 refill rule* and `VeinCell` fields.
- [X] T007 [US1] Add edge tests in `tests/unit/mining/vein-save.test.ts`: a v3 envelope
      loads with remainders unchanged (no refill on a current save); a v1 envelope
      regenerates to a healthy v3 field; malformed / unknown-version / corrupt input →
      fresh state + one warn, no throw (migration contract invariants 1, 4).
- [X] T008 [US1] Sweep the version pins in `tests/unit/mining/vein-save.test.ts`
      (`envelope.version`, v1-migration `state.version`, and the garbage-fixture version
      entry) from 2→3 so they match the bumped `VEIN_SAVE_VERSION`.

**Checkpoint**: US1 complete — old saves load refilled with no data loss; MVP viable.

---

## Phase 4: User Story 2 - Blocked mining shows honest feedback (Priority: P1)

**Goal**: a tool-gap-blocked `mineVein` strike surfaces a block reason instead of a false
"You mine the … vein." success, and never moves blocks.

**Independent Test**: reproduce the deterministic Magnetite tool-gap
(`tests/unit/vein/engine.test.ts:547`), click Mine → block message shown, no success text,
remainders/depth/stock unchanged.

### Implementation for User Story 2

- [X] T009 [US2] Rewrite `onVeinRowAction` in `src/ui/screens/SteamMvpScreen.tsx`:
      destructure `blockReason` from `dispatchVein`; on `"tool-gap"` announce the T001
      block message to the row owner + live region and show **no** success; on success
      announce no text and move the message owner to the clicked row with empty text
      (clears any stale block message on another row — research R5); keep the existing
      depleted (`"veins"`) announce. This removes the "You mine the <Mix> vein." success
      text (FR-008).
- [X] T010 [US2] Broaden the `veinActionResult` filter in
      `src/ui/screens/SteamMvpScreen.tsx` so a row renders any message it owns (drop the
      `startsWith("You mine")` condition), making the block-reason message visible to
      sighted players, not only announced.

### Tests for User Story 2 (FR-011b)

- [X] T011 [US2] Add the block-reason feedback test (setup deviates from engine.test:547: a Magnetite row at equipped 1 is UI-gated by the Requires note before any dispatch; the UI-reachable tool-gap is a row whose minimum draw level passes but a higher draw hits — seeded Copper layer-2 row drawing iron at runtime-searched deterministic seed) in
      `tests/unit/ui/SteamMvpScreen.test.tsx`: seed the deterministic Magnetite tool-gap
      state (identified Magnetite cell, `pickaxesOwned: [1]`, the seed used at
      `engine.test.ts:547`), click `mine-vein-<index>` → the block message is shown and
      "You mine…" is absent; remainders/`layerIndex`/`identified`/stock unchanged.
- [X] T012 [US2] Add the stale-clear test in `tests/unit/ui/SteamMvpScreen.test.tsx`:
      after a tool-gap on row A, a successful strike on row B clears row A's message
      (research R5).

**Checkpoint**: US2 complete — blocked strikes are honest; no false success.

---

## Phase 5: User Story 3 - Mine UI text cleanup (Priority: P2)

**Goal**: the Mine UI reads clean — no "Layer depleted.", no "· equipped", no "You mine
the … vein." (the last is removed by T009), with a stable row layout.

**Independent Test**: the three strings are absent from the rendered Mine UI at 1116px and
390px; rows do not jump; Mine state stays correct.

### Implementation for User Story 3

- [X] T013 [US3] Remove the "Layer depleted." note from `noteFor` in
      `src/ui/components/VeinDepthRow.tsx`; keep the Mine button correctly disabled for a
      non-mineable layer per the T001 decision (depletion is still conveyed by the
      `blocksText` "Depleted" and the depth-mark depleted state).
- [X] T014 [US3] Remove the " · equipped" suffix from the tool-state `<small
      id="tool-state">` in `src/ui/screens/SteamMvpScreen.tsx` (≈L1482) — show the
      pickaxe name only (or "Bare hands" when none).
- [X] T015 [US3] Keep the note/result slot height stable so rows do not jiggle when the
      success text is gone — add a min-height to the result paragraph in
      `src/ui/styles.css` if the T001 decision calls for it.

### Tests for User Story 3

- [X] T016 [US3] Update the depleted-layer expectations in
      `tests/unit/ui/SteamMvpScreen.test.tsx` (≈L575-578): the depleted row no longer
      shows a "Layer depleted." note; assert the T001-agreed behavior (button state /
      absence of the string) instead.

**Checkpoint**: all three stories independently functional.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T017 [P] Align `tests/unit/vein/simulation.test.ts` legacy-envelope expectations
      with the v2→v3 refill (a loaded pre-x5 envelope now refills reachable layers).
- [X] T018 Verify `tests/smoke/steam-mvp.test.tsx` (≈L90 `mine-vein-<row>` click) is
      unaffected by the feedback/copy changes; update if it asserts removed text.
- [X] T019 Run **targeted** vitest for the touched files only (per owner policy, not the
      full suite): `npx vitest run tests/unit/mining/vein-save.test.ts
      tests/unit/vein/simulation.test.ts tests/unit/ui/SteamMvpScreen.test.tsx
      tests/smoke/steam-mvp.test.tsx`.
- [X] T020 Run local gates in order: `npm run typecheck` then `npm run lint`.
- [X] T021 Manual playtest (`/web-game-playtest`) against http://localhost:5174 at 1116px
      and 390px per `quickstart.md`: dig flow, depletion/respawn freshness, layer
      switching, discovery, save/load roundtrip (old save → refilled veins), tool-gap
      feedback, text cleanup, zero console errors. Delegate screenshot inspection to a
      subagent for a text-only verdict. (Verdict: all checks green at both widths, 0
      console errors; subagent screenshots PASS ×3 — minor cosmetic phone ore-chip wrap
      noted, pre-existing chip layout, out of scope.)
- [X] T022 Run `/ponytail-debt` and resolve/remove every `ponytail:` comment introduced
      (Constitution X). (0 markers introduced; the only `src` hit is pre-existing
      `viewport.ts:73`, untouched by this diff — out of scope.)
- [X] T023 Update the Feature Ledger `.specify/memory/roadmap.md` (quality gate #4).
- [X] T024 Delete the untracked `playtest-175.mjs` and `playtest-debug.mjs` before
      commit; do NOT commit the pre-existing `pnpm-lock.yaml` / `pnpm-workspace.yaml`.
      (`playtest-175-verify.mjs` deleted too.)

---

## Dependencies & Execution Order

- **Setup (T001)**: the design gate — blocks US2/US3 UI code. US1 does not wait on it.
- **US1 (T002→T005 impl, then T006→T008 tests)**: independent; T003 depends on T002
  (version constant), T005 depends on T003/T004 (migration functions exist).
- **US2 (T009→T010 impl, then T011→T012 tests)**: depends on T001 (copy/placement).
- **US3 (T013→T015 impl, then T016 test)**: depends on T001 (depleted-note + slot design).
  The "You mine…" removal itself lands in T009 (US2).
- **Polish (T017→T024)**: after the desired stories are complete.

## Parallel Opportunities

- T006/T007/T008 all edit `vein-save.test.ts` — sequence them (same file).
- T011/T012 both edit `SteamMvpScreen.test.tsx` — sequence them.
- T017 (simulation.test.ts) and T018 (steam-mvp.test.tsx) touch different files from the
  story work — can run in parallel during Polish.

## Implementation Strategy

### MVP First (User Story 1 only)

1. T002–T005 (migration) → T006–T008 (tests).
2. **Stop and validate**: old save loads refilled, no data loss (targeted vitest).

### Incremental Delivery

1. US1 migration → validated independently (fixes the reported bug).
2. US2 block-reason → validated independently (honest feedback).
3. US3 text cleanup → validated independently (clean UI).
4. Polish → gates, playtest, ledger, PR.

## Notes

- No code comments in any shipped diff; npm only; deterministic engine (no
  `Math.random`/`Date.now` under `src/engine/`); Decimal for remainders/budgets.
- Tests are CI-only per owner policy; locally run only the touched files (T019).
- Each story is independently completable and testable.