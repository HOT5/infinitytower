# Implementation Plan: 035 — Market BARS Tab: Bar Icons

**Branch**: `035-market-bars-icons` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

## Summary

Show each bar's 3D ingot icon on every row of the Market → BARS tab, in the
same `mkt-row__who` slot, at the same size (40px) and with the same shadow
treatment as the Ores-tab ore icons and the Furnace ingot icons. Technically:
the Bars rows in `MarketScreen.tsx` (~84–89) already reuse the exact
`mkt-row__who` flex idiom of the Ores rows but omit the icon child; the fix
is **one import + one JSX line** — `<IngotIcon barId={bar.id} size={40} />`
before the name/held text block, mirroring `MarketPanel.tsx:104-109`.
`IngotIcon` (033) already: strips the `-bars` suffix, tints from the 027
palette, renders `null` for unknown ids (FR-003 fallback, zero new code), and
is `aria-hidden` (FR-006). CSS is untouched — `.mkt-row__who` (flex, gap
11px) and `.ingot-icon` (drop-shadow, flex-shrink 0, styles.css:2322/2762)
already give the identical treatment. Plus one small test (the BARS tab has
no test coverage today). No engine, content, state, save-schema, or CSS
change; no new dependencies.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (web).

**Primary Dependencies**: none new. Reuses the existing `IngotIcon`
component (ponytail rung 4 — already-installed/in-repo solution).

**Storage**: untouched — no save schema change, no migration. The rows read
`state.mine.bars` (Decimal holdings) as before; nothing is written.

**Testing**: Vitest, **CI-only per owner policy** (GitHub Actions runs
`npm run test`; never run locally). Local gates at implement:
`npm run typecheck` + `npm run lint`. Test surface:
- NEW `tests/unit/ui/MarketScreen.test.tsx` — the one runnable check:
  navigate App → Market → Bars tab, assert one `.ingot-icon` per
  `.mkt-screen--bars .mkt-row` (count === `content.bars.length`, currently
  9), Sell buttons disabled at zero held (SC-001/SC-003 mechanical floor).
  Idiom precedent: `tests/smoke/app.test.tsx` (singleton store +
  `fireEvent` navigation).
- UNCHANGED and load-bearing for SC-003/SC-004: `tests/smoke/app.test.tsx`
  (combat-regex gate — the icon adds no text; Market screen assertions stay
  green), `tests/unit/ui/MarketPanel.test.tsx` (Ores tab untouched).

**Target Platform**: desktop browsers; fixed 1280×720 game stage.

**Project Type**: web game (idle/incremental), layered `content/ → engine/ →
state/ → ui/`; this change touches `ui/` only (one screen component + tests).

**Performance Goals**: 60 fps UI — adds 9 small static SVGs to a tab that is
rendered on demand; no runtime cost added.

**Constraints**: display-only (FR-004): selling behavior, flat prices, held
amounts, values, the 4-column bars grid, tab state and the save schema are
unchanged. The row set stays content-driven (FR-005) — no hardcoded rows.
Branch stands on latest `main` (verified 2026-12-19: `origin/main` at
`6e9b0bd`, branch base `db6d5ab` on top of it, 0 behind).

**Scale/Scope**: 1 source file modified (`MarketScreen.tsx`: 1 import + 1
JSX line), 1 test file added (~30 lines). Zero CSS change.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ | Spec at `db6d5ab` (`specs/035-market-bars-icons/spec.md`); every change derives from FR-001…FR-006. |
| II. Data-Driven Content | ✅ | No content change; rows stay derived from `content.bars` — a future bar gets its icon (or graceful fallback) with zero Market UI edit (FR-005). |
| III. Decimal Everywhere | ✅ | No new number handling; held/price/value display paths untouched. |
| IV. Deterministic Engine | ✅ | Zero engine changes. The new test uses the singleton store idiom; no `Math.random()` introduced. |
| V. Save Compatibility | ✅ | No schema change, no migration — pure presentation addition (FR-004). |
| VI. Incremental Slices | ✅ | US1 (P1) is the whole feature; it ships and verifies on its own. |
| VII. Player-Respecting | ✅ | Icons are decorative (`aria-hidden`); accessible names unchanged (FR-006); no dark patterns. |
| VIII. Knowledge Capture | ✅ (RETIRED) | Durable knowledge lives in spec/plan/tasks + Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan at Opus tier (this worker); implementation routes to a Sonnet-tier implement worker — a clear, bounded one-line addition against an approved spec. |
| X. Ponytail | ✅ | Ponytail skill **active for every implementation task**. The ladder stops at rung 4: `IngotIcon` already exists, already has the fallback seam and the shadow treatment — the diff is one import + one JSX line, zero CSS. The only addition beyond that is one small test (the spec's SC-001/SC-003 need a runnable check; the BARS tab has none today). `/ponytail-debt` runs post-implementation. |
| XI. Composable Extraction | ✅ | No mining/resolver/content change. No combat code; the smoke combat-regex gate is unaffected (the icon renders no text). |
| XII. Frontend-Design Gate | ✅ | UI surface change (icon slot appears on 9 rows) → `/frontend-design` **MUST be invoked before any implementation task**; its output is the binding design decision, constrained to "match the Ores/Furnace treatment exactly — confirm size, gap, alignment; change nothing else". Recorded as the first task gate. NOT run in the plan step (per dispatch). |

**Gate result: PASS** — no violations, no Complexity Tracking entries needed.

Post-Phase-1 re-check: the design adds no state, no dependency, no CSS and no
engine change; `data-model.md` confirms the data model is untouched; the UI
contract keeps the 031 §1 baseline with exactly one addition (the icon
child). Gates still pass.

## Project Structure

### Documentation (this feature)

```text
specs/035-market-bars-icons/
├── plan.md              # This file
├── research.md          # Phase 0 output (seam + treatment verification)
├── data-model.md        # Phase 1 output (no data change)
├── quickstart.md        # Phase 1 output (visual + CI validation)
├── contracts/
│   └── ui-contract.md   # Phase 1 output (BARS row DOM shape with icon slot)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── ui/
│   ├── screens/
│   │   └── MarketScreen.tsx   # MODIFY: import IngotIcon; add
│   │                          #   <IngotIcon barId={bar.id} size={40} />
│   │                          #   as first child of the row's
│   │                          #   .mkt-row__who (~line 84), before the
│   │                          #   name/held text div — mirroring
│   │                          #   MarketPanel.tsx:104-109. Nothing else
│   │                          #   in the file changes.
│   └── components/
│       └── IngotIcon.tsx      # UNTOUCHED (reuse as-is: suffix strip,
                               #   palette tint, null fallback, aria-hidden)
tests/
└── unit/
    └── ui/
        └── MarketScreen.test.tsx  # NEW: one runnable check — BARS tab
                                   #   renders one .ingot-icon per row
                                   #   (count === content.bars.length) and
                                   #   Sell buttons stay disabled at zero
                                   #   held (US1 sc.1–3, SC-001/SC-003).
```

NOT touched (FR-004): `src/ui/components/MarketPanel.tsx` (Ores tab),
`src/ui/components/IngotIcon.tsx`, `src/ui/components/OreIcon.tsx`,
`src/ui/styles.css` (existing rules already cover the treatment),
`src/ui/components/Inventory.tsx` (031 §2 "NO OreIcon" clause — held-bars
strip stays text chips), `src/ui/screens/FurnaceScreen.tsx` (already has
ingot icons since 033), all of `src/engine/`, `src/content/`, `src/state/`.

**Structure Decision**: single web project, existing layers. The change lives
in the screen that owns the Bars markup; the shared `IngotIcon` is consumed
as-is — no seam work is needed because 033 already built the exact fallback
and tint behavior this spec requires.

## Key implementation decisions (binding for tasks)

1. **Add, don't refactor** — insert one JSX child into the existing
   `.mkt-row__who` div; do not touch the row grid, columns, sell handlers,
   or any class names. The who-cell is already `display:flex; align-items:
   center; gap:11px`, so the icon lands left of the name at the same gap the
   Ores rows use — zero CSS diff.
2. **`size={40}` exactly** — matches `MarketPanel.tsx:105` (Ores) and
   `FurnaceScreen.tsx:216` (Furnace recipe rows). FR-002.
3. **Fallback is free (FR-003)** — `IngotIcon` returns `null` for ids outside
   `SMELTABLE_BAR_ORES`; the flex row simply shows the text block alone. No
   placeholder, no guard code, no new branch anywhere.
4. **Accessibility is free (FR-006)** — the icon SVG carries
   `aria-hidden="true"`; row and Sell-button accessible names are unchanged.
5. **Test (the one runnable check)** — new
   `tests/unit/ui/MarketScreen.test.tsx`: render `<App/>` (singleton store,
   reset in `beforeEach` per smoke idiom), click Market → "Bars" tab, then
   assert `container.querySelectorAll(".mkt-screen--bars .mkt-row").length
   === content.bars.length`, each `.mkt-row__who` contains exactly one
   `.ingot-icon`, and every Sell button is disabled at zero held. ~30 lines.
6. **Gates at implement** — `/frontend-design` invoked BEFORE any code task
   (Principle XII; scope: confirm the match-the-siblings treatment, no
   redesign); ponytail skill active for every code task, `/ponytail-debt`
   after (Principle X); `npm run typecheck` + `npm run lint` green locally;
   tests run in CI only (owner policy); Feature Ledger
   (`.specify/memory/roadmap.md`) updated at implement per quality gate 4.
7. **Git hygiene** — `git fetch --all --prune` before any git work (owner
   freshness rule); do NOT sweep untracked `pnpm-lock.yaml` /
   `pnpm-workspace.yaml` into commits — stage only feature paths; commit +
   push via `speckit.git.commit-push` after implement (wrapper may exit 1 on
   git stderr even when the push succeeded — verify with `git status` and
   `git log origin/035-market-bars-icons`); PR only after asking the owner.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |