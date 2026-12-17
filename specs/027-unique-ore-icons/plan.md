# Implementation Plan: Unique Ore Icons — Every Ore Gets Its Own Silhouette

**Branch**: `027-unique-ore-icons` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

## Summary

Give every one of the 49 ores a unique icon in the established OreIcon
style. Technical approach (research R1–R6): extend the existing per-ore
`switch` in `OreIcon.tsx` with 46 motifs copied verbatim from the
owner-approved design reference `preview-v2.html` (24 `new` + 22 `redrawn`),
group `case "iron":` with the legacy `case "iron-ore":` (one-line
fallthrough), and leave copper/gold/legacy cases untouched. In
`oreColors.ts`: add 41 missing palette entries and replace coal's grey
fallback entry with the preview's near-black palette; the 7 curated entries
that already match the preview stay as-is. Pure UI addition — the component
contract is unchanged (no consumer edits), no engine/save/market/content
changes, no save migration, no new dependencies. One new CI test file
(`tests/unit/ui/OreIcon.test.tsx`) encodes the owner's acceptance bar:
49/49 coverage, curated palettes, pairwise distinctness, keep/reuse
invariance, fallback retained.

## Technical Context

**Language/Version**: TypeScript 5.5 (strict), React 18.3, Vite 5

**Primary Dependencies**: react, react-dom — no additions (FR-007)

**Storage**: N/A — pure presentation; no save-schema change, no migration

**Testing**: Vitest 2 + @testing-library/react + jsdom, `tests/unit/ui/*.test.tsx`
pattern; **CI only** (owner policy — no local test runs in workers)

**Target Platform**: web (Vite SPA), desktop browser

**Project Type**: web game — changes confined to the `ui/` layer

**Performance Goals**: 60 fps UI — static inline SVG per icon; no runtime
cost beyond the existing render path

**Constraints**: diff limited to `src/ui/components/OreIcon.tsx`,
`src/ui/components/oreColors.ts` + tests (FR-007/SC-005); public contract
unchanged (FR-008); `preview-v2.html` is the binding art source — motifs and
palettes are copied, never re-derived (FR-004); npm, not pnpm; tests run in
CI only; legacy dead-key cases stay (FR-006)

**Scale/Scope**: 49 ore ids; ~46 new switch cases + 41 new palette entries
+ 1 palette update; 1 new test file; 7 consumer components untouched

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

**Result: PASS — no violations; Complexity Tracking table empty.**

- **I. SDD**: approved spec on this branch (`spec.md` +
  `checklists/requirements.md`, commits f06f402/f86925c); this plan is the
  next step of the `constitution → spec → plan → tasks → implement` flow.
- **II. Data-driven content**: no engine/content change. Per-ore motifs are
  presentation art keyed by ore id — the component's existing pattern, not
  bespoke engine logic.
- **III. Decimal**: untouched (no gameplay quantities).
- **IV. Determinism**: the component stays a pure render function of its
  props; no engine, RNG or clock involvement.
- **V. Save compatibility**: no save-schema or migration change ships.
- **VI. Incremental slices**: US1+US2 ship as one UI increment; US1 (the
  icon set) is viable alone.
- **VII. Player-respecting**: N/A — pure presentation, no dark patterns.
- **VIII. (RETIRED, v3.0.0)**: no claude-mem requirement; durable knowledge
  goes to the Feature Ledger (`.specify/memory/roadmap.md`) per gate #4.
- **IX. Model-tiered delegation**: orchestration/spec/plan = Opus tier (this
  chat); implementation = Sonnet-tier worker against the clear tasks.md;
  CI verification = mechanical (Haiku tier at most).
- **X. Ponytail (NON-NEGOTIABLE)**: implementation runs with the ponytail
  skill engaged (default `full`); shortest-diff decisions recorded in
  research.md (R1 switch extension, R2 one-line iron fallthrough);
  `/ponytail-debt` runs after implementation (gates #5–#6).
- **XI. Extraction architecture**: untouched — the mining engine is not
  modified by this feature.
- **XII. Frontend-design gate (NON-NEGOTIABLE)**: the implement session MUST
  invoke `/frontend-design` before any UI edit, with the owner-approved
  `preview-v2.html` as the binding design input (FR-009). The design
  decision is already made and owner-approved ("Отлично") — the gate records
  it; no redesign latitude.

**Post-Phase-1 re-check: PASS** — data-model.md, contracts/ore-icon.md and
quickstart.md introduce no new surface: the contract is documented as
unchanged, the palette map is additive, and no violation was added.

## Project Structure

### Documentation (this feature)

```text
specs/027-unique-ore-icons/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output (R1–R7 decisions)
├── data-model.md        # Phase 1 output (keyed UI structures)
├── quickstart.md        # Phase 1 output (validation guide)
├── contracts/
│   └── ore-icon.md      # Phase 1 output (unchanged public contract)
├── preview-v2.html      # owner-approved design reference (committed, f06f402)
├── spec.md              # feature specification (f86925c)
├── checklists/
│   └── requirements.md  # quality checklist (all items pass)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT this step)
```

### Source Code (repository root)

```text
src/
└── ui/
    ├── components/
    │   ├── OreIcon.tsx      # MODIFY: +46 motif cases, iron fallthrough
    │   └── oreColors.ts     # MODIFY: +41 palette entries, coal updated
    ├── App.tsx              # consumer — untouched
    ├── components/{VeinPanel,Inventory,MarketPanel,OpsColumn,SwingButton}.tsx
    └── screens/AdminScreen.tsx  # consumers — untouched

tests/
└── unit/
    └── ui/
        └── OreIcon.test.tsx     # NEW: coverage/palette/distinctness/keep-reuse/fallback

.specify/
└── memory/
    └── roadmap.md          # Feature Ledger entry after implement (gate #4)
```

**Structure Decision**: single web app (existing layout). The change stays
inside the existing `ui/components` + `tests/unit/ui` directories — no new
directories, no new modules, no new dependencies (ponytail: fewest files
possible).

## Implementation Outline (input for tasks.md)

1. **Gate first (FR-009 / Principle XII)**: invoke `/frontend-design` with
   `preview-v2.html` as the binding design input — before any UI edit.
2. **`oreColors.ts`**: add the 41 missing palette entries from the preview;
   replace coal's grey entry with `["#9ca3af", "#4b5563", "#1f2937"]`;
   leave the 7 matching curated entries and the 13 legacy keys untouched
   (research R6).
3. **`OreIcon.tsx`**: group `case "iron":` with `case "iron-ore":` (R2);
   add the 46 cases converted mechanically from the preview motifs (R3
   translation table); copper/gold/legacy/default untouched (R1).
4. **Tests**: `tests/unit/ui/OreIcon.test.tsx` per research R4 — the five
   assertions (coverage, palette, distinctness, keep/reuse, fallback).
5. **Gates**: `npm run typecheck` + `npm run lint` green; tests validated in
   CI only (owner policy); ponytail engaged throughout; `/ponytail-debt`
   after implementation; Feature Ledger entry in `.specify/memory/roadmap.md`
   (gate #4).
6. **Ship flow (owner rules)**: commit on `027-unique-ore-icons`; PR only
   after asking the owner; merge only on explicit request. A stopped worker
   workspace (oyster, branch `HOT5/feat-unique-ore-icons`) exists from the
   pre-SDD attempt — superseded by this cycle; the implement step decides
   reuse vs a fresh worker.

## Complexity Tracking

> No Constitution Check violations — this section is intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| —         | —          | —                                   |