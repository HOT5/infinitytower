# Implementation Plan: 033 — Furnace Pure-A Recipe Rows + Copper Bar Icon

**Branch**: `033-furnace-pure-a-recipes` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

## Summary

Pure-A redesign of the copper furnace recipe row (owner-approved, mockup v5):
the row's main line becomes an icon flow — existing copper ore icon, big bold
arrow, new 3D copper-bar ingot icon at the same size — with the written
conversion demoted to small text underneath and no title block; the right
cluster (timer, held/needed, action button) is untouched. Technically: an
optional `iconFlow` flag on `SmeltRecipeDef` (the data-driven seam that makes
the later iron cycle a one-line content edit), a new small `IngotIcon`
component keyed by bar id (027 icon system, copper palette from `ORE_COLORS`),
a flow-variant branch in the `FurnaceScreen` recipe-row map plus three CSS
classes, and the "Smelt" prefix dropped from all 9 recipe `displayName`s. No
engine/state/save change, no new dependencies, no migration.

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (web).

**Primary Dependencies**: none new. Reuses `OreIcon`, `ORE_COLORS`, the
existing `.furn-recipe-row` grid and `mkt-row__sell` button classes (ponytail
rung 4). The arrow is a text glyph styled by CSS, not an SVG or a library.

**Storage**: untouched — no save schema change. Queue batches and research
unlocks reference recipes by stable `id`; `displayName` is display-only and is
never persisted.

**Testing**: Vitest, CI-only per owner policy; local gates are `npm run
typecheck` + `npm run lint`. Affected test files:
`tests/unit/ui/FurnaceScreen.test.tsx` (name locators + new flow assertions),
`tests/unit/ui/research-gating.test.tsx` (name regexes), one added
displayName guard line in `tests/unit/content/mining-content.test.ts` (SC-002).
Engine tests key on recipe ids and are unaffected.

**Target Platform**: desktop browsers; fixed 1280×720 game stage.

**Project Type**: web game (idle/incremental), layered `content/ → engine/ →
state/ → ui/`; this change touches `content/` (display data), `ui/`
(component + CSS) and tests. No engine change.

**Performance Goals**: 60 fps UI — the flow row is static markup; no runtime
cost added.

**Constraints**: branch stacks on `031-followup-market-bars` (head `508f7a1`)
while PRs #43/#44 are OPEN — rebase onto main at implement only if both merged
first; right cluster, research gating and queueing behavior unchanged
(FR-004/FR-009); tests never run locally.

**Scale/Scope**: 4 source files (`mining.ts`, `FurnaceScreen.tsx`, new
`IngotIcon.tsx`, `styles.css`), 3 test files updated/extended.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How this plan complies |
|-----------|--------|------------------------|
| I. Spec-Driven | ✅ | Spec approved at `de16150`; every change derives from FR-001…FR-010. |
| II. Data-Driven Content | ✅ | The row variant is content data (`iconFlow` flag on the recipe def), not a UI-side per-recipe branch; the rename edits authored `displayName` values only. |
| III. Decimal Everywhere | ✅ | No new number handling; the sub-line reuses the existing `formatInt` display path. |
| IV. Deterministic Engine | ✅ | Zero engine changes; UI tests keep the established fake-timer/store idioms. |
| V. Save Compatibility | ✅ | No schema change, no migration — `displayName` is display-only; recipe `id`s (the saved reference) are stable (see `data-model.md`). |
| VI. Incremental Slices | ✅ | US1 (copper flow row) and US3 (rename) are independent P1/P3 slices; US2 (ingot icon) is the P2 asset US1 consumes. Each ships alone. |
| VII. Player-Respecting | ✅ | Same information, better hierarchy; the button keeps announcing the recipe (FR-010); no dark patterns. |
| VIII. Knowledge Capture | ✅ (RETIRED) | claude-mem retired (constitution v3.0.0); knowledge lives in spec/plan/tasks + Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Plan at Opus tier (this chat); implementation routed to the Sonnet-tier implement worker per the routing matrix. |
| X. Ponytail | ✅ | Ponytail skill **active for every implementation task** (full intensity). The diff is small and reuse-dominant: one optional field, one ~30-line icon component, one JSX branch, three CSS classes, name edits. `/ponytail-debt` runs post-implementation. |
| XI. Composable Extraction | ✅ | No mining/resolver change. The `iconFlow` seam follows the principle's spirit: the next bar-icon cycle (iron) is a content entry + icon art case, not a UI rewrite. |
| XII. Frontend-Design Gate | ✅ | UI surface changes (row layout, new icon, typography) → `/frontend-design` **MUST be invoked before any implementation task**; its output is the binding design decision, constrained by the approved mockup v5 bullets. Recorded as the first task gate. |

**Gate result: PASS** — no violations, no Complexity Tracking entries needed.

Post-Phase-1 re-check: the design adds no state, no dependency, no engine
change; the save model is untouched (`data-model.md` §2) and the UI contract
keeps FR-004/FR-009/FR-010 structurally true (`contracts/ui-contract.md`).
Gates still pass.

## Project Structure

### Documentation (this feature)

```text
specs/033-furnace-pure-a-recipes/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output (content-only change; no save change)
├── quickstart.md        # Phase 1 output (owner visual validation + CI)
├── contracts/
│   └── ui-contract.md   # Phase 1 output (expected DOM/CSS shape)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts               # MODIFY: SmeltRecipeDef gains optional
│                               #   iconFlow?: boolean; smelt-copper sets it;
│                               #   9 smeltRecipes displayName "Smelt X"→"X";
│                               #   2 research descriptions de-stale the old names
├── ui/
│   ├── screens/
│   │   └── FurnaceScreen.tsx   # MODIFY: recipe-row map branches on
│   │                           #   recipe.iconFlow — flow variant (OreIcon →
│   │                           #   arrow → IngotIcon + sub-line, no name);
│   │                           #   right cluster untouched
│   ├── components/
│   │   └── IngotIcon.tsx       # NEW: bar-id-keyed ingot art; copper case
│   │                           #   (3D top face + specular highlight,
│   │                           #   ORE_COLORS.copper palette); empty default
│   └── styles.css              # MODIFY: .furn-flow, .furn-flow__arrow,
│                               #   .furn-flow__sub + column variant of
│                               #   .furn-recipe-row__who for flow rows
tests/
└── unit/
    ├── ui/
    │   ├── FurnaceScreen.test.tsx   # MODIFY: "Queue Copper" locators; copper
    │   │                            #   row flow assertions; name-absence on
    │   │                            #   flow row; non-copper rows keep layout
    │   └── research-gating.test.tsx # MODIFY: bare-name regexes
    ├── content/
    │   └── mining-content.test.ts   # MODIFY: +1 guard — no recipe displayName
    │                                #   starts with "Smelt" (SC-002)
    └── mining/
        └── furnace.test.ts          # cosmetic comment only (line 318)
```

**Structure Decision**: single web project, existing layers. The icon art
lives beside `OreIcon` (same folder, same system); the layout branch lives in
the screen that owns the rows; the variant selector lives in content data —
the shortest diff that keeps the iron cycle a data edit.

## Key implementation decisions (binding for tasks)

1. **Row variant = content flag, not UI special-casing** — add
   `iconFlow?: boolean` to `SmeltRecipeDef` (documented: pure-A icon-flow row,
   033; absent/false = current layout). Set `iconFlow: true` on `smelt-copper`
   only. The row map branches on `recipe.iconFlow`; the right cluster
   (duration / held / button JSX) is written once and shared by both variants.
   No validator change needed (optional display flag).
2. **Copper flow DOM** — inside `__who`: a `.furn-flow` row holding
   `<OreIcon size={40}>`, `<span className="furn-flow__arrow" aria-hidden>→</span>`,
   `<IngotIcon size={40}>`; below it a `.furn-flow__sub` line with the same
   conversion string as today's `__detail` (`formatInt(inputQty) {oreName} →
   formatInt(outputQty) {barName}`). No name element on the flow row (FR-002).
   CSS: flow rows put `__who` in a column (`align-items: flex-start`), flow
   row in a centered flex row. Final visual values (arrow size/weight/color,
   icon box, sub-line size) are set by the `/frontend-design` gate against
   mockup v5 — mockup pixel values (38px) are illustrative; the real screen's
   40px icon size and the owner bullet "ingot the same size as the ore icon"
   are authoritative.
3. **IngotIcon** — new `src/ui/components/IngotIcon.tsx`, props
   `{ barId, size? }`, square `viewBox 0 0 24 24` like `OreIcon`, rendered
   `width={size} height={size}` `aria-hidden`. Copper art adapted from the
   mockup v5 ingot polygons (perspective top face + specular highlight) but
   retinted to `ORE_COLORS.copper` (`#fdba74` light / `#fb923c` body /
   `#c2410c` shade) per FR-006. Unknown bar ids render nothing (null) — the
   iron cycle adds its own case (seam, not speculation). `OreIcon` is NOT
   extended: bars are not ore and the rock-chunk base does not apply.
4. **Rename** — edit the 9 `displayName` values in `smeltRecipes`
   ("Smelt Copper"→"Copper" … "Smelt Redstone"→"Redstone"); ids, quantities,
   durations untouched. Also de-stale the two research-node descriptions that
   name the old recipes ("Unlock the Smelt Gold furnace recipe…" →
   "Unlock the Gold furnace recipe…", same for Redstone) — one-word edits so
   the Research screen doesn't advertise names that no longer exist. FR-010
   holds structurally: button `aria-label` stays
   `Queue ${displayName}` / `${displayName}: ${reason}` → "Queue Copper".
5. **Tests (TDD; CI-only)** — update `FurnaceScreen.test.tsx`:
   "Queue Smelt Copper" → "Queue Copper" (lines 71, 101); copper-row locator
   `/Smelt Copper/` → exact bare-name match; ADD assertions: copper flow row
   contains the ore icon + arrow + ingot icon and no `.furn-recipe-row__name`,
   sub-line shows "10 Copper → 1 Copper Bar", a non-copper row (e.g. iron)
   keeps name + detail and has no flow. Update `research-gating.test.tsx`
   regexes to bare names (`/Copper/`, `/Gold/`, `/Redstone/` — anchored to the
   button names, not bar names). ADD one line to the `mining-content.test.ts`
   recipe loop: `displayName` never starts with "Smelt" (SC-002 guard).
   `furnace.test.ts:318` comment de-staled (cosmetic).
6. **Stacking & freshness** — `git fetch --all --prune` before any git work;
   branch stays stacked at spec commit `de16150` (on `031-followup-market-bars`
   head `508f7a1`) while PRs #43/#44 are OPEN; rebase onto main at implement
   if both merged first. The untracked `specs/032-environmental-hazards/`
   belongs to a paused chat — stash before any `git add -A` wrapper run, pop
   after; verify each auto-commit with `git show --stat` (PS 5.1 stderr gotcha).
7. **Gates** — `/frontend-design` before any implementation task (Principle
   XII); ponytail active for every code task + `/ponytail-debt` after
   (Principle X); `npm run typecheck` + `npm run lint` green locally; tests
   only in CI; Feature Ledger (`.specify/memory/roadmap.md`) updated at
   implement (quality gate 4).

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |