# Implementation Plan: Full App Redesign — Singularity UI Mocks (v2)

**Branch**: `HOT5/041-redesign` | **Date**: 2026-12-20 · **Revised**: 2026-12-20 (v2 — hub-map paradigm) | **Spec**: [spec.md](./spec.md)

## Summary

Mocks-only deliverable: the **hub-map** UX redesign + Singularity visual layer
for Infinity Miner, shipped as self-contained phone-friendly HTML mock pages
under `docs/mocks/041/` covering all 11 inventoried surfaces, plus a logo
concept presentation at the skill's checkpoint. Nothing under `src/` changes
(FR-005); no PR without owner approval (FR-006). The v1 cycle completed on this
branch but the owner rejected its tab-strip UX direction; v2 replaces the
navigation paradigm and keeps everything still binding (palette, motifs,
deliverable properties, scope, mid-game snapshot).

Technical approach (research [research.md](./research.md), v2 revisions R1/R3/R4/R8–R10):

1. **Two committed pages, v1 files replaced in place (R10)** — `index.html`
   (home = hub map; all 7 zone panels + utility overlays/routes) and
   `logo.html` (concept presentation, block unchanged). Every page stays
   strictly self-contained: all CSS, JS, fonts inlined; zero external or
   relative subresource references — one artifact link per file, works over
   `file://` and offline.
2. **Hub map (R8)** — gameplay zones as nodes on a connected map: HTML node
   `<button>`s positioned from one coordinate table over an inline-SVG elbow
   edge layer (central spine, no crossings at 320 px), descent-framed station
   map default (Mine at the surface, strata bands darkening downward). Nodes
   show state at a glance — accent ring, alert word, one-line progress hint
   derived from the same snapshot the panels render (FR-014). Navigation BY
   SPACE, never by menu: no tab rails anywhere (FR-010).
3. **Zone panels = pushed views (R9)** — tapping a node opens the zone panel
   (map hidden, status strip stays fixed on top); a persistent back control
   returns to the map. Panel header: back breadcrumb + zone title in the
   system accent. The Mine panel hosts the ring-gauge hero action (motif
   relocated per FR-009). Modal overlays stay modal: settings sheet, dialogs.
4. **Assets (R2, carried)** — base64-inlined IBM Plex Mono woff2 (400/600),
   inline-SVG icons only, Singularity tokens declared once per file in
   `tokens.css` blocks (anchors `#0a0e18` / `#58c4dd` / `#9d7bd8`, per-system
   accent map, type scale, glow + ring recipes).
5. **Interactivity (R3, revised)** — vanilla view router (map↔panel, ~40
   lines), tap-opened popovers, Market's ore/bar views as stacked sections
   (sub-tabs forbidden), one simulated state: the Mine micro-sim inside its
   panel (vein remainder, ring fill, ore floats, XP/backpack tick — wallet
   frozen per game fidelity, v1 tasks Note B). Everything else is the frozen
   mid-game snapshot; no `Math.random()`, no live clocks.
6. **Data fidelity (carried)** — v1 tasks Appendix A snapshot stays binding
   (content fidelity is paradigm-neutral): 49 ore channels, 9 bars, 9 recipes,
   8 pickaxe tiers, 4 rig tiers, 3 shafts, 5 research nodes; compact notation
   mirrors `src/lib/format.ts`. Map-node badges derive from the same values.
7. **Verification (R4, revised)** — `_shared/verify.mjs`: Playwright walk over
   `file://` asserting the contract in
   [contracts/mock-page-contract.md](./contracts/mock-page-contract.md):
   node-tap→panel→back walk, deep links, zero external requests, zero console
   errors, no overflow at 390/320 px on map and panels, ≥ 44 px targets
   including nodes, token sampling, ring gauge in the Mine panel, **structural
   forbidden-pattern check** (no tablist/tab-strip/sub-tab/hover-only DOM,
   SC-008), combat-regex + unslop text scans.
8. **Copy + brand passes (R5/R6, carried)** — `/unslop` over all drafted copy
   before verification; `/frontend-design` gate (Principle XII) before any
   markup — T0 revises `design-record.md` for the map paradigm; `/logo-design`
   fast-track unchanged (logo.html block carries over).

## Technical Context

**Language/Version**: HTML5 + vanilla ES2020 JS + CSS3 for the mocks (no
TypeScript, no framework, no bundler — pages are authored artifacts). Repo
tooling unchanged (TypeScript strict + React/Vite for `src/`, untouched).

**Primary Dependencies**: NONE new. Reused: `playwright` ^1.61 devDependency
(chromium present locally), node stdlib for `build.mjs`/`verify.mjs`, IBM Plex
Mono latin-subset woff2 already committed under `_shared/fonts/` (~40 KB
base64 for 400/600), logo-design skill scripts (dependency-free Python, run
with `python` on Windows), `/unslop` and `/frontend-design` skills.

**Storage**: N/A — static files under `docs/`. No persistence in the mocks;
the save schema is untouched; zero diff outside `docs/` + `specs/` (FR-005).

**Testing**: No Vitest tests (no `src/` change; suite stays CI-only per owner
policy). Feature verification is the owner-mandated Playwright walk (FR-023/
FR-024), run locally via `node docs/mocks/041/_shared/verify.mjs` — a
verification script, not a unit-test suite.

**Target Platform**: phone browsers in portrait (~320–430 px) as the review
target; desktop-width rendering must not break (FR-004). Opened via artifact
links, `file://`, or static serving — all with zero external references.

**Project Type**: design deliverable (static mock pages), not app code.

**Performance Goals**: page weight ≤ ~200 KB per file (font base64 ~40 KB +
markup/CSS/JS; the SVG edge layer adds ~1 KB); instant first paint on a phone
connection.

**Constraints**: strictly self-contained pages (binding phone-review
constraint); tab strips / per-surface tabs / hover-dependent detail FORBIDDEN
(FR-010); `src/` frozen (FR-005); no PR without owner approval (FR-006);
fresh design from the game's own code only (FR-007 isolation); `/frontend-design`
gate before any mock markup (Principle XII); ponytail skill active for all
code (Principle X); combat-gate vocabulary banned in rendered copy — the gate
regex includes `zone`, so the paradigm's internal vocabulary never appears in
rendered UI text (FR-022); all copy unslop'd (FR-020); npm only; untracked
`pnpm-lock.yaml` / `pnpm-workspace.yaml` at the worktree root stay untouched
and uncommitted.

**Scale/Scope**: 2 committed pages + ~13 `_shared` block files + 3 logo SVG
masters (carried) + 2 scripts (adapted). 11 hash routes on `index.html`:
`#map` (default) + 7 zone panels + `#settings` + `#dialogs` + `#admin`.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|-----------|--------|-----|
| I. Spec-Driven Development | ✅ Pass | Revised spec exists (`specs/041-full-app-redesign/spec.md`, commit `adb72d4`); this plan follows `constitution → spec → plan → tasks → implement`. |
| II. Data-Driven Content | ✅ Pass | No content edited. Mock copy is *drawn from* the authored content (`src/content/mining.ts`) with every name/value traceable to it (FR-014); the map itself is data-driven — one `ZoneNode` coordinate/state table drives node placement and edges (R8), not hand-coded per-node CSS. |
| III. Decimal Numbers | ✅ Pass (scoped) | No gameplay math in the mocks: snapshot values are pre-formatted display strings mirroring `src/lib/format.ts` compact notation. The Mine micro-sim's arithmetic is display-only on frozen integers, never an engine path; `src/` Decimal invariants untouched. |
| IV. Deterministic Engine | ✅ Pass | `engine/` untouched — zero diff to resolver, RNG, tick. The mocks are static pages; no `Math.random()` in page JS (the swing micro-sim uses authored fixed deltas, not RNG). |
| V. Save Compatibility | ✅ Pass | Save schema untouched; no persisted state, no migration. |
| VI. Incremental Slices | ✅ Pass | US1 (P1 phone walkthrough) is the first shippable increment: hub map + status strip + all 7 panels walkable by taps. US2–US5 layer fidelity, visual identity, logo, and handoff structure onto the same set. |
| VII. Player-Respecting Design | ✅ Pass | Exit guidance on every blocked state (FR-013), honest snapshot numbers, navigation-by-space (the map tells the player where they are and what is next), no dark patterns. |
| VIII. Knowledge Capture (RETIRED) | ✅ N/A | claude-mem retired 2026-12-17; durable knowledge lives in the Feature Ledger + feature artifacts. |
| IX. Model-Tiered Delegation | ✅ Pass | Plan step: orchestrator-tier chat (this session). Implement step: markup authoring routes to Sonnet tier, script-running/verification chores to Haiku tier per the matrix; no silent escalation. |
| X. Ponytail Minimalism | ✅ Pass — **skill ACTIVE (full)** | Recorded per the Constitution Check requirement: every implementation task runs with the ponytail skill engaged. Rungs applied in research: HTML buttons + CSS positioning + one SVG layer over canvas/libraries (R8); pushed views over nested-scroll overlays (R9); v1 paradigm-neutral blocks reused in place, not re-authored (R10); installed Playwright for verification. `/ponytail-debt` runs post-implementation and every `ponytail:` comment is resolved before "done". |
| XI. Composable Extraction | ✅ Pass | Mining resolver/`actionStages` untouched; the Mine panel's swing simulation depicts the extraction flow, it does not implement one. No combat code or vocabulary anywhere — combat gate extended to mock copy including the `zone` word ban in rendered text (FR-022). |
| XII. Frontend-Design Gate | ✅ Pass — **scheduled** | This feature IS the visual surface, so the implement step invokes `/frontend-design` **before any mock markup** (gate task T0 revises `specs/041-full-app-redesign/design-record.md` for the hub-map paradigm: map wireframe + coordinate layout, node badge design, spine/strata treatment, panel header/back control, motion budget for the map↔panel transition). Paradigm-neutral v1 decisions (accent map, type scale, ring/glow recipes, popover pattern, neutrals, button idiom, quality floor) carry over; the free axes the gate re-decides are map-specific. |

**Gate result**: PASS — no violations; Complexity Tracking empty.

Post-design re-check (after Phase 1): the revised design adds no runtime
dependencies, no `src/` surface, no persistence, and no engine behavior; the
map is ~40 lines of data-driven vanilla JS over platform-native DOM. All gates
above still hold. PASS.

## Project Structure

### Documentation (this feature)

```text
specs/041-full-app-redesign/
├── plan.md              # This file (v2)
├── research.md          # Phase 0 output (R1–R10; R1/R3/R4 revised, R8–R10 new)
├── data-model.md        # Phase 1 output (Surface/Zone, ZoneNode §1b v2, DesignToken, MidGameSnapshot, LogoConcept, MockPage)
├── quickstart.md        # Phase 1 validation guide (v2 map walk)
├── contracts/
│   └── mock-page-contract.md  # Phase 1 output (C1–C8 v2: map walk, forbidden-pattern check)
├── design-record.md     # /frontend-design gate output (T0 — v2 revision)
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

### Deliverable (repository root — `docs/mocks/041/`; `src/` ZERO diff)

```text
docs/mocks/041/
├── index.html           # committed: hub map + 7 zone panels + utilities (11 hash routes)
├── logo.html            # committed: logo concept presentation (block carried from v1)
└── _shared/             # authoring source — NEVER linked at runtime
    ├── fonts/           # ibm-plex-mono-400.woff2, -600.woff2 (carried, unchanged)
    ├── blocks/
    │   ├── tokens.css   # carried: anchors, accent map, type scale, glow/ring recipes
    │   ├── base.css     # revised: map styles, panel header, node badges, strata; tab-strip styles REMOVED
    │   ├── strip.html   # NEW (replaces shell.html): status strip fragment (strip only — no tab rail)
    │   ├── map.html     # NEW: map view — SVG edge layer + 7 node buttons + coordinate table hook
    │   ├── surface-mine.html … surface-research.html   # carried content, restructured as panels
    │   │                                       # (back header per panel; Market sub-tabs → stacked sections)
    │   ├── overlays.html  # carried: settings sheet + 3 dialog states + dev admin panel
    │   ├── router.js    # revised: map↔panel view machine, popovers, overlays, Mine micro-sim
    │   └── logo.html    # carried: concept-presentation page block (unchanged)
    ├── logo/            # concept-a/b/c SVG masters (carried)
    ├── build.mjs        # revised block list (strip.html, map.html replace shell.html)
    └── verify.mjs       # revised walk: map navigation + panel opens + forbidden-pattern check
```

**Structure Decision**: mocks live entirely under `docs/mocks/041/`.
`index.html`/`logo.html` are committed build output (review artifacts);
`_shared/` is committed authoring source. v1 files are **replaced in place**
(R10) — git history preserves the v1 pages; paradigm-neutral sources are edited,
not rewritten. `src/`, `tests/`, `engine/`, `content/`, and the save schema are
untouched (FR-005/SC-010). The untracked pnpm files at the worktree root are
not touched or committed.

## Deliverable Design (binding direction for the tasks step)

### Map structure (FR-008, R8)

- **Rendering**: HTML node `<button>`s absolutely positioned at percentages
  from one coordinate table (design space ≈ 390×640, `aspect-ratio` box), over
  a single inline-SVG edge layer — elbow connectors along a central vertical
  spine with rounded corners; no path crossings at 320 px. The spine carries
  the signature glow (cyan→violet gradient along the descent).
- **Metaphor default**: descent-framed station map — Mine top-center (hero
  node, largest badge), paired rows descend: Inventory·Equipment →
  Shop·Market → Furnace·Research; subtle strata bands in the backdrop (tints
  of `#0a0e18` only). The `/frontend-design` gate refines placement, badge
  shape (hexagonal facet echoing the brand mark vs circle), and strata
  treatment inside this paradigm — it does not re-decide the paradigm.
- **Node states at a glance**: accent ring = unlocked system color (FR-018);
  alert = small badge dot + word (snapshot-driven, e.g. an idle rig on
  Equipment); progress hint = one mini counter line under the label (Mine
  "103/146", Inventory "213/400", Furnace "0:41", Market "+595 cr") — all
  derived from the Appendix A snapshot, never independent numbers (FR-014).
  Locked-node variant (dimmed badge + unlock-condition caption) is authored in
  CSS for adoption but not exercised in the snapshot — see Deliberate choices.
- **Utilities**: settings/admin live on the status strip (gear) and the
  settings sheet — the map stays a 7-node gameplay graph (FR-012 allows the
  strip route).
- **Back/breadcrumb**: each panel header carries a persistent back control
  ("‹ Map") + zone title; back returns to `#map` (FR-009).

### Zone panels (FR-009/010/011, R9)

- **Pushed views**: the panel replaces the map in the content column; the
  status strip stays fixed above; single vertical scroll (no nested scroll
  containers). Panel enter is one quick orchestrated transition (150 ms
  fade/slide; reduced-motion: instant).
- **Content**: v1 wireframes carry over as panel sections minus the tab strip
  and Market sub-tabs; each panel leads with its primary player question
  (FR-011) and its dominant central action. Market presents ore rows and bar
  rows as **stacked sections in one scroll** (FR-010 — no segmented
  sub-tabs).
- **Mine panel**: ring-gauge hero (208 px SVG ring per design record §3, fill
  = vein remainder) wraps the MINE action; shafts, vein panel, XP, haul
  sections per the carried wireframe; depleted state → MINE blocked +
  Resurvey guidance (US2 SA2), and the same state readable on the map node.
- **Deep links**: `index.html#<panel>` opens that panel directly with strip +
  back control intact; empty/unknown hash → `#map`.

### Asset strategy (FR-001/015/016, R2 carried)

- Base64-inlined woff2 (IBM Plex Mono 400/600) in every page's `@font-face`;
  fonts already committed under `_shared/fonts/` — no re-download.
- Icons: inline SVG / CSS shapes only (state dots, ore chips, arrows, gear);
  no glyph characters outside the latin subset (design record §10).
- Tokens declared once per file (`tokens.css` block inlined verbatim):
  anchors, derived neutrals, 7-system accent map, type scale, glow + ring
  recipes — applied everywhere (US5 SA3). Authoring blocks inlined verbatim by
  `build.mjs`; zero runtime external/relative references (strict
  per-file self-containment).

### Interactivity (FR-010, R3 revised)

- View router (~40 lines): `hashchange` toggles map ↔ panel ↔ utility
  overlays; node buttons and back control set `location.hash` (click-only
  walk). No tab system exists in the DOM.
- Tap-opened popovers (design record §5 pattern carried): row detail on tap,
  close on ✕/outside/scroll. Hover never carries information.
- Mine micro-sim (only simulated state): authored fixed deltas per Appendix A
  — vein −10/swing channel-order, ring fill moves, ore floats, XP +10/swing,
  backpack ticks, **wallet frozen** (game-faithful: swings award ore + XP, not
  credits — v1 tasks Note B), depleted at ~11 taps → Resurvey guidance.
  Display-only arithmetic on frozen integers; no RNG, no clocks.
- Deterministic: no `Math.random()`, no `Date.now()`-derived display values;
  countdowns frozen ("18:24 to refresh").
- Quality floor: visible focus, reduced-motion degradation, ≥ 44 px targets
  including map nodes (FR-022/SC-003).

### Logo sheet (FR-021, R5 carried)

Unchanged from v1: logo-design fast-track concepts already exist under
`_shared/logo/` (concept-a/b/c, v1 commit `b6e1813`); `logo.html`'s block
carries over as-is. The concept checkpoint still stops before any kit work —
if the owner has not picked a direction, the presentation ships as built; the
implement step re-audits the size ladder only if the paradigm change touches
the mark (it does not — the brand-mark placeholder in the strip is neutral).

### Validation strategy (FR-023/024, R4 revised)

`verify.mjs` walk, adapted to map navigation (contract C1–C8 v2):

1. Static scans (C1/C8): no external/relative refs; build freshness; zero
   `src/` diff.
2. Map: `#map` renders — 7 node buttons, SVG edge layer, strip visible;
   overflow + 44 px checks at 390/320 including nodes (C3).
3. Panel walk: click each node → panel visible / map hidden / strip + back
   present → click back → map. Deep-link every panel route (C2).
4. Forbidden patterns (C6/SC-008): no `role="tablist"` / tab-strip DOM in any
   view; Market shows ore + bar sections simultaneously; popovers open on tap.
5. Tokens (C4): backdrop sampling, font family, anchors, counter recipe.
6. Ring (C5): gauge present in Mine panel, fill bound to remainder, one swing
   moves it.
7. Copy (C7): combat regex (incl. `zone` ban in rendered text) + unslop scans
   over every view; guidance presence on blocked states.

Screenshots stay a last resort per owner policy. `npm run typecheck`/`lint`
stay green (scripts kept lint-clean, R7).

### Copy polish (FR-020, R6 carried)

Draft all fragments in game voice (real content vocabulary, Appendix A
values) → `/unslop` pass over `_shared/blocks/` → `verify.mjs` text scans must
come clean → fix and re-verify until SC-006/SC-007 pass. Placement unchanged
from v1: after every fragment is drafted, before verification.

### Deliberate choices (flagged, not violations)

- **Locked map nodes not exercised**: the real game gates no screen, so a
  locked zone in the snapshot would misrepresent the game (FR-013 fidelity
  outranks exercising the FR-008 locked-state vocabulary). The locked variant
  ships authored-in-CSS with its unlock-caption pattern, documented for
  adoption (US5). Locked states inside panels (Gold Shafts, research-gated
  recipes/tiers) are fully exercised per US2.
- **Wallet frozen in the micro-sim**: v1 plan wording said "credits + XP
  tick"; the pinned Appendix A + Note B game-faithful behavior (ore + XP only)
  wins in v2 — the plan now matches the pinned data.
- **v1 replacement in place**: no side-by-side v1/v2 shipping (R10) — the
  owner rejected v1's direction; git history is the comparison.

### Implementation sequence (for the tasks step to decompose)

1. **T0 gate**: `/frontend-design` → revise `design-record.md` for v2 (map
   wireframe + coordinate layout, node badge design, spine/strata treatment,
   panel header/back control, transition motion budget). Paradigm-neutral
   sections (§1–§5, §7–§8, §10 of the v1 record) carry over. Before any markup.
2. **Scaffold**: revise `_shared/blocks/` — `tokens.css` carried, `base.css`
   map/panel styles + tab-strip removal, `strip.html` + `map.html` blocks,
   `build.mjs` block-list update.
3. **Map + router**: coordinate table, node buttons, SVG edges, view router
   (map↔panel), `#map` default, deep-link behavior.
4. **Panels** (one task each): restructure the 7 surface fragments as pushed
   panels — back header, primary question lead, stacked sections (Market:
   sub-tabs → two sections), Mine ring hero + micro-sim, map-node badge values
   cross-checked against panel content (FR-014).
5. **Utilities**: settings sheet (carried), dialogs ×3 (carried), dev admin
   (carried, dev-only marker).
6. **Logo**: carried block; re-run size-ladder audit only if the mark changed.
7. **Build + unslop**: run `build.mjs`, `/unslop` pass over all copy.
8. **Verify**: `verify.mjs` full walk (validation strategy above); fix until
   contract-clean.
9. **Close**: `/ponytail-debt`, Feature Ledger update, commit + push (no PR —
   FR-006).

## Complexity Tracking

> No Constitution Check violations — section intentionally empty.