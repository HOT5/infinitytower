# Phase 0 Research: Full App Redesign — Singularity UI Mocks

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

Isolation constraint (FR-007): every decision below is derived from the game's own
code (`src/content/mining.ts`, `src/ui/screens/*`, `src/lib/format.ts`) and the
owner-mandated Singularity tokens. No other redesign effort or mock set was
referenced, read, or copied.

No NEEDS CLARIFICATION items remained from the Technical Context: the owner brief
pinned palette, typography, motifs, coverage, deliverable properties, and scope.
The research resolves the open axes (page structure, assets, interactivity,
verification, logo, copy polish) with measured facts where possible.

## R1. Mock page structure and navigation strategy

**Decision**: Two committed pages under `docs/mocks/041/`:

- `index.html` — the complete mock set: persistent two-tier shell (status strip +
  7-tab strip) plus all gameplay surfaces, the settings overlay, the dialog
  states, and the dev admin screen. Every surface is a hash route
  (`#mine #inventory #equipment #shop #market #furnace #research #settings
  #dialogs #admin`). The shell/top-bar surface (inventory #8) is the persistent
  frame present on every route, so it needs no route of its own; 10 routes cover
  the remaining surfaces 1:1.
- `logo.html` — the logo concept presentation (US4), standalone, no game shell.

Canonical blocks are authored once in `docs/mocks/041/_shared/` (never linked at
runtime) and inlined verbatim into the pages by a small dependency-free
`_shared/build.mjs` (node, no packages). Both pages and the `_shared` sources are
committed; `index.html` is the review artifact, `_shared` is the authoring source.

**Rationale**: The binding phone-review constraint is "single artifact link per
file, strictly self-contained". One complete-set file satisfies that maximally:
one link, zero relative references possible, hash routes give per-surface
addressability (FR-003, US1 SA3, US5 SA1), and the click-only walk stays inside
one document (FR-003). Measured page weight is small (~130–160 KB per page
including inlined fonts), so a single file is phone-friendly. The `_shared` +
build-script split keeps authoring DRY and makes the unslop pass and per-surface
edits tractable, and it is the documented upgrade path if per-surface files are
ever wanted (build flag emitting one file per default route).

**Alternatives considered**:

- *11 files, each a full copy of the set* — rejected: 11× repo weight and 11
  artifact links to manage, zero functional gain over hash deep links in one
  file. Permitted by the binding constraint ("duplicated inline assets are
  acceptable") but unnecessary; rung 1 of the ponytail ladder.
- *11 files, each carrying only its own surface* — rejected: click-only
  end-to-end walkability (FR-003) is impossible without cross-file navigation,
  and relative cross-file links do not resolve on share.orca.dev artifact
  links; absolute artifact URLs are unknown at authoring time.
- *Single-surface pages with relative tab links* — same failure mode as above;
  rejected.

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

## R3. Interactivity approach — simulating game flow in static mocks

**Decision**: Vanilla HTML/CSS/JS inside each page, no framework, no build
tooling for the pages themselves. Scope of interactivity, smallest set that
serves the review:

1. **Hash router** (~30 lines): `hashchange` toggles route sections, syncs the
   active tab; tabs are real `<button>`s that set `location.hash` (click-only
   walk, FR-003). Empty/unknown hash falls back to `#mine`.
2. **Overlays**: gear → `#settings` opens the settings overlay above the
   current surface; settings entries open their dialogs (reset confirmation,
   export, import) as overlays. `#dialogs` route renders all three dialog
   states stacked for review (FR-014).
3. **Tap-opened detail popovers** (FR-011): row detail triggers toggle a
   popover anchored to the row; tap-outside/✕ closes. No hover anywhere.
4. **Mine hero micro-sim** (the only simulated game state): tapping MINE
   decrements the depicted vein remainder, moves the ring-gauge fill, floats a
   yield label, and ticks credits + XP; at zero remainder the depleted state
   shows its Resurvey exit guidance (FR-012, US2 SA2). Display-only math on
   frozen snapshot values — no engine involvement.
5. **Everything else is frozen**: countdowns, prices, queue progress render as
   static snapshot text ("18:24 to refresh"), one coherent mid-game story
   across all surfaces (edge case "State coherence"). Live ticking is the
   documented upgrade path if the owner asks for liveness.
6. **Quality floor**: visible keyboard focus on all interactive elements,
   `@media (prefers-reduced-motion: reduce)` degrades glow/float animations to
   static styling with no information lost (FR-022, US1 SA4), interactive
   targets ≥ 44 px (SC-003).

**Rationale**: The mocks are a review artifact, not a shippable game (Spec
Assumptions). Rung 1: navigation, overlays, popovers, and the hero swing are
what the review actually taps; every additional simulation (live timers, full
economy) is weight without review value.

**Alternatives considered**: React/Vite mock build (forbidden in spirit —
`src/` frozen, and a second toolchain for static pages); full interactive
economy sim (rejected: scope creep, FR-013 snapshot stays frozen).

## R4. Verification strategy — Playwright click/hash walk

**Decision**: A dependency-free node script `_shared/verify.mjs` using the
**already-installed** `playwright` devDependency (^1.61.1; chromium confirmed
present in the local ms-playwright cache, `npx playwright` 1.66.1 works). It
loads the committed pages over `file://` (no server, no dev-server rule
needed) at phone viewports and asserts the contract in
`contracts/mock-page-contract.md`: every hash route renders standalone with the
shell intact; the click-only tab walk reaches all surfaces; zero external
requests (any request URL that is not `file:`/`data:` fails); zero console
errors; no horizontal overflow at 390 px and 320 px; computed backdrop
`rgb(10, 14, 24)`, computed font family IBM Plex Mono, ring gauge present on
`#mine` with fill matching the depicted vein state; ≥ 44 px targets; rendered
text clean of the combat-gate regex (mirrors `tests/smoke/app.test.tsx`
`COMBAT_FORBIDDEN`, including `skill|tower|floor|zone`) and of unslop banned
vocabulary. Exit 0/1 with a printed per-route report.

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

## Resolved unknowns summary

| Unknown | Resolution |
|---|---|
| Page/file organization | R1 — two self-contained pages, `_shared` authoring + build script |
| Font acquisition + size budget | R2 — Google latin woff2, measured ~40 KB base64 for 400+600 |
| Simulated interactivity scope | R3 — router, overlays, popovers, Mine micro-sim; frozen elsewhere |
| Verification mechanics | R4 — installed Playwright, file:// walk, contract assertions |
| Logo process | R5 — fast-track design mode, checkpoint stop before kit |
| Unslop timing | R6 — after drafting, before verification, with mechanical scans |
| Lint scope for docs scripts | R7 — keep scripts lint-clean; ignorePatterns fallback |