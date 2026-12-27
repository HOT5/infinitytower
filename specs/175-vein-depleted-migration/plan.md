# Implementation Plan: Vein Depleted Migration (Mine Bug Fix)

**Branch**: `175-mine-bugs` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Fix the owner-reported "a vein can spawn already depleted" bug at its root, and clean up
the Mine-row feedback in the same PR.

**Root cause (confirmed by investigation):** the vein block-budget x5 change
(commit `335d330`, "156 Vein block budgets x5") scaled `layerBlockBudget` so it only
affects `freshCell` — newly generated veins. `deserializeVeinCell` keeps whatever
remainders a save stored, with no reconciliation against the current budget (spec 156
explicitly chose "no retroactive refill"). So a save written before the x5 change loads
veins whose stored remainders (≈12–44 blocks/layer) are far below the current budget
(≈60–220/layer); the active layer reads as nearly empty and layers flag "depleted" —
the vein "spawns already depleted." The engine itself is clean: a 20k-command random
session shows the active layer never sits at 0, respawns are always fresh, and
serialize/deserialize round-trips are lossless.

**Technical approach:**
1. **One-time v2→v3 vein-save migration** that refills every vein's active + deeper
   layers to the current per-layer budget while preserving depth (`layerIndex`),
   identification (`identified` + `discoveredProgress`), stock, owned pickaxes, RNG, and
   `characterCell`. Bump `VEIN_SAVE_VERSION` 2→3; dispatch in `loadVeinGame`
   (v1→regenerate, v2→refill, v3→deserialize). Owner explicitly waived the
   "no save-format change" rule for this reported bug.
2. **Surface `blockReason` instead of false success**: `onVeinRowAction` currently
   ignores `transition.blockReason` and announces "You mine the X vein." even when the
   engine tool-gap-blocks the strike (drawn ore level > equipped). Read `blockReason`,
   show an honest block message, and never announce success on a blocked strike.
3. **Mine-row text cleanup**: remove "Layer depleted." (VeinDepthRow note), "· equipped"
   (tool-state suffix), and "You mine the <Mix> vein." (success announcement); keep the
   row layout clean at 1116px and 390px.

## Technical Context

**Language/Version**: TypeScript (strict mode)

**Primary Dependencies**: React 18, Vite, break_infinity.js (`Decimal`, imported only via
`src/lib/decimal.ts`)

**Storage**: browser `localStorage` — versioned JSON saves; vein save key
`infinity-tower/vein-save` (`VEIN_SAVE_KEY`), version marker `VEIN_SAVE_VERSION`

**Testing**: Vitest. Per owner policy the suite runs in **CI only**; local gates are
`typecheck` + `lint`, plus **targeted** vitest runs for the new checks (migration,
block-reason) — never the full suite locally.

**Target Platform**: web (fixed 1280×720 viewport, fit-scaled); verified at desktop
1116px and phone 390px widths

**Project Type**: web idle/incremental mining game (Infinity Miner)

**Performance Goals**: 60 fps UI; the migration is a one-time O(cells) transform on load
(120 cells), imperceptible

**Constraints**: no code comments in shipped diffs; npm (not pnpm); deterministic engine
(no `Math.random`/`Date.now` under `src/engine/`); `Decimal` for all remainders/budgets;
`loadVeinGame` never throws to the UI

**Scale/Scope**: one save; 120 vein cells, 21 mixes, 4 layers; a handful of source files

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Compliance |
|---|-----------|------------|
| I | Spec-Driven Development | This plan implements `specs/175-vein-depleted-migration/spec.md`. The bug fix changes intended behavior (refill-on-load), so a spec was authored first. ✓ |
| II | Data-Driven Content | Refill targets come from existing content (`layerBlockBudget(mix)` in `src/content/veins.ts`); no new hardcoded content, no resolver edits. ✓ |
| III | Decimal Everywhere | Vein remainders and the refill budget are `Decimal` (`d(layerBlockBudget(mix))`); imported via `src/lib/decimal.ts`. ✓ |
| IV | Deterministic Engine | The migration is a pure `(raw, content) → VeinState` transform; it carries the stored RNG forward and introduces no `Math.random`/`Date.now`. The block-reason fix only reads existing engine output (`transition.blockReason`) in the UI. ✓ |
| V | Save Compatibility & Versioning | Bumps `VEIN_SAVE_VERSION` 2→3 and ships a forward-only migration (v2→v3); `loadVeinGame` degrades gracefully (malformed/unknown → fresh + one console.warn, never throws). This is exactly the mandated pattern. ✓ |
| VI | Independently-Shippable Slices | US1 (migration), US2 (block-reason), US3 (text cleanup) are each independently testable; P1 alone (migration) resolves the reported bug. ✓ |
| VII | Player-Respecting Design | Honest block feedback replaces a false success; the migration loses no player data (depth/identification/stock/pickaxes/RNG preserved). ✓ |
| VIII | Knowledge Capture | RETIRED — not applicable. ✓ |
| IX | Model-Tiered Delegation | Routing is the coordinator's responsibility; this dispatched worker executes the already-decided fix. ✓ |
| X | Ponytail Minimalism | Ponytail skill is ACTIVE (full). Root-cause fix in the shared load/migration path (not per-symptom UI patches); smallest working diff; no new abstractions/dependencies. `/ponytail-debt` runs after implement. ✓ |
| XI | Composable Extraction | No combat; no resolver fork. The fix reuses existing seams (`layerBlockBudget`, `breakBlock`, `transition.blockReason`). Depletion stays an environmental modifier resolved by the pipeline. ✓ |
| XII | Frontend-Design Skill Gate | US2/US3 touch the visual/interactive surface (Mine-row copy + block feedback). `/frontend-design` MUST be invoked before the implement step writes any UI code. Scheduled in tasks. ✓ |
| XIII | Power Allocation | Not touched; no countdowns/hidden goals introduced. ✓ |

**Gate result: PASS.** No violations → Complexity Tracking is empty.

**Note on the save-format constraint:** the task's "no save format change unless
unavoidable" rule is **owner-waived for this reported bug** (owner decision
RUN_8D471AFEB220 / msg_f0764b986b3f): the version marker + forward migration is the
constitution-mandated (V) way to fix a stale-remainder load, and is unavoidable here.

## Project Structure

### Documentation (this feature)

```text
specs/175-vein-depleted-migration/
├── plan.md              # This file
├── research.md          # Phase 0 — root-cause trace + decisions
├── data-model.md        # Phase 1 — vein cell / save envelope / migration shapes
├── quickstart.md        # Phase 1 — validation + playtest guide
├── contracts/           # Phase 1 — migration + mine-row feedback contracts
│   ├── vein-save-migration.md
│   └── vein-row-feedback.md
├── checklists/
│   └── requirements.md  # spec quality checklist (done)
└── tasks.md             # Phase 2 (/speckit-tasks — NOT by /speckit-plan)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── veins.ts                    # layerBlockBudget(mix) — refill target (read-only)
├── engine/
│   ├── vein.ts                     # breakBlock tool-gap → blockReason (read-only, unchanged)
│   ├── model.ts                    # VeinTransition / VeinCell types (read-only)
│   └── save/
│       ├── schema.ts               # VEIN_SAVE_VERSION 2→3; deserializeVein version gate
│       ├── migrate.ts              # + migrateVeinV2ToV3 (refill); v1 path emits current version
│       └── storage.ts              # loadVeinGame dispatch (v1/v2/v3); freshVeinState fallback
├── state/
│   └── store.ts                    # dispatchVein returns VeinTransition (read-only)
└── ui/
    ├── screens/
    │   └── SteamMvpScreen.tsx      # onVeinRowAction blockReason; remove "You mine…"; tool-state "· equipped"; veinActionResult filter
    └── components/
        └── VeinDepthRow.tsx        # remove "Layer depleted." note; keep Mine-button state correct

tests/
├── unit/
│   ├── mining/
│   │   └── vein-save.test.ts       # sweep version pins (2→3); add v2→v3 refill + no-data-loss
│   └── vein/
│       └── simulation.test.ts      # regression session (keep); align version refs
```

**Structure Decision**: Single web project (Option 1). The change is confined to the
existing `engine/save` migration path, one UI screen, one UI component, and their tests —
no new modules, no new dependencies, no engine-seam edits.

## Complexity Tracking

> No Constitution Check violations — this table is intentionally empty.