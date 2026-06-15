# Implementation Plan: Whiteboard UI Theme (Excalidraw-Style)

**Branch**: `002-whiteboard-ui-theme` | **Date**: 2026-06-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-whiteboard-ui-theme/spec.md`

## Summary

Reskin the existing Infinity Tower UI into a hand-drawn **whiteboard** aesthetic
(Excalidraw-style): a **light paper** canvas, rough/sketchy outlines, a hand-drawn
typeface, and a few marker accent colors — laid out as a **sketched single-column poster**
with a **simple sketched tower icon button** (decisions 1A · 2A · 3B). The change is
**presentation-only**: it touches only the `ui/` layer (`App.tsx`, the four components, and
`styles.css`) and introduces **no** changes to the engine, economy, content, or save
schema/version — a pre-reskin save loads with no migration. The look is achieved with CSS
design tokens + SVG roughen filters and a self-hosted hand-drawn web font (offline, with a
graceful system fallback) — **no new runtime JavaScript dependency**. The existing Vitest
smoke test must continue to pass unchanged.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)

**Primary Dependencies**: React 18, Vite 5 (existing). New presentation assets only: a
self-hosted hand-drawn web font (Excalifont/Virgil `woff2`) and CSS + inline SVG filters
for the rough/sketch look. **No new runtime JS dependency** (rough.js considered and
rejected — see [research.md](./research.md)).

**Storage**: Unchanged — browser `localStorage`, versioned JSON `SaveEnvelope`. No schema
or `version` change; no migration added.

**Testing**: Vitest + @testing-library/react. The existing `tests/smoke/app.test.tsx` MUST
pass **unchanged** — the DOM text `Essence`, the `Channel Essence` button role/label, and
the `1`/`2` counter values stay intact. Plus manual visual/accessibility validation
(contrast, reduced-motion, 360px) per [quickstart.md](./quickstart.md).

**Target Platform**: Modern evergreen browsers (desktop + mobile web).

**Project Type**: Single-project web app (frontend only; no backend).

**Performance Goals**: 60 fps UI; sketch effects (SVG filters, CSS keyframes) must not
introduce jank; reduced-motion fully suppresses non-essential motion.

**Constraints**: Presentation-only (Constitution II–V untouched); offline / network-free
(font self-hosted, no CDN, no tracking — Principle VII); WCAG AA contrast ≥ 4.5:1 on the
paper canvas; usable to 360px with no horizontal scroll or clipped numbers; the hand-drawn
font degrades gracefully to a readable system fallback if it fails to load.

**Scale/Scope**: 6 UI surfaces (title, Essence counter, Tower, Floors, Skills, footer)
across 5 source files (`src/ui/App.tsx`; `components/{ClickTower,EssenceCounter,FloorList,
SkillList}.tsx`; `styles.css`) plus one self-hosted font asset under `public/fonts/`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| # | Principle | How this plan complies |
|---|-----------|------------------------|
| I | Spec-Driven Development | Spec approved; the requirements checklist passes with no open clarifications. Plan + tasks derive from the spec's user stories (P1→P2→P3). |
| II | Data-Driven Content | No content touched. Floors/Skills still render from `content/` data via existing props; no per-item styling logic is hardcoded — every surface reuses one shared set of CSS tokens/classes. |
| III | Arbitrary-Precision Numbers | UI keeps using `formatDecimal()` for display only; no gameplay `number` is introduced. Sketch styling never reads or computes economy values. |
| IV | Deterministic Engine | No engine change. Components continue to only render state and dispatch intents (`click`/`buy`/`unlock`/`reset`/export/import); no economy is computed in the UI. |
| V | Save Compatibility & Versioning | No `SaveEnvelope` / `version` / migration change. A pre-reskin save loads unchanged (FR-003, SC-005). |
| VI | Incremental Slices | Ships as P1 (core-loop look: canvas/font/tower) → P2 (Floors & Skills cards) → P3 (sketch feedback & footer). Each slice is independently demonstrable. |
| VII | Player-Respecting | Stays single-player, offline, no accounts/tracking; the font is self-hosted (no network); reduced-motion is honored; WCAG AA contrast met; honest numbers preserved. |
| VIII | Knowledge in Obsidian | Planning is logged to `kb/click-kb` via the obsidian-mind `after_plan` hook; per-story completion will be recorded at implement time. |

**Result**: PASS (initial). No deviations; Complexity Tracking not required. Re-evaluated
after Phase 1 design — still PASS (see *Post-Design Constitution Re-Check* below).

## Project Structure

### Documentation (this feature)

```text
specs/002-whiteboard-ui-theme/
├── spec.md              # Feature spec (done)
├── plan.md              # This file (/speckit.plan output)
├── research.md          # Phase 0: look-and-feel technical decisions
├── data-model.md        # Phase 1: UI-surface visual model (no game-data change)
├── quickstart.md        # Phase 1: run + validate (look, a11y, zero-regression)
├── contracts/           # Phase 1: UI contracts
│   ├── design-tokens.md     # CSS custom-property theme contract
│   └── ui-states.md         # per-surface visual states + preserved-behavior invariants
├── checklists/
│   └── requirements.md  # spec quality checklist (passing)
└── tasks.md             # Phase 2 (/speckit.tasks output — NOT created here)
```

### Source Code (repository root)

Only the `ui/` layer changes; everything below `ui/` (`content`, `engine`, `state`,
`engine/save`, `lib`) is untouched.

```text
src/
└── ui/
    ├── App.tsx                     # layout → sketched single-column poster; footer ghost buttons; SVG filter defs
    ├── styles.css                  # whiteboard theme: tokens, @font-face, sketch borders, motion
    └── components/
        ├── EssenceCounter.tsx      # marker number + label + green rate (DOM/ARIA unchanged)
        ├── ClickTower.tsx          # 🗼 → inline hand-drawn tower SVG in a rough button (label kept)
        ├── FloorList.tsx           # sticky-note floor cards (props/behavior unchanged)
        └── SkillList.tsx           # sketched skill cards; unlocked vs locked marks

public/
└── fonts/
    └── excalifont.woff2            # self-hosted hand-drawn typeface (offline)

tests/
└── smoke/
    └── app.test.tsx                # MUST pass unchanged (visual reskin only)
```

**Structure Decision**: Single-project web app; the reskin is confined to the `ui/` layer
to honor the constitution's downward-only layering (`content → engine → state → ui`). The
shared visual language lives as CSS custom properties + a small set of sketch classes in
`styles.css`, so all surfaces reuse one theme. The Tower icon is an inline SVG inside
`ClickTower.tsx` (no asset pipeline, fully styleable). The only non-code asset is the
self-hosted font under `public/fonts/`.

## Phase Breakdown

- **Phase 0 — Research** (this command): resolve the look-and-feel unknowns — sketch
  rendering technique, hand-drawn font + offline strategy, accessible paper/ink/accent
  palette, reduced-motion handling. → [research.md](./research.md).
- **Phase 1 — Design** (this command): [data-model.md](./data-model.md) (UI-surface visual
  model, no game-data change), [contracts/](./contracts/) (design tokens + per-surface
  visual states & preserved-behavior invariants), [quickstart.md](./quickstart.md) (run +
  validation). Agent context updated.
- **Phase 2 — Tasks** (`/speckit.tasks`): tasks.md grouped by user story (P1→P2→P3).
- **Phase 3 — Implement** (`/speckit.implement`): apply the theme P1→P2→P3; keep the smoke
  test green; validate a11y/contrast/360px/reduced-motion and save compatibility.

## Complexity Tracking

> Not required — Constitution Check passed with no violations. A runtime sketch library
> (rough.js) was considered and **rejected** to avoid an added dependency; the hand-drawn
> look is achieved with CSS custom properties + SVG `feTurbulence`/`feDisplacementMap`
> filters and a self-hosted font instead (see [research.md](./research.md)).

## Post-Design Constitution Re-Check

Re-evaluated after the Phase 1 artifacts were authored: **PASS, unchanged.** The design
adds only CSS, an inline SVG icon, SVG filter defs, and one self-hosted font asset — all
within the `ui/` layer. No engine/economy/content/state/save code is touched, no gameplay
`number` is introduced, the save `version` is unchanged, and the offline / no-tracking and
accessibility commitments are upheld. No new violations; Complexity Tracking stays empty.
