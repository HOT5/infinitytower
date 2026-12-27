# Implementation Plan: Quest Book

**Branch**: `HOT5/144-quest-book` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Remove the old quest display (`questPanel` + `goalsPanel` + pin state) from `SteamMvpScreen`'s side column, replace the top-bar wallet's four resource tokens with a single "Open quest book" button, and implement the designer's GTNH-style quest book as a DOM overlay: three chapters (Handwork / Metallurgy / Steam Power) carrying all 12 Steam Age quests, quest rows with status stamps, and a detail page with live progress. Display-only feature: zero engine, resolver, save-schema, or economy changes.

Art and copy come from the read-only designer sources: the runtime art (glyph masks, status stamps, palette, panel CSS) is transcribed from `designs/quest-book.html` — the designer's own runtime source — as declarative data; the quest copy (descriptions, objective labels, rewards, chapter names) is transcribed 1:1 into a new content module. Live status/progress come from a new pure selector reusing the existing goal-progress helpers. Full decision trail in [research.md](./research.md); DOM contract in [contracts/ui-contract.md](./contracts/ui-contract.md).

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (existing stack; no changes).

**Primary Dependencies**: none added. Canvas 2D for glyph painting (existing `PixelIcon`/`OreSprite` pattern); CSS for the book surface (the mock's own approach). No image assets, no extraction script, no new libraries.

**Storage**: localStorage saves unchanged — steam v22 (`STEAM_SAVE_KEY`) / coal v21 (`SAVE_KEY`); no migration, no schema touch. Book state (open/closed, selected chapter/quest) is session-only `useState`, like the old pin.

**Testing**: Vitest, CI-only per owner policy. New unit tests for the selector + content-copy coverage; smoke/DOM coverage for open/close/focus and status rendering. Local gates: typecheck + lint + build only.

**Target Platform**: web, fixed 1280×720 stage with fit-to-window scaling (`src/lib/viewport.ts`); book must stack without overflow down to narrow windows (spec: 320px), matching the mock's verified 320–1200px behavior.

**Project Type**: single web app (Vite + React), four-layer architecture `content/ → engine/ → state/ → ui/`.

**Performance Goals**: overlay mounts only when open (zero DOM cost when closed); glyph canvases are tiny (16×12 / 9×9 masks), painted once per mount.

**Constraints**: no gameplay/economy changes (FR-010); frozen contracts 116/118/136/137/138/140 preserved (FR-011); verification DOM-only — no screenshots or image reads anywhere (FR-013); `designs/` read-only; zero code comments; npm only.

**Scale/Scope**: 12 quests, 3 chapters, ~15 glyph masks, 1 new content module + 1 new component + 1 new selector + CSS churn in `styles.css`; diff confined to `src/ui/`, `src/content/`, `src/state/steam-selectors.ts`, `tests/`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | Plan follows the approved spec (3be07a2); no behavior beyond spec. |
| II. Data-Driven Content | ✅ | Quest copy/chapters/glyphs are declarative data in `src/content/quest-book.ts` (FR-008); no ad-hoc strings in components; no bespoke per-quest code — one generic renderer over data. |
| III. Decimal Everywhere | ✅ | No new gameplay quantities. Proof output display converts `Decimal.toNumber()` for UI-only formatting (allowed by III); all progress counters are integers already stored as numbers. |
| IV. Deterministic Engine | ✅ | No engine change. The new `selectQuestBook` is a pure function of `(state, content)`; no RNG, no clock, no DOM. |
| V. Save Compatibility | ✅ | No save schema change (v21/v22), no migration. Book state is session-only; old saves load unchanged (SC-007). |
| VI. Incremental Slices | ✅ | US1+US2 (button + book) are a shippable P1; US3 (removal) and US4 (parity polish) ride independently. |
| VII. Player-Respecting | ✅ | Goals remain fully visible (all 12 including Locked, per XIII); no hidden state; progress is honest live counters. |
| VIII. (RETIRED) | ✅ | n/a — knowledge lives in the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Planning done by the coordinator-tier session; implement-step tasks route implementation to Sonnet-tier per the matrix. |
| X. Ponytail | ✅ | Active for implement. Ladder applied at plan level: research D1 refuses the atlas pipeline (rung 2 — the codebase's canvas-mask pattern + the mock's own data cover it); no new dependency (rung 4 refused); deletion-first (old panels/CSS/pin plumbing removed, not superseded). `/ponytail-debt` runs after implement. |
| XI. Composable Extraction | ✅ | Zero resolver/engine diff; no combat text added (smoke combat-regex gate stays green — quest copy contains none of the banned words). |
| XII. Frontend-Design Gate | ✅ | `/frontend-design` runs as the first implement task, before any UI code (research D8). Design reference is the designer mock (binding); gate work is structural (DOM/CSS/state), no screenshots or image reads (owner removed vision). |
| XIII. Power Allocation / visible goals | ✅ | Quest book makes goals MORE visible (all 12 + Locked states); no countdowns, timers, or buried objectives. No power/economy semantics touched. |

Post-Phase-1 re-check: design artifacts (data-model, contracts, quickstart) introduce no violations — no new dependencies, no engine/state-shape changes, no save migration, no combat surface. **Gate passed.**

## Project Structure

### Documentation (this feature)

```text
specs/144-quest-book/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output — decisions D1–D9
├── data-model.md        # Phase 1 output — content/view entities
├── quickstart.md        # Phase 1 output — DOM-only validation guide
├── contracts/
│   └── ui-contract.md   # Phase 1 output — DOM + seam contracts, frozen contracts
├── spec.md              # (specify step, commit 3be07a2)
└── checklists/requirements.md
```

### Source Code (repository root)

```text
src/content/
└── quest-book.ts            # NEW — chapters, per-goal copy, glyph masks, status stamps, palette
                             # (transcribed 1:1 from designs/quest-book.html; read-only source)

src/state/
└── steam-selectors.ts       # CHANGED — new pure selectQuestBook(state, content);
                             # selectSteamView loses pinnedGoalId param + pinnedGoal/
                             # pinnedHelpBlocker outputs (dead after UI removal)

src/ui/components/
└── QuestBook.tsx            # NEW — overlay component (chapters nav, quest ledger,
                             # detail page, glyph canvases, focus/Escape handling)

src/ui/screens/
└── SteamMvpScreen.tsx       # CHANGED — wallet → #open-quest-book button; questPanel/
                             # goalsPanel/pin state/effects removed; QuestBook mounted
                             # conditionally; jumpTo and all other panels untouched

src/ui/
└── styles.css               # CHANGED — remove old quest/pin/wallet rules (+ responsive
                             # variants); add quest-book overlay rules transcribed from
                             # the mock's CSS (surface, selection, stamps, stacking)

tests/unit/steam/quest-book.test.ts   # NEW — selector statuses/progress + content-copy
                                      # coverage (12 ids, objective-label counts)
tests/unit/ui/SteamMvpScreen.test.tsx # CHANGED — line 175 drops the 4th selectSteamView arg
tests/smoke/steam-mvp.test.tsx        # CHANGED — line 106 .quest count re-based (book closed
                                      # by default → 0); new open/close/focus coverage

# UNTOUCHED (scope guards):
#   designs/**            (read-only reference)
#   src/engine/**         (no resolver/save/tick change; v21/v22 intact)
#   src/content/steam.ts  (GoalDef data frozen; book reads it, never edits it)
#   src/ui/components/PixelIcon.tsx, veinAtlas.ts, OreSprite.tsx  (feature 143 seams)
#   MineScreen subtree    (unmounted dead code — do not touch)
```

**Structure Decision**: single web app, existing four-layer layout. New content module under `content/` (FR-008 declarative copy), new selector beside the existing steam selectors (reuses their private helpers), new component under `components/` beside `PixelIcon`/`OreSprite`, all styling in the single `styles.css` (the smoke tests read steam rules from it). No new directories, no new dependencies, no assets pipeline.

## Key decisions (summary — full trail in research.md)

1. **Art integration (D1)**: canvas-painted glyph masks + CSS surfaces transcribed from the designer's runtime source — NOT the feature-143 atlas pipeline. `quest-book.pxo` is a static composed composition with rasterized lettering layers (probe-verified), not a sprite sheet; the book is live UI (statuses/progress/selection change at runtime), so extracted rasters cannot represent it. The mock already ships the runtime art as data (16×12 glyph masks, 9×9 stamp patterns, 4-color palette, full panel CSS); the repo already has the canvas-mask pattern (`PixelIcon`). Zero invented art (FR-009), zero extraction code (ponytail rung 2).
2. **Quest copy (D2)**: new `src/content/quest-book.ts` — chapters, descriptions, objective labels, rewards transcribed verbatim from the mock; goal ids/titles reused from `steam.ts`/`GOAL_TITLES`.
3. **Live data (D3)**: new pure `selectQuestBook(state, content)` returns all 12 quests with status (fact → Completed, prerequisite unmet → Locked via existing `requirementMet`, else Available) and per-objective `{current, target, met}` reusing `eventProgress`/`eventTarget`; proof event expands to its batches/ticks/output triple from `state.proof` (D4).
4. **Removal (D5)**: `questPanel` + `goalsPanel` + pin state/effects/handlers + their CSS out of `SteamMvpScreen`; `selectSteamView` pin param and pinned outputs removed (dead code); `MineScreen` untouched.
5. **Top bar (D6)**: `.wallet` div → single `#open-quest-book` button in the same bar slot; brand/era/Settings chip/rail untouched; Inventory ledger counts stay.
6. **Test sweep (D7)**: `tests/smoke/steam-mvp.test.tsx:106` (`.quest` → 0 while closed; add open/close coverage) + `tests/unit/ui/SteamMvpScreen.test.tsx:175` (4th arg). Tasks step re-verifies the full grep sweep.
7. **frontend-design gate (D8)**: runs before any implement-step code; structural review against the mock (DOM/CSS/state only — no screenshots, no image reads).

## Complexity Tracking

None — Constitution Check passed with no violations; no exceptions to justify.