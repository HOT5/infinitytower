# Implementation Plan: UI Navigation Redesign

**Branch**: `014-ui-nav-redesign` | **Date**: 2026-06-24 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/014-ui-nav-redesign/spec.md`

## Summary

Replace the single-panel `MineScreen` layout — which overflows the 1280×720 stage and cuts off the Depleted button — with a sidebar-navigated multi-screen shell. A persistent left sidebar contains four entries (Mine, Inventory, Equipment, Market); each entry renders its dedicated screen in the main content area. The Mine screen retains only the vein display and the Mine/Depleted action button, fixing the overflow. Inventory, Equipment (renamed from Pickaxes), and Market become deliberate-visit screens reached via the sidebar. All existing gameplay logic, save data, and the top-bar remain unchanged. No engine or state store modifications required.

## Technical Context

**Language/Version**: TypeScript 5.5+ (strict mode)

**Primary Dependencies**: React 18.3, Vite 5.4, break_infinity.js 2.0 (no new dependencies required)

**Storage**: localStorage, versioned JSON saves — navigation state is **not persisted** (ephemeral `useState` in `App.tsx`)

**Testing**: Vitest 2.0 + @testing-library/react 16.0; jsdom

**Target Platform**: Web — fixed 1280×720 stage (feature 008 preserved), landscape-only rotation hint preserved (feature 008 FR-025)

**Project Type**: Web application — idle/incremental game (single-page, single-player, offline-capable)

**Performance Goals**: 60 fps UI; screen switch is a synchronous React state update — no animation transitions that block interaction (FR-005)

**Constraints**: Fixed 1280×720 stage; no new npm dependencies (ponytail rung 4); ponytail minimalism throughout; all existing smoke tests must pass after adaptation; save file schema unchanged

**Scale/Scope**: Pure UI refactor — ~4 new/modified `ui/` files, CSS additions to `styles.css`, one smoke test update; zero engine/content/state changes

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development | ✅ PASS | Spec exists at `specs/014-ui-nav-redesign/spec.md` |
| II. Data-Driven Content | ✅ PASS | Navigation is ephemeral React `useState("mine")` — no new content data entries needed |
| III. Decimal Everywhere | ✅ PASS | No new gameplay math; existing Decimal ops in `MarketScreen` and `MineScreen` are unchanged |
| IV. Determinism / Seeded RNG | ✅ PASS | No engine changes; resolver, market tick, and RNG state are untouched |
| V. Save Compatibility | ✅ PASS | Navigation state is explicitly ephemeral (spec §Assumptions); no migration needed |
| VI. Incremental Slices | ✅ PASS | P1 (sidebar shell + Mine screen with fixed Depleted button) is independently testable; P2 screens each testable separately |
| VII. Player-Respecting | ✅ PASS | Fixes a gameplay-breaking overflow; no dark patterns; all actions remain reachable |
| VIII. Obsidian Vault | ⏳ DEFERRED | Vault capture via `speckit.obsidian-mind.log-implement` required post-implementation (after_implement hook) |
| IX. Model-Tiered Agents | ✅ PASS | Plan authored at Opus tier; implementation tasks delegated to Sonnet tier |
| X. Ponytail Minimalism | ⚠️ GATE | Ponytail skill **MUST be active** for all implementation. Reuse existing `.shell-body` / `.nav-rail__*` CSS and existing components before adding any new code. Mark shortcuts with `ponytail:` comments. `/ponytail-debt` run required post-implementation. |
| XI. Composable Mining | ✅ PASS | No changes to `engine/`, `content/`, or the extraction pipeline whatsoever |
| XII. Frontend-Design Gate | ❌ **MANDATORY GATE — NOT YET CLEARED** | This feature changes component layout, screen structure, sidebar interaction pattern, and visual hierarchy across four screens. `/frontend-design` **MUST** be invoked before any component or CSS code is written. **Implementation MUST NOT start until the skill runs and produces a binding design decision.** |

**Post-Phase-1 re-check**: Constitution Check passes for planning purposes. Principle XII gate must be cleared at the start of the implementation phase (before any React/CSS work).

## Project Structure

### Documentation (this feature)

```text
specs/014-ui-nav-redesign/
├── plan.md              # This file
├── research.md          # Phase 0 — codebase analysis + all unknowns resolved
├── data-model.md        # Phase 1 — entities and component data contracts
├── quickstart.md        # Phase 1 — end-to-end validation guide
├── contracts/           # Phase 1 — component API contracts
│   ├── sidebar.md
│   ├── screens.md
│   └── swing-button.md
└── tasks.md             # Phase 2 output (NOT created by /speckit.plan)
```

### Source Code (affected paths)

```text
src/
└── ui/
    ├── App.tsx                         # MODIFY — add NavScreen state + sidebar + shell-body
    ├── styles.css                      # MODIFY — add sidebar active-state CSS; simplify mine-screen grid
    ├── screens/
    │   ├── MineScreen.tsx              # MODIFY — remove __mid row (Inventory + Market move out)
    │   ├── InventoryScreen.tsx         # NEW — store subscription root wrapping Inventory
    │   ├── EquipmentScreen.tsx         # NEW — store subscription root wrapping ToolPanel (renamed)
    │   └── MarketScreen.tsx            # NEW — store subscription root wrapping MarketPanel
    └── components/
        ├── Sidebar.tsx                 # NEW — four-entry nav rail
        ├── ToolPanel.tsx               # MODIFY — rename aria-label + heading "Pickaxes" → "Equipment"
        └── SwingButton.tsx             # MODIFY — rename label "Swing"→"Mine"; remove disabled={depleted}

tests/
└── smoke/
    └── app.test.tsx                    # MODIFY — update selectors for new screen structure + aria labels
```

**Structure Decision**: Single web application; all changes stay within `src/ui/`. No new packages, no backend, no build system changes.

## Complexity Tracking

> No constitution violations requiring justification. All changes are within the UI layer; the extraction engine, state store, and save schema are untouched.
