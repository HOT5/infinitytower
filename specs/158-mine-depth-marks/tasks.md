# Tasks: Mine Vein Depth Marks

**Input**: Design documents from `specs/158-mine-depth-marks/` (plan.md, spec.md,
research.md, data-model.md, contracts/vein-row.md, quickstart.md)

**Tests**: One CI unit test for the new engine helper (T002) — the engine helper is the
only new logic; suite runs in CI only per owner policy (never locally in the worker).

**Gates already cleared**: `/frontend-design` invoked and completed before spec/plan
(Principle XII); design pinned to the approved "Depth marks" mock variant on existing
game tokens (research R2).

**Diff hygiene (all tasks)**: no code comments anywhere in the diff (owner rule); all
in-game strings English; do not commit `pnpm-lock.yaml` / `pnpm-workspace.yaml` (foreign
to this npm repo).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

None — project, dependencies, and branch (`HOT5/hotfix-168-depth-marks`, fresh from
`origin/main`) already exist.

## Phase 2: Foundational (engine helper)

**Purpose**: the one new pure derivation every row state depends on. BLOCKS all stories.

- [X] T001 Add `layerRequiredLevel(content, mixId, layerIndex)` to `src/engine/vein.ts` per research R1: `max(1, min(material levels of layerDrawEntries(content, mixId, layerIndex)))`, reusing the existing `layerDrawEntries`/`levelOf` helpers; pure, no RNG/clock.
- [X] T002 Add one `layerRequiredLevel` case to `tests/unit/vein/engine.test.ts` with values verified against real content (research R1): Coal = 1 on all layers, Iron = 1 all layers, Magnetite = 2 all layers, Gold = 2, Manganese L1/L2 = 1 and L3/L4 = 2, Cassiterite = 3, Redstone = 1 all layers, and the tier-0 floor keeps every layer ≥ 1. (CI-only run.)

**Checkpoint**: helper + test in place; UI work can begin.

## Phase 3: User Story 1 — depth scale + selected-layer contents (Priority: P1) 🎯 MVP

**Goal**: each prospected-vein row shows a four-mark depth scale and the selected
layer's ores/blocks; any layer is previewable.

**Independent Test**: quickstart Scenario 1 (fresh profile, flint pickaxe, one prospected
vein; select each mark; contents switch).

- [X] T003 [US1] Create `src/ui/components/VeinDepthRow.tsx`: row article per `contracts/vein-row.md` — mix sprite + "{Mix} vein" name; `div.depth-marks[role=group]` with four `button.depth-mark` ("1"–"4"), selected = `aria-pressed`, active = `aria-current`, locked (`equippedTier < layerRequiredLevel`) = lock indicator, depleted (`remainders[L]` vs ZERO) = muted state; every mark clickable (preview never blocked); contents line "Layer {N} · {blocksLeft} blocks left" / "Layer {N} · Depleted" + deduped ore chips (existing `spriteCell("material", id)` + `OreSprite` + material displayName, role order); component-local `preview: number | null` state (shown layer = `preview ?? cell.layerIndex`, data-model.md "Selected layer"). Derive all data from `veinContent` + the cell (FR-012); no demo data.
- [X] T004 [P] [US1] Add the row/scale CSS block to `src/ui/styles.css` using only existing game tokens (`--border`, `--tile`, `--muted`, `--warning`, steel gradients, `--excali`, `tabular-nums`) per research R2 and the mock's ticks variant: rail baseline, diamond ticks, selected highlight, active triangle pointer, mini padlock, muted depleted; narrow-width reflow (contents wrap full-width, action stays reachable, no horizontal scroll).
- [X] T005 [US1] Wire `src/ui/screens/SteamMvpScreen.tsx` Mine tab: replace the `discoveredVeinRows: VeinRow[]` construction (~lines 1065–1098) with a discovered-cell list preserving the discovery unshift; render `VeinDepthRow` inside `#vein-list` (rows stay direct children so the existing measured three-row scroll keeps working, research R7); pass `equippedTier`, the mine dispatch (`store.dispatchVein({ kind: "mineVein", cellIndex })`) and announce owners (`mine-vein-{index}`, `veins`); drop the now-unused `veinRequiredLevel` import if no other use remains; keep `#vein-counter`, Prospecting controls, Dig stone, `{result("veins")}` untouched (FR-013).

**Checkpoint**: US1 deliverable — scale + contents + preview work; removed lines gone (FR-006).

## Phase 4: User Story 2 — Mine button states (Priority: P1) 🎯 MVP

**Goal**: Mine enabled/disabled + exact note per the game's real rules.

**Independent Test**: quickstart Scenario 2 (locked layer) + Scenario 1 step 4 (ready).

- [X] T006 [US2] In `src/ui/components/VeinDepthRow.tsx`: Mine button (id `mine-vein-{cellIndex}`, verb "Mine") + note `p` (id `mine-vein-{cellIndex}-note`, `aria-describedby`) with precedence depleted → requirement → sequence (research R6): "Layer depleted." / "Requires a level-{required} pickaxe." / "Finish layer {layerIndex + 1} first." (FR-007/008/009); blocked = existing game convention `aria-disabled` + guarded click that announces the same note and mines nothing (FR-008 no skipping; research R4); ready (`shown == active && !locked && !depleted`) = enabled, dispatches the unchanged `mineVein`, shows the action result (`.action-result`) in the note slot when present (FR-010).

**Checkpoint**: US1+US2 — the MVP row is complete and shippable.

## Phase 5: User Story 3 — active-depth tracking (Priority: P2)

**Goal**: active layer always identifiable; view follows depletion when appropriate.

**Independent Test**: quickstart Scenario 3 (deplete while viewing; deplete while viewing another layer).

- [X] T007 [US3] In `src/ui/components/VeinDepthRow.tsx`: active-layer pointer stays visually distinct from the selected highlight when both coincide (FR-002); preview auto-follow transition per data-model.md "Selected layer": on `cell.layerIndex` change, if `preview === previousActive` set `preview = newActive`, else keep `preview` (FR-011); covers respawn-at-layer-0 and past-layer viewing edge cases from the spec.

**Checkpoint**: all stories functional.

## Phase 6: Polish & cross-cutting

- [X] T008 Quality gates: `npm run typecheck` and `npm run lint` green (do NOT run the test suite locally — CI-only per owner policy).
- [X] T009 Start the dev server per the `run-game` convention (detached via WMI, log `%TEMP%\it-dev.log`, `http://localhost:5173/`) and run `/web-game-playtest` through quickstart.md Scenarios 1–4 at widths 1116 px and 390 px (layer selection incl. locked, ore icons, disabled Mine + notes, depleted handling, kept surroundings, no removed strings, zero console errors).
- [X] T010 Run `/ponytail-debt` — expect zero new `ponytail:` comments; resolve any that appear.
- [X] T011 Confirm the diff contains no code comments (owner rule) and no foreign files (`pnpm-lock.yaml`, `pnpm-workspace.yaml` stay untracked).
- [X] T012 Update the Feature Ledger `.specify/memory/roadmap.md` with the shipped row (spec 158, Orca item 168, branch, PR link).
- [X] T013 Commit + push (the `after_implement` `speckit.git.commit-push` hook runs this), then open a PR to `main` with `gh pr create` (no merge; no confidence labels — coordinator handles).

---

## Dependencies & Execution Order

- T001 → T002 (test needs the helper).
- T003 → T005 (screen wires the component); T004 can follow T003's class names (same worker, sequential).
- T006, T007 extend T003's component — sequential after it.
- T008 → T009 → T010 → T011 → T012 → T013.
- Single worker: strictly sequential execution; [P] marks only where files truly differ.

## Parallel Opportunities

- T002 (tests file) vs T003 (component file) could run in parallel once T001 lands.
- Nothing else — one worker, one diff.

## Implementation Strategy

### MVP First (US1 + US2)

1. Phase 2 (T001–T002)
2. Phase 3 (T003–T005) → row renders with scale + contents
3. Phase 4 (T006) → Mine states correct
4. STOP and validate with quickstart Scenarios 1–2 before Phase 5.

### Full delivery

5. Phase 5 (T007), then Polish (T008–T013): gates, playtest, debt, ledger, commit/push, PR.

## Notes

- No code comments in the diff; strings English.
- Tests run in CI only; verification in-game via web-game-playtest.
- PR to main, never merge; no confidence labels.