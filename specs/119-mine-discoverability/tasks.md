---

description: "Task list for feature 119 — Mine Discoverability"
---

# Tasks: Mine Discoverability

**Input**: Design documents from `specs/119-mine-discoverability/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/mine-ui.md, quickstart.md

**Tests**: Included — the spec lists the stale-test sweep as an implementation task (FR-007). Tests are CI-only per owner policy; targeted local runs of the named files are allowed (quickstart V1).

**Organization**: Tasks grouped by user story (US1 no ore art · US2 readout · US3 prospect wording · US4 pickaxe gate). Exact copy strings are fixed by contracts/mine-ui.md; line numbers from research.md/plan.md ground each edit.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1–US4 from spec.md
- Zero code comments anywhere in touched files (FR-012 owner rule — outranks `ponytail:` markers; resolve simplifications immediately)

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No new project structure — branch `HOT5/119-mine-discoverability` already exists (do NOT create a new branch); four source files + four test files are the whole footprint.

- [ ] T001 Verify dependencies installed (run `npm install` only if missing; npm never pnpm) and branch tip is the plan commit on `HOT5/119-mine-discoverability`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution XII gate (FR-013) — this feature changes the visual/interactive surface, so the design gate MUST clear before ANY visual/interactive code.

- [ ] T002 Run the `/frontend-design` gate covering the three visual surfaces per contracts/mine-ui.md §2–§3: (a) the `#identifying-progress` readout placement under `#vein-counter` reusing `.muted`/`small` idioms (no new CSS rule expected), (b) the locked `#discover-vein` presentation reusing the existing `aria-disabled` + `.reason` small pattern, (c) the renamed prospect copy. Record the gate decision; no source edit before it clears.

**⚠️ CRITICAL**: No user story work begins until T002 completes.

---

## Phase 3: User Story 1 — Undiscovered cells show no ore (Priority: P1) 🎯 MVP

**Goal**: Remove the 118 fix-round-2 always-on decor coin grid (FR-001/FR-002): the backdrop is plain slate `buildBackdrop` only; `oreCellArt` renders only for `cell.identified` cells (already the shipped `drawScene` behavior — untouched).

**Independent Test**: Fresh profile → Mine tab → zero coin-host tone pixels (`#68777b`/`#56646c`) on the vein-field canvas via `getImageData` before any identification; exactly one cell shows art after the first identification; art gone again after respawn (quickstart V2).

### Implementation for User Story 1

- [ ] T003 [US1] Delete `buildCoinGrid` (lines 331–343) and `DECOR_TONE` (line 163) from `src/ui/components/veinFieldArt.ts`; `drawCoin`, `COIN_HOST_TONES`, `HOST_OUTLINE`, `VEIN_PATH`, `mixTone`, `oreCellArt`, `GRID`, `CELL` all STAY (research R2 — identified-cell art + VeinField layout still consume them)
- [ ] T004 [US1] Drop the `buildCoinGrid` import (line 3) and its bake call (line 72) in `src/ui/components/VeinField.tsx` so the backdrop bake is `buildBackdrop` only (contracts/mine-ui.md §5); `drawScene` (lines 22–49) and the walk animation stay untouched. After T003+T004 `npm run typecheck` must be green (`noUnusedLocals` catches any leftover)
- [ ] T005 [P] [US1] Delete the `buildCoinGrid` import (line 2) and the "decorates the whole field with the uniform coin grid" golden (lines 93–115) plus the now-unused `CELL`/`GRID` imports from `tests/unit/vein-field-art.test.ts`; the `shadeOf` goldens (lines 43–48, incl. the `#c59967` designer value) STAY — they test the surviving primitive with hardcoded hexes (research R8)

**Checkpoint**: typecheck green; the 120-cell field renders plain slate with art only on identified cells.

---

## Phase 4: User Story 2 — Identification progress is visible (Priority: P1)

**Goal**: Surface the persisted per-cell identification progress as "Identifying: X/10 blocks" under the vein counter (FR-003/FR-004/FR-005).

**Independent Test**: Bare-handed → readout hidden; craft pickaxe → prospect a vein → "Identifying: 0/10 blocks" appears; k successful blocks → readout shows k/10 within one render; 10th block → readout gone, vein row + coin art appear (quickstart V4, SC-002).

### Implementation for User Story 2

- [ ] T006 [US2] Add one `<p id="identifying-progress">` between `#vein-counter` and `#mine-controls` inside the `#mine` panel in `src/ui/screens/SteamMvpScreen.tsx`: text `` `Identifying: ${targetCell.discoveredProgress}/${veinContent.tuning.identificationThreshold} blocks` `` where `targetCell` is `veinState.cells[veinState.characterCell]` — X reads data-model.md `VeinCell.discoveredProgress` (persisted 0–10) and the denominator reads data-model.md `VeinContent.tuning.identificationThreshold` (content-read, never hardcoded); visible iff `equippedTier > 0 && !targetCell.identified` (hidden bare-handed, hidden when identified; shown at 0/10 right after a walk; stalled cells show persisted progress — contracts/mine-ui.md §2); reuse `.muted`/`small` styling, no new CSS rule

**Checkpoint**: readout tracks the target cell through the mining loop from real engine state; no UI-local counter.

---

## Phase 5: User Story 3 — Prospect wording everywhere (Priority: P2)

**Goal**: Zero user-facing "discover"/"discovered" strings (FR-006/FR-007). Rendered text and aria text change; internal identifiers stay (research R9 rule: if it is not rendered or read aloud, it does not change).

**Independent Test**: Text sweep of all six tabs on a fresh profile — rendered `innerText` + aria-label/describedby target texts for `/discover/i` → zero occurrences; contract §1 strings spot-checked verbatim (quickstart V5, SC-003).

### Implementation for User Story 3

- [ ] T007 [US3] Rename the rendered copy in `src/ui/screens/SteamMvpScreen.tsx` (lines 1014, 1554, 1571, 1574, 1584, 1587 per contracts/mine-ui.md §1): button label → "Prospect a new vein"; counter → "prospected veins: X of max (120)"; exhausted reason ×2 → "Every cell is already prospected."; Forest hint → "...Then walk the Mine to prospect veins."; mine-panel description → "...Prospected veins can be mined from anywhere." Keep DOM ids (`discover-vein`, `discover-vein-reason`), command kind `"discover"`, field `discoveredProgress`, handler/variable names; the walk announcement "You walk toward an unknown cell." stays unchanged (117 frozen text)
- [ ] T008 [P] [US3] Rename the vein-field aria-label (line 130) in `src/ui/components/VeinField.tsx`: "Vein field, X of Y cells discovered" → "Vein field, X of Y cells prospected" (contracts/mine-ui.md §1)
- [ ] T009 [P] [US3] Stale-test sweep `tests/smoke/steam-mvp.test.tsx`: counter textContent asserted "discovered veins: X of max (120)" at lines 56, 72, 87 → "prospected veins: X of max (120)"; test title (line 31) "discovers" → prospect wording (CI-facing). The `discover-vein` id lookups (lines 57, 65) stay valid (ids kept); flow is lock-safe — it crafts the flint pickaxe before visiting Mine (research R8)
- [ ] T010 [P] [US3] Stale-test sweep `tests/unit/ui/SteamMvpScreen.test.tsx`: mine-panel description assertion (line 50) "...Discovered veins can be mined from anywhere." → contract §1 copy

**Checkpoint**: no user-facing "discover" string renders on any tab; swept tests match the new copy.

---

## Phase 6: User Story 4 — Prospect is gated behind the first pickaxe (Priority: P2)

**Goal**: The Prospect action is locked in the UI before the first crafted pickaxe with a truthful reason, and the engine denies a bare-handed prospect command with the existing tool-gap reason — never the false "exhausted" (FR-008/FR-009). No save change: the denial returns the same state reference so `dispatchVein` persists nothing (store.ts:275–278).

**Independent Test**: Fresh bare-hands profile → `#discover-vein` carries `aria-disabled="true"`, reason "Craft a pickaxe first in the Workshop."; click announces the same and dispatches nothing; after crafting tier-1 Flint the control unlocks. Engine denial verified by the retargeted tier-0 engine test (quickstart V3, SC-004).

### Implementation for User Story 4

- [ ] T011 [US4] Add ONE guard at the top of `case "discover"` in `src/engine/vein.ts` (before the `nextUnknownCell` scan, lines 209–213): `equippedLevel(state) <= 0` → return `{ state, blockReason: "tool-gap" }` (same reference, no rng, no new `BlockReason` member — reuse the existing one at `src/engine/model.ts:57`, already emitted by `breakBlock`); `exhausted` stays reserved for a field with no walkable unknown cell; `nextUnknownCell` and all 115/117 semantics untouched (data-model.md state transitions; research R3)
- [ ] T012 [US4] Wire the UI lock on `#discover-vein` in `src/ui/screens/SteamMvpScreen.tsx` (after T007 — same file): `aria-disabled="true"` when `equippedTier <= 0`; reason small shows "Craft a pickaxe first in the Workshop." with lock-before-exhausted precedence; the click handler pre-check announces the same text and dispatches nothing, mirroring the shipped bare-hands idiom in `handleMineBlock` (lines 1021–1028); predicate `equippedTier > 0` ⟺ `pickaxesOwned` non-empty — reuse the existing `equippedTier` (line 980), no second predicate (research R4/R5)
- [ ] T013 [P] [US4] Stale-test sweep `tests/unit/vein/engine.test.ts`: the "tier 0 discover reports honest exhaustion" test (lines 520–525) flips its expectation `"exhausted"` → `"tool-gap"` plus a state-identity assertion; the "discover is blocked when every cell is identified" test (lines 664–671) gains `pickaxesOwned: [1]` — without a pickaxe the new guard would preempt its exhausted assertion (research R8). Other discover tests (504, 527, 577–615) already carry pickaxes and are unaffected; `tests/unit/mining/vein-save.test.ts` is NOT stale (its discover test carries `pickaxesOwned: [1]` — guard inert)

**Checkpoint**: the gate is real at both levels — UI lock with honest reason, engine tool-gap denial distinct from exhaustion, nothing persisted on denial.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T014 Run the local gates (quickstart V1): `npm run typecheck` + `npm run lint`, then the targeted Vitest run `npx vitest run tests/unit/vein-field-art.test.ts tests/unit/vein/engine.test.ts tests/unit/ui/SteamMvpScreen.test.tsx tests/smoke/steam-mvp.test.tsx tests/smoke/app.test.tsx tests/unit/mining/vein-save.test.ts` — all green; `app.test.tsx` combat-regex gate clean on the new mine-panel copy (research R9); NOT the full suite (CI-only owner policy)
- [ ] T015 Run `web-game-playtest` text-only verification (owner rule — screenshots last resort) per quickstart V2–V6: fresh profile shows no ore art on the Mine field (V2/SC-001); Prospect locked before the first pickaxe (V3/SC-004); "Identifying: X/10" readout during mining, gone after the 10th block (V4/SC-002); six-tab "discover" text sweep zero (V5/SC-003); 1280 + 390/365 widths, no overflow at 365, six tabs + 65/35 + scene column unchanged, zero console errors (V6/SC-005)
- [ ] T016 Run `/ponytail-debt` — resolve any `ponytail:` markers introduced (expected zero: FR-012 no-comments rule means simplifications are resolved immediately, per the plan's Principle X note)
- [ ] T017 Update the Feature Ledger (`.specify/memory/roadmap.md`) decision log: record the FR-002 supersession of the 118 fix-round-2 always-on decor coin grid, the 117 tier-0-reason reversal (honest exhaustion → tool-gap), and the 117 residual X/10 readout becoming required (US2). Commit + push go through the mandatory `speckit.git.commit-push` hook after implement (verify with `git show --stat` that only intended files landed and `.specify/extensions/.cache/` is not swept in)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies
- **Foundational (Phase 2)**: T002 gate — BLOCKS all user stories (FR-013)
- **US1 (Phase 3)** → **US2 (Phase 4)** → **US3 (Phase 5)** → **US4 (Phase 6)**: sequential per owner workflow; US2's readout and US4's lock share `SteamMvpScreen.tsx` with US3's rename, so file order is T006 → T007 → T012
- **Polish (Phase 7)**: after all user stories complete

### Within Each User Story

- T003 → T004 (typecheck couples the two art files); T005 parallel (different file)
- T007 → T012 (same file, lock copy lands after the rename)
- T011 → T013 (the retargeted engine test expresses the new guard's contract)

### Parallel Opportunities

- Within US3: T008 (VeinField.tsx), T009 (smoke test), T010 (unit UI test) all parallel with T007 (SteamMvpScreen.tsx) — different files
- T005 parallel with T003/T004 (test file vs source files)
- Within US4: T011 (vein.ts) parallel with T012 (SteamMvpScreen.tsx); T013 after T011
- T014/T015 can run concurrently once all edits land

---

## Implementation Strategy

### MVP First (P1 stories: US1 + US2)

1. T001–T002 (setup + design gate)
2. US1 art reversal → typecheck green
3. US2 readout → the two P1 stories complete the owner's core complaint pair ("why does the mine look open" + "show progress")
4. **STOP and VALIDATE**: V1 targeted checks + V2/V4 playtest text checks

### Incremental Delivery (P2 stories: US3 + US4)

5. US3 rename + smoke/unit sweep → V5 wording sweep zero
6. US4 lock (UI + engine guard) + engine test retarget → V3 lock check
7. Polish: gates, full text-only playtest pass, ponytail-debt, ledger, commit+push

Each increment keeps typecheck green and the targeted Vitest files green; no increment touches save schema, content tables, or 118 chrome (FR-011 boundary).

---

## Notes

- [P] tasks = different files, no dependencies
- Exact copy strings live in contracts/mine-ui.md §1–§4 — implement reads the contract, does not re-author copy
- `/frontend-design` may refine presentation (placement, weight, color via existing classes) but not semantics or string meaning
- Zero code comments in every touched file (FR-012); no `ponytail:` markers introduced
- Do not touch the owner's dev server or other worktrees; npm only