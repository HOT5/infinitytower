---
description: "Task list for feature 037 — Pickaxe Repair Discoverability UX Fix"
---

# Tasks: 037 — Pickaxe Repair Discoverability UX Fix

**Input**: Design documents from `specs/037-pickaxe-repair-ux/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R8 — binding), data-model.md (no new entities — read-only state map), contracts/repair-ui-states.md (binding DOM invariants), quickstart.md

**Tests**: Required by the spec's acceptance scenarios; **CI-only** (owner policy — Vitest never runs locally; CI is the counting authority). Tests cite the contract §3 test mapping.

**Organization**: Presentation-only feature. US1 = Mine-screen wear indication (P1, MVP), US2 = Equipment-screen repair surface (P2). Independent surfaces — no shared code files between stories (US1: `VeinPanel.tsx` + `MineScreen.tsx`; US2: `EquipmentScreen.tsx`). A single `/frontend-design` gate (T002) precedes ALL UI-edit tasks for both stories.

**Gates (binding)**:

- **`/frontend-design` gate (Constitution XII / research R8)**: scheduled as the FIRST implement task (T002), BEFORE any UI code. UI tasks write code strictly per the gate's record in `design-notes.md` — no unrecorded design decisions. The ui-states contract class names are finalized by the gate in the same pass.
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every code task (T004–T009)** — no code task starts unless ponytail is engaged. The `/ponytail-debt` sweep is polish task T010.
- Owner rules: npm (NOT pnpm — absent on the owner machine); tests CI-only; dev server detached only (WMI `Win32_Process Create`) and NEVER restart/kill one the owner may be running (http://localhost:5173 — the owner may be playing); programmatic Playwright DOM checks only, NO screenshots (last resort: ≤ 2, fresh subagent, text verdict only, ask the owner before more); **NO PR without asking the owner** (owner decision → new decision item from the implement chat, never on Item 47).
- Git hygiene: untracked `specs/032-environmental-hazards/` is NOT ours — NEVER `git add -A`; stage explicit 037 paths only. PS 5.1 gotcha: use the -file twins (`--text-file`/`--body-file`/`--file`/`commit -F`) for quoted or multiline text; after any git script verify with `git show --stat` (the wrapper trips on git stderr — exit 1 even when the push succeeded); if junk landed: reset + force-with-lease back to the clean tip.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 / US2 — which user story the task belongs to
- Exact file paths in every description

## Path Conventions

Single web project at repository root. This feature touches exactly:

- `src/ui/components/VeinPanel.tsx` (modify — US1: prop swap + durability indication)
- `src/ui/screens/MineScreen.tsx` (modify — US1: pass equipped tier + durability)
- `src/ui/screens/EquipmentScreen.tsx` (modify — US2: always-visible Repair + MaterialsRow)
- `src/ui/components/ToolBits.tsx` (ONLY a compact variant IF the T002 design record requires it — reused as-is otherwise)
- `src/ui/styles.css` (minimal new rules ONLY if the T002 design record requires them)
- Tests: NEW `tests/unit/ui/VeinPanel.test.tsx` (US1); EXTEND `tests/unit/ui/EquipmentScreen.test.tsx` (US2)
- NOT touched (research R5/R6 — verify in T012): `src/engine/**`, `src/content/**`, `src/state/**`, save schema (stays **v19**), `src/ui/components/ToolPanel.tsx`, `tests/unit/ui/ToolPanel.test.tsx`

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule. No code changes.

- [ ] T001 `git fetch --all --prune`; confirm branch `037-pickaxe-repair-ux` (checked out in the main checkout `C:/Users/danii/orca/infinitytower`) stands on the latest `origin/main` (0 behind — rebase if stale; stale branches are not acceptable). At tasks-step time: branch tip `a6a7f7b`, base `97674e8` = origin/main. Run `npm install` once if `node_modules` is absent (npm — pnpm is not installed). Never stage `specs/032-environmental-hazards/` (untracked, not ours).

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The binding design record both stories' UI code must follow. MUST complete before ANY UI-edit task (T004+).

- [ ] T002 Run the `/frontend-design` skill gate (Constitution XII; research R8) BEFORE any UI code is written. Decide and record (binding): (1) Mine-screen durability indication form/placement/size in the `.mine-vein__equipped` row — full `DurabilityReadout` or the R1 compact variant (pair + chip without the bar) if the vein panel's left column cannot fit it at play-screen density; (2) worn-band escalation styling (spec edge case — within the existing design system only); (3) disabled-reason affordance on the Repair button (`title`/aria reason string or none — FR-005); (4) materials-row placement beside the control on both hero and ladder cards (R4). Output: record in `specs/037-pickaxe-repair-ux/design-notes.md`; finalize the class names in `specs/037-pickaxe-repair-ux/contracts/repair-ui-states.md` (status draft → final) in the same pass. No new colors/fonts/components beyond what the existing tool-state visual language provides.

**⚠️ CRITICAL**: No user-story UI work can begin until T002's record exists.

**Checkpoint**: Design record binding — both stories unblocked.

---

## Phase 3: User Story 1 — See Pickaxe Wear Where I Play (Priority: P1) 🎯 MVP

**Goal**: The equipped-pickaxe row in VeinPanel shows a compact always-visible durability indication next to the pickaxe name — full vs. worn distinguished, updating live as player swings apply wear. FR-001–FR-003; contract §1.

**Independent Test**: Equip a pickaxe, open the Mine screen, swing at a vein — the indication reads `200 / 200` at full (no warning element), decrements live on swings without reload, and shows the worn indication below the 25% band. CI mapping: contract §3 rows 1–2.

### Implementation for User Story 1

- [ ] T004 [US1] Prop swap per research R2 in `src/ui/components/VeinPanel.tsx`: replace `equippedPickaxeName?: string | null` with `equippedPickaxe?: PickaxeTier | null` + `equippedDurability?: Decimal` (swap, not add — deletion over addition; verified zero test/caller dependency); derive the displayed name from `equippedPickaxe.displayName` inside VeinPanel. Update the caller `src/ui/screens/MineScreen.tsx` (it already holds the `equippedPickaxe` object — pass tier + durability with the existing `?? tier.durabilityMax` fallback idiom from `state.mine.pickaxeDurability`). Contract §1.1, §1.4.
- [ ] T005 [US1] Render the durability indication in the `.mine-vein__equipped` row of `src/ui/components/VeinPanel.tsx` per T002's binding record (research R1): reuse `DurabilityReadout` (`src/ui/components/ToolBits.tsx`) — or its compact variant IF T002 requires it (add the variant to `ToolBits.tsx` only if the record says so); minimal new CSS in `src/ui/styles.css` ONLY if the record requires it. Visible at ALL durability levels including full (FR-001); worn chip iff the existing `DurabilityReadout` worn rule; NON-interactive — no button/link, the Mine click loop untouched; pair via `formatPair(current, durabilityMax)`. Contract §1.1–1.5.

### Tests for User Story 1 (CI-only)

- [ ] T006 [P] [US1] NEW `tests/unit/ui/VeinPanel.test.tsx` per contract §3 rows 1–2 + research R7: (a) indication present at `200/200` with NO worn chip (US1 scenarios 1, 3); (b) worn indication appears when durability drops below the band (US1 scenario 2); (c) dispatched player swing → displayed pair decrements without remount/reload (US1 scenario 4); (d) auto-miner production leaves the displayed value unchanged (FR-003 / US1 scenario 5 — engine-guaranteed, asserted). Established UI idiom: fake timers + `localStorage.clear()` + store reset + App render + nav + `act()`-wrapped dispatches (EquipmentScreen.test.tsx precedent).

**Checkpoint**: US1 fully functional — the play screen carries the wear signal; MVP shippable alone. Verified in CI.

---

## Phase 4: User Story 2 — Understand and Use Repair on the Equipment Screen (Priority: P2)

**Goal**: The Repair control is ALWAYS visible for owned tools (equipped hero card + owned ladder cards) — disabled never hidden at full durability or short materials — with a `MaterialsRow` have/need row beside the control on both surfaces. FR-004–FR-006; contract §2.

**Independent Test**: Own a pickaxe, open the Equipment screen — Repair is visible in every durability/material state with the have/need row and a legible disabled reason. CI mapping: contract §3 rows 3–5.

### Implementation for User Story 2

- [ ] T007 [US2] Always-visible Repair per research R3 in `src/ui/screens/EquipmentScreen.tsx`: DELETE the `durability < max` render conditionals around both Repair buttons — the equipped hero card (`.eq-hero__dur` region, ~line 67) and each owned ladder card (`.eq-ladder-card__dur` region, ~line 164) — the control renders whenever the tool is owned. Enablement: enabled iff `durability < durabilityMax AND coversCost(repairCost, inventory)` (`coversCost` from `src/ui/components/toolChecks.ts` stays the single enablement helper); otherwise the `disabled` attribute — never hidden (FR-004/FR-005). Disabled-reason affordance strictly per T002's record (R3 — `title`/aria reason string only if the gate decided it). Dispatch stays the UNCHANGED action `{ type: "repairPickaxe", tierId }` (contract §2.4 — restore-to-max + flat cost + reject paths consume nothing, FR-007). Unowned tiers keep no repair surface.
- [ ] T008 [US2] Materials row per research R4 in `src/ui/screens/EquipmentScreen.tsx`: render `MaterialsRow entries={tier.repairCost}` (`src/ui/components/ToolBits.tsx`) beside the Repair control on BOTH surfaces (hero + every owned ladder card), at EVERY state — the full row, not `shortOnly` (US2 scenario 3: have/need visible next to the ENABLED control too); placement per T002's record. Have side from `state.mine.inventory`; `--ok` (green) iff held ≥ required, `--short` (red) otherwise; multi-entry costs (iron+: copper + coal) render one chip per entry; each card computes its state independently (US2 scenario 6). Contract §2.5–2.6.

### Tests for User Story 2 (CI-only)

- [ ] T009 [US2] EXTEND `tests/unit/ui/EquipmentScreen.test.tsx` per contract §3 rows 3–5 + research R7 (established seed idiom — fake timers + reset + `adminGrant` dispatches): (a) full durability → Repair VISIBLE + disabled, no Worn chip (US2 scenarios 1–2); (b) worn + short materials → visible + disabled + red `--short` chips, counts legible (`0/5` → grant 3 → `3/5`, SC-002) (US2 scenario 4); (c) worn + covered → ENABLED + green `--ok` chips (US2 scenario 3); (d) worn + covered → click Repair → durability restored to max, cost consumed exactly (US2 scenario 5 — UI-level smoke over the already-tested reducer); (e) ladder-card parity — several owned pickaxes at different durability render independent states (US2 scenario 6).

**Checkpoint**: US1 AND US2 both functional — repair fully discoverable and self-explanatory. Verified in CI.

---

## Phase 5: Polish & Quality Gates (implement-phase completion)

**Purpose**: Constitution quality gates + regression guard + git hygiene. Depends on all story tasks complete.

- [ ] T010 [P] Run `/ponytail-debt` over all code changed by this feature (quality gate 6; Constitution X): resolve/remove every `ponytail:` comment introduced by T004–T009, or promote genuinely-deferred ones to tracked TODOs. Quality gate 5 (one runnable check per non-trivial logic) is satisfied by T006/T009.
- [ ] T011 [P] Local gates: `npm run typecheck` and `npm run lint` green (quality gate 2, local half). Do NOT run Vitest locally (owner policy — CI-only).
- [ ] T012 Diff-scope verification (FR-007/FR-009 regression guard; quickstart.md §Regression guard): `git diff --stat` vs the plan commit shows ZERO changes under `src/engine/**`, `src/content/**`, `src/state/**`; no save-schema change (schema stays v19, `CURRENT_SAVE_VERSION` untouched); `src/ui/components/ToolPanel.tsx` and `tests/unit/ui/ToolPanel.test.tsx` byte-identical. Any drift = over-correction — revert it.
- [ ] T013 Quickstart validation (`specs/037-pickaxe-repair-ux/quickstart.md` scenarios 1–7): programmatic Playwright DOM assertions ONLY — no screenshots (owner rule; last resort: ≤ 2, fresh subagent, text verdict only, ask the owner before more). Reuse a running dev server at http://localhost:5173 if present — NEVER restart or kill it (the owner may be playing); otherwise start detached per the owner rule (WMI `Win32_Process Create`: `cmd /c npm run dev`, cwd `C:/Users/danii/orca/infinitytower`, log `%TEMP%\it-dev.log`). Checks: fresh save shows `200 / 200` + visible disabled Repair on both screens (§1); swings update the pair live (§2); shortfall shows red `0/5` → `3/5` chips (§3); repair restores max + consumes exactly 5 lignite (§4); worn-band styling per the T002 record with penalty behavior unchanged (§5); auto-miners do not change the display (§6); save round-trip reflects persisted durability (§7).
- [ ] T014 Update the Feature Ledger `.specify/memory/roadmap.md` (quality gate 4): 037 entry — one-line current-state entry + decision-log line (presentation-only discoverability fix: always-visible Mine-screen durability indication + always-visible Equipment repair surface with have/need materials row; save stays v19). No claude-mem/memory capture anywhere (Principle VIII RETIRED, constitution v3.0.0).
- [ ] T015 Commit & push: run `speckit.git.commit-push` (the forced `after_implement` hook) after T010–T014 pass; stage ONLY explicit 037 paths — NEVER `git add -A` (untracked `specs/032-environmental-hazards/` is not ours; the script's `git add -A` can sweep `.specify/extensions/.cache/` junk — check `git show --stat` of the new commit; if junk landed: reset + force-with-lease back to the clean tip). Commit message convention: `implement(037): pickaxe repair discoverability UX (Orca Item 47)` + the `Co-Authored-By: Claude Code <noreply@anthropic.com>` trailer. **NO PR without asking the owner** (owner rule): if a PR is wanted, the implement chat creates a decision item FROM ITS OWN SESSION and asks there — never on Item 47. CI (contract §3 tests + unchanged existing suites) runs once the branch has a PR; confirm green only after the owner approves the PR.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, run first.
- **Foundational (Phase 2)**: T002 — after T001; BLOCKS all UI-edit tasks (T004+).
- **US1 (Phase 3)**: T004 → T005 (same file — sequential; T005 needs T002's record + T004's prop surface) → T006 (after T005 — test asserts the rendered indication).
- **US2 (Phase 4)**: T007 → T008 (same file — sequential; both need T002's record) → T009 (after T008 — test asserts the rendered states).
- **Polish (Phase 5)**: T010 ∥ T011 after all code tasks; T012 after T010/T011; T013 after T012; T014 → T015 sequential (ledger → commit/push).

### User Story Dependencies

- **US1 (P1)**: The MVP — ships alone; the Mine screen carries the wear signal. Shares NO code files with US2 beyond T002's design record.
- **US2 (P2)**: Additive — independently testable and valuable on its own. No dependency on US1 beyond the shared gate record.
- Single implementer (Constitution IX): strictly sequential; [P] marks = different files, for split staffing only.

### Within Each User Story

- Implementation before tests (CI-only — CI is the counting authority; tests assert the rendered shape per the binding contract; 036/034 precedent).
- US1: prop swap → indication render → display test. US2: visibility/enablement → materials row → states test.

### Parallel Opportunities

- T006 ∥ T009 would run in parallel across stories (different test files); T010 ∥ T011 in Polish.

---

## Parallel Example: User Story 2

```bash
# After T008 lands (both surfaces + materials row):
Task: "Extend tests/unit/ui/EquipmentScreen.test.tsx per contract §3 rows 3–5"   # T009
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 setup → T002 `/frontend-design` gate (binding record).
2. T004–T005: VeinPanel prop swap + durability indication → T006 display test.
3. **STOP and VALIDATE**: fresh save shows `200 / 200` on the Mine screen; swings decrement it live (CI + quickstart §1–§2).

### Incremental Delivery

4. T007–T009: always-visible Repair + materials row + states test — independently valuable (SC-002/SC-003/SC-004).
5. T010–T015: debt sweep, local gates, diff-scope guard, quickstart validation, ledger, commit/push. PR only after the owner is asked.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Tests are CI-only (owner policy); local gates are typecheck + lint. Never run Vitest in the worker.
- Ponytail skill ACTIVE for every code task (Constitution X); the ladder stops at: one prop swap, one reused component render, two deleted render guards, one reused MaterialsRow per surface, two test files. No new dependencies; no new component files unless T002's record demands a compact `DurabilityReadout` variant.
- The `/frontend-design` gate runs AT IMPLEMENT TIME as T002 (research R8 — unlike 036, which ran at plan time). Nothing in T004–T009 may encode a design decision T002 did not record.
- No claude-mem/memory capture anywhere (Principle VIII RETIRED).
- No PR at the tasks step, and none at implement without asking the owner (owner rule 2026-12-16; merge only on the owner's explicit ask).