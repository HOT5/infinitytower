# Tasks: Vein Block Budgets x5

**Input**: Design documents from `/specs/156-vein-block-budgets/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, data-model.md, quickstart.md

**Tests**: The spec requests a test sweep (FR-005), but tests run in **CI only** (owner policy).
Task expectations are pinned from plan.md §Test Sweep — do NOT run vitest locally; local gates
are `npm run typecheck` and `npm run lint` only.

**Organization**: Tasks are grouped by user story. This is a one-line formula change plus a
precise test sweep; US2 is verification-only (no code expected).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths included; line numbers verified against the working tree on 2026-12-27

## Owner Rules (apply to every task)

- **No code comments** in any edited file (FR-007); keep each file's existing comment style untouched.
- **No local test runs** beyond typecheck/lint (CI-only test policy).
- Zero `src/engine/` and `src/ui/` edits — `git status` after implementation must show only
  `src/content/veins.ts` and the two test files below.

## Pin Correction (plan supersedes research)

research.md D4 says the engine.test.ts:489 expectation becomes `"43"` — that is stale.
**plan.md §Test Sweep item 7 is authoritative: `"7"` → `"45"`** (Coal budget 45; 10 `mineBlock`
strikes stay in layer 0 at 45 → 35; the `mineVein` consumes layer 0 at 35 → 34; layer 1 is
untouched at 45). Do NOT write "43". The current value on disk is `"7"` (verified).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: none — the branch `HOT5/164-vein-block-budgets` exists, spec artifacts are on disk,
no new project structure, dependencies, or config. No tasks.

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: none — the single formula edit (T001) is the only source change and lives in the
US1 phase; nothing blocks all stories. No tasks.

---

## Phase 3: User Story 1 - Veins last far longer (Priority: P1) 🎯 MVP

**Goal**: every fresh vein cell's 4 layers start with 5x the old per-layer budget (per-cell totals
60-220 instead of 12-44); pacing mechanics unchanged.

**Independent Test**: fresh field — smallest mix (Diamond) 15/layer, Lignite Coal 55/layer;
`content.test.ts` contract table and formula assertion encode exactly these values.

### Implementation for User Story 1

- [X] T001 [US1] Scale the budget formula in `src/content/veins.ts` line 182: change
  `return Math.ceil(mix.size / 8) + mix.density;` to
  `return 5 * (Math.ceil(mix.size / 8) + mix.density);`. No other edit in the file; no comments;
  `layerBlockBudget` keeps returning `number` (Decimal conversion stays at `freshCell`'s `d()`
  boundary, data-model.md). Blocks T002-T007 (pinned expectations are only meaningful after the
  formula scales).
- [X] T002 [US1] Scale `CONTRACT_TOTALS` (lines 122-144) in `tests/unit/vein/content.test.ts`:
  every entry x5, same order — LigniteCoal 220, Coal 180, Cassiterite 140, OilSand 140, Dolomite
  140, Magnetite 120, Gold 120, Iron 120, Copper 120, CopperTin 120, MineralSand 120, GarnetTin
  120, KaoliniteZeolite 120, Lapis 120, Salts 100, Redstone 100, Apatite 80, Manganese 80,
  Soapstone 80, Mica 80, Diamond 60.
- [X] T003 [US1] Update the formula assertion (lines 209-213) in
  `tests/unit/vein/content.test.ts`: expected value becomes
  `5 * (Math.ceil(mix.size / 8) + mix.density)`; update the test title to match (plan.md item 2).
- [X] T004 [US1] Update the totals test (lines 215-223) in `tests/unit/vein/content.test.ts`:
  title becomes "vein totals run 60 (Diamond) to 220 (Lignite Coal) in GTNH order, every total
  >= 12"; named constants LigniteCoal 11 → **55** and Diamond 3 → **15** (lines 221-222); the
  `>= 12` safety-margin assertion (line 219) stays (minimum total 60 satisfies it).
- [X] T005 [P] [US1] Update the hardcoded expectation at line 489 in
  `tests/unit/vein/engine.test.ts`: `expect(row.state.cells[0].remainders[1].toString()).toBe("7")`
  becomes `toBe("45")` — Coal budget 45 means layer 0 does not exhaust within 10 strikes; do NOT
  write "43" (plan.md item 7 / Pin Correction above).

**Checkpoint**: fresh fields yield 60-220 blocks per cell; contract table, formula assertion, and
the depletion-pacing expectation all encode x5 semantics.

---

## Phase 4: User Story 2 - Existing saves survive untouched (Priority: P1)

**Goal**: no save migration; old saves load silently at version 2 with zero data loss; stored
remainders are never retroactively refilled.

**Independent Test**: a v2 save with old remainders loads with no version bump/warning and every
stored value intact; v1 saves regenerate through the scaled formula.

### Verification for User Story 2 (no code expected)

- [X] T006 [US2] Verify-only task (research.md D2, already verified at plan time — re-confirm, do
  not edit): `VEIN_SAVE_VERSION` stays 2 (`src/engine/save/schema.ts:22`);
  `deserializeVeinCell` (`schema.ts:381-403`) bounds remainders only at `>= 0` (old remainders
  <= 11 stay valid under budgets >= 15); v1 path routes through `migrateVeinV1ToV2`
  (`src/engine/save/migrate.ts:369-383`) which regenerates the field via `generateVeinField`;
  loader fallback unchanged. Also confirm `tests/unit/mining/vein-save.test.ts` needs no edits:
  budget assertions (lines 215, 268) derive from `layerBlockBudget` and adapt automatically; the
  `v1EnvelopeBytes` fixture remainder `"3 + density"` (line 66) stays as-is (historical-shape
  payload discarded at migration). Any needed edit here is a plan deviation — stop and report.

**Checkpoint**: save path confirmed untouched; US2 needs zero code delta.

---

## Phase 5: User Story 3 - Invariants and gates stay green (Priority: P2)

**Goal**: validator rules unchanged and still exercised; no test hardcodes a stale 12-44-era
value; local gates green.

**Independent Test**: the mutation case still fires the `< 3` rule; confirm-only inventory shows
every other coupling auto-adapts; `npm run typecheck` and `npm run lint` pass.

### Implementation for User Story 3

- [X] T007 [US3] Update the validator mutation case (lines 324-329) in
  `tests/unit/vein/content.test.ts`: mutation `{ ...coal, size: 8, density: 1 }` (budget now
  5 * (1 + 1) = 10, rule no longer fires) becomes `{ ...coal, size: 8, density: -1 }` (budget
  5 * (1 - 1) = 0), and the expected `toContain` message becomes
  `mix "${coal.id}" per-layer budget 0 < 3` (the joined output also contains
  "density must be > 0"; `toContain` still passes). The validator rule itself is unchanged
  (FR-004, research.md D3). Depends on T002-T004 (same file).

### Confirm-only sweep (FR-005 inventory — research.md D4; no edits expected)

- [X] T008 [P] [US3] Confirm-only checks in `tests/unit/vein/` (no edits; any edit needed is a
  plan deviation — stop and report): monotonicity test (`content.test.ts` lines 225-233) passes
  unchanged (uniform scaling); `engine.test.ts` line 490 `yieldSum ... toBe("11")` unchanged
  (1 ore per strike, budget-independent); budget-derived fixtures (`engine.test.ts` lines 22,
  167-172, 308-310, 557-559) adapt automatically; manual `[1,1,1,1]` remainders (lines 295, 540)
  unaffected; the 5-cycle x 5-seed x 3-tier identification test (lines 493-512) needs no change
  (minimum cell total 60 >= 10 strikes per cycle); no vein-budget coupling in `tests/smoke/*`
  (combat-regex gate stays green).

### Gates

- [X] T009 [US3] Run local gates in the repo root: `npm run typecheck` then `npm run lint` — both
  must be green. Do NOT run vitest locally (CI-only owner policy); the pinned expectations above
  are the single source of truth for CI. Depends on T001-T008.

**Checkpoint**: all stories independently functional; validator, contracts, and gates agree on x5.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T010 Run `/ponytail-debt` — expected: zero `ponytail:` comments introduced (the one-line
  change is self-explanatory; plan.md §Constraints).
- [X] T011 Update the Feature Ledger row for this feature in `.specify/memory/roadmap.md` (per
  plan.md §Implementation Notes).
- [X] T012 [P] Optional: quickstart Scenario 4 playtest — `npm run dev`, fresh profile, craft the
  Flint pickaxe, exhaust a Diamond cell (60 blocks vs 12) and a Lignite Coal cell (220); use the
  `web-game-playtest` skill for real inputs and console-error checks.

The mandatory `speckit.git.commit-push` hook runs after the implement step (owner workflow), not
as a task here.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup / Foundational**: no tasks — nothing to initialize or block on.
- **US1 (Phase 3)**: T001 is the single source edit and blocks all pinned-expectation edits
  (T002-T007). T002 → T003 → T004 are same-file hunks in `content.test.ts` (sequential); T005 is
  a different file and parallel with them.
- **US2 (Phase 4)**: T006 is verification-only; run any time after T001 (or concurrently with the
  confirm tasks).
- **US3 (Phase 5)**: T007 depends on T002-T004 (same file); T008 is confirm-only and parallel;
  T009 (gates) depends on T001-T008.
- **Polish (Phase 6)**: T010-T011 after T009; T012 optional, after T001.

### Within User Story 1

Formula first (T001), then contract table (T002), formula assertion (T003), totals/constants
(T004); engine expectation (T005) in parallel — different file.

### Parallel Opportunities

- T005 ∥ T002/T003/T004 (different files: `engine.test.ts` vs `content.test.ts`)
- T006, T008 (confirm-only) ∥ with the edit tasks
- T012 ∥ T010/T011

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 (formula) → T002-T005 (pinned expectations).
2. **STOP and VALIDATE**: contract table + formula assertion + engine expectation encode 60-220.

### Full Delivery

1. US1 edits (T001-T005).
2. US2 verification (T006) — zero code delta expected.
3. US3: mutation case (T007), confirm-only sweep (T008), local gates (T009).
4. Polish: `/ponytail-debt` (T010), Feature Ledger (T011), optional playtest (T012).
5. Implement step then runs the mandatory commit-push hook.

---

## Notes

- [P] tasks = different files, no dependencies.
- Line numbers verified against the working tree 2026-12-27; if a line drifted, anchor by the
  quoted code, not the number.
- research.md D4's "43" is superseded by plan.md item 7 ("45") — see Pin Correction above.
- No save migration, no version bump, no validator rule change, no UI/engine logic change.