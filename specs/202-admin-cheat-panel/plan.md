# Implementation Plan: Admin Grant Catalog (Cheat Section in Settings)

**Branch**: `202-admin-cheat-panel` | **Date**: 2026-12-28 | **Spec**: [spec.md](./spec.md)

## Summary

Add an admin grant panel reachable from the Settings popover on the routed
Steam Age screen: a quest-book-styled, content-derived catalog of everything
obtainable (42 resources, 60 vein materials, 8 stations, 3 pickaxe tiers, 35
quests) with per-category grant actions and a confirmed "Grant everything".
Technical approach (minimal, per research.md): one new pure engine handler
`applyAdminGrant` behind one new `SteamCommand` variant writes only
already-persisted fields (inventory add, machine install, facts/counters/
proof); pickaxe grants reuse the existing vein `craftPickaxe` command; a new
selector derives the catalog from content definitions; one new UI component
reuses the Quest Book's CSS language. No save-schema change, no new
dependency, no new engine abstraction.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite; existing toolchain only.

**Primary Dependencies**: none added. Reuses `break_infinity.js` via
`src/lib/decimal.ts` (Decimal grant amounts), React, existing store/engine.

**Storage**: existing localStorage saves (steam v28, coal v21, vein) —
grants write only fields `SerializedSteamState` / `VeinState` already
persist (`inventory`, `machines`, `furnaces`, `facts`, `counters`, `proof`,
`pickaxesOwned`); no migration, no version bump.

**Testing**: Vitest, CI-only per owner policy. New unit tests for
`applyAdminGrant` under `tests/unit/steam/`; local gates are typecheck + lint;
in-game verification via `/web-game-playtest`.

**Target Platform**: desktop web, fixed 1280×720 viewport with fit-to-window
scaling (`src/lib/viewport.ts`).

**Project Type**: web game (single Vite app).

**Performance Goals**: 60 fps UI (existing budget); grant-all is one
synchronous state transition over ~110 resource ids — trivial.

**Constraints**: no combat vocabulary anywhere (CI combat-regex gate); no
`Math.random()`/`Date.now()` under `src/engine/`; deterministic grants
(FR-013); no code comments in shipped code (owner constraint); tests never
run locally (owner policy).

**Scale/Scope**: ~5 files touched (2 engine/content, 1 selector, 2 UI), 1 new
component, 1 new command kind, 1 content constant.

## Constitution Check

*Gates assessed against Constitution v3.1.1 (Principles I–XIII).*

| Principle | Status | Notes |
|---|---|---|
| I. Spec-Driven | ✅ | This plan derives from `specs/202-admin-cheat-panel/spec.md`; flow order followed. |
| II. Data-Driven Content | ✅ | Catalog derives from `steamContent`/`veinContent`/`QUESTS` (FR-014); grant bundle is content data (`ADMIN_GRANT_AMOUNT`); engine change is one small pure handler, no resolver/loop edit. |
| III. Decimal Everywhere | ✅ | Grant amounts are `Decimal` via `src/lib/decimal.ts`; inventory math stays Decimal. |
| IV. Deterministic Engine | ✅ | `applyAdminGrant` is pure: no RNG, no clock; `nowMs` arrives as a command parameter; identical grants on identical state → identical results (FR-013). |
| V. Save Compatibility | ✅ | No schema change, no migration; grants write only persisted fields; `loadGame` behavior untouched. |
| VI. Incremental Slices | ✅ | US1 (browse catalog) ships without any grant working; US2 per-category; US3 bulk. P1 is a viable MVP. |
| VII. Player-Respecting | ✅ | Confirmation on the bulk action; no dark patterns; local-only, no network. |
| VIII. (retired) | ✅ | Durable decisions recorded in Feature Ledger after implement. |
| IX. Model-Tiered Delegation | ✅ | Implement tasks route to Sonnet tier (clear tasks against this plan); verification chores Haiku; orchestration stays Opus. |
| X. Ponytail Minimalism | ✅ | Ponytail skill active for implementation; ladder applied in research (reuse `adjust` semantics, `craftPickaxe`, quest-book CSS, existing store); `/ponytail-debt` runs after implement. No speculative abstraction (no catalog framework, no generic grant engine). |
| XI. Composable Extraction / No Combat | ✅ | No extraction-resolver change; no combat concepts; grant is a plain state transition, hazards/veins untouched. |
| XII. Frontend-Design Skill Gate | ⏳ | `/frontend-design` MUST run before any UI task starts (panel is a visual change); recorded as a task-gate in tasks.md. |
| XIII. Power Allocated, Not Accumulated | ✅ | No power/era/goal-visibility change; admin section is outside gameplay surfaces (Settings only, FR-012). |

**Gate result**: PASS. No violations; Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/202-admin-cheat-panel/
├── plan.md              # This file
├── research.md          # Phase 0 (R1–R7)
├── data-model.md        # Phase 1 entities
├── quickstart.md        # Phase 1 validation guide
├── contracts/
│   └── admin-grant.md   # Phase 1 interface contracts (C1–C4)
└── tasks.md             # Phase 2 (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── steam.ts                    # + ADMIN_GRANT_AMOUNT constant (C4)
├── engine/
│   ├── model.ts                    # + AdminGrantScope type, adminGrant command variant
│   └── steam.ts                    # + applyAdminGrant pure handler, wired into applySteamCommand
├── state/
│   └── steam-selectors.ts          # + selectAdminCatalog (AdminCatalog/Entry view model)
└── ui/
    ├── components/
    │   └── AdminPanel.tsx          # NEW — quest-book-styled catalog panel (C3)
    └── screens/
        └── SteamMvpScreen.tsx      # Settings popover entry button + panel mount + grant dispatches

tests/
└── unit/steam/
    └── admin-grant.test.ts         # NEW — CI-only unit tests (grant-all, idempotency, proof, legacy)
```

**Structure Decision**: existing four-layer layout (`content/ → engine/ →
state/ → ui/`) — no new directories or layers. One new component file;
everything else extends files the game already owns.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.