# Implementation Plan: 031 Follow-up — Bars Display Scope + Market Full Width

**Branch**: `031-followup-market-bars` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Two owner-driven follow-ups to feature 031 (HOT-15): (1) delete the passive
Bars section from the Furnace view — bars stay visible only in the Inventory
held-bars strip and the Market Bars selling tab; (2) stretch the Market screen
to the full screen-area width by dropping the deliberate 760px centered column
from PR #42. Technically: delete the Bars JSX + dead `heldRows` computation
from `FurnaceScreen.tsx`, delete the dead `.furn-bars-row*` CSS, remove
`max-width: 760px; margin: 0 auto;` from the three `.mkt-*` width selectors
(CSS-only), and update `tests/unit/ui/FurnaceScreen.test.tsx`, whose two tests
assert the removed passive display. No engine/state/content change, no new
dependencies, no migration, no component edits on the Market side.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (web).

**Primary Dependencies**: none new. The change is JSX deletion + CSS
declarations; `mkt-*` classes and the `--mkt-cols` grid templates are reused as
they exist (ponytail rung 4).

**Storage**: untouched — no save schema change (`state.mine.bars` reads as-is).

**Testing**: Vitest (`tests/unit/ui/FurnaceScreen.test.tsx` updated — two tests
currently assert the passive display). Owner policy: tests run in CI only,
never locally; local gates are `typecheck` + `lint`.

**Target Platform**: desktop browsers; fixed 1280×720 game stage, `.screen-area`
padding `16px 20px 18px` (~1240px content width).

**Project Type**: web game (idle/incremental), layered `content/ → engine/ →
state/ → ui/`; this change touches `ui/` only.

**Performance Goals**: 60 fps UI — irrelevant to deletions; grid stretch is
free.

**Constraints**: no other screen's layout may change (FR-006 — verified: the
three width selectors are Market-only; the shared `mkt-row__sell` class has no
width rules); no market behavior change (FR-005 — CSS-only).

**Scale/Scope**: 2 files edited (`FurnaceScreen.tsx`, `styles.css`), 1 test
file updated, 2 Market components deliberately untouched.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ | Spec approved at `b22dc72`; every change derives from FR-001…FR-007. |
| II. Data-Driven Content | ✅ | No content or engine change; bars rows still iterate `content.bars` where they already live. |
| III. Decimal Everywhere | ✅ | No number handling added; existing `formatInt`/Decimal display code untouched. |
| IV. Deterministic Engine | ✅ | Zero engine changes; the updated UI test stays deterministic (existing fake-timer idioms). |
| V. Save Compatibility | ✅ | No schema change, no migration (see `data-model.md`). |
| VI. Incremental Slices | ✅ | US1 (Furnace removal) and US2 (Market width) are independent P1 slices; each ships alone. |
| VII. Player-Respecting | ✅ | Selling stays reachable in the same place; no dark patterns; the change follows owner feedback. |
| VIII. Knowledge Capture | ✅ (RETIRED) | claude-mem retired (constitution v3.0.0); knowledge lives in spec/plan/tasks + Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan at Opus tier (this chat); implementation routed to the Sonnet-tier implement worker per the routing matrix. |
| X. Ponytail | ✅ | Ponytail skill **active for every implementation task** (full intensity). This plan is deletion-dominant: JSX removal, dead-local removal, dead CSS removal, three declarations dropped — no new code at all. `/ponytail-debt` must run post-implementation (trivially: no `ponytail:` comments are introduced). |
| XI. Composable Extraction | ✅ | No mining/resolver change. |
| XII. Frontend-Design Gate | ✅ | UI surface changes (section removal, width policy) → `/frontend-design` **MUST be invoked before any implementation task**; its output is the binding design decision. Recorded as the first task gate. |

**Gate result: PASS** — no violations, no Complexity Tracking entries needed.

Post-Phase-1 re-check: design adds no state, no dependency, no engine change;
the CSS-only width policy keeps FR-005/FR-006 structurally true (see
`contracts/ui-contract.md`). Gates still pass.

## Project Structure

### Documentation (this feature)

```text
specs/031-followup-market-bars/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (no data changes)
├── quickstart.md        # Phase 1 output (owner visual validation)
├── contracts/
│   └── ui-contract.md   # Phase 1 output (expected DOM/CSS shape)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   └── FurnaceScreen.tsx   # MODIFY: delete Bars panel JSX (204-219),
│   │                           #   heldRows (52-56), bars local (46);
│   │                           #   update FR-008 comment (52-53)
│   │   └── MarketScreen.tsx    # NOT touched (CSS-only width fix)
│   ├── components/
│   │   └── MarketPanel.tsx     # NOT touched (CSS-only width fix)
│   └── styles.css              # MODIFY: drop max-width/margin auto from
│                               #   .mkt-head/.mkt-row/.mkt-tabs; DELETE dead
│                               #   .furn-bars-row* rules (~2699-2731); update
│                               #   stale 760px-rationale comments
tests/
└── unit/
    └── ui/
        └── FurnaceScreen.test.tsx # MODIFY: flip the two passive-display
                                #   assertions (lines 61-67, 108-121) + header
                                #   comment; CI-only runs
```

**Structure Decision**: single web project, existing layers; everything stays
inside the files that already own the affected surfaces. Deletion-dominant:
the shortest end state is less code than before.

## Key implementation decisions (binding for tasks)

1. **Furnace removal** — delete JSX lines 204–219 (Bars panel), `heldRows`
   (52–56) and `bars` (46); keep `ZERO` import (used at 162) and `content.bars`
   (103, 161); update the comment at 52–53. Keep `.furn-empty`,
   `.furn-section__head/__eyebrow` CSS (still used by Queue/Recipes and
   ResearchScreen); delete only `.furn-bars-row*` (verified single-consumer).
2. **Market width** — drop `max-width: 760px;` and `margin: 0 auto;` from
   `.mkt-head` (~2290), `.mkt-row` (~2321), `.mkt-tabs` (~2466); each keeps
   `width: 100%`. Do NOT widen the cap (leaves bands; SC-002 wants standard
   padding at the edges) and do NOT touch `--mkt-cols` (`fr` weights stretch;
   fixed 152px sell column keeps payout text stable). Update the stale
   760px-rationale comments in `.mkt-rows`/`.mkt-head`/`.mkt-row`.
3. **Test update** — `FurnaceScreen.test.tsx`: fresh-save test drops the
   "No bars held" expectation; the FR-008 test becomes "no sell controls AND
   no passive display even when bars are held" (keep the sell-all-footer
   assertion); header comment updated. CI-only.
4. **Stacking** — base `1abb899` while PR #43 is OPEN (verified at plan time);
   freshness rule `git fetch --all --prune` before git work; rebase onto main
   at implement time if #43 has merged.
5. **Gates** — `/frontend-design` before any implementation task (Principle
   XII); ponytail active for every code task (Principle X); `npm run
   typecheck` + `npm run lint` green; never run tests locally.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |