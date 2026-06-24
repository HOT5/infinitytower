# Implementation Plan: Deeper Shafts Expansion

**Branch**: `015-deeper-shafts` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/015-deeper-shafts/spec.md`

## Summary

Ship roadmap M-011 by adding at least two deeper shafts as authored content with explicit unlock conditions, richer per-shaft node mixes, and player-visible shaft summaries. Keep the existing deterministic extraction pipeline intact: shaft richness comes from authored `regenMix`/price content only (no hidden multipliers), shaft switching is manual, and save compatibility is preserved through a v6→v7 migration that carries unlocked progression forward.

## Baseline Validation (T003)

- `npm run typecheck`: pass
- `npm run lint`: pass
- `npm run test`: pass
- `npm run build`: pass

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18, Vite 5.

**Primary Dependencies**: break_infinity.js, React, Vitest + Testing Library (existing only; no new packages).

**Storage**: Browser localStorage with versioned JSON save envelope (`CURRENT_SAVE_VERSION` expected to bump 6→7).

**Testing**: Vitest unit + smoke tests; deterministic seeded tests for extraction and replay.

**Target Platform**: Web app, fixed 1280×720 stage, offline-capable single-player.

**Project Type**: Single-project web application (`src/` + `tests/`).

**Performance Goals**: Preserve current responsiveness (60fps-feel UI), and keep shaft switching + unlock checks O(number of shafts).

**Constraints**: Deterministic seeded RNG unchanged; Decimal for gameplay values; no combat terms/mechanics; no hidden richness multipliers.

**Scale/Scope**: Add 2+ new shafts, unlock state + migration, Mine-screen shaft selector/summary UI, and validation tests for SC-001..SC-005.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|---|---|---|
| I. Spec-Driven Development | ✅ PASS | `specs/015-deeper-shafts/spec.md` defines scope and acceptance criteria. |
| II. Data-Driven Content | ✅ PASS | New shafts, unlock thresholds, and richer vein mixes are authored in content, not hardcoded branches. |
| III. Decimal Everywhere | ✅ PASS | Richness/economy values stay Decimal; only counters/ids stay number/string. |
| IV. Deterministic / Seeded | ✅ PASS | Existing resolver + seeded RNG remain source of truth; no `Math.random()`/clock logic in engine rules. |
| V. Save Compatibility | ✅ PASS | Plan includes preserving migration v6→v7 for unlocked shafts + active shaft validity. |
| VI. Incremental Slices | ✅ PASS | P1 unlock/select deeper shafts; P2 richer nodes/veins; P3 comparative summaries. |
| VII. Player-Respecting Design | ✅ PASS | Manual switch is explicit, locked/unlocked status visible, no hidden bonuses. |
| VIII. Obsidian Knowledge Capture | ⏳ DEFERRED | Captured by optional `obsidian-mind` post-plan/post-implement hooks. |
| IX. Model-Tiered Delegation | ✅ PASS | Planning done at high-reasoning tier; verification delegated to cheaper execution tier. |
| X. Ponytail Minimalism | ✅ PASS | Reuse existing mine/shaft abstractions and keyed channels; avoid new dependencies. |
| XI. Composable Extraction | ✅ PASS | No resolver rewrite; richer outputs come via authored node/shaft content. |
| XII. Frontend-Design Gate | ⚠️ REQUIRED BEFORE UI IMPLEMENTATION | Shaft selector/summaries change UI; `/frontend-design` must run before component/CSS implementation. |

**Post-Phase-1 Re-check**: PASS for planning. Principle XII remains a mandatory pre-implementation gate.

## Project Structure

### Documentation (this feature)

```text
specs/015-deeper-shafts/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── shafts-progression.md
│   ├── mining-content-shafts.md
│   └── save-migration-v7.md
└── tasks.md              # Phase 2 output (not created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                    # EDIT: add authored deeper shafts, unlock rules, shaft summaries
├── engine/
│   ├── model.ts                     # EDIT: shaft unlock state + active shaft validity fields
│   ├── state.ts                     # EDIT: seed all shaft site states + default unlock starter only
│   ├── save/
│   │   ├── schema.ts                # EDIT: save version 7 + unlock fields serialization
│   │   └── migrate.ts               # EDIT: v6→v7 preserving migration
│   └── mining/
│       └── resolver.ts / stages/*   # REUSE: no resolver rewrite, only content-driven behavior changes
├── state/
│   └── store.ts                     # EDIT: switch-active-shaft action + unlock visibility derivation
└── ui/
    ├── screens/MineScreen.tsx       # EDIT: shaft selection + active shaft summary surface
    ├── components/VeinPanel.tsx     # EDIT: render shaft-context labels/details
    └── styles.css                   # EDIT: shaft option list + locked/unlocked affordances

tests/
├── unit/mining/                     # EDIT/ADD: unlock logic, richer-yield comparisons, migration tests
└── smoke/app.test.tsx               # EDIT: shaft options + switch behavior assertions
```

**Structure Decision**: Keep the existing single web-project architecture; extend current content/state/save/UI seams rather than introducing new subsystems.

## Complexity Tracking

No constitution violations requiring exception.
