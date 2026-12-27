# Implementation Plan: Mine — Ore List Scroll

**Branch**: `HOT5/149-mine-ore-scroll` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Bound the Mine tab's growing ore/vein list (`#vein-list`) with **pure CSS**: one bounded-scroll rule on the existing container (`max-height` + `overflow-y: auto` + `scrollbar-width: thin`, house-style id selector alongside the `#mine-controls` rules), plus a `min-width: 660px` override because the compact-row metrics change at that breakpoint. The "more than three rows" trigger **emerges for free**: with three rows or fewer the content sits under the bound, so no scrollbar appears and no space is reserved (a `max-height` never reserves) — zero JS, zero conditional classes, zero TSX changes.

The bound height is a per-breakpoint px constant derived from the current compact-row metrics (44px button min-height + 14px padding-block + 1px border-top ≈ 59px minimum, taller when copy wraps or a reason line shows; shorter two-column copy at ≥660px). The implement step locks the numbers after headless measurement at the reference widths; verification re-measures so row-metric drift is caught (FR-003). Keyboard reachability rides native focus auto-scroll — Tab onto a row button scrolls it into view inside the region; no `tabindex`, no new ids, no focus trap.

The whole feature is **one source file** (`src/ui/styles.css`, ~6 added lines) plus **additive test assertions** in the two frozen sweep files (`tests/unit/ui/SteamMvpScreen.test.tsx`, `tests/smoke/steam-mvp.test.tsx`). Zero TSX/engine/content/state/save changes. Decision trail in [research.md](./research.md); DOM contract in [contracts/ui-contract.md](./contracts/ui-contract.md).

## Technical Context

**Language/Version**: TypeScript (strict) on React 18 + Vite (existing stack; no changes — the shipping diff is CSS + tests only).

**Primary Dependencies**: none added. The mechanism is native CSS overflow (`max-height`/`overflow-y`/`scrollbar-width`), the established `.summary` precedent (`styles.css:1122,1140`) reused verbatim in spirit. No JS measurement in the shipping path (ponytail ladder rung 4: native platform feature before code).

**Storage**: unchanged — steam v22 (`STEAM_SAVE_KEY`) / coal v21 (`SAVE_KEY`); no migration, no schema touch, no state to persist (the bound is CSS).

**Testing**: Vitest, **CI-only per owner policy**. jsdom has no layout, so overflow measurement cannot live in jsdom tests: CSS rules are asserted via the existing `steamStyles` raw-text `toContain` precedent (smoke `:113-134`), structural non-mutation via additive unit assertions (seeded multi-row states), and the real `scrollHeight`/`clientHeight`/focus measurements to the FR-010 headless DOM verification. Local gates: typecheck + lint + build only.

**Target Platform**: web, reference viewports 320/390/1440 (the #108 validation profiles; established contract widths 959/470/365 also respected). Rows must not overflow horizontally (`minmax(0,…)` + `overflow-wrap: anywhere` verified today); 44px touch targets from the global `.button` rule (`styles.css:1363-1366`) untouched.

**Project Type**: single web app, four-layer architecture `content/ → engine/ → state/ → ui/` — this diff lives entirely in `ui/` (one stylesheet) and `tests/`.

**Performance Goals**: none beyond existing — all rows keep rendering (worst case 120 DOM rows; a height bound, not virtualization). The bound actually helps: `section#mine` stops growing proportionally with the row count.

**Constraints**: zero code comments anywhere (owner rule — supersedes the `ponytail:` comment convention for this diff); frozen contracts 116/118/143/144/145 preserved; verification DOM-only (no screenshots, no image reads at any step); `designs/` read-only; npm only; no new ids (smoke id-uniqueness `:131-132`); no inline styles (smoke reduced-motion `:163-174`); no new player-facing copy; no combat words (smoke combat-regex gate).

**Scale/Scope**: 1 source file (~6 lines added, 0 deleted), 2 test files (additive assertions only), 0 TSX lines changed unless the research D3 fallback fires (documented, not expected). The largest single decision is the bound derivation (research D2).

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Spec-Driven | ✅ | Plan follows the approved spec (e1f2553); the spec-deferred plan decisions (bound derivation, keyboard mechanism, test split) are recorded in research D2/D3/D4 with rationale. |
| II. Data-Driven Content | ✅ | Zero content diff — no tool/node/ore/recipe data exists or changes; the vein list is presentation. |
| III. Decimal Everywhere | ✅ | No numeric code added; the bound is a CSS constant, not a gameplay quantity. Vein counters/yields untouched. |
| IV. Deterministic Engine | ✅ | Zero engine diff. No `Math.random()`/`Date.now()` anywhere in the new code (which is CSS + tests). |
| V. Save Compatibility | ✅ | No schema change (v21/v22), no migration; old saves load unchanged and the bound applies to restored rows (CSS rebuilds from state; nothing to persist). |
| VI. Incremental Slices | ✅ | US1 (bounded scroll) is the P1 slice; US2 (controls/reachability) rides it; US3 (contract invariance + sweep) is the verification half — all independently testable. |
| VII. Player-Respecting | ✅ | The list stays fully reachable (scroll + keyboard); controls and the always-available Dig stone row stay visible in normal flow (145 contract); no affordances removed. |
| VIII. (RETIRED) | ✅ | n/a — knowledge lives in the Feature Ledger. |
| IX. Model-Tiered Delegation | ✅ | Planning done at coordinator tier; the tasks step should route the (small, unambiguous) CSS+test implementation to Sonnet tier and gate runs to Haiku tier. |
| X. Ponytail | ✅ | Active for implement. Ladder lands at rung 4 — native CSS overflow covers the entire feature; rung 6 never reached (no code written). The `.summary` bounded-scroll precedent is reused (rung 2: pattern already in this codebase). No new dependency, no new component, no JS. `/ponytail-debt` runs after implement — it will find zero comments by design: the owner's no-comments rule supersedes the `ponytail:` convention for this diff. |
| XI. Composable Extraction | ✅ | Zero resolver/engine diff; the scroll region wraps existing rows only; no combat text anywhere in new strings. |
| XII. Frontend-Design Gate | ✅ | `/frontend-design` runs as the **first implement task**, before any CSS — structurally (row-metric review against the compact-row rules and the `.summary` precedent, against `contracts/ui-contract.md`), never visually (owner removed vision; no screenshots, no image reads at any step). The gate confirms the D2 derivation and D3 keyboard decision. |
| XIII. Power Allocation / visible goals | ✅ | Nothing about power allocation or era goals changes; no timers, no buried objectives — the ore list becomes visible-without-page-stretch, which serves the "objectives always visible" spirit. |

Post-Phase-1 re-check: data-model, contracts, and quickstart introduce no violations — no new dependencies, no state/save changes, no engine/content edits, no combat surface, no TSX churn (barring the documented D3 fallback), no new ids. **Gate passed.**

## Project Structure

### Documentation (this feature)

```text
specs/149-mine-ore-scroll/
├── plan.md              # This file (/speckit-plan command output)
├── research.md          # Phase 0 output — decisions D1–D5
├── data-model.md        # Phase 1 output — row metrics + bound constants
├── quickstart.md        # Phase 1 output — validation guide (CI-only tests, DOM-only measurements)
├── contracts/
│   └── ui-contract.md   # Phase 1 output — region CSS/DOM contract + frozen-contract checklist
├── checklists/
│   └── requirements.md  # from the specify step (unchanged)
└── tasks.md             # Phase 2 output (/speckit-tasks command — NOT created by /speckit-plan)
```

### Source Code (repository root)

```text
src/
└── ui/
    └── styles.css        # ONLY source file changed: #vein-list bounded-scroll rule
                          # (+ min-width: 660px bound override), house-style id selectors

tests/
├── unit/
│   └── ui/
│       └── SteamMvpScreen.test.tsx   # additive: multi-row seed → rows render/order, container
│                                     # non-mutation, #mine-actions stays single-button
└── smoke/
    └── steam-mvp.test.tsx            # additive: steamStyles raw-text assertions for the new rules

# Explicitly NOT touched: src/ui/screens/SteamMvpScreen.tsx (barring the research D3 fallback),
# src/content/, src/engine/, src/state/, src/lib/, src/ui/components/, designs/
```

**Structure Decision**: single web app; the change is presentation-layer-only per the four-layer flow. CSS belongs in the existing `styles.css` beside the `#mine-controls`/`#vein-counter` id rules (`:1220-1222`) — no new files in `src/`.

## Complexity Tracking

No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |