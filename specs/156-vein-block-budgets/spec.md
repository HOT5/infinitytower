# Feature Specification: Vein Block Budgets x5

**Feature Branch**: `HOT5/164-vein-block-budgets`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "Owner decision after GTNH research (GTNH 2.9.3): real veins yield thousands of ore blocks (simulated: Coal ~5900, Diamond ~1300), while our veins yield only 12-44 blocks total per cell. Multiply the vein block budgets by 5 — per-layer budget x5, totals ~60-220 blocks. Small tuning change: scale the budget formula only; old saves need no migration; validator invariants still hold; sweep tests encoding the old totals; no UI/engine logic changes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Veins last far longer (Priority: P1)

As a player mining a vein cell, I exhaust a cell's blocks slowly: every freshly generated vein cell holds 5x the blocks per layer it held before (60-220 blocks per cell instead of 12-44), so a vein feels like a real deposit rather than a handful of strikes — closer to the GTNH scale where one vein yields thousands of blocks.

**Why this priority**: This is the owner's decision and the entire point of the feature: vein longevity is the current progression bottleneck versus the researched GTNH reference.

**Independent Test**: Generate a fresh vein field, pick one cell of the smallest mix (Diamond) and one of the largest (Lignite Coal), and confirm the blocks available per layer are 15 and 55 respectively (cell totals 60 and 220); mine and confirm depletion pacing mechanics (per-strike yield, identification, exhaustion) behave exactly as before.

**Acceptance Scenarios**:

1. **Given** a freshly generated vein field after the change, **When** any cell is created, **Then** each of its 4 layers starts with exactly 5x the previous per-layer budget for that mix (smallest mix: 15 per layer / 60 per cell; Lignite Coal: 55 per layer / 220 per cell).
2. **Given** a vein cell being mined, **When** the player strikes it, **Then** the yield per strike, identification progress, and layer exhaustion behave exactly as before — only the starting block counts are larger.
3. **Given** a mix ordering (size/density) that held before, **When** budgets are compared after the change, **Then** the ordering is unchanged (scaling is uniform).

---

### User Story 2 - Existing saves survive untouched (Priority: P1)

As a returning player with an existing vein save, I load the game and keep everything I had — stock, pickaxes, discovered cells, identification progress, and the block remainders already mined down — with no migration prompt, no data loss, and no console warning.

**Why this priority**: Save compatibility is a non-negotiable constitution invariant (Principle V/IX); a tuning change that wiped or broke saves would be a release blocker.

**Independent Test**: Create a vein save with the old budgets (some cells partially mined), load the game after the change, and confirm the save loads silently at the same save version with all values intact; then confirm newly generated cells use the scaled budgets.

**Acceptance Scenarios**:

1. **Given** a valid existing vein save (version 2, remainders at or below the old budgets), **When** the game loads it after the change, **Then** it loads with no migration, no version bump, no warning, and all stored values (stock, remainders, discoveredProgress, identified, rng, pickaxesOwned, characterCell) intact.
2. **Given** an old save whose cells were partially mined, **When** the player continues mining, **Then** those cells deplete from their stored remainders — old cells are not retroactively refilled to the new budgets.
3. **Given** a malformed or version-1 save, **When** the game loads, **Then** existing loader behavior is unchanged (v1 migrates as before; anything invalid starts fresh with one console warning).

---

### User Story 3 - Invariants and gates stay green (Priority: P2)

As a maintainer, I expect the content validator to keep passing on the scaled budgets (per-layer budget >= 3, totals >= 12 identification invariant), the automated tests to encode the new semantics instead of the old 12-44 totals, and all quality gates (typecheck, lint, test) to pass.

**Why this priority**: Guardrail story — protects the codebase but delivers no player-visible value on its own.

**Independent Test**: Run the full test suite and validator; confirm zero failures and that the budget-table test asserts the new totals (60-220) and the new formula.

**Acceptance Scenarios**:

1. **Given** the scaled budgets, **When** the content validator runs at load time, **Then** it reports no problems (every per-layer budget >= 3; the minimum mix now sits at 15).
2. **Given** the test suite, **When** it runs, **Then** every test that encoded old totals or the old formula is updated to the new semantics and passes; no test hardcodes a stale 12-44-era value.
3. **Given** the change is complete, **When** quality gates run, **Then** typecheck, lint, and the full test suite are green.

---

### Edge Cases

- What happens to a save whose stored remainders exceed nothing — can a remainder ever be above the new budget? No: the engine only ever decrements remainders, and the new budgets are 5x the old maxima, so every stored remainder is valid under the new budgets.
- Are old cells refilled to the new budgets on load? No — no migration exists; stored remainders are preserved as-is (see Assumptions).
- Does the identification threshold (10) or the "totals >= 12 = threshold + 2" safety margin change? No — the margin only grows (minimum total becomes 60); the threshold itself is untouched.
- Does the validator's per-layer minimum (>= 3) still hold? Yes — the scaled minimum per layer is 15.
- Does anything in the UI need a logic change? No — any block counts the UI displays are data, and they scale automatically with the cell contents; rendering, layout, and interaction are untouched (data/engine-only change: the frontend-design gate does not apply, Constitution XII).
- Does per-strike yield or exhaustion pacing change? No — only the starting block counts change, so veins simply last ~5x longer per cell.
- Does the mix-selection weight table or grid sizing change? No — 21 mixes, 120 cells, weights, and densities are untouched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The per-layer block budget for every vein mix MUST scale by exactly 5: each mix's per-layer budget becomes 5x its current value, so per-cell totals (4 layers) range from 60 (smallest mix: size 16, density 1) to 220 (Lignite Coal: size 32, density 7), replacing the current 12-44 range.
- **FR-002**: The change MUST require no save migration: the vein save version stays at its current value, and existing valid saves MUST load with zero data loss (stock, per-layer remainders, discoveredProgress, identified flags, rng state, pickaxesOwned, characterCell) and no console warning. The implement step MUST verify this against the save module (version constant, deserialization, v1 migration path, loader fallback) rather than assuming it.
- **FR-003**: Cells generated after the change (fresh fields, new profiles, v1-migrated saves) MUST use the scaled budgets; cells loaded from an existing save MUST keep their stored remainders unchanged (no retroactive refill).
- **FR-004**: The content validator's existing rules MUST continue to hold with the scaled budgets: every mix's per-layer budget >= 3, and the identification invariant (cell total >= 12 = identification threshold + 2) MUST remain satisfied (the minimum total becomes 60). No validator rule is relaxed or changed.
- **FR-005**: Every automated check encoding the old semantics MUST be swept in the implement step: the contract totals table, the formula assertion, and the named budget constants (Lignite Coal 11, Diamond 3) in the vein content tests, plus any other test hardcoding a 12-44-era budget (this is the recurring CI test-sweep class). Tests that derive budgets from the formula adapt automatically and must be confirmed, not blindly rewritten. All gates (typecheck, lint, test) pass afterward.
- **FR-006**: No UI or engine logic changes beyond the budget formula: mining resolution, per-strike yield, identification, layer exhaustion, mix selection, grid generation, and all rendering/interaction code are unchanged; the scaled budget is the only behavioral delta.
- **FR-007**: No code comments may be introduced (owner rule).

### Key Entities *(include if feature involves data)*

- **Vein mix**: Authored deposit type with `size` and `density` parameters (21 mixes); these feed the per-layer budget formula and are NOT changed by this feature.
- **Per-layer block budget**: The number of blocks each of a cell's 4 layers starts with for a mix; the value this feature scales 5x.
- **Vein cell remainders**: Per-layer stored block counts in the save; preserved as-is on load, never refilled retroactively.
- **Vein save envelope (version 2)**: The persisted vein state; its version and shape are unchanged by this feature.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 21 mixes' per-layer budgets are exactly 5x their pre-change values; per-cell totals span 60 (minimum mix) to 220 (Lignite Coal), with the previous 12-44 range fully gone.
- **SC-002**: A player with a pre-change vein save (any progress state) loads the game with zero console warnings and zero value changes to stock, remainders, identification, and pickaxes; continued mining depletes stored remainders exactly as before.
- **SC-003**: A freshly generated field gives every cell 5x the old per-layer budget; exhaustively mining one smallest-mix cell yields 60 blocks versus 12 before.
- **SC-004**: The load-time content validator reports zero problems, and typecheck, lint, and the full test suite are green with the swept tests.
- **SC-005**: Behavior outside the budget scale is bit-identical: per-strike yield, identification threshold (10), exhaustion pacing, mix weights, and UI rendering show no delta in playtest or tests.

## Assumptions

- The x5 factor is the owner's fixed decision, not a newly authored tuning knob: the minimal change scales the existing formula, and no per-mix or configurable scale constant is introduced. Full GTNH parity (thousands of blocks per vein) is explicitly out of scope — x5 (60-220 per cell) is the deliberate first step.
- Old saves intentionally keep their stored remainders with no retroactive refill: "player progress is sacred" forbids loss, and refilling would silently grant 5x blocks to mid-progress cells; preserving stored values is the lossless, honest option.
- Veins now last ~5x longer per cell while per-strike yield is unchanged — the intent is deposit longevity and GTNH fidelity, not faster progression. Progression pacing consequences (e.g. ore income rates) are the owner's accepted trade-off, not a spec concern.
- The change is data/content-only (the budget formula lives in the content module), so the frontend-design gate (Constitution XII) does not apply.
- Spec numbering note: the dispatch said "next spec number after 117", but `specs/` already contains 118-155; per the sequential numbering convention the next available number is 156, used here. Rename is trivial if the coordinator intended the Orca item number (164) instead.