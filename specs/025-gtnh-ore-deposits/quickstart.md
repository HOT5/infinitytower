# Quickstart: GTNH-Style Ore Deposit Generation — Validation Guide

**Feature**: 025-gtnh-ore-deposits · **Branch**: `025-gtnh-ore-deposits`

Validation scenarios proving the feature works end-to-end. Binding
algorithms live in [contracts/vein-generation.md](./contracts/vein-generation.md)
and [contracts/save-migration.md](./contracts/save-migration.md); entity
shapes in [data-model.md](./data-model.md). No implementation code here —
that belongs to `tasks.md` / the implement phase.

## Prerequisites

- Node + npm on the machine (`npm install` — pnpm is NOT installed; owner
  standing rule).
- **Tests run in CI only** (owner policy: never run Vitest locally). Local
  commands below are `typecheck` / `lint` / `build` only; the test
  scenarios are verified by the GitHub Actions run after push.

## Commands

```bash
npm install          # once per workspace (owner rule: npm, not pnpm)
npm run typecheck    # local gate
npm run lint         # local gate
npm run build        # local gate (content validators run at module load)
```

After push: watch the CI run (GitHub Actions) and report pass/fail — owner
policy.

## Validation scenarios (mapped to spec success criteria)

### Gate 1 — Content loads and validates (SC-006 precondition)

- `npm run build` succeeds → `validateMiningContent` passes on the authored
  vein content (data-model §5 invariants).
- Negative check (unit test, CI): a vein with a zero-weight material or an
  empty vein set produces validator problems (spec edge case).

### Gate 2 — Deposits come from authored veins (US1 / SC-001, SC-002)

- Seeded test: generate 100+ deposits of one shaft; each vein type's share
  is within ±10 pp of its authored spawn-weight share (contract §1).
- Slot semantics: primary materials present in 100% of that vein's
  deposits; sporadic present in < 25% unless a higher `rareFreq` is
  authored (contract §2).

### Gate 3 — Determinism (US1 / SC-003)

- Same seed + same game state → two independent generation runs produce
  byte-identical compositions; `rng.counter` advances by exactly the
  contract §4 draw count.
- Regen independence: a depleted starter shaft regenerates to a composition
  that does not depend on the previous deposit (seeded test).

### Gate 4 — Vein variety within shafts (US3 / SC-001)

- Every shaft hosts ≥ 2 vein types (authored content check).
- Paid Resurvey on a deeper shaft follows the same vein model under the
  existing percent-of-value rules (FR-007 — refresh-cost quote semantics
  unchanged, contract vein-generation §6 `computeMineStockValue` row).

### Gate 5 — Save migration (edge case / SC-004)

- v13 fixture → `migrate`: credits, inventory, upgrades, shaft unlocks,
  robots, backpack, market preserved 1:1 (contract save-migration §3);
  deposits re-seeded from the vein model; `blockProgress` null;
  `regenCount` preserved; no errors.
- Malformed/unknown site inputs degrade gracefully, never throw.

### Gate 6 — Progression gates unchanged (SC-006 / FR-006)

- Starter pickaxe still mines the starter shaft's primary ores; each
  shaft's unlock rule fires at the same milestone (content untouched —
  `oreTypes`, `pickaxes`, `mines` unlock rules unchanged by this feature).
- Threshold eligibility: ores above the equipped pickaxe's hardness/density
  stay ineligible (resolver `missingThresholds` behavior unchanged).

### Gate 7 — Reference document traceability (US2 / SC-005)

- `docs/gtnh-2.9.3-ore-reference.md` exists; header states GTNH **2.9.3**
  and upstream commit **98f5fee**; covers veins, small surface ores,
  smelting routes, alloys, elements/isotopes (data-model §6).
- Reviewer picks 5 random authored vein values (spawn weights, material
  shares, rare frequencies) → each traces to a document table or an
  adaptation note (FR-010). 5/5 traceable.

### Gate 8 — No UI surface change (FR-011)

- `MineScreen`, `VeinPanel`, `SwingButton` untouched; no vein name/id is
  rendered anywhere; the regen-count badge and per-ore amounts behave as
  before. (Principle XII gate not triggered — data/engine-only.)

### Gate 9 — Robot / offline paths (spec edge case / research R5)

- `robotFillRates` derives channel weights from `expectedDeposit` of the
  same vein content; robots still never draw vein RNG or decrement
  `remaining` (024 continuous-fill semantics); offline catch-up unchanged.

## Expected outcomes

- All local gates green (typecheck/lint/build); CI green on push.
- Gates 1–9 satisfied → feature done; update the Feature Ledger
  (`.specify/memory/roadmap.md`) — constitution quality gate.