# Implementation Plan: Designer UI Mockup — Steam Shell Reproduction

**Branch**: `HOT5/118-designer-ui` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

Reproduce the designer's agreed Steam-shell mockup — six-tab rail (Forest first, Inventory
last), top-right Settings chip, desktop 65/35 split with a persistent live scene column on
the right, code-drawn 192px outpost map, pixel-forge chrome — over the existing shell without
touching game logic. All work lands in `src/ui/` plus test updates: `SteamMvpScreen` is
restructured (tab order, scene column, Inventory tab, quick-stock and production-lane
deletion), two new code-drawn art modules join the existing scene modules (outpost map, pixel
icons/plates), and the `.steam-screen` CSS block is reskinned to the design tokens and the
959/470/365 breakpoints. Engine, content, save schema and the frozen 115/116/117 scene art
contract stay untouched (FR-021, SC-005).

## Technical Context

**Language/Version**: TypeScript (strict), React 18, Vite

**Primary Dependencies**: none added — plain Canvas 2D + React per project convention;
break_infinity.js only via `src/lib/decimal.ts` (wallet/ledger render existing Decimals via
`toString`, unchanged)

**Storage**: none — save schema v21/v22 frozen; tab selection stays session-only React state

**Testing**: Vitest (CI-only per owner policy); update `tests/unit/ui/SteamMvpScreen.test.tsx`
and `tests/smoke/steam-mvp.test.tsx` (research R10); combat-word smoke gate must stay green

**Target Platform**: desktop web ≥960px + phone widths (390/470/365 breakpoints)

**Project Type**: web game, single screen (`SteamMvpScreen`); coal-era `MineScreen` out of scope

**Performance Goals**: 60 fps UI; outpost map follows existing scene-loop discipline
(baked terrain, rAF, hidden-document + reduced-motion settle)

**Constraints**: FR boundaries — no engine/content/save edits; frozen scene art (115/116/117);
no code comments anywhere (FR-023, owner rule); design values transcribed from the read-only
mockup, art re-drawn in code (D6)

**Scale/Scope**: one screen, ~4 UI files modified, 2–3 new UI modules, 2 test files updated

## Constitution Check

*Gate: passed pre-Phase 0; re-checked post-Phase 1 below.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven | PASS — spec FINAL (e9f920a), this plan is SDD step 2 of 4; no later steps run here |
| II. Data-Driven Content | N/A — no content changes; `src/content/` untouched (FR-021) |
| III. Decimal Everywhere | PASS — no new gameplay quantities; wallet/ledger keep reading existing Decimals unchanged |
| IV. Deterministic Engine | PASS — engine untouched; outpost map draws from read-only state, no RNG introduced |
| V. Save Compatibility | PASS — no schema bump, no migration; tab selection session-only; v21/v22 saves load unchanged |
| VI. Incremental Slices | PASS — P1 (US1 nav + US2 scene column) is a playable increment without the reskin; P2 (US3 chrome, US4 phone) layers over it |
| VII. Player-Respecting | PASS — goals stay visible (D2); quick-stock retirement keeps all numbers in wallet + ledger (D3) |
| VIII. (retired) | N/A — Feature Ledger updated post-implement per workflow gate 4 |
| IX. Model-Tiered Delegation | PASS — plan/verify at orchestrator tier; implementation routes to Sonnet tier; gate commands to Haiku tier |
| X. Ponytail | PASS — see note below |
| XI. Composable Extraction / no combat | PASS — resolver untouched; no combat vocabulary in any new UI text (smoke gate stays green) |
| XII. Skill Gates | PASS — recorded for implement (see gate plan below) |
| XIII. Power Allocated / goals visible | PASS — no gameplay change; Quest Book + goals visible on every tab (D2, FR-008) |

**Principle X note (ponytail vs FR-023)**: the owner's no-comments rule outranks the
`ponytail:` comment convention — implement resolves every simplification immediately instead
of deferring with a comment, then runs `/ponytail-debt` (finds nothing; SC-006). Ladder
application: reuse existing canvas art modules and CSS-order stacking instead of new
abstractions; the only new code is the two design-port modules and the scene-column restructure.

**Skill gates recorded for implement (Constitution XII + v3.1.1 named gates)**:
`/frontend-design` runs before ANY visual code; `/pixelorama` before drawing the outpost map
and icon/plate art in code; `/web-game-playtest` for the verification pass (text-only
verdict, desktop + mobile widths, owner rule); `/ponytail-debt` after implementation;
`/speckit-git-commit-push` after commit.

**Post-design re-check**: no violations introduced by research/data-model/contracts — the
design adds no state, no dependencies, no engine seam changes. Complexity Tracking stays
empty.

## Project Structure

### Documentation (this feature)

```text
specs/118-designer-ui/
├── plan.md              # This file
├── research.md          # Phase 0 — source grounding R1–R11
├── data-model.md        # Phase 1 — UI-only entity shapes
├── quickstart.md        # Phase 1 — V1–V5 validation scenarios
├── contracts/
│   └── ui-shell.md      # Phase 1 — binding shell contract (no comments, FR-023)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/ui/
├── screens/SteamMvpScreen.tsx        # MODIFY — tab rail order/rename, header Settings chip,
│                                     #   scene column, Inventory tab, delete quick-stock +
│                                     #   production lanes, collapse narrow JSX branch
├── styles.css                        # MODIFY — .steam-screen reskin: palette tokens, square
│                                     #   bevel panels, plate buttons, segmented progress,
│                                     #   breakpoints 959/470/365 (drop stale 900/688)
├── components/OutpostMap.tsx         # NEW — 192×192 outpost scene component (canvas + rAF,
│                                     #   hidden/reduced-motion settle, installed-equipment props)
├── components/outpostMapArt.ts       # NEW — code-drawn terrain/roads/trees/buildings/smoke
│                                     #   ported from the mockup per D6
├── components/PixelIcon.tsx          # NEW — 10×10 mask icons + palette + plate mount
│                                     #   (mark, wallet, tabs, row names, tool stamps)
└── (ForestScene.tsx, VeinField.tsx, forestSceneArt.ts, veinFieldArt.ts — UNTOUCHED,
     moved only by their parent screen's JSX)

tests/
├── unit/ui/SteamMvpScreen.test.tsx   # MODIFY — overview-composition block → Forest-default
│                                     #   + Inventory tab; vein-loop tests unchanged (R10)
└── smoke/steam-mvp.test.tsx          # MODIFY — 65/35 grid + new order rules (R10)

UNTOUCHED (FR boundaries): src/engine/**, src/content/**, src/state/**, src/lib/**
```

**Structure Decision**: single-project web app; all changes inside the existing `src/ui/`
layer. New modules follow the established art-module convention (`ForestScene` +
`forestSceneArt`, `VeinField` + `veinFieldArt`): `OutpostMap` + `outpostMapArt`. Pixel icons
and the plate mount are one small module (`PixelIcon.tsx`) — icons are React-rendered, plates
mount once as data-URL custom properties per the mockup's `mountForgedControls` mechanism.
No component-library, no image assets.

### Change map (spec requirement → module)

| Requirement | Where | Disposition |
|-------------|-------|-------------|
| FR-001 tab order/rename/default | `SteamMvpScreen.tsx` `SCREEN_TABS`, `ScreenTab`, tab state | restyle+reorder; ARIA handler untouched |
| FR-002 Inventory tab = ledger only | `SteamMvpScreen.tsx` `#inventory` panel; lanes deleted | production lanes DELETED (research R7); ledger MOVED from `stockPanel` |
| FR-003 Settings top-right every tab | `SteamMvpScreen.tsx` header + dropdown | MOVED from aside; handlers (`handleExport` etc.) unchanged |
| FR-004 65/35 split + mobile stack | `styles.css` `main` grid + order rules; JSX branch collapsed | restyle; CSS-order replaces `useNarrowLayout` branch (R2) |
| FR-005 scene column scenes | `SteamMvpScreen.tsx` scene JSX; `OutpostMap.tsx` NEW | ForestScene/VeinField MOVED (frozen); outpost map NEW (code-drawn 192px) |
| FR-006 status caption ladder | `SteamMvpScreen.tsx` pure derive fn | NEW read-only derivation; no new state |
| FR-007 quick-stock retired | `SteamMvpScreen.tsx` + `styles.css` | DELETED entirely (R6) |
| FR-008 goals visible | `SteamMvpScreen.tsx` quest/goals JSX placement | RELOCATED under scene (desktop) / after scene (mobile) |
| FR-009 wallet tokens | `SteamMvpScreen.tsx` header wallet | glyph→icon swap only; ids/values KEEP (R8) |
| FR-010 keyboard/ARIA rail | `SteamMvpScreen.tsx` nav handler | UNCHANGED; Home/End follow new order |
| FR-011–FR-018 chrome | `styles.css` `.steam-screen` block; `PixelIcon.tsx` | RESTYLE: palette, square bevels, plates, icons, segmented progress, Excalifont headings, notices; reduced-motion/hidden pauses KEEP |
| FR-019–FR-020 phone | `styles.css` breakpoints | 959/470/365 rules; icon-over-label rail; ≥44px targets KEEP |
| FR-021–FR-023 preservation | — | engine/content/save untouched; zero comments |
| FR-024 verification | quickstart V1–V5 | web-game-playtest text-only, desktop + 390px |

### Deleted vs moved vs restyled (grounded inventory)

- **DELETED**: quick-stock strip + `quickEntries`/`quickChanges` machinery; overview
  production-lane constants, row lists, `phaseText`/`steamRateText`/`manualLaneText`,
  `awaitingIds` gating, `#overview`-scoped CSS, `useNarrowLayout` + narrow JSX branch,
  text glyphs `⚒ ◆ ◇ ⬢ ⬡`, stale 900/688 CSS blocks.
- **MOVED** (behavior frozen): ForestScene, VeinField (panels → scene column); stockpile
  ledger (aside → Inventory tab); Quest Book + Quest goals (aside → under scene); Settings
  panel (aside → header dropdown); stock-jump handler (open-details → select Inventory tab).
- **RESTYLED**: `.steam-screen` palette + panels + buttons + progress + notices + rows;
  header bar; tab rail visuals.
- **NEW**: `OutpostMap` + `outpostMapArt`, `PixelIcon` (icons + plate mount), caption derive
  fn, `#inventory` tabpanel wrapper.

## Complexity Tracking

None — no Constitution Check violations to justify.