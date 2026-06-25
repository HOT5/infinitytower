# Implementation Plan: Equipment UI Polish

**Branch**: `019-equipment-ui` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: [spec.md](./spec.md) + [design-notes.md](./design-notes.md) (Principle XII gate output)

## Summary

Polish the Equipment screen. Pure presentational change: add a tier-rank badge per row, show yield + threshold deltas on the immediate next-up row, swap H/D codes for human-readable labels (single authored map in `src/content/mining.ts`), render a tiny cost-progress bar inside the disabled Buy button, and replace the generic "locked" treatment with a lock-glyphed dashed row. Engine, store, and save schema are untouched (FR-013).

Implementation surface: extend `src/content/mining.ts` (label maps), `src/ui/components/ToolPanel.tsx` (presentation), `src/ui/styles.css` (new BEM modifiers under `.mine-tools__*`), and one additive test file `tests/unit/ui/ToolPanel.test.tsx`. `EquipmentScreen.tsx` is not edited.

## Technical Context

**Language/Version**: TypeScript (strict) targeting ES2022; React 18 functional components.

**Primary Dependencies**: Existing only — React, Vite, Vitest, break_infinity.js. **Zero new deps.**

**Storage**: localStorage save schema v6 — **unchanged**. No migration.

**Testing**: Vitest + React Testing Library (already configured per existing `tests/unit/ui/*.test.tsx`).

**Target Platform**: Web, fixed 1280×720 stage.

**Project Type**: Single front-end project (`src/` + `tests/`); four-layer architecture (`content/` → `engine/` → `state/` → `ui/`). This change is confined to layers 1 and 4.

**Performance Goals**: No new computation in the render path beyond an O(1) per-row delta diff and a `min(1, credits/cost)` ratio. 60 fps target preserved.

**Constraints**: No scrollbars at 720h with 7 shipped tiers + summary + mine-band. No new HTTP/font requests. Theme-tokens only (`--ink`, `--ink-soft`, `--accent-green`, `--accent-amber`, `--paper-edge`, `--sketch-stroke`).

**Scale/Scope**: 7 pickaxe tiers today, hardness/density caps 1–7 in shipped content (label maps author 1–8 to leave headroom for one tier addition without a content edit).

## Constitution Check

All 12 principles evaluated; UI-only change, narrow surface.

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Spec-Driven Development | ✅ | `spec.md` + this plan; bug-fix flow inapplicable (additive UI). |
| II | Data-Driven Content | ✅ | New label strings authored in `src/content/mining.ts`; no engine branch. |
| III | Decimal Everywhere | ✅ | Cost-progress ratio uses existing `Decimal.div` → `Number` only for the CSS variable (UI-only formatting, permitted). |
| IV | Deterministic Engine | ✅ | No engine code touched; no RNG, no clock. |
| V | Save Compatibility | ✅ | No save schema change. |
| VI | Independently-Shippable Slices | ✅ | 5 user stories, P1×2 / P2×2 / P3×1; each row-feature lands independently. |
| VII | Player-Respecting Design | ✅ | Pure polish; reduces ambiguity (locked vs unaffordable). No dark pattern. |
| VIII | claude-mem | ✅ | Plan-stage and implement-stage memories will be added (workflow step). |
| IX | Model-Tiered Delegation | ✅ | Opus orchestrates; Sonnet implements; Haiku for `npm` runs. |
| X | Ponytail (NON-NEGOTIABLE) | ✅ | Ladder applied in design-notes (CSS `::after` over a chart lib; literal `Record` over a builder; one badge SVG, no icon font). One `ponytail:` comment introduced (label map ceiling = tier 8), resolved by `/ponytail-debt` post-implementation. |
| XI | Composable Extraction | ✅ | No resolver, stage, or extraction code touched. |
| XII | Frontend-Design Gate | ✅ | `design-notes.md` produced and binding for all visuals below. |

**Result**: Pass. No violations → Complexity Tracking section omitted (per template).

## Project Structure

### Documentation (this feature)

```text
specs/019-equipment-ui-polish/
├── spec.md
├── plan.md             (this file)
├── design-notes.md     (Principle XII gate output)
├── research.md         (Phase 0 — minimal: see below)
├── data-model.md       (Phase 1)
├── quickstart.md       (Phase 1)
├── contracts/
│   └── tool-panel.md   (Phase 1 — UI contract for ToolPanel props + DOM)
├── checklists/
│   └── requirements.md
└── tasks.md            (Phase 2 — /speckit.tasks)
```

### Source Code (touched only)

```text
src/
├── content/
│   └── mining.ts                  # +HARDNESS_LABELS, +DENSITY_LABELS
├── ui/
│   ├── components/
│   │   └── ToolPanel.tsx          # MODIFY: rank badge, delta line, progress var, lock glyph
│   └── styles.css                 # APPEND: .mine-tools__rank, __delta, __lock, ::after progress
└── (no other src/ files change)

tests/
└── unit/
    └── ui/
        └── ToolPanel.test.tsx     # NEW: additive (existing 75 stay green)
```

**Structure Decision**: Single-project front-end. Confine changes to two source files + one test file. `EquipmentScreen.tsx`, store, engine, save layer all untouched per FR-013.

## Phase 0 — Research

This feature has no NEEDS CLARIFICATION markers (spec passed validation). Technical context has no unknowns — every dep and pattern is in-tree. See [research.md](./research.md) for the minimal record of the two decisions worth pinning (label vocabulary, progress-bar implementation).

## Phase 1 — Design & Contracts

- [data-model.md](./data-model.md) — `PickaxeTier` (existing, unchanged) + new `HARDNESS_LABELS` / `DENSITY_LABELS` `Record<number, string>`.
- [contracts/tool-panel.md](./contracts/tool-panel.md) — `ToolPanel` props (unchanged), DOM contract for the new BEM modifiers, ARIA expectations.
- [quickstart.md](./quickstart.md) — runnable walk-through: start save, observe rank badge & labels, drain credits, watch progress bar fill, buy upgrade, verify locked-row treatment on a chain-locked tier.

## Phase 2 — Tasks

Generated by `/speckit-tasks` (next command). Not authored here.
