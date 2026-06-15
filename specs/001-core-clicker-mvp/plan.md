# Implementation Plan: Core Clicker MVP

**Branch**: `001-core-clicker-mvp` | **Date**: 2026-06-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-core-clicker-mvp/spec.md`

## Summary

Deliver a playable, savable idle-clicker MVP: click to earn **Essence** (P1), buy
data-driven **Tower Floors** for passive income (P2), and unlock **Skills** for permanent
multipliers (P3). Built on a generic, deterministic, `Decimal`-based economy engine with
versioned local saves so later content (upgrades, prestige layers, automation) is additive.
Technical approach validated in [research.md](./research.md).

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)

**Primary Dependencies**: React 18, Vite 5, break_infinity.js (Decimal); dev: Vitest

**Storage**: Browser `localStorage` — single save slot, versioned JSON `SaveEnvelope`

**Testing**: Vitest (unit tests for economy + save migrations; smoke tests for UI)

**Target Platform**: Modern evergreen browsers (desktop + mobile web)

**Project Type**: Single-project web app (frontend only; no backend in MVP)

**Performance Goals**: 60 fps UI; engine tick decoupled from render; load/parse < 100 ms;
number formatting O(1)

**Constraints**: Offline-capable (no network required to play); all gameplay numbers are
`Decimal` (no native `number` in economy); save load never crashes or silently wipes
progress

**Scale/Scope**: MVP content ≈ 3 Floors + 3 Skills; numbers valid to ≥ `1e1000`;
architecture must absorb 100s of content entries and future prestige layers without
core-loop changes

## Constitution Check

*GATE: must pass before Phase 0 research (done) and re-checked after design.*

| # | Principle | How this plan complies |
|---|-----------|------------------------|
| I | Spec-Driven Development | Spec + research approved before this plan; tasks derive from spec stories |
| II | Data-Driven Content | Floors/Skills/curves live in `content/` as typed data; engine is generic — see data-model |
| III | Arbitrary-Precision Numbers | All economy values are `Decimal`; only `src/lib/decimal.ts` imports break_infinity.js; UI formats for display only |
| IV | Deterministic Engine | `tick(state, dt, content)` pure; time is an input; economy in pure functions under `engine/` |
| V | Save Compatibility & Versioning | `SaveEnvelope.version` + `migrate()` pipeline; validate-on-load with graceful fallback |
| VI | Incremental Slices | P1 (click) ships before P2 (floors) before P3 (skills); each independently testable |
| VII | Player-Respecting | Single-player, offline, no accounts/tracking; honest numbers; reset action provided |

**Result**: PASS. No deviations; Complexity Tracking not required.

## Project Structure

### Documentation (this feature)

```text
specs/001-core-clicker-mvp/
├── spec.md              # Feature spec (done)
├── research.md          # Phase 0 research (done)
├── plan.md              # This file
├── data-model.md        # Phase 1: entities + save schema
├── quickstart.md        # Phase 1: run + verify
├── contracts/           # Phase 1: engine API + content + save schemas
│   ├── engine-api.md
│   ├── content-schema.md
│   └── save-schema.md
└── tasks.md             # Phase 2 (/speckit.tasks output)
```

### Source Code (repository root)

```text
src/
├── lib/
│   ├── decimal.ts          # SOLE break_infinity.js wrapper (Constitution III)
│   └── format.ts           # number → display string (scientific/standard)
├── content/
│   ├── generators.ts       # Tower Floor definitions (data)
│   ├── skills.ts           # Skill definitions (data)
│   └── index.ts            # GameContent aggregate
├── engine/
│   ├── state.ts            # GameState type + createInitialState()
│   ├── economy.ts          # cost/production/click/modifier math (pure)
│   ├── tick.ts             # tick(state, dt, content) (pure)
│   ├── actions.ts          # buyFloor/unlockSkill/click intents (pure reducers)
│   └── save/
│       ├── schema.ts       # SaveEnvelope type + (de)serialize Decimals
│       ├── migrate.ts      # version migration pipeline
│       └── storage.ts      # localStorage load/save/autosave (only impure I/O)
├── state/
│   └── store.ts            # store wiring: holds state, runs loop, dispatches actions
├── ui/
│   ├── App.tsx
│   ├── components/
│   │   ├── EssenceCounter.tsx
│   │   ├── ClickTower.tsx
│   │   ├── FloorList.tsx
│   │   └── SkillList.tsx
│   └── styles.css
└── main.tsx

tests/
├── unit/
│   ├── economy.test.ts     # cost curve, production, click value, modifiers
│   ├── tick.test.ts        # deterministic accrual over dt
│   ├── actions.test.ts     # buy/unlock affordability + state changes
│   └── migrate.test.ts     # save round-trip + version migration
└── smoke/
    └── app.test.tsx        # renders; click increments counter

index.html
package.json
tsconfig.json
vite.config.ts
vitest.config.ts
```

**Structure Decision**: Single-project web app. Strict layering enforced by directory
boundaries (`content → engine → state → ui`), dependencies pointing downward only
(Constitution Technical Standards). The engine is pure and framework-free so it is unit-
testable without a DOM and reusable if the UI is ever replaced.

## Phase Breakdown

- **Phase 0 — Research** (done): big-number lib, stack, tick model, formulas, persistence
  — see research.md.
- **Phase 1 — Design** (this PR set): data-model.md, contracts/, quickstart.md. Defines the
  generic content schema, the pure engine API, and the versioned save format.
- **Phase 2 — Tasks** (`/speckit.tasks`): tasks.md grouped by user story (P1→P2→P3).
- **Phase 3 — Implement** (`/speckit.implement`): build the smallest slice (P1) end-to-end,
  then P2, then P3; update the Feature Ledger after each.

## Complexity Tracking

> Not required — Constitution Check passed with no violations.
