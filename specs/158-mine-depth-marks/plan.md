# Implementation Plan: Mine Vein Depth Marks

**Branch**: `HOT5/hotfix-168-depth-marks` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Owner-approved "Depth marks" design (variant 2 of the reference mock) for the Mine-tab
prospected-vein rows: replace the three per-row info lines with (1) a four-mark depth
scale — selected layer, active-layer marker, lock indicator, depleted styling; (2) the
selected layer's contents — ore names + existing ore-atlas sprites + blocks remaining;
(3) a Mine button whose disabled state and note follow the game's real rules
("Requires a level-X pickaxe." / "Finish layer N first." / "Layer depleted.").
Implementation is UI-only plus one small pure engine helper (`layerRequiredLevel`) with a
CI unit test. No save-schema change (the per-row viewed layer is UI-local state that
defaults to the active layer), no mining-behavior change, no content edits — every ore
pool, level, and remainder is derived from existing `veinContent` and live vein state.

## Technical Context

**Language/Version**: TypeScript 5 + React 18, Vite (dev/build), plain CSS (`src/ui/styles.css`)

**Primary Dependencies**: React 18; `break_infinity.js` via `src/lib/decimal.ts` (remainders
displayed via existing `toString`, no new numeric surface); Vitest 2 (CI-only per owner
policy); `web-game-playtest` (Playwright) for scenario verification

**Storage**: N/A — no persisted state touched; the selected-layer preview is component-local
React state, resets to the active layer on reload (FR-011 default)

**Testing**: `tests/unit/vein/engine.test.ts` gains a `layerRequiredLevel` case (runs in CI);
suite is NOT run locally in the worker per owner policy; in-game verification via
`web-game-playtest` at 1116 px and 390 px; quality gates typecheck + lint

**Target Platform**: Desktop browser + narrow mobile widths (Steam screen is a responsive
scroll page inside the fixed-stage app)

**Project Type**: Web game (Vite SPA)

**Performance Goals**: Rows stay pure derivations of existing store state — no new timers,
no extra store subscriptions; the existing measured three-row scroll keeps working on the
taller rows

**Constraints**: No code comments anywhere in the diff (owner rule); all in-game strings
English; existing game style/fonts (Excalifont) and all surrounding Mine UI kept as-is;
only the vein list scrolls, from the fourth vein; tests run in CI only

**Scale/Scope**: 1 new component file, 1 new engine helper + 1 test case, edits to the
Mine-tab row construction in `SteamMvpScreen.tsx`, one CSS block in `styles.css`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven | PASS — spec exists (`specs/158-mine-depth-marks/spec.md`); flow specify → plan → tasks → implement on a fresh branch from `origin/main` |
| II. Data-Driven Content | PASS — ore pools, levels, remainders all come from existing declarative `veinContent`; zero content edits; no resolver/mining-loop edits |
| III. Decimal Everywhere | PASS — blocks-remaining stays `Decimal` (displayed via existing `toString`); no native `number` for any gameplay quantity; pickaxe/material levels are authored integer content fields, not gameplay quantities |
| IV. Deterministic Engine | PASS — `layerRequiredLevel` is pure (content in, number out); no `Math.random`/`Date.now`; no RNG interaction |
| V. Save Compatibility | PASS — no state-shape or save-schema change; viewed layer is UI-local; `loadGame` untouched |
| VI. Independently Shippable | PASS — one self-contained UI slice on one branch |
| VII. Player-Respecting | PASS — every blocked Mine state carries an exact, plain-language note; marks are labelled buttons (FR-015) |
| VIII. (RETIRED) | N/A |
| IX. Model-Tiered Delegation | N/A — single worker step, no delegation |
| X. Ponytail Minimalism | PASS — reuses `layerDrawEntries`, `spriteCell`/`OreSprite`, existing CSS variables and row conventions; adds one engine function, one component, one CSS block; no new dependencies; no `ponytail:` comments needed (owner rule bans code comments anyway) |
| XI. Composable Extraction / No Combat | PASS — extraction resolver untouched; no combat words introduced; smoke combat-regex gate stays green |
| XII. Frontend-Design Gate | PASS — `/frontend-design` invoked and completed BEFORE spec/implementation planning; design pinned to the approved mock variant mapped onto existing game tokens (no new palette, no new typeface) |
| XIII. Power Allocation | N/A — steam/power gameplay untouched |

Post-design re-check (after Phase 1): unchanged — all PASS, no violations.

## Project Structure

### Documentation (this feature)

```text
specs/158-mine-depth-marks/
├── plan.md              # This file
├── research.md          # Phase 0 — decisions R1–R7
├── data-model.md        # Phase 1 — row view-model + state transitions
├── contracts/
│   └── vein-row.md      # Phase 1 — the row's UI interaction contract
├── quickstart.md        # Phase 1 — verification scenarios
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/engine/vein.ts                    # ADD layerRequiredLevel(content, mixId, layerIndex) — pure helper
src/engine/model.ts                   # untouched (VeinCell already carries layerIndex + remainders[4])
src/content/veins.ts                  # untouched (roles/materials already declarative)
tests/unit/vein/engine.test.ts        # ADD one layerRequiredLevel case (CI-only run)
src/ui/components/VeinDepthRow.tsx    # NEW — the depth-marks vein row component
src/ui/screens/SteamMvpScreen.tsx     # EDIT — Mine tab: render VeinDepthRow list; drop the
                                      #   vein-row VeinRow construction (lines ~1065–1098)
src/ui/styles.css                     # ADD — depth scale + row styles (game tokens only)
```

**Structure Decision**: Single web app, existing `components/` pattern — the row is complex
enough (scale + contents + action + local preview state) to deserve its own component file
rather than more inline branches in the 1700-line screen. The screen keeps dispatch,
announce, and discovery-order logic.

## Design decisions carried from research (see research.md)

- R1 per-layer required level = `max(1, min(material levels on the layer))` — locked only
  when the equipped pickaxe can yield no ore at all from that layer; mirrors the engine's
  per-block rule.
- R2 visual language = approved mock "ticks" variant translated onto existing game tokens
  (`--border`, `--tile`, `--muted`, `--warning`, steel gradients); no new colors or fonts.
- R3 preview state lives inside `VeinDepthRow` (per row); auto-follow only when the viewed
  layer was the active one.
- R4 blocked Mine = existing game convention: `aria-disabled` + guarded click that
  announces the note (not native `disabled`), consistent with every other row.
- R5 ore contents derived from existing `layerDrawEntries` (dedup, role order); sprites via
  existing `spriteCell("material", …)` + `OreSprite`.
- R6 note precedence: depleted → pickaxe requirement → sequence, matching the mock.
- R7 measured three-row scroll list keeps working: rows remain direct children of
  `#vein-list`; only markup inside each row changes.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

## Implementation order (for /speckit-tasks)

1. Engine helper `layerRequiredLevel` + CI test case
2. `VeinDepthRow` component (scale, contents, Mine + note, preview state)
3. `SteamMvpScreen` Mine-tab wiring (replace vein-row construction; keep discovery order,
   announce owners, scroll measurement)
4. `styles.css` depth-scale/row block (game tokens; responsive reflow at narrow widths)
5. Quality gates: typecheck + lint (test suite is CI-only per owner policy)
6. `web-game-playtest` verification per `quickstart.md` at 1116 px and 390 px
7. `/ponytail-debt` (expect zero new `ponytail:` comments); Feature Ledger row update;
   commit + push; PR to main (merge is a separate owner decision)