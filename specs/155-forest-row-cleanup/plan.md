# Implementation Plan: Forest Resource Row Cleanup

**Branch**: `155-forest-row-cleanup` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Remove the green "Ready" status line and the "By hand"/"by hand" yield prefix from every resource/gathering row (all occurrences live in one file, `src/ui/screens/SteamMvpScreen.tsx`), and fix Water gathering at the Riverbank: locked hint becomes "Requires a bucket." and the gather yield drops from 5 to 1 Water (`src/content/steam.ts:163`). Downstream text (feedback message, compact-row measure) derives from the content value and self-updates. The stale-test sweep is water-only: no test encodes "Ready" or "By hand"; the water-yield ripple touches the steam test fixtures and production math, handled by raising the walkthrough's gather count to preserve boiler economics.

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite — as configured in `package.json`/`tsconfig.json`.

**Primary Dependencies**: None added. React, break_infinity.js via `src/lib/decimal.ts`, Vitest — all already present.

**Storage**: N/A — no save-schema change. Stored water amounts persist untouched; only the per-gather gain changes (no migration, Principle V).

**Testing**: Vitest. Tests run in CI only (owner rule 4); local gates are `typecheck` + `lint`.

**Target Platform**: Web (fixed 1280×720 pixel-art UI).

**Project Type**: Single web app (`src/content` → `src/engine` → `src/state` → `src/ui`).

**Performance Goals**: None affected — text/label edits.

**Constraints**: Smallest safe diff; no new dependencies; no code comments (owner rule); pixel-art style preserved (FR-007).

**Scale/Scope**: 2 source files (`SteamMvpScreen.tsx`, `content/steam.ts`) + 4 test files; ~25 edited lines total.

## Constitution Check

*Gates evaluated against Constitution v3.1.1, Principles I–XIII.*

| Principle | Status |
|---|---|
| I. Spec-Driven | ✅ Spec committed at `specs/155-forest-row-cleanup/spec.md` (e640ab9). |
| II. Data-Driven Content | ✅ Yield change is one declarative content edit (`steam.ts` source `gain`); UI strings are presentation text, not content logic. No engine/resolver edits. |
| III. Decimal Everywhere | ✅ Gain stays `Decimal` (`d(5)` → `d(1)`); no native numbers for gameplay values. |
| IV. Deterministic Engine | ✅ Engine untouched; gather remains pure and seeded-RNG-free. |
| V. Save Compatibility | ✅ No schema change, no migration; existing saves load unchanged (spec edge case). |
| VI. Incremental Slices | ✅ Both stories P1; one shippable diff. |
| VII. Player-Respecting | ✅ Clearer hints and honest yields ("1 Water", "Requires a bucket."). |
| VIII. (Retired) | ✅ N/A. |
| IX. Model Tiering | ✅ Implementation is mechanical edit+sweep work → Sonnet-tier worker; gates via Haiku-tier runs. |
| X. Ponytail | ✅ Deletion over addition (fields removed, not blanked); no new helpers/deps; `/ponytail-debt` runs post-implement. No `ponytail:` comments will be introduced (no shortcuts taken; owner rule bans comments anyway). |
| XI. Composable Extraction | ✅ No combat, no resolver change; the yield is data read by the existing generic gather path. |
| XII. Frontend-Design Gate | ✅ **Required before implementation** — visible text/layout change. Implement step invokes `/frontend-design` first; binding decision: keep every pixel-art style, icon, layout, and interaction byte-identical; only the specified strings and one yield value change. |
| XIII. Power Allocation | ✅ No power/era/goal changes. |

**Ponytail skill**: active (session hook, level full). **`/ponytail-debt`**: scheduled post-implement. **`/frontend-design`**: scheduled pre-implement (UI surface).

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/155-forest-row-cleanup/
├── plan.md              # This file
├── research.md          # Phase 0 — all clarifications resolved by code inspection
├── data-model.md        # Phase 1 — VeinRow shape + water source
├── quickstart.md        # Phase 1 — validation guide
├── contracts/
│   └── ui-row-strings.md  # Phase 1 — rendered row-string contract
├── checklists/requirements.md
└── tasks.md             # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/steam.ts                 # water source gain d(5) → d(1)  (line 163)
└── ui/screens/SteamMvpScreen.tsx    # Ready ×2, By-hand ×7, stone label, water hint+label

tests/unit/
├── content/steam-content.test.ts    # gain assertion d(5) → d(1)  (line 185)
├── ui/SteamMvpScreen.test.tsx       # water hint + five-water test  (lines 300, 306–315)
├── steam/fixtures.ts                # walkthrough gather count/spacing  (line 43)
└── steam/production.test.ts         # water-stock/batch assertions swept to match fixture
```

**Structure Decision**: Single web app, unchanged layout. Two source files, four test files; no new modules, no engine/state edits (the selectors derive all affected text from content).

## Key Plan Decisions

1. **Single-file UI sweep** — grep proves "Ready" and "By hand"/"by hand" render nowhere outside `SteamMvpScreen.tsx`; FR-001/FR-003 "UI-wide" is satisfied there. No CSS change: `styles.css:1509` already hides empty reason paragraphs.
2. **`inputsText` becomes optional on `VeinRow`** and is deleted from the 7 hand-gathering rows; `renderVeinRow`'s measure switches to the filtered join already used at line 747. Smelting rows keep their real input→output form (FR-004). Stone `"+1 Stone"` → `"1 Stone"`.
3. **Water hint hard-coded on the row** (`"Requires a bucket."`) instead of editing `LOCKED_TEXT` — that map is shared with the alloy-bronze recipe row and the compact Power-tab row. Blocked-click announcement text stays (spec scopes the row hint only).
4. **Yield change is content-only**; feedback ("Collected 1 water.") and compact measure derive from `gain` with no extra code.
5. **Fixture strategy**: walkthrough gathers spring-water 35 times (35 × 1 = same 35-water supply the boiler math was tuned against), spaced 100 ms (gather is cooldown-free in `engine/steam.ts`) so all steps stay before the 82 000 ms machine steps; single-gather assertions (5 → 1) updated to keep scenario intent. Never weaken an assertion to pass.
6. **Test sweep is an explicit task-level concern** (FR-008): the four test files above, verified by a final repo-wide grep for `Ready`, `By hand`, `by hand`, `5 Water`, `Collected 5`, `"Alloy bronze to unlock the bucket."` in `tests/` (expect zero rendered-string hits; seeded-inventory `water: d(5)` setups are not yields and stay).
7. **Gates**: local `typecheck` + `lint` only; unit tests run in CI (owner rule). `/frontend-design` before implement, `/ponytail-debt` after.

## Complexity Tracking

No Constitution violations to justify.