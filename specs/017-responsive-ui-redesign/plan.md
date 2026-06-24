# Implementation Plan: Responsive UI Redesign

**Branch**: `017-responsive-ui-redesign` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/017-responsive-ui-redesign/spec.md`

## Summary

Add a player-chosen **UI size** (Small 960×540 / Default 1280×720 / Large 1600×900) and a usability/icon refresh, **without** touching gameplay, the engine, or the save schema.

The key technical insight is that the three sizes are all 16:9 and are uniform scales of one another — **0.75× / 1.0× / 1.25×** of today's surface. The app already renders inside a single internally-fixed **1280×720 stage** whose every element is sized in `rem`/relative units and scaled as one unit by `transform: scale(var(--stage-scale))` (feature 008). So the entire feature's sizing requirement is met by **raising the scale ceiling**: generalize the pure `fitScale(w, h) = min(1, w/1280, h/720)` to `min(presetFactor, w/1280, h/720)`. The internal stage stays 1280×720; **no per-element layout work, no `rem`/`px` edits** are needed for proportional scaling — the existing transform already scales everything by one factor, satisfying FR-003/FR-004 by construction.

Two consequences shape the plan:

1. Because every preset is the *same* design surface scaled, **"fits at every size" reduces to "fits at the 1280×720 surface."** The presets introduce **zero new overflow risk**; US2 is a one-time overflow audit + fixes on the existing four screens and the Settings overlay, and it then holds for all three sizes automatically.
2. The selected size is a **local display preference** (separate `localStorage` key, mirroring the existing `infinity-tower/save` namespace), stored **outside** the gameplay save — so **no save migration** (Constitution V is N/A) and no `state/`/`engine/` change.

The UX refresh (US3, P2) adds inline-SVG icons (consistent with the existing inline gear icon — no new deps, no icon font, no raster assets) to the four sidebar entries and each screen's primary action, with accessible names on icon-only controls. This explicitly revisits feature 014's "text-only labels" decision.

**Principle XII gate**: this is a UI redesign end-to-end. The `/frontend-design` (impeccable) skill **MUST** be invoked and its output treated as binding **before any component/CSS implementation begins** (FR-021). This plan fixes only the *technical architecture* (scaling mechanism, persistence, control placement, accessibility contract) and **defers all binding visual decisions** (exact icon glyphs, spacing scale, primary-action emphasis, hierarchy) to that gated skill run.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict mode)

**Primary Dependencies**: React 18.3, Vite 5.4, break_infinity.js 2.0 — **no new dependencies** (ponytail rung 4). Icons are inline SVG; no icon-font/sprite/raster assets.

**Storage**: `localStorage`. New: one display-preference key `infinity-tower/ui-size` holding a preset id (`"small" | "default" | "large"`). The versioned gameplay save (`infinity-tower/save`) is **untouched** — no new fields, no version bump, no migration.

**Testing**: Vitest 2.0 + @testing-library/react 16.0 (jsdom). Unit-test the parameterized `fitScale` and the preference parse/validate/fallback; the existing `tests/smoke/app.test.tsx` (asserts the `.stage` wrapper) stays green. jsdom has no layout engine, so *visual* overflow/fit is validated manually per `quickstart.md`, not in jsdom.

**Target Platform**: Web — single fixed 16:9 stage (feature 008), landscape-only with the portrait rotate hint preserved at every size (FR-020).

**Project Type**: Single web application (existing 4-layer `content → engine → state → ui`); idle/incremental, single-player, offline-capable.

**Performance Goals**: 60 fps. A size change sets one CSS variable (and updates one React state value for the control's active indicator); no per-frame work, no layout thrash inside the scaled stage. Change is immediate, no reload (FR-005).

**Constraints**: Presentation-only — MUST NOT alter/reset/interrupt gameplay state (FR-006). Preserve 16:9, never stretch (FR-004). Internal stage stays 1280×720 (no internal reflow on size change). Accessibility is non-negotiable (Principle X): icon-only controls expose accessible names (FR-016); legible contrast at every size (FR-018). All changes confined to `src/ui/` + `src/lib/viewport.ts`.

**Scale/Scope**: Pure UI/UX feature. ~5 touched files: `src/lib/viewport.ts` (generalize `fitScale` + presets + preference helpers), `src/ui/App.tsx` (preset state from `localStorage`, Settings control, icons), `src/ui/components/Sidebar.tsx` (nav icons), screens/panels (primary-action icons + any overflow fix), `src/ui/styles.css` (control + icon styling + overflow fixes). Zero `engine/`/`content/`/`state/`/save changes. No `NEEDS CLARIFICATION` remain.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development | ✅ PASS | Approved spec at `specs/017-responsive-ui-redesign/spec.md` drives this plan. |
| II. Data-Driven Content | ✅ PASS | The three presets are a tiny declarative table (id → factor + design dims); no per-size bespoke code. No game-content data added. |
| III. Decimal Everywhere | ✅ PASS | No gameplay numbers touched. Scale factors and px dims are UI-layout math (plain `number`), explicitly outside the Decimal mandate — same basis as the existing `fitScale`. |
| IV. Determinism / Seeded RNG | ✅ PASS | No `engine/` change. `fitScale` stays pure; `window.innerWidth/Height` and `localStorage` reads happen only in the `ui/` layer. No RNG, no clock in the engine. |
| V. Save Compatibility | ✅ PASS | UI size is a **separate local display preference** (`infinity-tower/ui-size`), not part of the gameplay save → **no schema change, no migration** (spec §Assumptions). |
| VI. Incremental Slices | ✅ PASS | US1 (size switch + persistence) is an independently shippable MVP; US2 (fit audit) is co-critical P1; US3 (icons/UX) is independent P2 polish. |
| VII. Player-Respecting | ✅ PASS | Players size the game to their display; default unchanged for existing players (FR-009); no dark patterns; honest, reversible preference. |
| VIII. Obsidian Vault | ⏳ DEFERRED | Vault capture runs post-plan via the `after_plan` `obsidian-mind.log-plan` hook and post-implementation via `log-implement` (Principle VIII). |
| IX. Model-Tiered Agents | ✅ PASS | Plan/investigation at Opus tier; implementation → Sonnet; typecheck/lint/test → Haiku. |
| X. Ponytail Minimalism | ⚠️ GATE | Skill **MUST be active** for all implementation. Laziest path: generalize one pure function (one-line change), reuse the existing `--stage-scale` transform and inline-SVG icon pattern, store one `localStorage` key, **add no dependency**. Mark shortcuts with `ponytail:`; run `/ponytail-debt` after. |
| XI. Composable Mining | ✅ PASS | No `engine/`, `content/`, or resolver change whatsoever — extraction pipeline untouched. |
| XII. Frontend-Design Gate | ❌ **MANDATORY GATE — NOT YET CLEARED** | This feature changes layout density, sidebar/primary-action interaction, iconography, and visual hierarchy. `/frontend-design` (impeccable) **MUST** be invoked and its output is binding **before any React/CSS code is written** (FR-021). Implementation MUST NOT start until the gate runs. The binding icon set, spacing scale, and emphasis treatment come from that run — this plan deliberately does not pre-decide them. |

**Post-Phase-1 re-check**: design (Phase 1 artifacts below) introduces no new dependency, no engine/state/save coupling, and no constitutional violation. Constitution Check **passes for planning**. The only open gate is **XII**, which must be cleared at the *start of implementation* (before any component/CSS work). Complexity Tracking is therefore empty.

## Project Structure

### Documentation (this feature)

```text
specs/017-responsive-ui-redesign/
├── plan.md              # This file (/speckit.plan output)
├── research.md          # Phase 0 — codebase analysis + decisions (all unknowns resolved)
├── data-model.md        # Phase 1 — UI Size Preset, Display Preference, Stage
├── quickstart.md        # Phase 1 — end-to-end manual + automated validation guide
├── contracts/           # Phase 1 — interface contracts
│   ├── viewport-scaling.md   # pure fitScale(preset) + preference persistence API
│   └── ui-controls.md        # Settings size control + sidebar/primary-action icons + a11y
└── tasks.md             # Phase 2 output (/speckit.tasks — NOT created here)
```

### Source Code (affected paths)

```text
src/
├── lib/
│   └── viewport.ts                # MODIFY — generalize fitScale to take a preset factor;
│                                  #   add UI_SIZE_PRESETS table + load/validate/save preference helpers
└── ui/
    ├── App.tsx                    # MODIFY — uiSize useState (init from localStorage);
    │                              #   add preset dep to the --stage-scale effect; add UI-size
    │                              #   control to the Settings overlay; persist on change;
    │                              #   add primary-action icon to the gear/settings affordance
    ├── styles.css                 # MODIFY — UI-size control styling, icon sizing, any overflow fix;
    │                              #   .stage STAYS 1280×720 (no dimension change)
    ├── components/
    │   ├── Sidebar.tsx            # MODIFY — add inline-SVG icon per nav entry (revisits 014 text-only)
    │   ├── SwingButton.tsx        # MODIFY — primary-action icon + emphasis (US3)
    │   ├── ToolPanel.tsx          # MODIFY — Buy primary-action icon; verify list fits (US2/US3)
    │   ├── MarketPanel.tsx        # MODIFY — Sell All primary-action icon (US3)
    │   └── VeinPanel.tsx          # AUDIT  — Depleted indicator fit (US2)
    └── screens/                   # AUDIT  — Mine/Inventory/Equipment/Market overflow at the surface (US2)

tests/
└── unit/
    └── viewport.test.ts           # MODIFY — parameterized fitScale (preset factors, fit-to-window,
                                   #   default fallback) + preference parse/validate/fallback cases
```

**Structure Decision**: Single web application. All work stays in the `ui/` layer plus the existing pure `lib/viewport.ts` helper. No new package, no backend, no build/config change, no `engine/`/`content/`/`state/`/save change. `fitScale` has exactly one caller (`App.tsx`) and is exercised by one unit test, so generalizing its signature is fully contained (the preset param defaults to the Default factor, keeping the existing call and test valid).

## Complexity Tracking

> No constitutional violations require justification. The feature is additive UI: one pure-function generalization, one `localStorage` key, inline-SVG icons, and an overflow audit — all within `ui/` + `lib/`. The engine, state store, content, and save schema are untouched. Section intentionally empty.
