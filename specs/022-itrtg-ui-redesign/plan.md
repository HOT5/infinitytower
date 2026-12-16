# Implementation Plan: ITRTG-Style UI Redesign

**Branch**: `HOT5/itrtg-redesign` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

**Input**: [spec.md](./spec.md) + [design-notes.md](./design-notes.md) (Principle XII gate output — binding)

## Summary

Replace the "Emerald Glass" theme with the "Charcoal Forge" dark panel aesthetic across all five screens, the shell topbar, and the settings dialog. Fill dead space on Mine (operations column), Equipment (full pickaxe ladder), and Shop (dense stat rows). Replace big "?" undiscovered cards with compact silhouette tiles. Add rarity accents + hover/focus tooltips to all item surfaces, wire the existing-but-dead swing animation, add cost-progress bars, and delete ~1000 lines of dead legacy CSS (pre-pivot combat/tower/skills blocks, hidden tallies/bars). Pure presentation: `src/ui/` only.

## Technical Context

**Language/Version**: TypeScript (strict), ES2022; React 18 functional components; Vite 5.

**Primary Dependencies**: Existing only — React, Vite, break_infinity.js, Playwright (devDep, used for before/after screenshots via system Edge `msedge` channel). **Zero new deps.**

**Storage**: localStorage save schema — **unchanged**. No migration. No state reads beyond what screens already read.

**Testing**: Vitest suite is CI-only per owner policy (not run locally). Local gates: `npm run typecheck`, `npm run lint`, `npm run build`. All test-asserted DOM contracts preserved byte-identical (see contracts/ui-theme.md §Test contracts).

**Target Platform**: Web, fixed 1280×720 stage with JS fit-scale (unchanged).

**Project Type**: Single front-end project; change confined to layer 4 (`src/ui/`) + one new presentational helper module.

**Performance Goals**: No new computation in render paths beyond O(n) rarity lookups over shipped content counts (≤15 ores, ≤7 pickaxes, ≤4 miners). 60fps preserved; animations are compositor-friendly (transform/opacity) except bar widths (existing pattern).

**Constraints**: No scrollbars at 720h with shipped content. No new font/network requests. No new `!important`. `styles.css` net line reduction.

**Scale/Scope**: ~16 files touched (1 CSS rewrite/surgery, ~8 TSX files, 1 new `rarity.ts`, icons extended). Screenshots committed under `specs/022-itrtg-ui-redesign/screenshots/`.

## Constitution Check

| # | Principle | Status | Notes |
|---|-----------|--------|-------|
| I | Spec-Driven Development | ✅ | This spec package precedes implementation. |
| II | Data-Driven Content | ✅ | Rarity derives from existing authored fields; mapping lives in `src/ui/` (presentation), not content. No engine branch. |
| III | Decimal Everywhere | ✅ | All values still formatted via `formatInt`/Decimal; cost-progress ratio uses the existing UI-only `Decimal.toNumber()` pattern from 019. |
| IV | Deterministic Engine | ✅ | No engine code touched. |
| V | Save Versioning | ✅ | No save schema change. |
| VI | Independently-Shippable Slices | ✅ | 7 user stories; P1 stories (density, rarity, undiscovered) ship the MVP. |
| VII | Player-Respecting Design | ✅ | Denser, more legible, more feedback. No dark patterns; tooltips are enrichment, primary stats stay on card faces. |
| VIII | claude-mem | ✅ | Decision/pattern memory added post-implement (workflow step). |
| IX | Model-Tiered Delegation | ✅ | Single worker executes; no delegation needed. |
| X | Ponytail (NON-NEGOTIABLE) | ✅ | CSS-only tooltips (no portal lib); rarity = one pure mapping module; icons = inline SVG paths; dead-CSS deletion over new overrides. `ponytail:` comments introduced where a ceiling exists; resolved by `/ponytail-debt` post-implementation. |
| XI | Composable Extraction | ✅ | No resolver/stage/extraction code; no combat vocabulary (smoke regex gate respected). |
| XII | Frontend-Design Gate | ✅ | `/frontend-design` invoked; design-notes.md produced and binding. |

**Result**: Pass.

## Project Structure

### Documentation (this feature)

```text
specs/022-itrtg-ui-redesign/
├── spec.md
├── plan.md            (this file)
├── tasks.md
├── design-notes.md    (Principle XII gate output — binding)
├── checklists/
│   └── requirements.md
├── contracts/
│   └── ui-theme.md    (DOM/aria/text contracts + test-contract preservation)
└── screenshots/
    ├── before-{mine,inventory,equipment,shop,market}.png
    └── after-{mine,inventory,equipment,shop,market}.png
```

### Code (touched)

```text
src/ui/
├── styles.css                  (rewrite theme section + delete dead legacy — biggest diff)
├── App.tsx                     (topbar wallet-chip icons; markup only)
├── screens/
│   ├── MineScreen.tsx          (operations column markup; layout classes)
│   ├── InventoryScreen.tsx     (untouched — Inventory.tsx carries the change)
│   ├── EquipmentScreen.tsx     (ladder grid markup)
│   ├── ShopScreen.tsx          (dense row stats; layout classes)
│   └── MarketScreen.tsx        (untouched — MarketPanel.tsx carries the change)
└── components/
    ├── rarity.ts               (NEW — presentation-only rarity mapping)
    ├── icons.tsx               (add CoinIcon, IngotIcon; keep existing)
    ├── OreIcon.tsx             (unchanged API; optional silhouette prop for undiscovered tiles)
    ├── Inventory.tsx           (item cards + tooltips + compact undiscovered strip)
    ├── EquipmentScreen helpers (ladder cards inline in EquipmentScreen.tsx)
    ├── AutoMinerCard.tsx       (tooltip markup; classes kept)
    ├── MarketPanel.tsx         (tooltip markup; price text format kept)
    ├── SwingButton.tsx         (wire swinging animation class)
    ├── VeinPanel.tsx           (rarity accent classes on channels; props unchanged)
    ├── Sidebar.tsx / ToolPanel.tsx  (UNTOUCHED — dead-but-tested components)
```

## Risk Analysis

| Risk | Mitigation |
|------|------------|
| Breaking a CI-only test contract (tests not run locally) | contracts/ui-theme.md lists every asserted selector/text verbatim; diff review checks each; class names preserved wherever asserted. |
| Combat-regex gate on new copy | New strings reviewed against the regex list (HP/attack/defen[cs]e/enemy/skill/dao/spirit stones/tower/floor/zone) before commit. |
| Tooltip clipping at stage edges | `.tip--below` variant for bottom rows; max-width 260px; centred with clamp via `left:50%; translateX(-50%)` inside a relative card. |
| CSS rewrite regressions on untouched screens | Settings dialog + ui-size controls restyled but structurally kept; verified in after-screenshots. |
| "Equipped" text-count contract | Only the shop row pill renders the word; ladder tag lives on Equipment screen (never co-mounted). Documented in contract. |

## Development Order

See tasks.md. Screenshots **before** any code change (clean tree), then implement T-groups in order, then gates, then **after** screenshots, then ledger + PR.