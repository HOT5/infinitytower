# Phase 0 Research: Full App Redesign — Mock Pages

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20 | **Revised**: 2026-12-20 — revision 2 (one-scroll-canvas paradigm) | **Spec**: [spec.md](./spec.md)

All NEEDS CLARIFICATION resolved. Every decision below is binding for the tasks and
implement steps. Revision 2 adds R12–R17 and supersedes R1, R3, R4 (tab structure);
R2, R5, R6, R7, R8, R9, R10, R11 carry over with the notes marked inline.

## R1 — Shared assets vs per-page inline (FR-002 interpretation) — SUPERSEDED by R12

**Decision**: Shared local assets under `docs/mocks/040/assets/` (`mocks.css`,
`mocks.js`), referenced by relative `<link>` / `<script src>` from every page.
Page-specific styles live inline in each page's `<style>` block.

**Rationale**: The task brief explicitly asks the plan to cover a "shared CSS/JS
strategy", and FR-002's own parenthetical defines the intent: "zero external
references (no CDN links, no remote fonts, no network images)". A relative local
file is not an external reference; the owner reviews by opening the whole folder
(SC-005), so relative links survive. The base64 font payload (~120–160 KB) is
defined once instead of duplicated 8×.

**Alternatives considered**: (a) Fully inline shared CSS+fonts into every page —
literal reading of "all styles inlined", but 8× duplication of the font payload
and guaranteed drift between copies; rejected. (b) A build step that concatenates
shared assets into final self-contained files — satisfies the literal reading but
adds machinery for a static mock set (ponytail ladder rung 1: does this need to
exist?); rejected unless the owner rejects R1. Flagged in the completion report.

## R2 — Playwright walk target: `file://` URLs, no server

**Decision**: The walk opens pages via `file://` URLs (resolved from the repo
root). No dev server is started for verification.

**Rationale**: The mocks are static and must work offline from a phone
(Edge Cases: "zero network requests … the owner opens the file from a phone with
no dev server"). `file://` exercises exactly that path. Relative `<link>`/`<script>`
and hash navigation all work under `file://`; no `fetch`/XHR is used anywhere.
The 037 precedent ran DOM verification against the dev server, but that verified
the Vite-served React app — the mocks have no server dependency.

**Alternatives considered**: `npm run dev` + `http://localhost:5173/docs/mocks/040/`
— works, but adds a server lifecycle (WMI detached per standing rules) to verify
files whose whole point is server-free operation; rejected.

## R3 — Shell rendered by shared JS, content per page — SUPERSEDED (R12/R13)

**Decision**: `mocks.js` renders the persistent shell (brand slot + status strip +
tab bar) into a mount point on every page; each page file contains only its
surface content plus its inline page styles. Active-tab marking is data-driven
(`<body data-page="mine">`).

**Rationale**: One source for the shell across 8 pages; the spec requires the
shell identical on every page (FR-004). Static duplication of ~60 lines of shell
markup × 8 invites drift and makes the token audit harder. JS is guaranteed to
run (mocks are reviewed in a browser; the Playwright walk runs JS).

**Alternatives considered**: duplicated static shell markup per page — no JS
dependency, but drift risk and 8× edit surface for every shell tweak; rejected.

## R4 — Navigation mechanics: real links for tabs, hash + tiny JS for inner tabs — SUPERSEDED (R14)

**Decision**: Top-level tabs are real `<a href="haul.html">` links (clickable,
walkable, work without JS). Inner tabs (Haul `Ores | Bars | Storage`, Tools
`Pickaxes | Rigs`) are hash fragments (`#ores`, `#bars`, `#storage`, `#pickaxes`,
`#rigs`); ~10 lines in `mocks.js` toggle section visibility on `hashchange`,
defaulting to the first tab.

**Rationale**: Satisfies FR-010 (clicks and/or hash fragments) with the least
mechanism. CSS `:target` alone cannot express "first tab active when no hash
matches" without extra rules; the tiny JS is shorter than the CSS workaround.

## R5 — Fonts: IBM Plex Mono, 3 weights, latin subset, base64-inlined

**Decision**: Download IBM Plex Mono woff2 (weights 400, 500, 700; latin subset)
from Google Fonts at implement time, save under `docs/mocks/040/assets/fonts/`,
and embed as base64 `@font-face` rules in `mocks.css`. Fallback stack
`ui-monospace, monospace`. Weights map to the spec's typography roles: 400 body,
500 data (tabular), 700 display (spec says 600–700; 700 carries display, 600 is
skipped — ponytail rung 1).

**Rationale**: FR-002 mandates base64 inlining; the family is owner-fixed. Build-time
network fetch is allowed — only runtime requests must be zero.

**Alternatives considered**: `@fontsource/ibm-plex-mono` npm package — a new
dependency for three files (ladder rung 5 fails: nothing installed solves it, but
adding a dep for a one-time download is heavier than `curl`); rejected. Variable
font single file — larger payload, same result; rejected.

## R6 — Snapshot state: current-balance unlock semantics make the spec's snapshot consistent

**Decision**: The snapshot uses **current credits balance 420** (not lifetime
earned). Verified in `src/state/store.ts:160`: `credits-earned` unlock rules are
evaluated against `state.mine.credits` (current balance).

**Rationale**: This resolves the apparent spec tension — "a few hundred credits"
+ "one research node bought" (requires 10,000 cr converted) + "locked shafts show
their unlock hint" can all coexist: lifetime earned ≈ 30,420 cr (three 10k-crate
conversions + current 420), current balance 420 → Surface and Iron (75) unlocked,
Gold (2,500) locked with its hint. Full value table in [data-model.md](./data-model.md).

## R7 — Logo process under a non-interactive worker

**Decision**: Run the logo-design skill in **fast-track** mode (assumptions
stated, no questions). Build three concepts black-first, audit with
`svg_audit.py` + `preview_sheet.py` (text/HTML output, no screenshot reading in
this session — image verification routes through a subagent per owner memory when
renders are needed), produce the standalone concept sheet as `logo.html`
(self-contained, inline SVGs at 64/32/16 px, recommendation marked). The shell
brand slot carries the **recommended** concept. Stop at the skill's concept
checkpoint: describe the Phase 7 kit in the completion report instead of building
it (the skill's rule for when the user cannot reply).

**Rationale**: FR-013 requires skill compliance; the worker chat cannot relay a
mid-task owner answer, and the skill explicitly covers the no-reply case. Owner
picks the direction afterwards; the kit is out of scope for mocks-only anyway.
Windows note: use `python`, not `python3`.

## R8 — Walk script location and CI wiring

**Decision**: Standalone Node script `scripts/mocks-walk.mjs` (uses the already
installed `playwright` devDependency, chromium, library mode — no test-runner
config), npm script `"mocks:walk": "node scripts/mocks-walk.mjs"`, and a new CI
step in `.github/workflows/pr-checks.yml`: `npx playwright install --with-deps
chromium` + `npm run mocks:walk`. Local runs are allowed as a verification gate
(037 precedent: programmatic Playwright DOM verification is a local gate, not a
"local test"); the Vitest suite stays CI-only per standing rules.

**Rationale**: Ladder rung 5 — playwright is already installed; a vitest plugin
or `@playwright/test` config would be new machinery for one script.

## R9 — Edge-state variants: compact "state" cards on the relevant pages

**Decision**: Each page renders its primary snapshot; the pages whose spec edge
cases apply carry a compact variants strip at the bottom: `index.html` (depleted
vein invitation, backpack-full → "Sell ore in Haul"), `tools.html` (no-rigs-owned
invitation), `furnace.html` (empty-queue invitation), `research.html` (zero-RP
invitation). Max-pickaxe-tier variant goes in the `tools.html` strip. Exact
presentation is decided by the `/frontend-design` gate at implement time.

**Rationale**: The spec's Edge Cases require each blocked state to render "as an
invitation to act"; the coverage table fixes the page count at 8, so variants
live inside existing pages rather than a 9th surface.

## R10 — Icons: hand-built inline SVG, no icon font

**Decision**: All icons (five tab glyphs, shaft/ore/rig/recipe icons, logo mark)
are small inline SVGs authored during implement, tinted by the per-system accent
CSS custom properties. No icon font, no image files, no network.

**Rationale**: Ladder rung 4 — native platform feature (inline SVG + CSS
custom-property tint) covers it; an icon font would add a payload and a
dependency for five glyphs.

## R11 — Copy pipeline: unslop pass before the walk

**Decision**: All page copy is written from `src/content/mining.ts` names and the
spec's vocabulary, then a dedicated unslop pass runs over every page's text
(before the Playwright walk and before commit). The walk additionally asserts a
list of exact game terms (SC-007: terms match `mining.ts` exactly) and scans for
banned filler phrases.

**Rationale**: FR-011 binds the unslop skill; ordering the pass before the walk
means the walk validates final copy, not draft copy. (Carries over to v2 unchanged.)

---

# Revision 2 Decisions (one-scroll-canvas paradigm)

## R12 — Build-inlines approach is canonical (supersedes R1's relative-link reading)

**Decision**: The v1 implement-step mechanism becomes the canonical asset strategy:
`build.mjs` reads the `_shared/` authoring blocks (tokens.css, shell.css, shell.js,
logo.svg) and the `fonts/*.woff2`, base64-inlines the fonts, and writes each
`_pages/*.html` source out as a fully self-contained deliverable via the
`/*@SHARED_CSS@*/` and `//@SHARED_JS@` markers. `build.mjs` itself is unchanged in v2.

**Rationale**: v2 FR-002 demands strict per-file self-containment ("zero external
or relative subresource references" — the v1 walk already asserts exactly this).
The v1 implementation pivoted to this build approach and it is walk-proven; the
v2 spec's single-canvas deliverable only shrinks the page count (2 built files),
so the mechanism stays and the file count drops. build.mjs globs `_pages/*.html`,
so deleting the seven superseded sources needs no build edit.

**Alternatives considered**: (a) v1 plan's relative `<link>`/`<script src>` assets
(R1) — fails FR-002's literal per-file reading and the walk's own zero-relative-ref
assertion; superseded. (b) Hand-inlining per page without a build — 8×-style drift
risk disappears with one page, but the base64 font payload (~44 KB) still must be
generated, and the marker mechanism is already built and tested; kept (rung 2).

## R13 — Single canvas source; port-then-delete the seven page sources

**Decision**: One `_pages/index.html` source holds the whole canvas: sticky header
markup (static — a renderer is no longer needed since there is one page), seven
`<section>` anchors in loop order, and the three `<dialog>` overlays. `_pages/logo.html`
carries over unchanged. The v1 content blocks of `haul/tools/furnace/research/settings/dialogs/admin`
are ported into canvas sections (WP2–WP4), then those sources and their built
outputs are deleted. A WP0 port audit (data-model §1 tables as the checklist)
guarantees FR-018's "merges relocate, never drop".

**Rationale**: R3's drift argument (shared shell across 8 pages) is void with one
page; static header markup is smaller than a JS renderer (rung 1). The `_shared/`
file names stay so build.mjs needs zero edits.

## R14 — Native anchor mechanics over JS jumps

**Decision**: Anchor chips are real `<a class="nav-chip" data-chip="…" href="#section">`
links. Jump behavior is pure CSS: `html { scroll-behavior: smooth }` (collapsed to
`auto` under `prefers-reduced-motion`) plus `scroll-margin-top: var(--header-h)` on
every section so a jump lands with the eyebrow fully visible below the sticky
header (spec Edge Cases). JS contributes only the passive scrollspy highlight
(IntersectionObserver, ~15 lines, toggles `.is-active` on the chip for the section
in view — a scroll-position indicator, not a mode switch, no tab roles).

**Rationale**: Ladder rung 4 — native anchor + CSS scroll behavior covers jumps,
offsets, and reduced motion with zero JS; hash links work under `file://` and are
click-walkable (FR-010). Chips are navigation anchors, so SC-009's "no tab
semantics" audit asserts on roles/attributes, not on the chip elements themselves.

**Alternatives considered**: JS `scrollIntoView` with manual offset — duplicates
what `scroll-margin-top` does natively; rejected.

## R15 — Native `<dialog>` for the three save overlays

**Decision**: Reset confirm, export save, and import save are `<dialog>` elements
mounted at the end of `<body>`, opened from Settings-row buttons via `showModal()`
and closed by their Cancel/Close controls. Backdrop, Esc-to-close, and focus
containment come from the platform.

**Rationale**: Ladder rung 4 — `<dialog>` is a native platform feature that removes
hand-rolled overlay CSS/focus code; it renders "as a modal overlay on the canvas"
exactly as the spec requires (FR-017). Chromium (owner phone + walk) supports it.

**Alternatives considered**: div + `hidden` + hand-rolled backdrop/focus — more CSS
and JS for behavior the platform gives free; rejected.

## R16 — Native `<details>/<summary>` for tap-opened detail

**Decision**: Every v1 detail that relied on hover (e.g. price-band tooltips on
ore rows) becomes a `<details>/<summary>` disclosure inside the row: tap opens,
tap closes, works without JS. No `:hover`-gated visibility anywhere.

**Rationale**: Ladder rung 4 — native disclosure element satisfies FR-007/SC-009's
"tap-opened or always-visible" rule with zero JS and zero hover CSS; the walk
clicks a `<summary>` and asserts `[open]`.

## R17 — Logo sheet carries over from v1 unchanged

**Decision**: The v2 spec did not change FR-013. Keep the built `logo.html` concept
sheet (3 concepts, 64/32/16 px ladder, recommendation marker) and the recommended
mark ("Horizon") in the brand slot. No new logo-design-skill run unless WP0's
carry-over audit finds the sheet broken.

**Rationale**: Rung 1 — the work already exists and is walk-verified; re-running
the concept process would be churn against an unchanged requirement.

## R8/R9 carry-over notes (v2)

- **R8 (walk location)**: v2 keeps the v1 implement reality — the walk lives at
  `docs/mocks/040/mocks-walk.mjs` and runs as `node docs/mocks/040/mocks-walk.mjs`
  (a local verification gate). The v1 contract's `scripts/mocks-walk.mjs` path,
  the `"mocks:walk"` npm script, and the `pr-checks.yml` step were never wired in
  the v1 implement commit and are NOT added in v2 (ponytail rung 1: nothing needs
  them; the owner runs the gate manually). Contract §6/§7 updated accordingly.
- **R9 (edge variants)**: the variant cards move from "per page" to "in section":
  depleted vein + backpack full live in `#mine` (the backpack-full card anchors to
  `#haul`), no-rigs + max-tier in `#tools`, empty queue in `#furnace`, zero RP in
  `#research`. Copy directions in data-model §2 are unchanged.