# Implementation Plan: Mine Screen Overhaul & Hit-Based Mining (020)

**Branch**: `020-mine-screen-refactor` | **Date**: 2026-06-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/020-mine-screen-hit-mining/spec.md`

## Summary

Replaces the instant-yield mining model with a **hit-based ore-breaking mechanic**: each swing accumulates hits on the current ore block; the block yields ore only when hits reach a density-derived threshold. Stronger pickaxes deliver more hits per swing. A new `hitExtract` stage replaces the existing `extract` stage in the resolver pipeline. Save schema bumps to v9 (trivial migration: `blockProgress: null` on all sites). The mine screen is then redesigned (P2) to surface block hit progress and a more physical mine action — P2 is gated behind `/frontend-design` per Constitution Principle XII.

## Technical Context

**Language/Version**: TypeScript (strict) + React 18, Vite 5

**Primary Dependencies**: break_infinity.js (Decimal), Vitest — both already installed

**Storage**: localStorage, versioned JSON saves (v8 → v9)

**Testing**: Vitest, existing suite at 75 green

**Target Platform**: Browser, 1280×720 fixed viewport

**Project Type**: Browser idle/incremental game

**Performance Goals**: 60 fps UI; each swing dispatch is O(1) synchronous

**Constraints**: Deterministic engine (IV); save-compatible (V); no new npm dependencies

## Constitution Check

*GATE: must pass before implementation. Re-checked post-design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven | ✅ | Spec at `specs/020-mine-screen-hit-mining/spec.md` |
| II. Data-Driven Content | ✅ | `hitsPerSwing` and `hitsPerDensityTier` are content fields; no bespoke engine branches per ore/tool |
| III. Decimal Everywhere | ✅ | `hitsLanded` is a native `number` counter (bounded, safe-int; same exemption as `regenCount`). Yield roll uses `Decimal` |
| IV. Deterministic Engine | ✅ | `hitExtract` is pure; all variance from seeded PRNG; no `Math.random()` |
| V. Save Versioning | ✅ | v8 → v9; `migrateV8toV9` preserves all player data |
| VI. Independently Shippable | ✅ | P1 (engine) ships and is playable before P2 (UI) begins |
| VII. Player-Respecting | ✅ | Hit progress persists across save/reload |
| VIII. claude-mem | ⏳ | Update after each completed user story |
| IX. Model-Tiered Delegation | ✅ | Mechanical tasks (typecheck, test runs) at Haiku |
| X. Ponytail Minimalism | ✅ | Reuses `pickChannel` from `extract.ts`; threshold derived from existing `densityTier`; no new deps; `/ponytail-debt` after implementation |
| XI. Composable Extraction | ✅ | New mechanic = new stage. `actionStages.swing = [ensureRegen, hitExtract]`. Resolver function unchanged |
| XII. Frontend-Design Gate | ✅ | P2 tasks are explicitly gated: `/frontend-design` runs before any React/CSS |

## Project Structure

### Documentation (this feature)

```text
specs/020-mine-screen-hit-mining/
├── plan.md              ← this file
├── research.md          ← Phase 0 decisions (R1–R9)
├── data-model.md        ← entity shapes and changes
├── contracts/
│   └── hit-extract.md   ← hitExtract stage contract
├── quickstart.md        ← validation guide
└── tasks.md             ← /speckit-tasks output (not yet created)
```

### Source Code (affected files)

```text
src/
├── content/
│   └── mining.ts                          ← add hitsPerSwing to PickaxeTier; hitsPerDensityTier to MiningTuning
├── engine/
│   ├── model.ts                           ← add blockProgress to SiteState
│   ├── mining/
│   │   ├── resolver.ts                    ← update actionStages.swing to [ensureRegen, hitExtract]
│   │   └── stages/
│   │       ├── extract.ts                 ← UNCHANGED (kept for existing tests)
│   │       └── hitExtract.ts              ← NEW stage
│   └── save/
│       ├── schema.ts                      ← add blockProgress to SerializedSiteState; CURRENT_SAVE_VERSION = 9
│       └── migrate.ts                     ← add migrateV8toV9
└── ui/                                    ← P2 only — after /frontend-design gate
    ├── screens/
    │   └── MineScreen.tsx
    └── components/
        └── SwingButton.tsx

tests/unit/
├── hitExtract.test.ts                     ← NEW
└── migrate.test.ts                        ← extend with v8→v9 case
```

**Structure Decision**: Single-project, four-layer (content/engine/state/ui). No new directories beyond `stages/hitExtract.ts`.

## Phases

### P1: Hit-Based Engine + Content

Pure engine and content changes. No React/CSS. Independently shippable.

1. **Content** — Add `hitsPerSwing: number` to `PickaxeTier` (Rusty=1, Iron=2, Steel=3); add `hitsPerDensityTier: number = 3` to `MiningTuning`. Add load-time validation (≥1 on both).

2. **Model** — Add `blockProgress: { oreId: string; hitsLanded: number } | null` to `SiteState`.

3. **Schema v9 + migration** — Bump `CURRENT_SAVE_VERSION` to 9; add `blockProgress` field to `SerializedSiteState`; add `migrateV8toV9` (sets `blockProgress: null` on all sites).

4. **Stage: `hitExtract.ts`** — Pure stage per [contracts/hit-extract.md](contracts/hit-extract.md). Reuses `pickChannel` export from `extract.ts`. Wire into `actionStages.swing = [ensureRegen, hitExtract]`.

5. **Tests** — `hitExtract.test.ts` covering all invariants, RNG determinism, save round-trip. Extend `migrate.test.ts` with v8→v9 case.

6. **Quality gates** — `typecheck`, `lint`, `test` all green.

### P2: Mine Screen Redesign

React/CSS changes. **GATE: run `/frontend-design` before writing any component code.**

1. **GATE** — `/frontend-design` — visual decisions locked before implementation.

2. **`SwingButton.tsx`** — Per design gate output. Displays hit progress; float-pop on block break unchanged.

3. **`MineScreen.tsx`** — Wire `site.blockProgress` and active pickaxe name to UI.

4. **Quality gates** — `typecheck`, `lint`, `test` (smoke + combat-regex gate) green. Manual visual check per [quickstart.md](quickstart.md).

5. **`/ponytail-debt`** — Run over all P1 + P2 changed code; resolve all `ponytail:` comments.
