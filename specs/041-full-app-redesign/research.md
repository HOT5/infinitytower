# Phase 0 Research: Full App Redesign — Singularity UI Mocks

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20 · **Revised**: 2026-12-20 (v2 — hub-map paradigm) | **Spec**: [spec.md](./spec.md)

Isolation constraint (FR-007): every decision below is derived from the game's own
code (`src/content/mining.ts`, `src/ui/screens/*`, `src/lib/format.ts`) and the
owner-mandated Singularity tokens. No other redesign effort or mock set was
referenced, read, or copied.

No NEEDS CLARIFICATION items remained from the Technical Context: the owner brief
pinned palette, typography, motifs, coverage, deliverable properties, and scope.
The research resolves the open axes (page structure, assets, interactivity,
verification, logo, copy polish) with measured facts where possible.

**v2 revision (2026-12-20)**: the owner rejected the v1 UX direction (two-tier
shell with a persistent tab strip). R1, R3, R4 are revised in place for the
binding hub-map paradigm; R2, R5, R6, R7 carry over unchanged (assets, logo
process, copy polish, tooling are paradigm-neutral). New: R8 (map rendering),
R9 (zone-panel mechanics), R10 (v1 file disposition). The mid-game snapshot
(Appendix A of v1 tasks.md) carries over — it is content fidelity, not UX.

## R1. Mock page structure and navigation strategy (v2 revised)

**Decision**: Two committed pages under `docs/mocks/041/` (unchanged from v1):

- `index.html` — the complete mock set under the hub-map paradigm: **home screen
  is the hub map** (connected zone nodes, R8), tapping a node opens its **zone
  panel** (pushed view, R9), a persistent **status strip** (credits, RP, mining
  level, gear) sits on top of the map and every panel. Routes: `#map` (default;
  empty/unknown hash → `#map`), the 7 panel routes `#mine #inventory #equipment
  #shop #market #furnace #research`, plus `#settings` (overlay sheet over the
  current view), `#dialogs` (review route — three dialog states stacked), and
  `#admin` (panel route, marked dev-only). 11 routes total; the status strip
  (surface 8) is the persistent frame on every route and needs none of its own.
- `logo.html` — the logo concept presentation (US4), standalone, no game shell
  (R5 carries over unchanged).

Canonical blocks are authored once in `docs/mocks/041/_shared/` (never linked at
runtime) and inlined verbatim into the pages by the dependency-free
`_shared/build.mjs`. v1 block disposition (R10): `tokens.css`, the surface
fragments' content markup, `overlays.html`, the logo block, fonts, and both
scripts carry over with edits; `shell.html` (two-tier frame + tab strip) is
replaced by `strip.html` (status strip only) + a new `map.html` block (R8);
`router.js` is rewritten for map↔panel view state (R3).

**Rationale**: unchanged from v1 where the constraint is the same — one
complete-set file maximally satisfies "single artifact link per file, strictly
self-contained"; hash routes keep per-zone addressability (FR-003, US5 SA1) and
deep links (`index.html#market` opens the Market panel directly). The paradigm
change is local to the navigation layer: the map replaces the tab strip as the
only home-screen navigation (FR-008/FR-010), and the same one-file, hash-route,
build-from-blocks machinery serves it.

**Alternatives considered**: the v1 alternatives (11 full-copy files; per-surface
files with cross-file links) are rejected for the same reasons as v1 — relative
links do not resolve on artifact links and 11 copies buy nothing. New for v2: a
*separate map file linking to panel files* — rejected: cross-file navigation
fails the same artifact-link constraint; the whole walk stays in one document.

## R2. Asset strategy — fonts, icons, tokens

**Decision**:

- **Font**: IBM Plex Mono, SIL OFL (embedding permitted, per spec Assumptions).
  Fetch the Google Fonts **latin-subset** woff2 for weights 400 and 600
  (measured today: 14.6 KB + 15.6 KB raw, ~40 KB base64 combined — Google
  already subsets by unicode-range, covering all English copy). Commit the raw
  woff2 under `_shared/fonts/`; `build.mjs` base64-inlines them into a
  `@font-face` block inside each page. Add weight 700 only if the
  `/frontend-design` gate requires it (budget allows ~20 KB per extra weight).
  No subsetting tooling needed: the Google latin subset already covers every
  rendered glyph (English copy, digits, K/M/B/T suffixes, Latin-1 punctuation);
  copy avoids characters outside it (unslop rule 33 also bans arrow glyphs).
- **Icons**: inline SVG only — no icon fonts, no external images. Ring gauge,
  gear, tab glyphs, and ore/ingot chips are small hand-authored SVG or CSS
  shapes (the game's own `OreIcon`/`IngotIcon` components are the vocabulary
  reference). Rung 4: colored chips/dots over bespoke iconography unless the
  design gate requires more.
- **Singularity tokens**: declared once in `_shared/blocks/tokens.css` as CSS
  custom properties — anchors (`--bg: #0a0e18`, `--cyan: #58c4dd`,
  `--violet: #9d7bd8`), derived tints/shades (allowed by FR-15), the per-system
  accent map (FR-18: one accent per gameplay system, derived from the two
  anchors — hue position between cyan and violet plus lightness steps keep them
  family-coherent; exact values are the design gate's call), type scale (size /
  weight / letter-spacing, since IBM Plex Mono is the sole family), glow recipe
  (`text-shadow` layers + `font-variant-numeric: tabular-nums` for the glowing
  tabular counters), and the ring-gauge recipe. Inlined into every page by the
  build script — "declared once, applied everywhere" (US5 SA3).

**Rationale**: Measured font sizes make full inlining cheap; base64 data URIs
satisfy the zero-external-reference rule and work under `file://` and offline
(Spec Assumptions, edge case "No network"). Raw woff2 committed + build-time
inlining keeps the source diff-able and the pages self-contained.

**Alternatives considered**: npm `@fontsource/*` (new dependency for a
one-time asset — rung 4 rejects); system monospace fallback only (FR-016
mandates IBM Plex Mono as the sole family); further subset via fonttools (extra
tooling for ~15 KB saved — rejected, YAGNI).

## R3. Interactivity approach — simulating game flow in static mocks (v2 revised)

**Decision**: Vanilla HTML/CSS/JS inside each page, no framework, no build
tooling for the pages themselves. Scope of interactivity, smallest set that
serves the review:

1. **View router** (~40 lines): `hashchange` toggles between the map view and
   the panel view (or a utility overlay/route) — a two-state view machine, not
   a tab system (FR-010: no tab strips anywhere). Node buttons and the panel
   back control are real `<button>`s that set `location.hash` (click-only walk,
   FR-003/FR-009). Empty/unknown hash falls back to `#map`; a panel deep link
   (`#market`) opens that panel directly with its back control intact.
2. **Map ↔ panel transitions**: opening a panel hides the map and shows the
   panel section (status strip stays fixed on top); the back control returns to
   `#map`. One orchestrated moment per the motion budget (design record §4):
   panel enter is a quick fade/slide (150 ms), reduced-motion makes it instant.
3. **Overlays**: gear → `#settings` opens the settings sheet over the current
   view; settings entries open their dialogs (reset confirmation, export,
   import) as overlays. `#dialogs` route renders all three dialog states stacked
   for review (FR-014). Unchanged pattern from v1.
4. **Tap-opened detail popovers** (FR-010): row detail triggers toggle a
   popover anchored to the row; tap-outside/✕ closes. No hover anywhere — v2
   makes hover-dependent detail an explicitly forbidden pattern, and popovers
   remain the tap-opened mechanism.
5. **Stacked sections instead of sub-tabs**: the Market panel presents its ore
   rows and bar rows as two stacked sections in one scroll (FR-010 — v1's
   ORES/BARS segmented sub-tabs are forbidden in v2); every other panel was
   already single-flow.
6. **Mine hero micro-sim** (the only simulated game state, now living inside the
   Mine zone panel): tapping MINE decrements the depicted vein remainder, moves
   the ring-gauge fill, floats ore yield labels, ticks XP + backpack; at zero
   remainder the depleted state shows its Resurvey exit guidance (FR-009/012,
   US2 SA2). **Game-faithful override carried from v1 tasks Note B**: the wallet
   chip does NOT tick on swing — the real game awards ore + XP only; credits
   come from selling. Display-only math on frozen snapshot values — no engine
   involvement, no `Math.random()`.
7. **Everything else is frozen**: countdowns, prices, queue progress render as
   static snapshot text ("18:24 to refresh"), one coherent mid-game story across
   map nodes and all panels (edge case "State coherence"; FR-014: node badges
   are derived from the same snapshot values, never independent numbers). Live
   ticking is the documented upgrade path if the owner asks for liveness.
8. **Quality floor**: visible keyboard focus on all interactive elements,
   `@media (prefers-reduced-motion: reduce)` degrades glow/float/transition
   animations to static styling with no information lost (FR-022, US1 SA4),
   interactive targets ≥ 44 px including map nodes (SC-003).

**Rationale**: The mocks are a review artifact, not a shippable game (Spec
Assumptions). Rung 1: navigation, overlays, popovers, and the hero swing are
what the review actually taps; every additional simulation (live timers, full
economy) is weight without review value.

**Alternatives considered**: React/Vite mock build (forbidden in spirit —
`src/` frozen, and a second toolchain for static pages); full interactive
economy sim (rejected: scope creep, FR-013 snapshot stays frozen).

## R4. Verification strategy — Playwright click/hash walk (v2 revised)

**Decision**: A dependency-free node script `_shared/verify.mjs` using the
**already-installed** `playwright` devDependency (^1.61.1; chromium confirmed
present in the local ms-playwright cache). It loads the committed pages over
`file://` (no server, no dev-server rule needed) at phone viewports and asserts
the contract in `contracts/mock-page-contract.md`, adapted to map navigation:

- **Map walk**: load `#map` → assert the map renders (7 node buttons, SVG edge
  layer, status strip visible) → click each node → its panel opens (panel
  visible, map hidden, strip still visible, back control present) → click back
  → map visible again. Deep-link each panel route directly (`#market` opens the
  Market panel with strip + back control intact).
- **Forbidden-pattern structural check (SC-008, FR-010)**: no `role="tablist"`,
  no tab-strip class/element anywhere in the rendered DOM of any view; the
  Market panel shows its ORES and BARS sections simultaneously (stacked, not
  sub-tabs); no hover-only information affordances (popovers open on tap).
- **Carried over unchanged**: zero external requests (`file:`/`data:` only);
  zero console errors; no horizontal overflow at 390 px and 320 px on the map
  *and* every panel; computed backdrop `rgb(10, 14, 24)`, computed font family
  IBM Plex Mono; ring gauge present in the Mine panel with fill matching the
  depicted vein state and moved by one simulated swing; ≥ 44 px interactive
  targets **including map nodes**; combat-gate regex (mirrors
  `tests/smoke/app.test.tsx` `COMBAT_FORBIDDEN`) and unslop vocabulary scans
  over rendered text of every view; build freshness + zero `src/` diff.

Exit 0/1 with a printed per-view report.

**Policy note**: This is the owner-mandated feature verification (FR-023/FR-024,
"Playwright, per owner mandate"), run locally as part of the feature's quality
gate. It is not a Vitest unit test — the `npm run test` suite stays untouched
and CI-only (no `src/` change, FR-005). Screenshots remain a last resort per
owner policy; the walk is DOM/assertion-based.

**Rationale**: Rung 4 — playwright is already installed with browsers present;
file:// loading exercises the offline/self-contained path the owner shares.

**Alternatives considered**: Vitest + jsdom (jsdom does not do real layout /
computed styles / overflow — wrong tool); a dev-server-based walk (unnecessary:
file:// works and matches the artifact-share reality); screenshot review
(rejected by owner policy).

## R5. Logo concept approach

**Decision**: Run the logo-design skill (`C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md`)
in **fast-track Design mode** — the brief is already pinned by the spec (name
"Infinity Miner", subject depth → singularity, Singularity palette, phone
audience), so no discovery questions; state assumptions and go to three
concepts. Process: 8–12 one-sentence concepts across ≥ 2 mark types → pick the
three strongest and most different → build in SVG (`viewBox="0 0 256 256"`,
black first, no live `<text>`) → `svg_audit.py` + `preview_sheet.py` (Windows:
run with `python`) → true small-size ladder 64/32/16 px and one-colour tests →
present on `logo.html` (inline SVG, one-line idea per concept, small-size
tests, palette variant on `#0a0e18`, stated recommendation) + a rendered
concept sheet for chat presentation. **Stop at the concept checkpoint** (FR-021,
SC-008, US4 SA3): offer the full kit via the coordinator and wait — no kit work
this cycle. Concept SVG masters commit under `_shared/logo/`.

Category clichés are off-limits without a fresh twist (pickaxe-and-mountain
clip-art, crossed tools, stock ∞ glyph); each concept must be one sentence
rooted in the game's subject (depth → singularity), legible at 16 px,
one-colour viable, and compatible with the palette on the dark backdrop. The
combat gate applies: no combat-evoking imagery or names.

**Rationale**: The skill mandates the concept checkpoint; the spec binds
"concepts presented, recommendation stated, kit offered before any kit work".

**Alternatives considered**: full kit build (rejected: owner must steer
direction first); single concept (rejected: US4 wants distinct candidates).

## R6. Copy polish — unslop pass timing

**Decision**: All mock copy is drafted in the game's voice with real content
vocabulary (FR-013: names, costs, intervals from `src/content/mining.ts`;
labels/entries from the current screens). The **unslop pass runs after every
fragment is drafted and before verification**: `/unslop` (user-invocable skill,
numbered rules) over the `_shared` block files, then `verify.mjs` mechanically
enforces SC-006 (zero banned filler phrases) and SC-007 (zero combat-gate
words) over rendered DOM text. Re-draft → re-verify until both scans are clean.

**Rationale**: Unslop edits text in place; running it once over finished
fragments avoids double-polishing, and the mechanical scans in verify give the
success criteria a repeatable check rather than an eyeball pass.

**Alternatives considered**: polishing per surface as authored (rejected:
cross-surface consistency of one name per thing, unslop rule 11, needs the
whole set in view).

## R7. Tooling and repo hygiene

**Decision**: npm only (owner rule). The two `_shared` scripts (`build.mjs`,
`verify.mjs`) are plain node ESM with zero new dependencies. `eslint .` scans
the whole repo with the TS parser, so the scripts are kept eslint-clean; if
that ever fights the authoring style, the fallback is adding `docs` to
`ignorePatterns` in `.eslintrc.cjs` (repo-root config, not `src/` — FR-005
unaffected). `tsc --noEmit` and the Vite build do not touch `docs/`. The
untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` at the worktree root stay
untouched and uncommitted (cleanup task owns them).

**Rationale**: Rung 4/5 — node stdlib + installed playwright cover build and
verify; no new package earns its place for ~100 lines of script.

**Alternatives considered**: a bundler for the mocks (rejected: pages are
authored artifacts, not an app); committing base64 blobs instead of raw woff2
(rejected: opaque diffs, worse `_shared` hygiene).

## R8. Hub-map rendering — node graph mechanics (v2 new)

**Decision**: **HTML node buttons over an inline-SVG edge layer, driven by one
coordinate table.** The map container is a fixed-aspect box (design coordinate
space ≈ 390×640, `aspect-ratio` CSS, scales to any phone width; at 320 px the
same percentage layout holds without overlap). A single `NODES` table in the
map/router JS gives each node `{x, y}` in that space; node positions and the
SVG connector paths are both derived from it — one source of truth, no
hand-tuned per-node CSS.

- **Nodes** are real `<button>`s (native tap target, focus, a11y — rung 4),
  absolutely positioned at `left/top` percentages from the table; badge ≈ 56 px
  (≥ 44 px floor with margin, SC-003), label + one-line state hint beneath.
- **Edges** are one inline `<svg>` layer under the nodes: elbow ("station-map")
  connector paths with rounded corners along a central vertical spine —
  legible at 320 px, no path crossings. The spine carries the signature glow
  (cyan→violet gradient along the descent); strokes ~2 px, quiet.
- **Metaphor (free axis, default committed)**: descent-framed station map —
  Mine sits at the top (the surface; the game's progression is literally
  depth), rows of paired zones descend below it, background carries 3–4 subtle
  horizontal strata bands (tints/shades derived from `#0a0e18` only — FR-015)
  darkening downward. The exact placement, badge shape (hexagonal facet
  echoing the brand mark vs circle), and strata treatment are refined — not
  re-decided — by the `/frontend-design` gate (T0), which stays inside this
  paradigm.
- **Node state at a glance (FR-008)**: unlocked = accent ring in the system's
  color (FR-018); alert = small badge dot + word; progress hint = one mini
  counter/bar line under the label (e.g. Mine "103/146", Inventory "213/400",
  Furnace "0:41", Market "+595"), all derived from the same mid-game snapshot
  the panels render (FR-014 coherence). **Locked variant**: authored in CSS
  (dimmed badge, lock shape, unlock-condition caption) but NOT exercised in the
  review snapshot — the real game gates no screen, so locking a zone would
  misrepresent the game (FR-013 fidelity outranks exercising the state). The
  variant ships as documented adoption capability (US5); flagged in the plan's
  deliberate-choices note.
- **Layout (default, 7 zones)**: Mine top-center (hero node, largest);
  row 2 Inventory (left) · Equipment (right); row 3 Shop (left) · Market
  (right); row 4 Furnace (left) · Research (right). Commerce pairs sit under
  their semantic neighbors; the spine branches elbows at each row. Utilities
  (settings, admin) live on the status strip, not as map nodes — the map stays
  a 7-zone gameplay graph (FR-012 allows the strip route).

**Rationale**: rung 4 — HTML buttons + CSS positioning + one SVG layer is
platform-native, keeps text rendering/focus/scroll behavior free, and the
coordinate table makes the whole map ~40 lines of data-driven JS (the map is
content, not code — echoing Principle II's spirit). Percentages scale the map
from 320 to 430 px with zero breakpoint logic.

**Alternatives considered**:

- *`<canvas>` map* — rejected: no DOM tap targets, no focus, manual hit
  testing, a11y floor would have to be rebuilt by hand. Weight without value.
- *Pure SVG nodes (`<g>` + `<text>`)* — rejected: SVG text wrapping, hit areas,
  and focus styling all fight the platform for zero visual gain over HTML.
- *CSS-only edges (pseudo-elements/borders)* — rejected: arbitrary node-to-
  node connectors with rounded elbows are not expressible in plain CSS at
  reasonable effort; one SVG path layer is simpler than the workaround.
- *Force-directed / interactive graph JS* — rejected: a mock map is a fixed
  authored layout, not a simulation; rung 1.

## R9. Zone-panel mechanics — overlay vs pushed view (v2 new)

**Decision**: **pushed views.** Opening a zone panel replaces the map inside
the content column (the status strip stays fixed above); the panel scrolls as
part of the page column (single vertical scroll, full height) with a panel
header row: back control ("‹ Map" — persistent breadcrumb per FR-009) + zone
title in the system accent. Modal overlays remain overlays for what is modal by
nature: the settings sheet (v1 bottom-sheet pattern), the three dialogs, and
nothing else.

**Rationale**: the panels carry dense full-surface content (Market alone is 58
rows); a full-column pushed view gives every panel natural page scroll with no
nested scroll containers, no scroll-chaining bugs, and the simplest DOM
(two sibling sections toggled by view state). Overlays would cap panel height
and force inner scrolling on a phone — friction on the primary review path.
The pushed view also matches the "navigate BY SPACE" reading: map → into a
zone → back out, like descending a shaft.

**Alternatives considered**:

- *Bottom-sheet panels (v1 settings pattern)* — rejected for zones: max-height
  ~80vh + inner scroll fights the densest surfaces; kept for settings only.
- *Full-screen overlay panels with own scroll container* — rejected: same
  nested-scroll cost, plus a second stacking context for no gain.
- *Separate hash "pages" with browser back* — rejected: the in-file view
  machine already gives the back control; relying on history navigation makes
  the click-only walk and the verify assertions stateful and flaky.

## R10. v1 mock disposition — replace in place (v2 new)

**Decision**: **replace the v1 mock output in place.** `index.html` is rebuilt
from the revised blocks (map + panels replace the tab-strip shell);
`logo.html`'s block carries over unchanged (R5 untouched by the paradigm
change). Paradigm-neutral authoring sources are edited, not rewritten from
scratch: `tokens.css` (accent map, type scale, glow/ring recipes, neutrals),
the seven surface fragments' *content* markup (rows, wireframe sections,
snapshot values — minus the tab strip and Market sub-tabs), `overlays.html`
(settings/dialogs/admin patterns), fonts, `build.mjs` (block list updated),
`verify.mjs` (walk adapted per R4). Git history preserves the v1 pages for
comparison; no side-by-side v1/v2 shipping.

**Rationale**: the owner rejected the v1 direction outright — shipping v1
alongside v2 doubles the artifact weight and invites comparison the owner
already declined. The spec Assumptions assign this decision to the plan step;
in-place replacement is the smaller diff and the honest one (v1 was never
approved). The `_shared` build-from-blocks pipeline means "replace" is mostly
edits: content fidelity (snapshot Appendix A) survives intact.

**Alternatives considered**:

- *Ship v2 alongside v1 under versioned names* — rejected: two review links,
  one of them rejected; weight and confusion with zero upside.
- *Delete `docs/mocks/041/` and re-author* — rejected: throws away the
  paradigm-neutral 80% (tokens, content markup, scripts, fonts); ponytail rung
  2 — reuse what's already here.

## Resolved unknowns summary

| Unknown | Resolution |
|---|---|
| Page/file organization | R1 — two self-contained pages; home = hub map, zones = pushed panels |
| Font acquisition + size budget | R2 (carried) — Google latin woff2, ~40 KB base64 for 400+600 |
| Simulated interactivity scope | R3 (revised) — view router, popovers, stacked Market sections, Mine micro-sim (wallet frozen); frozen elsewhere |
| Verification mechanics | R4 (revised) — installed Playwright, file:// map walk + panel opens, forbidden-pattern structural check |
| Logo process | R5 (carried) — fast-track design mode, checkpoint stop before kit |
| Unslop timing | R6 (carried) — after drafting, before verification, with mechanical scans |
| Lint scope for docs scripts | R7 (carried) — keep scripts lint-clean; ignorePatterns fallback |
| Map rendering mechanics | R8 — HTML node buttons + SVG elbow edges + one coordinate table; descent-framed station map default |
| Zone-panel mechanics | R9 — pushed views with persistent back control; modal overlays stay modal (settings, dialogs) |
| v1 file disposition | R10 — replace in place; paradigm-neutral blocks carried over with edits |