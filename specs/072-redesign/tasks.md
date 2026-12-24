# Tasks: Direction A Control Room Redesign (072)

**Input**: `specs/072-redesign/plan.md` and `specs/072-redesign/spec.md` (plus `research.md`, `research-2.md`, prototype `prototypes/a-control-room.html`).

**Prerequisites**: plan.md (required), spec.md (required for user stories). No `data-model.md` or `contracts/` exist for this feature — all data sources (`villageView`, `coalResearchViews`, `powerMadePerSec`, running counts) are read as-is from existing helpers.

**Tests**: No local test runs in this row (owner policy — tests run in CI only). Verification is by Playwright DOM assertions against the dev build, plus `npm run typecheck` and `npm run lint` locally. The only test-code task is re-pointing existing UI tests to the new components, to be run in CI only.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story. The implement step follows the row shape decided later by the coordinator/owner — this file only defines the work.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions
- Every task carries **Acceptance** (checkable criteria) and **Verify** (Playwright DOM assertion or local gate) lines.

## Path Conventions

Single project: `src/`, `tests/` at repository root. All UI work is in `src/ui/`; no `src/engine/`, `src/content/`, or store edits are permitted (FR-015).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Clear the mandatory gates and inventory the current surface before any UI edit.

- [X] T001 Clear the `/frontend-design` gate (Principle XII / FR-014) for the Direction A Control Room redesign against `specs/072-redesign/prototypes/a-control-room.html` and `research-2.md`
  - **Acceptance**: Gate cleared and recorded before any `src/ui/` edit; no source file is touched in this task.
  - **Verify**: Gate result noted in the implement log; `git status` shows no `src/` modifications at gate completion.

- [X] T002 Audit live vs. dead CSS and components in `src/ui/styles.css` (live panel blocks ~885–1494, live SwingButton block 1857–1991, dead tail ~1495–3934) and `src/ui/screens/MineScreen.tsx`
  - **Acceptance**: A written inventory lists every selector/class that live components use (`.power-strip*`, `.coal-research*`, `.village-panel*`, `.mine-swing*`, `.float-pop*`, existing keyframes) and the dead blocks to be cut segment-by-segment. The live SwingButton block is explicitly flagged as interleaved inside the dead range — no blanket cut.
  - **Verify**: `grep` for each live class name in the current `src/ui/**/*.tsx` matches the inventory; inventory saved as a note in the implement log (not committed as a file unless the implementer chooses).

- [X] T003 Confirm the Playwright verification setup: Playwright 1.61 devDependency present, dev server (`npm run dev`) reachable, and the existing test-seeding pattern (store reset in `beforeEach`, seeded states) located
  - **Acceptance**: A Playwright script can load the Mine screen at the fixed 1280×720 stage and query the DOM; seeding approach for lit houses / running counts / research state is identified.
  - **Verify**: One throwaway Playwright run asserts the current (pre-redesign) Mine screen renders; no test file is committed by this task.

**Checkpoint**: Gates cleared, live surface inventoried, Playwright path proven. No user story work begins until T001 is done.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Token, shell, and accessibility foundations every user story builds on. **⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T004 Add the three permitted token additions to `:root` in `src/ui/styles.css` (lines 9–65) and promote existing ember halo literals to the new token
  - **Acceptance**: `--line-strong: rgba(255, 255, 255, 0.14)`, `--glow-gold: rgba(242, 177, 53, 0.35)`, and `--glow-ember: rgba(232, 135, 58, 0.5)` defined; no other token, font, radius, or motion token changed; `.mine-swing` / `forge-breathe` halo literals replaced with `var(--glow-ember)`.
  - **Verify**: `npm run typecheck` passes; `grep` for the three token names shows definitions and at least one use each.

- [X] T005 Normalize `.screen-area` padding to `12px` and replace the vestigial `.mine-screen` 3-column grid (232px / 1fr / 268px) with `.control-room` geometry in `src/ui/styles.css`
  - **Acceptance**: `.screen-area` padding is `12px` on all sides (usable area 1256×644px); `.control-room` uses `grid-template-columns: 296px 640px 296px`, `gap: 12px`, height `100%`; `.control-room__col` is flex-column with `gap: 12px`, `overflow-y: auto`, `min-height: 0`; `.control-room__centre` exists.
  - **Verify**: `npm run typecheck` and `npm run lint` pass; Playwright measures `.control-room` columns at 296 / 640 / 296px once T016 mounts it (this task is verified structurally by inspection until then).

- [X] T006 Confirm accessibility foundations survive: `:where(button, a, [tabindex]):focus-visible` gold ring, existing `prefers-reduced-motion` collapse block, `aria-label` / `role="status"` idioms in `src/ui/styles.css`
  - **Acceptance**: No change to the focus-visible ring or reduced-motion block; any new keyframes added later (T018, T023) live inside the same collapse.
  - **Verify**: `grep` shows the focus-visible selector and reduced-motion block unchanged from HEAD.

**Checkpoint**: Foundation ready — tokens, shell geometry, and a11y baseline in place.

---

## Phase 3: User Story 1 — The village is a place in the centre, helpers on both sides (Priority: P1) 🎯 MVP

**Goal**: The Mine screen becomes a three-column control room: 296px production column, centred 640px 16×16 village grid, 296px consumption/progress column — with lit/unlit cells exactly matching `villageView`.

**Independent Test**: Render the Mine screen at the fixed 1280×720 stage; assert the three-column layout (296 / 640 / 296) with the 16×16 grid centred, helper cards present in both side columns, the village header overlay inside the centre column, and lit/unlit cell counts matching `villageView` for a seeded state.

- [X] T007 Create `src/ui/components/VillageGrid.tsx` with the pure helpers `settlementCells(village)` and `workerOrigins(count, cells)`
  - **Acceptance**: `settlementCells` flattens milestones in authored order into a 256-entry row-major array (`lit` from the milestone; cells beyond the total house count are `empty`; cell 255 overridden to `shaft`); `workerOrigins` starts walker *i* at settlement cell *i*, falling back to cell 0 when there are no settlements. No engine edits; helpers are pure functions of `villageView` data.
  - **Verify**: Playwright seeds a state with N lit houses; after T008 mounts the grid, assert exactly N `.village-grid__cell--lit` cells and row-major fill from the top-left.

- [X] T008 Implement the `VillageGrid` component and `VillageStatusCard` export in `src/ui/components/VillageGrid.tsx`
  - **Acceptance**: Renders exactly 256 cells in a 640×640 box; header overlay (24px, absolute, on the grid's top edge) shows next threshold / fully lit / era goal; shaft marked at cell 255; `VillageStatusCard` carries the era-goal row, achieved preview / teaser, and fully-lit line extracted from the old `VillagePanel` body, driven by `coalResearchViews` + `content.eraEndPreview` with `aria-label="Village"`. Lit state derives only from milestone data, never from animation.
  - **Verify**: Playwright at 1280×720: `.village-grid` bounding box is 640×640; cell count is 256; shaft cell is index 255; buying generators to cross a milestone lights a new cell on re-render with no reload; fresh state shows the next threshold and zero lit houses.

- [X] T009 Restructure `src/ui/screens/MineScreen.tsx` into `.control-room` with left / centre / right columns (hint → cards → Mine on the left; `VillageGrid` centre; right column placeholder order Labs → research → status)
  - **Acceptance**: The `.mine-screen__bottom` vertical stack is replaced by `.control-room > .control-room__col--left | .control-room__centre | .control-room__col--right`; float-pop delta computation (`prevInvRef`, `floatRef`, `gained`) is preserved byte-for-byte feeding the same `SwingButton` props; hint dismissal logic (`HINT_FLAG_KEY`, localStorage flag, `dismissedSeed`) unchanged and the hint now sits at the top of the left column; no new state, no new dispatch.
  - **Verify**: `npm run typecheck` and `npm run lint` pass; Playwright asserts the three columns measure 296 / 640 / 296px, the hint is inside the left column, and no bottom rail element exists.

- [X] T010 Add `.village-grid` and `.village-grid__header` CSS in `src/ui/styles.css` (replacing the old `.village-panel` block)
  - **Acceptance**: `display: grid; grid-template-columns: repeat(16, 40px); grid-template-rows: repeat(16, 40px)`; cell states empty / house / lit (gold fill + `var(--glow-gold)` halo + slow `village-flicker` 3s) / unlit / shaft (ember mark) with `--line-strong` hairlines; header overlay styles as specified in the plan.
  - **Verify**: Playwright DOM assertions from T008 pass against the rendered grid; `grep` shows no remaining `.village-panel` selector in `src/ui/styles.css`.

- [X] T011 Delete `src/ui/components/VillagePanel.tsx` and remove its last import from `src/ui/screens/MineScreen.tsx`
  - **Acceptance**: File deleted; no import or reference to `VillagePanel` remains anywhere in `src/ui/`.
  - **Verify**: `npm run typecheck` passes; `grep -r VillagePanel src/` returns no matches.

**Checkpoint**: US1 is fully functional and independently testable — the control-room shell with a truthful village grid.

---

## Phase 4: User Story 2 — Workers walk to the mine in Stardew style (Priority: P1)

**Goal**: DOM/CSS worker sprites walk tile-by-tile from settlement cells to the shaft (Manhattan paths, bob, frame swap, shaft digging pause, return), capped at 6, deriving only from `drillsRunning + labsRunning`.

**Independent Test**: Seed 2 drills + 1 lab running; assert exactly 3 `.walker` elements, pickaxe vs. flask/gear classes correct, staggered `animation-delay` values distinct, `offset-path` present. Seed 8+ running → ≤ 6 walkers. Seed zero running → no walkers. Reduced-motion emulation → walkers statically at the shaft.

- [X] T012 Implement `manhattanPath(from, to)` and the `WorkerSprite` component in `src/ui/components/VillageGrid.tsx`
  - **Acceptance**: `manhattanPath` returns an SVG `path` string using cell-centre px coordinates (`col * 40 + 20`, `row * 40 + 20`), horizontal leg then vertical leg; `WorkerSprite` renders an absolutely-positioned `.walker` (aria-hidden) with inline `offset-path: path('…')`, `animation-delay: index × 1.2s`, duration `tiles × 0.35s + pause`, and the pickaxe (drills) or flask/gear (labs) silhouette. Walker count is `min(drillsRunning + labsRunning, 6)`, drills first then labs.
  - **Verify**: Playwright seeds 2 drills + 1 lab running → exactly 3 `.walker` elements, correct sprite classes, distinct `animation-delay` values, `offset-path` attribute present on each.

- [X] T013 Add walker keyframes and sprite CSS in `src/ui/styles.css` (`walker-travel`, `walker-bob`, `walker-frame`, `walker-dig`, `village-flicker`)
  - **Acceptance**: `walker-travel` animates `offset-distance` `0% → 0%`, `40% → 100%` (arrival), `55% → 100%` (shaft hold), `100% → 0%` (return) with per-keyframe `steps(var(--tiles))` on travel segments; `walker-bob` ±2px; `walker-frame` 2-frame swap via `steps(1)` at ~0.28s cycle; `walker-dig` replaces the walk bob at the shaft hold; `.walker--flip` (`scaleX(-1)`) kept for completeness; all keyframes collapse under the existing `prefers-reduced-motion` block, with walkers statically positioned at cell 255 under reduced motion.
  - **Verify**: Playwright seeds 8+ running → ≤ 6 walkers; zero running → no `.walker` elements; reduced-motion emulation → walkers render statically at the shaft cell with no running keyframes (computed `animation-name` none / static position).

**Checkpoint**: US1 and US2 both work independently — the village is alive with capped, staggered, reduced-motion-safe walkers.

---

## Phase 5: User Story 3 — The plant reads top-down, and the Mine button stays the hero (Priority: P1)

**Goal**: Left column reads Generators → Drills → Power split → Mine; right column mirrors Labs → research → village status. Machine cards show header, KPIs, and price-derived buy CTAs exactly as before; the starved banner sits directly above the Mine button.

**Independent Test**: Seed a state; assert the left column contains Generator, Drill, Power-split, and Mine cards in that order, the Mine button retains float-pop behaviour on click, and the starved banner renders above the button (and only) while starved.

- [X] T014 Split `src/ui/components/PowerPanel.tsx` into four exported cards in the same file: `GeneratorCard`, `DrillCard`, `LabCard`, `PowerSplitCard` (+ `StarvedBanner`)
  - **Acceptance**: Each card subscribes with `useSyncExternalStore` exactly as `PowerPanel` did and computes only its own slice from `src/engine/power.ts` helpers — no gameplay math moves into the UI. `GeneratorCard`: header `Generators ×count`, fuel stock / Burn/s / Made/s / Used/s / Unused/s KPIs, starved `role="status"` line, `Buy Generator` disabled while `stock.lt(price)` (affordable at equality, unchanged). `DrillCard`: `Drills ×owned · running running`, Dug/s KPI, stopped `role="status"` line with existing starved/diverted/supply copy, `Buy Drill`. `LabCard`: `Labs ×owned · running running`, Science/s + Science KPIs, stopped `role="status"` line, `Buy Lab`. `PowerSplitCard`: lab-share `<input type="range">` with the existing `setLabSharePercent` dispatch, `aria-label="Lab power share"`, `NN%` readout, semantics untouched (0–100, step 1). `StarvedBanner` rendered by `MineScreen` directly above `SwingButton`, only while `isGeneratorStarved(state, content)`, copy and `role="status"` as today. The old `PowerPanel` section (`.power-strip`) is removed.
  - **Verify**: `npm run typecheck` and `npm run lint` pass; Playwright asserts left-column order Generator → Drill → Power split → Mine, each buy button disabled below price exactly as before, and the starved banner appears directly above the Mine button while starved and disappears when fuel returns.

- [X] T015 Replace the `.power-strip*` CSS with the `.machine-card` family in `src/ui/styles.css`
  - **Acceptance**: Header, KPI row (`.machine-card__kpi` with `tabular-nums` via `--num-features`), buy CTA (gold→ember gradient, same hover/disabled idiom as `.power-strip__buy`), stopped/starved `role="status"` variants, `.power-split__range` slider + focus styles, and `.starved-banner` (danger border pulse 2s while shown) all defined; no `.power-strip*` selector remains.
  - **Verify**: `grep` shows zero `.power-strip` selectors in `src/ui/styles.css`; Playwright confirms the starved banner's `role="status"` and disabled buy buttons render as specified.

- [X] T016 Confirm `src/ui/components/SwingButton.tsx` needs no API change and keep the Mine button in the left column below the Power split card
  - **Acceptance**: No prop or dispatch change; `forge-breathe`, `mine-swing-anim`, float pops (`float-pop`), and the `Mine` `aria-label` preserved; `.mine-swing-wrap` stays `position: relative`; single float at `left: 50%` needs no rework for the 296px column.
  - **Verify**: Playwright clicks Mine → a float pop appears with the coal delta; `git diff` shows no prop/dispatch changes to `SwingButton.tsx`.

**Checkpoint**: US1–US3 work independently — the plant reads top-down and the hero action survives the layout change.

---

## Phase 6: User Story 4 — Research becomes a sequence, not a list (Priority: P2)

**Goal**: Right column shows research as prereq-ordered sequence cards with a connector and an enlarged gold-washed Steelworks era-goal card; the top bar gains a live "Power made/s" chip.

**Independent Test**: Seed a research state; assert research cards appear in prereq order in the right column below Labs, the era-goal card is visually distinct, buy/done states match `coalResearchViews()`. Assert the top bar shows Coal, Science, and Power made/s chips.

- [X] T017 Restyle `src/ui/components/CoalResearchPanel.tsx` into sequence cards in `src/ui/styles.css` (`.research-sequence`)
  - **Acceptance**: Same `coalResearchViews(state, content)` mapping, same statuses (`researched` / `locked` / `available`), same `buyCoalResearch` dispatch, same disabled rules, same `aria-label`s; array order is the authored prereq order — no sort added. Markup becomes sequence cards with a vertical connector (CSS `::before` on a wrapper, `border-left` + node dot); the era-goal (`effect.kind === "eraGoal"`) card is the final, enlarged, gold-washed card; done items keep the gold border and "Researched" / "Coal era complete" `role="status"` treatments; `aria-label="Coal research"` stays on the section.
  - **Verify**: Playwright seeds a research state → cards appear in prereq order in the right column below Labs, Steelworks card is enlarged/gold-washed, statuses match `coalResearchViews()`; `grep` shows the `.coal-research` block replaced by `.research-sequence`.

- [X] T018 Add the Power made/s wallet chip to the top bar in `src/ui/App.tsx`
  - **Acceptance**: A third chip labelled "Power made/s" with value `formatInt(powerMadePerSec(state, content))`, imported from `../../engine/power` (already imported in `PowerPanel`), guarded as the existing Science chip is (`state.mine.power.science`). Settings overlay, gear, dialogs, and tick loop untouched.
  - **Verify**: Playwright asserts the top bar shows Coal, Science, and a live Power made/s chip that updates when power production changes, with no reload; `git diff` for `src/ui/App.tsx` touches only the chip.

- [X] T019 Assemble the right column in `src/ui/screens/MineScreen.tsx`: `LabCard` → `CoalResearchPanel` → `VillageStatusCard`, with `overflow-y: auto` safety valve
  - **Acceptance**: Right column stacks top-to-bottom Labs, research sequence, village status / era-goal card with 12px gaps; no bottom research rail exists; side-column scroll is a safety valve only.
  - **Verify**: Playwright asserts the right-column order and measures right-column scroll height vs. viewport height at fresh state; `npm run typecheck` passes.

**Checkpoint**: All four user stories work independently — the full Direction A control room.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Dead-CSS removal, CI test re-pointing, zero-behaviour-diff proof, and ledger upkeep.

- [X] T020 Delete the dead CSS tail in `src/ui/styles.css` segment-by-segment (~lines 1495–3934), auditing each selector against live components first
  - **Acceptance**: Dead blocks (`.mine-level`, `.shaft-*`, `.mine-vein`, inventory/equipment/shop/market/furnace blocks, …) removed in segments; the live SwingButton block (`.mine-swing*`, `.float-pop*`, keyframes, lines 1857–1991) is preserved intact. No blanket `head -1494` cut.
  - **Verify**: `grep` live class names before and after the cut (same set minus dead selectors); `npm run typecheck` and `npm run lint` pass; Playwright smoke shows the Mine button with float pops.

- [X] T021 Re-point existing UI tests asserting on `.power-strip` / `.village-panel` and `PowerPanel` / `VillagePanel` names to the new components (CI only — no local test runs)
  - **Acceptance**: Tests reference `GeneratorCard` / `DrillCard` / `LabCard` / `PowerSplitCard` / `VillageGrid` and the new CSS classes; no behaviour change is hidden behind re-pointing; tests are run only in CI per owner policy.
  - **Verify**: CI suite green on the implement commit; `grep` shows no test asserting on the old component names or classes.

- [X] T022 Prove zero behaviour diff (SC-006 / FR-015): no `src/engine/`, `src/content/`, save-schema, or store-action changes
  - **Acceptance**: `git diff` touches only `src/ui/` and `specs/072-redesign/`; `CURRENT_SAVE_VERSION` unchanged; a save exported before the redesign loads identically after it (CI save round-trip tests, unmodified).
  - **Verify**: `git diff --stat` inspection; CI save round-trip tests pass unmodified; `npm run typecheck` and `npm run lint` green.

- [X] T023 Run the full Playwright verification suite for US1–US4 against the dev build
  - **Acceptance**: All verification bullets in T008, T009, T012, T013, T014, T015, T016, T017, T018, and T019 pass in one run, including reduced-motion emulation and the combat-regex smoke gate.
  - **Verify**: Playwright run exits green; combat-regex smoke gate passes with the new copy.

- [X] T024 Run `/ponytail-debt` on the implement diff and update the Feature Ledger
  - **Acceptance**: All `ponytail:` comments introduced by the implement step are resolved and removed before the feature is "done"; `.specify/memory/roadmap.md` Feature Ledger updated with row 072; no `src/` edits in this task beyond debt resolution.
  - **Verify**: `/ponytail-debt` reports clean; ledger shows row 072 delivered.

**Checkpoint**: Feature complete — gates green, dead CSS gone, CI suite passing, ledger updated. Commit/push follows the row shape decided by the coordinator/owner (no branch or PR was created for this tasks step).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately. T001 (frontend-design gate) blocks all `src/ui/` edits.
- **Foundational (Phase 2)**: Depends on Setup completion — **BLOCKS** all user stories.
- **User Stories (Phase 3+)**: All depend on Foundational completion, then proceed in priority order (US1 → US2 → US3 → US4). US3's MineScreen assembly (T014–T016) depends on the US1 shell (T009); US2 walkers depend on the US1 grid (T007–T008).
- **Polish (Phase 7)**: Depends on all four user stories being complete.

### User Story Dependencies

- **User Story 1 (P1)**: After Foundational. No dependencies on other stories. MVP.
- **User Story 2 (P1)**: After US1 grid (T007–T008). Independent of US3/US4.
- **User Story 3 (P1)**: After US1 shell (T009). Independent of US2/US4 except through the shared `MineScreen.tsx` assembly.
- **User Story 4 (P2)**: After US1 shell (T009). Independent of US2/US3 except through the shared `MineScreen.tsx` right column.

### Within Each User Story

- Pure helpers before components; components before CSS; shell assembly before card fill.
- Playwright DOM assertions verify each task as it lands — no local Vitest runs.
- Story complete before moving to the next priority.

### Parallel Opportunities

- T002 and T003 (Phase 1) can run in parallel.
- T004–T006 (Foundational) are in the same file (`src/ui/styles.css`) — sequence them; do not parallelize same-file edits.
- T012 (walker component) and T017 (research restyle) touch different files and can run in parallel once their shells exist.
- T018 (`src/ui/App.tsx`) is independent of all story work after Foundational.
- US2 (walkers) and US3 (cards) can proceed in parallel after US1, with `MineScreen.tsx` edits serialized (T009 first, then T014, then T019).

---

## Parallel Example: User Story 1

```bash
# After Foundational, launch the grid helpers and CSS foundation together:
Task: "Create settlementCells/workerOrigins helpers in src/ui/components/VillageGrid.tsx"
Task: "Add .village-grid CSS in src/ui/styles.css"

# Then mount and assemble:
Task: "Implement VillageGrid + VillageStatusCard in src/ui/components/VillageGrid.tsx"
Task: "Restructure MineScreen.tsx into .control-room"
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (gate, audit, Playwright proof).
2. Complete Phase 2: Foundational (tokens, shell geometry, a11y baseline).
3. Complete Phase 3: User Story 1.
4. **STOP and VALIDATE**: Playwright layout + village-truthfulness assertions.

### Incremental Delivery

1. Complete Setup + Foundational → Foundation ready.
2. Add User Story 1 → Playwright-validate independently → Demo (MVP).
3. Add User Story 2 → Playwright-validate independently → Demo.
4. Add User Story 3 → Playwright-validate independently → Demo.
5. Add User Story 4 → Playwright-validate independently → Demo.
6. Phase 7 polish: dead-CSS cut, CI test re-pointing, zero-diff proof, ledger.

### Parallel Team Strategy

With multiple implementers:

1. Team completes Setup + Foundational together.
2. Once Foundational is done:
   - Implementer A: User Story 1 (shell + grid).
   - Implementer B: User Story 2 (walkers) after the grid lands.
   - Implementer C: User Story 3 (cards) after the shell lands.
   - Implementer D: User Story 4 (research + top bar).
3. `MineScreen.tsx` edits are serialized (T009 → T014 → T019); all other files are independent.

---

## Notes

- [P] tasks = different files, no dependencies.
- [Story] label maps task to specific user story for traceability.
- Each user story should be independently completable and testable.
- No local test runs — tests run in CI only (owner policy). Local gates: `npm run typecheck` + `npm run lint`. Layout verification is by Playwright DOM assertions against the dev build.
- No `src/engine/`, `src/content/`, save, store, or balance changes (FR-015). If a task seems to need one, stop and escalate — the engine seam is not to be edited in this row.
- Commit after each task or logical group; stop at any checkpoint to validate the story independently.
- Avoid: vague tasks, same-file conflicts, cross-story dependencies that break independence.
