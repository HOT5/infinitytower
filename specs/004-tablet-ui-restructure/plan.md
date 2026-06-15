# Implementation Plan: Tablet UI Restructure (Multi-Screen Landscape Navigation)

**Branch**: `004-tablet-ui-restructure` | **Date**: 2026-06-15 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/004-tablet-ui-restructure/spec.md`

## Summary

Reorganize the existing single-column vertical UI into a **landscape, tablet-style ("iPad")
app shell** made of navigable **screens**: a **persistent icon navigation** (Home · Tower ·
Stats), a top bar with the Spirit Stones balance and a **gear (settings)** in the top-right
that houses **Export / Import / Reset** (moved off the old bottom bar), a **Home** screen
pairing a **compact player-status strip** with the **mob-fighter** (combat) area, a **Tower**
screen showing floors/zones with per-zone **enemies defeated / remaining** plus a hover/focus
**zone preview** (recommended target stats · average drop · enemy roster), and a **Stats**
screen with the **full** character sheet plus a read-only **resource summary** (no separate
Inventory). The shell is **landscape-only**; below the supported width it stays usable and shows
a **"rotate your device"** hint.

The change is **almost entirely presentational/navigational** (the `ui/` layer + `styles.css`),
reusing the whiteboard/Excalidraw visual language from feature 002. The only non-UI addition is
a small, **additive, pure, read-only engine selectors module** (`src/engine/preview.ts`) that
derives the advisory values (zone progress, average drop, recommended stats) by **reusing the
existing combat/reward formulas** — so the UI computes **no** economy/combat math (Constitution
IV) and **no existing engine/content/state code, formula, or the save schema/`version` is
changed**. A pre-restructure save loads with **no migration**.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode).

**Primary Dependencies**: React 18, Vite 5, break_infinity.js `Decimal` (all existing). **No new
runtime dependency** — the shell, nav, settings popover, and zone-preview popover are built with
plain React state + CSS (Flexbox/Grid) reusing the feature-002 sketch tokens.

**Storage**: Unchanged — browser `localStorage`, versioned JSON `SaveEnvelope` (`version` 2). No
schema or `version` change; **no migration added**. The active screen is **ephemeral React UI
state**, never persisted to the save.

**Testing**: Vitest + @testing-library/react. New unit tests for the pure preview selectors
(`tests/unit/preview.test.ts`). The existing smoke test (`tests/smoke/app.test.tsx`) **must be
updated** (not merely preserved) because the default screen now shows a *compact* status instead
of the full `Character` sheet — see [research.md](./research.md) §8 and
[contracts/ui-shell.md](./contracts/ui-shell.md) for the stable ARIA anchors the updated test
uses. All existing engine/economy/save unit tests MUST pass **unchanged**.

**Target Platform**: Modern evergreen browsers, **tablet/desktop landscape** (landscape-only).

**Project Type**: Single-project web app (frontend only; no backend).

**Performance Goals**: 60 fps UI; screen switches and popovers introduce no jank; reduced-motion
fully suppresses non-essential transitions.

**Constraints**: Presentation/navigation-first; **no change to existing combat/leveling/reward
math, content, state actions, or save `version`** (FR-027); UI computes no economy/combat math —
advisory values come from pure engine selectors (Constitution IV); offline / network-free / no
tracking (Principle VII); WCAG AA contrast on the paper canvas; every control keyboard-operable
with visible focus; the zone preview is reachable by hover **and** focus/tap (not hover-only);
landscape-only with a graceful "rotate your device" hint below the minimum width.

**Scale/Scope**: 3 screens (Home · Tower · Stats) + a top bar, an icon nav, a settings popover,
and a zone-preview popover. ~8–10 `ui/` files (App shell + new screen/components, reusing the 4
existing components) + `styles.css`, plus **1** additive pure engine module
(`src/engine/preview.ts`) and its unit test. No content/state/save edits.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| # | Principle | How this plan complies |
|---|-----------|------------------------|
| I | Spec-Driven Development | Spec approved and clarified (3 Qs resolved); requirements checklist passes with no open markers. Plan + tasks derive from the spec's user stories (P1→P2…). |
| II | Data-Driven Content | No content edited. The new preview selectors are **generic over `content`** (any floor/zone/enemy count) — they iterate the existing Floors→Zones→Enemies arrays; **no per-zone hardcoding**. New screens render from content/state via props. |
| III | Arbitrary-Precision Numbers | All advisory values stay `Decimal`; the selectors reuse `Decimal` math and existing formulas. The UI only **formats** via `formatInt`/`formatDecimal` (display-only); no gameplay `number` is introduced. |
| IV | Deterministic Engine | The derivations (zone progress, average drop, recommended stats) live in a **pure, deterministic** `engine/preview.ts` (no `Date.now()`/DOM/React/randomness), unit-tested. The **UI computes no combat/economy math** — it renders selector output and dispatches existing intents. |
| V | Save Compatibility & Versioning | **No** `SaveEnvelope`/`version`/migration change; the active screen is ephemeral UI state, never saved. A pre-restructure save loads unchanged and plays identically (FR-027, SC-008). |
| VI | Incremental Slices | Ships P1 (landscape shell + Home) → P2 (settings gear · Tower screen · zone preview · Stats screen). Each slice is independently demonstrable and testable. |
| VII | Player-Respecting | Stays single-player, offline, no accounts/tracking; reduced-motion honored; WCAG AA contrast; honest derived numbers (the previewed drop matches what fighting actually awards — FR-019). No dark patterns. |
| VIII | Knowledge in Obsidian | Planning logged to `kb/click-kb` via the obsidian-mind `after_plan` hook; per-story completion recorded at implement time. |

**Result**: PASS (initial). One nuance documented rather than violated: the feature adds a new
*pure, read-only* engine module instead of putting derivations in the UI — this is the
constitutionally correct home (Constitution IV) and changes **no existing**
engine/economy/save behavior. Complexity Tracking not required. Re-evaluated after Phase 1 —
still PASS (see *Post-Design Constitution Re-Check*).

## Project Structure

### Documentation (this feature)

```text
specs/004-tablet-ui-restructure/
├── spec.md              # Feature spec (clarified)
├── plan.md              # This file (/speckit.plan output)
├── research.md          # Phase 0: shell/nav/settings/preview technical decisions
├── data-model.md        # Phase 1: UI + derived (read-only) model; no save change
├── quickstart.md        # Phase 1: run + validate (screens, a11y, zero economy regression)
├── contracts/           # Phase 1: contracts
│   ├── ui-shell.md          # screens, nav, top bar, settings, ARIA structure, preserved behavior
│   └── preview-selectors.md # pure engine selector signatures + derivation formulas
├── checklists/
│   └── requirements.md  # spec quality checklist (passing)
└── tasks.md             # Phase 2 (/speckit.tasks output — NOT created here)
```

### Source Code (repository root)

The change is confined to `ui/` plus **one additive** pure engine module. Everything else
(`content`, the rest of `engine`, `state`, `engine/save`, `lib`) is **untouched**.

```text
src/
├── engine/
│   └── preview.ts                  # NEW — pure, read-only derivations (reuses combat/stats formulas):
│                                   #   zoneProgress(), zoneAverageDrop(), zoneRecommendedStats(), zoneEnemyRoster()
└── ui/
    ├── App.tsx                     # → app shell: top bar (Spirit Stones + gear), nav rail, active-screen router,
    │                               #   settings popover, rotate-device hint; holds ephemeral `activeScreen` state
    ├── styles.css                  # landscape shell grid, nav rail, top bar, settings/preview popovers,
    │                               #   landscape-only media query + rotate hint (all in feature-002 tokens)
    ├── screens/
    │   ├── HomeScreen.tsx          # compact player status + mob fighter (reuses CombatView)
    │   ├── TowerScreen.tsx         # floors/zones, X/Y defeated, zone-preview popover (reuses/extends TowerMap)
    │   └── StatsScreen.tsx         # full character sheet (reuses CharacterPanel) + resource summary
    └── components/
        ├── NavRail.tsx             # NEW — icon navigation (Home · Tower · Stats), active indication
        ├── SettingsMenu.tsx        # NEW — gear popover: Export / Import / Reset (focus-trapped, Esc closes)
        ├── CompactPlayerStatus.tsx # NEW — Home's compact strip (level, HP, MP)
        ├── ZonePreview.tsx         # NEW — recommended stats + average drop + enemy roster (hover/focus/tap)
        ├── ResourceSummary.tsx     # NEW — Stats-screen read-only Spirit Stones + lifetime totals
        ├── CharacterPanel.tsx      # reused (full sheet on Stats); AttributeAllocator unchanged
        ├── CombatView.tsx          # reused (mob fighter on Home)
        ├── AttributeAllocator.tsx  # reused unchanged
        ├── SpiritStonesCounter.tsx # reused (top-bar balance)
        └── TowerMap.tsx            # refactored into / reused by TowerScreen (per-zone counts + preview)

tests/
├── unit/
│   └── preview.test.ts             # NEW — unit tests for the pure preview selectors
└── smoke/
    └── app.test.tsx                # UPDATED — assert the new shell (Home default, nav to Stats); stable ARIA anchors
```

**Structure Decision**: Single-project web app. The restructure stays in the `ui/` layer to
honor downward-only layering (`content → engine → state → ui`). The **only** non-UI change is an
**additive, pure** `engine/preview.ts` whose functions reuse the existing combat/reward formulas
(`enemyEffectiveStats`, `enemyXp`, `stonesDrop`, `damage`) to derive advisory values — keeping
all math out of the UI (Constitution IV) while changing no existing engine/content/state/save
code. The shell layout, nav, and popovers are CSS + React state using the feature-002 sketch
tokens; no new runtime dependency and no asset pipeline.

## Phase Breakdown

- **Phase 0 — Research** (this command): resolve shell/navigation/settings/preview unknowns —
  landscape layout technique, nav pattern + active indication, settings popover (focus trap,
  Escape, no bottom bar), zone-preview interaction (hover **and** focus/tap, not hover-only),
  where the derivations live and their exact formulas + advisory constants, reduced-motion, and
  the smoke-test update strategy. → [research.md](./research.md).
- **Phase 1 — Design** (this command): [data-model.md](./data-model.md) (Screen/nav model +
  derived read-only projections; no save change), [contracts/](./contracts/) (UI shell + ARIA
  & preserved-behavior invariants; pure preview-selector signatures + formulas),
  [quickstart.md](./quickstart.md) (run + validation). Agent context updated.
- **Phase 2 — Tasks** (`/speckit.tasks`): tasks.md grouped by user story (P1→P2), with the
  preview selectors + their tests sequenced before the screens that consume them.
- **Phase 3 — Implement** (`/speckit.implement`): build the shell P1→P2; add pure selectors with
  tests; update the smoke test; validate a11y / landscape-only / reduced-motion and save
  compatibility (no migration, identical play).

## Complexity Tracking

> Not required — Constitution Check passed with no violations. The only design judgment call —
> adding a new `engine/preview.ts` rather than computing advisory values in the UI — is the
> constitutionally preferred option (Constitution IV: UI never computes economy/combat math), is
> **additive and read-only**, and reuses existing formulas, so it introduces no special-casing
> and no change to existing behavior, content, or saves.

## Post-Design Constitution Re-Check

Re-evaluated after the Phase 1 artifacts were authored: **PASS, unchanged.** The design adds
React screens/components, CSS, and one pure `engine/preview.ts` of read-only derivations that
reuse existing formulas and iterate the existing content arrays generically. No existing
engine/economy/content/state code is modified, no gameplay `number` is introduced, the save
`version` is unchanged with no migration, the active screen stays ephemeral, and the
offline / no-tracking / reduced-motion / WCAG-AA / keyboard commitments are upheld. The smoke
test is updated (not weakened) to the new shell using documented ARIA anchors. No new
violations; Complexity Tracking stays empty.
