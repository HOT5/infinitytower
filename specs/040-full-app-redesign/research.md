# Phase 0 Research: Full App Redesign — Mock Pages

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

All NEEDS CLARIFICATION resolved. Every decision below is binding for the tasks and
implement steps.

## R1 — Shared assets vs per-page inline (FR-002 interpretation)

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

## R3 — Shell rendered by shared JS, content per page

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

## R4 — Navigation mechanics: real links for tabs, hash + tiny JS for inner tabs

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
means the walk validates final copy, not draft copy.