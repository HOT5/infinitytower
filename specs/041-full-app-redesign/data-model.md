# Phase 1 Data Model: Full App Redesign Mocks

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20

The mocks are static artifacts — this model defines the entities the
deliverable expresses, their fields, validation rules, and the state
transitions the mock interactivity depicts. No persistence exists; the
"entities" are authoring-time structures inside `_shared/` blocks and the
frozen snapshot they render.

## 1. Surface

One of the 11 covered screens. Hash-addressable (except the shell frame).

| Field | Type | Rule |
|---|---|---|
| `id` | kebab string | matches its hash route (`mine`, `inventory`, …, `admin`); shell has none (persistent frame) |
| `title` | string | tab/section label; game vocabulary, unslop-clean |
| `primaryQuestion` | string | the player question the surface leads with (FR-010) |
| `primaryVerb` | string | the dominant action (MINE, Sell everything, Smelt, Craft, Convert, Buy) |
| `systemAccent` | token key | one of the per-system accents from the accent map (FR-018) |
| `depictedStates` | string[] | states rendered: normal + blocked/empty variants with exit guidance (FR-012) |
| `sourceScreen` | path | current game screen the mock is faithful to (`src/ui/screens/*.tsx`) |
| `route` | string | `#<id>`; `settings`/`dialogs`/`admin` open as overlay/stacked over the current surface |

**Coverage invariant**: all 11 inventory surfaces are represented — surfaces
1–7 as tab routes, 8 (shell/top bar) as the persistent frame on every route,
9 (settings overlay), 10 (dialogs), 11 (dev admin, marked dev-only).

## 2. DesignToken

Declared once in `_shared/blocks/tokens.css`, applied everywhere (US5 SA3).

| Field | Value / rule |
|---|---|
| Anchors | `--bg: #0a0e18`, `--cyan: #58c4dd`, `--violet: #9d7bd8` — non-negotiable (FR-015) |
| Derived tints/shades | allowed; every derived value traces to an anchor (backdrop sampling resolves to `#0a0e18` or a tint/shade of it — US3 SA1) |
| Accent map | 7 gameplay-system accents (mine, inventory, tools, trade, furnace, research, shell) derived from the anchors: hue position between cyan and violet + lightness/saturation steps; exact hex set by the `/frontend-design` gate (design-record.md) |
| Type scale | IBM Plex Mono sole family (FR-016); scale via size / weight / letter-spacing; roles: hero counter, section title, row label, row value, caption, guidance |
| Glow recipe | `text-shadow` layer stack + `font-variant-numeric: tabular-nums` for glowing tabular counters (FR-017) |
| Ring recipe | ring-gauge geometry (SVG `stroke-dasharray` or conic-gradient — gate decides); fill bound to vein-remaining state (FR-009, SC-005) |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` degrades glow pulse / float animations to static styling, no information lost (FR-022) |

**Validation**: sampled computed styles on every route match the anchors
(SC-004); no token value is used inline where the token exists.

## 3. MidGameSnapshot

The single coherent fictional progression state all surfaces render (edge
case "State coherence"; FR-013). Frozen — every surface tells the same story.

| Field | Source of truth | Fidelity rule |
|---|---|---|
| `credits` | wallet chip + Market haul value + costs | compact notation per `src/lib/format.ts` rules (K/M/B/T… suffixes, scientific ≥ 1e33); plausible mid-game magnitude |
| `researchPoints` | RP chip + Research conversion row (`tuning.researchConversion` bundle in `src/content/mining.ts`) | conversion row states the real bundle numbers |
| `miningLevel` + `xp` | status strip + Mine XP bar (`tuning.miningXpPerUnit`) | same level/XP on every surface that shows it |
| `unlockedShafts` | Mine shaft selector (3 tier shafts: free starter / 75 cr / 2500 cr + research gate) | locked shafts name their unlock (FR-012) |
| `activeVein` | Mine vein panel | ore channels from `OreType` ids/names in `src/content/mining.ts`; remainder drives ring fill + micro-sim |
| `carriedOre` | Inventory grid + Market haul | only channels the active shaft's veins can yield; quantities ≤ backpack capacity |
| `backpack` | Inventory capacity meter | `backpackStarterCapacity`-derived cap + owned upgrades; capacity-upgrade buys show real prices |
| `heldBars` | Inventory bars chips | bar ids/names from content (9 bars); only bars the smelt queue/recipes can produce |
| `equippedPickaxe` + `ownedPickaxeIds` | Equipment hero + 8-tier ladder (`PickaxeTier` content) | yield/hardness/density/durability values trace to content; research-locked tiers are NOT advertised as craftable (US2 SA5) |
| `rigs` | Shop rows (4 rig tiers) + Equipment management + Inventory robot backpacks | owned rigs identical across surfaces; an idle rig depicts its "assign a shaft" guidance |
| `smeltQueue` + `recipes` | Furnace (3 furnace tiers, 9 research-gated recipes, 9 bars) | queue progress bars + countdowns frozen; short recipes state how much input ore is missing (US2 SA4); locked recipes name the research prerequisite |
| `researchNodes` | Research tree (5 nodes) | completed / available / locked states; locked nodes name missing prerequisites (US2 SA3) |
| `marketPrices` | Market 49 ore rows + 9 flat-price bar rows | names from content `OreType.displayName`; prices within authored `sellPriceMin/Max` bounds; 30-minute update countdown frozen |
| `marketCountdown` | Market header | frozen static text (e.g. "18:24 to refresh") |

**Validation rules**: (1) every name/number in the snapshot traces to
`src/content/mining.ts` or the current screens' labels; (2) no placeholder or
lorem copy anywhere (FR-013); (3) cross-surface consistency — the same wallet,
haul, rigs, queue appear identically on every surface; (4) compact notation
never overflows a row at 320 px (edge case "Absurdly large numbers").

The exact numeric values are authored at implement time within the content's
bounds; the tasks step pins them into the surface fragments. The implementer
reads `src/content/mining.ts` (the single source of truth) — never invents a
name or price outside it.

## 4. LogoConcept

Presented on `logo.html`; concept checkpoint stops before any kit work
(FR-021, SC-008, US4).

| Field | Rule |
|---|---|
| `id` | `concept-a/b/c` — three distinct candidates, maximally different (≥ 2 mark types) |
| `name` | short label; combat-gate clean |
| `idea` | exactly one sentence, rooted in the game's subject (depth → singularity); not a catalogue of mining clichés (US4 SA2) |
| `svg` | master in `_shared/logo/`, `viewBox="0 0 256 256"`, no live `<text>`, no rasters/filters; passed `svg_audit.py` |
| `smallSizeTest` | rendered at true 64/32/16 px, legible at 16 px (US4 SA1, SC-008) |
| `oneColour` | viable in one colour (greyscale test passed) |
| `paletteVariant` | palette-compatible on `#0a0e18` (cyan/violet anchor variants) |
| `recommended` | exactly one concept carries the stated recommendation |

**Validation**: `svg_audit.py` clean; `preview_sheet.py` size ladder passed;
checkpoint message (per the skill's chat format) delivered through the
coordinator with the kit offer — **no kit is built this cycle**.

## 5. MockPage

| Field | Rule |
|---|---|
| `file` | `index.html` (complete set) or `logo.html` (concepts) — both committed |
| `selfContained` | all CSS/JS/fonts inlined; zero external or relative subresource references (binding constraint, FR-001); `data:` URIs and inline `<style>/<script>/<svg>` only |
| `fonts` | base64 `@font-face` for IBM Plex Mono 400/600 (+700 only if the design record requires) |
| `routes` | index: the 10 hash routes of §1; logo: none (single presentation) |
| `build` | output of `build.mjs` from `_shared/blocks/` — pages are never hand-edited after the build; edits go to blocks, then rebuild |

## State transitions (mock interactivity)

```
route graph (index.html)
  #mine ←tabs→ #inventory #equipment #shop #market #furnace #research
  any surface --gear--> #settings (overlay)
  #settings --reset progress--> reset-confirmation dialog (overlay)
  #settings --export--> export dialog (read-only code)
  #settings --import--> import dialog (+ error state)
  #settings --admin panel--> #admin (dev-only marker)
  #dialogs  → all three dialog states stacked (review view)
  empty/unknown hash → #mine

Mine micro-sim (only simulated state; display-only, authored fixed deltas)
  idle → tap MINE → vein remainder −Δ → ring fill decreases →
         yield float + credits/XP tick → remainder ≤ 0 →
         depleted state: MINE blocked, Resurvey exit guidance shown
```

All other transitions (locked→unlocked, empty→filled) are **depicted as static
variants with guidance**, not simulated (R3).