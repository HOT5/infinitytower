# Implementation Plan: Mine — Always-Available Dig Stone

**Branch**: `HOT5/145-dig-stone` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Add one always-available, labeled "Dig stone" row to the Mine tab of `SteamMvpScreen` — pure reuse: the already-authored `mine-stone` gather source (tab "Mine", no requirement, +1 stone), the existing `onActionClick` dispatch path, and the existing `renderVeinRow` pattern from the Forest riverbank (141/142). A new `#mine-actions` container above `#mine-controls` renders one `VeinRow` literal (`id: "mine-stone"`, verb "Dig stone") whose press handler mirrors `onRiverbankPress` minus the scene pulse: dispatch → inventory-diff → "Dug 1 stone." in `#feedback`. `VeinField` stays display-only (116 frozen); the Inventory lane's `#gather-mine-stone` row is untouched.

The whole feature is **one source file** (`src/ui/screens/SteamMvpScreen.tsx`, ~35 added lines: one `veinRowIconName` branch, one press handler, one row literal, one JSX container — zero CSS, zero content, zero engine, zero state, zero save changes) plus **one additive test block** in `tests/unit/ui/SteamMvpScreen.test.tsx`. Decision trail in [research.md](./research.md); DOM contract in [contracts/ui-contract.md](./contracts/ui-contract.md).

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (existing stack; no changes).

**Primary Dependencies**: none added. No new art — the existing `stone` PixelIcon mask (`PixelIcon.tsx:23`). No `styles.css` change: the new container inherits the class-based `.action-row` styling (grid, 44px button min-height, responsive rules) exactly as every other action-row container does.

**Storage**: unchanged — steam v22 (`STEAM_SAVE_KEY`) / coal v21 (`SAVE_KEY`); no migration, no schema touch. Stone gained persists through the existing Steam autosave like any gather.

**Testing**: Vitest, **CI-only per owner policy**. One additive `describe` in the existing unit test file (fresh-profile presence/enablement, +1 per press, "Dug 1 stone." announcement, `q-stone` fact at 2/2, scene immutability, Forest/Inventory neighbor invariance). Local gates: typecheck + lint + build only.

**Target Platform**: web, fixed 1280×720 stage with fit-to-window scaling; the row must render without horizontal overflow at 365px and keep a ≥44px touch target (existing `.action-row` responsive CSS covers both).

**Project Type**: single web app, four-layer architecture `content/ → engine/ → state/ → ui/` — this diff lives entirely in `ui/` (row literal + handler) and `tests/`.

**Performance Goals**: none beyond existing — one extra row render per Mine tab render; press cost identical to any gather (one store dispatch).

**Constraints**: zero code comments anywhere (owner rule — supersedes the constitution's `ponytail:` comment convention for this diff); frozen contracts 116/118/136/137/138/140/142/143/144 preserved; verification DOM-only (no screenshots or image reads at any step); `designs/` read-only; npm only; no economy rebalance; no combat words in new strings.

**Scale/Scope**: 1 source file (~35 lines added), 1 test file (~60 lines added), 0 deleted lines. The largest single decision is layout (research D4).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | Plan follows the approved spec (8f63a6e); the two spec-deferred plan decisions (row identity, layout) are recorded in research D3/D4 with rationale. |
| II. Data-Driven Content | ✅ | The gather source is existing declarative content (`steam.ts:119`), reused unedited; the row is a presentation literal like every sibling row (forest/riverbank/smelt) — no content edit, no bespoke engine branch. |
| III. Decimal Everywhere | ✅ | Stone is an existing `Decimal` inventory key; the press handler's diff uses `Decimal.sub`/`gt` on the existing `ZERO` — no native `number` for gameplay values. |
| IV. Deterministic Engine | ✅ | Zero engine diff. `applyGather` is the existing pure path; no RNG, no clock in new code (`onActionClick`'s `Date.now()` is the existing UI-layer dispatch argument, untouched). |
| V. Save Compatibility | ✅ | No schema change (v21/v22), no migration; old saves load unchanged and dig presses stack onto the existing balance (SC-006). |
| VI. Incremental Slices | ✅ | US1+US2 (button + feedback) are a shippable P1; US3 (neighbor/contract invariance) is the verification half — all three testable independently. |
| VII. Player-Respecting | ✅ | The affordance is always visible where the quest says stone is ("in the Mine"); no gating, no dark patterns; honest +1 numbers. |
| VIII. (RETIRED) | ✅ | n/a — knowledge lives in the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Planning done at coordinator tier; the tasks step should route the (small, unambiguous) implementation to Sonnet tier and gate runs to Haiku tier. |
| X. Ponytail | ✅ | Active for implement. Ladder lands at rung 2 — every mechanism (source data, dispatch, row renderer, icon, announcement, CSS) already exists; net-new code is one handler + one literal + one container + one icon branch. No new dependency (rung 4 refused). `/ponytail-debt` runs after implement — it will find zero comments by design: the owner's no-comments rule supersedes the `ponytail:` comment convention for this diff, so there is no deferred-work debt to harvest. |
| XI. Composable Extraction | ✅ | Zero resolver/engine diff; the dig rides the existing Steam gather pipeline; no combat text anywhere in new strings (smoke combat-regex gate stays green). |
| XII. Frontend-Design Gate | ✅ | `/frontend-design` runs as the **first implement task**, before any UI code — structurally (DOM/CSS/state review against the riverbank precedent and the contract in `contracts/ui-contract.md`), never visually (owner removed vision; no screenshots, no image reads at any step). The design reference is the existing 141/142 riverbank rows; the gate confirms the D4 layout decision. |
| XIII. Power Allocation / visible goals | ✅ | Nothing about power allocation or era goals changes; the quest stays visible and this feature makes its copy literally true. No timers, no buried objectives. |

Post-Phase-1 re-check: data-model, contracts, and quickstart introduce no violations — no new dependencies, no state-shape or save changes, no engine/content edits, no combat surface, no CSS churn. **Gate passed.**

## Project Structure

### Documentation (this feature)

```text
specs/145-dig-stone/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output — decisions D1–D5
├── data-model.md        # Phase 1 output — reused data + row literal shapes
├── quickstart.md        # Phase 1 output — validation guide (CI-only tests, DOM-only playtest)
├── contracts/
│   └── ui-contract.md   # Phase 1 output — row/scene DOM contract + frozen-contract checklist
├── checklists/
│   └── requirements.md  # from the specify step (unchanged)
└── tasks.md             # Phase 2 output (/speckit-tasks command — NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
└── ui/
    └── screens/
        └── SteamMvpScreen.tsx   # ONLY source file changed: veinRowIconName +1 branch,
                                 # onMineStonePress handler, mineStoneVeinRows literal,
                                 # #mine-actions container in section#mine

tests/
└── unit/
    └── ui/
        └── SteamMvpScreen.test.tsx   # one additive describe block (research D5)

# Explicitly NOT touched: src/content/, src/engine/, src/state/, src/ui/styles.css,
# src/ui/components/, tests/smoke/, designs/
```

**Structure Decision**: single web app; the change is UI-layer-only per the four-layer flow (`ui/` renders state and dispatches intents — the new row does exactly that through existing seams). No new files in `src/`.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |