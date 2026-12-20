# Implementation Plan: Full App Redesign — v2 One-Scroll-Canvas

**Branch**: `HOT5/040-redesign` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md) (revision 2)

## Summary

Ship the v2 redesign as **mocks only** (FR-014: zero changes under `src/`):
**one self-contained canvas page** `docs/mocks/040/index.html` — the whole game
on one continuous vertical scroll, all 11 surfaces per the spec's coverage
table — plus the standalone logo concept sheet `logo.html`. The v2 paradigm is
owner-mandated and binding: sections stack Mine → Haul → Tools → Furnace →
Research → Settings → Admin; a sticky two-row header (status strip + anchor
chips) is the only navigation; tab rails, mode switches, inner tabs,
per-surface pages, and hover-dependent detail are forbidden.

What carries over from v1 and what changes:

1. **The build approach becomes canonical** (research R12): v1's implement step
   already pivoted from the planned relative-link assets to `build.mjs`, which
   inlines the `_shared/` authoring blocks (tokens, shell CSS/JS, base64 fonts,
   logo mark) verbatim into fully self-contained outputs — and the v1 walk
   asserts zero relative subresource references. That is exactly v2 FR-002's
   strict per-file self-containment. `build.mjs`, `fonts/`, and the build
   workflow stay **unchanged**; only the sources and outputs change.
2. **Nine page sources collapse to two** (research R13): `_pages/index.html`
   becomes the single canvas source holding all seven sections plus the dialog
   overlays; `_pages/logo.html` carries over as-is. The seven superseded
   sources (`haul`, `tools`, `furnace`, `research`, `settings`, `dialogs`,
   `admin`) are deleted after their content blocks are ported into canvas
   sections; their built outputs are deleted too. Snapshot data
   (data-model §1) is structure-independent and carries over unchanged.
3. **Navigation becomes native anchors** (research R14): anchor chips are real
   `<a href="#section">` links; jump behavior is CSS (`scroll-behavior: smooth`
   + per-section `scroll-margin-top` clearing the sticky header) — no JS jump
   logic. JS (still inlined via the `@SHARED_JS@` marker) shrinks to a
   scroll-position highlighter, dialog open/close, tap-open detail support, and
   the deterministic micro-sim ported from v1 (contract §5).
4. **Dialogs and detail use native elements** (research R15/R16): the three
   save dialogs are native `<dialog>` overlays opened from Settings rows
   (`showModal()` gives backdrop, Esc, and focus handling for free); every
   detail that was hover-only in v1 becomes a native `<details>/<summary>`
   disclosure — tap-opened, zero-JS, satisfying SC-009's no-hover rule.
5. **Logo sheet carries over unchanged** (research R17): the v2 spec did not
   change FR-013; `logo.html` (3 concepts, 64/32/16 px ladder, recommendation)
   and the recommended mark in the brand slot stay as built in v1. No new
   concept work.
6. **The walk is adapted to the single canvas** (contract §6):
   `docs/mocks/040/mocks-walk.mjs` (rewritten, same location, run via
   `node docs/mocks/040/mocks-walk.mjs` — matching the v1 implement reality;
   no npm script or CI step is added, ponytail rung 1) verifies scroll/anchor
   navigation, the sticky header, per-section content strings, dialog overlays,
   the paradigm audit (SC-009: no tab semantics anywhere), geometry, tokens,
   self-containment, and the banned-filler copy scan — zero screenshots.

Gates: `/frontend-design` before any canvas code (Principle XII, WP0),
ponytail active throughout (Principle X), `/ponytail-debt` + Feature Ledger
update after implementation.

## Technical Context

**Language/Version**: Static HTML5 + CSS3 + vanilla ES2020 JS, assembled by
`node docs/mocks/040/build.mjs` (no framework, no bundler). Repo stack
unchanged: TypeScript strict + React 18 + Vite 5.

**Primary Dependencies**: NONE new. In-repo: `playwright@^1.61.1`
(devDependency, library mode) for the walk. On disk already: the three IBM
Plex Mono woff2 files under `docs/mocks/040/fonts/` (no re-download needed —
R5 carries over, files exist).

**Storage**: N/A — mocks are static; save schema v6 untouched (Constitution V).

**Testing**: Playwright walk `docs/mocks/040/mocks-walk.mjs`, run manually as
a verification gate (`node docs/mocks/040/mocks-walk.mjs`). Vitest suite
untouched; standing rule keeps `npm test` CI-only.

**Target Platform**: phone browsers at 360–430 px (owner review on a phone,
`file://` openable, zero network), expanding to desktop width as a wider single
column; headless chromium for the walk.

**Project Type**: docs/mocks revision on the existing branch — nothing under
`src/`, `tests/`, or the save schema changes (SC-008).

**Performance Goals**: the single canvas renders instantly from disk; total
payload ≈ v1's one page (~150–200 KB incl. base64 fonts, now shared by all
sections instead of repeated 8×); no ambient animation loops (FR-012).

**Constraints**: strict per-file self-containment — every delivered HTML file
standalone, zero external or relative references (FR-002); exact owner tokens
`#0a0e18` / `#58c4dd` / `#9d7bd8` + IBM Plex Mono (FR-003/SC-006); tap targets
≥44 px, no horizontal page scroll at 390 px, chip row scrolls within its own
row (FR-009/SC-003); anchor jumps land fully visible below the sticky header;
no combat vocabulary (Constitution XI); no reference to any other redesign or
mock set (FR-016); npm only; no PR without owner approval.

**Scale/Scope**: 2 HTML deliverables (index.html canvas + logo.html), 4 shared
authoring sources (tokens.css unchanged, shell.css + shell.js rewritten for the
canvas, logo.svg unchanged), build.mjs unchanged, 1 walk script rewritten,
7 superseded sources + 7 superseded outputs deleted. Zero npm-script, CI, or
engine changes.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 design — still passes.*

| Principle | Status | How |
|-----------|--------|-----|
| I Spec-Driven | ✅ | This plan follows `constitution → spec → plan → tasks → implement`; spec v2 at `f364ca3`. |
| II Data-Driven Content | ✅ N/A | No engine content; mock copy sourced FROM `content/mining.ts` (FR-008), never invented. |
| III Decimal Everywhere | ✅ N/A | No gameplay math in mocks; numbers are static display strings in compact notation (`format.ts` behavior). |
| IV Deterministic Engine | ✅ | Engine untouched. Canvas JS keeps the v1 rule: scripted deterministic sequence, no `Math.random` (contract §5) — walk stays stable. |
| V Save Versioning | ✅ | Save schema v6 untouched; no storage code. |
| VI Incremental Slices | ✅ | Work packages ordered P1→P4 (WP1 canvas skeleton + header + Mine hero alone is a reviewable increment, US1). |
| VII Player-Respecting | ✅ | Copy states consequences plainly (reset dialog), errors give direction, empties are invitations (data-model §2). |
| VIII Knowledge Capture | ✅ N/A | Retired (v3.0.0); durable record = this spec/plan + Feature Ledger update at implement. |
| IX Model-Tiered Delegation | ✅ | Implement step runs under the coordinator's routing; canvas authoring delegable to sonnet tier, walk/audit chores to haiku tier. |
| X Ponytail | ✅ | Fewest-files strategy: 2 deliverables (was 9); native anchors/`<dialog>`/`<details>` instead of JS machinery (rung 4); build.mjs, fonts, logo sheet reused unchanged (rungs 1–2); no npm/CI additions. `/ponytail-debt` scheduled in WP6. |
| XI Composable Extraction, No Combat | ✅ | No engine code; all copy in mining/extraction vocabulary; the smoke combat-regex gate scans the rendered React app, unaffected by `docs/`. |
| XII Frontend-Design Gate | ✅ Scheduled | `/frontend-design` runs as WP0's first action, before any canvas code, using the spec's binding direction + token table + this plan's canvas decisions as the brief input. |

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/040-full-app-redesign/
├── plan.md              # This file (v2)
├── research.md          # Phase 0 — R1–R17 (R1/R3/R4 superseded, marked)
├── data-model.md        # Phase 1 — snapshot state (§1, unchanged) + section map (v2)
├── quickstart.md        # Phase 1 — validation guide (v2)
├── contracts/
│   └── mock-pages.md    # Phase 1 — canvas/nav/dialog/walk contract (v2)
└── tasks.md             # tasks v2 step output (NOT this plan)
```

### Source Code (repository root)

```text
docs/mocks/040/
├── _pages/
│   ├── index.html       # v2: the ONE canvas source (7 sections + header + dialogs)
│   └── logo.html        # unchanged from v1 (concept sheet)
├── _shared/
│   ├── tokens.css       # unchanged
│   ├── shell.css        # rewritten: sticky header, chip row, canvas sections
│   ├── shell.js         # rewritten: scrollspy, dialogs, micro-sim (name kept — build.mjs)
│   └── logo.svg         # unchanged (recommended mark)
├── fonts/               # unchanged (3 woff2 already on disk)
├── build.mjs            # UNCHANGED — globs _pages/*.html, inlines @SHARED_CSS@/@SHARED_JS@
├── mocks-walk.mjs       # rewritten for the single-canvas walk
├── index.html           # built: the canvas deliverable
└── logo.html            # built: unchanged deliverable
# DELETED at implement time: _pages/{haul,tools,furnace,research,settings,dialogs,admin}.html
#                    and the 7 matching built outputs (content ported into the canvas first)
```

**Structure Decision**: Keep the v1 authoring layout (`_pages/` sources +
`_shared/` inlined blocks + `build.mjs`) — it already produces strictly
self-contained files, which v2 FR-002 requires per file. Keep the `_shared/`
file names so `build.mjs` needs zero edits. The walk keeps its v1 location
(`docs/mocks/040/mocks-walk.mjs`), correcting the v1 contract's stale
`scripts/` path. `src/`, `tests/`, engine, content, save schema untouched
(SC-008).

## Implementation Work Packages

Ordered; the tasks step turns these into the checklist. WP1 is independently
reviewable (US1/P1); later WPs assume the canvas skeleton from WP1.

### WP0 — Gates, cleanup, carry-over audit

1. Run `/frontend-design` (Principle XII) with the spec's Design Direction +
   token table + this plan's canvas decisions as the brief; record the design
   decisions it binds (chip row treatment, section rhythm, header composition).
2. Session gate check; confirm branch `HOT5/040-redesign` at `f364ca3` or later.
3. Verify carry-overs exist and build cleanly: `fonts/*.woff2`, `_shared/logo.svg`,
   `logo.html` sheet (3 concepts + ladder + recommendation — FR-013 unchanged),
   `build.mjs` round-trip (`node docs/mocks/040/build.mjs` reproduces current
   outputs before any edit).
4. Port audit: list every content block from the 7 superseded `_pages/` sources
   (data-model §1 tables are the checklist) so nothing is dropped in the WP2–WP4
   merges (FR-018: merges relocate, never drop).

### WP1 — Canvas skeleton, sticky header, chip nav, Mine hero (US1, P1)

1. Rewrite `_pages/index.html` as the canvas skeleton: `<body>` → sticky header
   mount + `<main>` with seven empty `<section>` anchors in loop order + the
   three `<dialog>` overlays' mount points.
2. Rewrite `_shared/shell.css`: sticky two-row header (status strip row: brand
   slot, glowing credits/RP counters, backpack headroom; chip row:
   horizontally scrollable anchor chips, own scrollbar, never page-wide),
   `--header-h` layout constant, per-section `scroll-margin-top`,
   `html{scroll-behavior:smooth}` + `prefers-reduced-motion` override, section
   rhythm (consistent spacing, hairline dividers, system-accent eyebrows), and
   the shared components carried from v1 (panels, dense rows, counters + glow,
   ring gauge, variant cards).
3. Rewrite `_shared/shell.js`: drop the tab-bar renderer and inner-tab logic
   (forbidden in v2); keep `formatCompact`/`pulse`/`spawnPop`; add scrollspy
   (IntersectionObserver, rootMargin under the header, toggles `.is-active` on
   the chip for the section in view — passive highlight, no `role=tab`), dialog
   open/close wiring, and the deterministic MINE micro-sim (contract §5).
   Static header markup lives in the page source (single page → no renderer
   needed, research R3 superseded); the logo SVG is pasted from `_shared/logo.svg`
   into the brand slot at authoring time.
4. Fill `#mine` with the v1 Mine content: shaft chip row (Surface active / Iron
   unlocked / Gold locked + hint "Earn 2500 cr to unlock"), ring-gauge MINE
   button (signature element), vein readout with dense ore rows + block-hit
   progress, level 2 + XP bar, Resurvey, field-summary rows (now anchor links
   `#haul` / `#tools`), edge-variant cards (depleted vein, backpack full →
   `#haul`). Copy from data-model §1; unslop rules applied inline.
5. Run `build.mjs`, then the owner-reviewable checkpoint: canvas opens at
   390 px, header sticky, chips jump, hero ring visible.

### WP2 — Haul + Tools sections (US2, P2)

Port v1 `haul.html` / `tools.html` blocks into `#haul` / `#tools`, converting
inner tabs to stacked blocks: `#haul` stacks **Ore carry** (held + live prices
+ sell controls; price-band detail via `<details>`) → **Bars** (flat prices,
per-row sell) → **Backpack** (95/100, capacity upgrade row, robot backpack).
`#tools` stacks **Pickaxes** (equipped hero + repair, Steel craft preview with
have/need 41/40 · 30/25, full ladder with locked prereqs, Neutronium hidden)
above **Rigs** (Crawler owned: shaft assignment + upgrade rows; Mining Bot
"Need 500" disabled; Industrial/Quantum locked). Edge-variant cards (no rigs,
max tier) stay in-section. Cross-links become anchors (`#haul`, `#tools`).

### WP3 — Furnace + Research sections (US3, P3)

Port v1 `furnace.html` / `research.html` into `#furnace` (Basic Furnace header,
running batch with 23s countdown, seven icon-flow recipe rows, Gold/Redstone
locked rows, upgrade control, empty-queue variant) and `#research` (RP balance,
conversion row disabled at 420 cr with direction "Sell ore in Haul" → `#haul`
anchor, five-node tree with researched/available/short/locked statuses,
zero-RP variant).

### WP4 — Settings, dialog overlays, Admin (US4, P4)

Port v1 `settings.html` / `dialogs.html` / `admin.html`: `#settings` stacks the
four blocks (Display / Save / Danger visually separated / Dev); the three save
flows become native `<dialog>` overlays opened from Settings rows (reset confirm
with plain consequences, export code + Copy, import error state); `#admin` is
the final section with the dev-only badge and six grant sections. Admin is
reached from the Settings Dev row (in-canvas anchor + scroll). Delete the seven
superseded sources and their built outputs (WP0 port audit complete).

### WP5 — Copy polish

Unslop pass over every canvas text (research R11): banned list scan, sentence
case, plain verbs, exact `mining.ts` game terms, no exclamation marks, no
"Welcome to". Fix before the walk so the walk validates final copy.

### WP6 — Walk, audits, hygiene, ship

1. Rewrite `mocks-walk.mjs` per contract §6 (single canvas: layout, header,
   chip/anchor walk, free-scroll section order, dialog walk, `<details>` walk,
   micro-sim, per-section content strings, paradigm audit SC-009, tokens,
   self-containment, unslop scan; `logo.html` checks unchanged).
2. Run `node docs/mocks/040/build.mjs` then the walk until exit 0 (local
   verification gate; no CI/npm wiring added — ponytail rung 1).
3. Token audit (SC-006) + `git diff --stat main...HEAD -- src/` empty (SC-008).
4. `/ponytail-debt` over everything introduced; resolve or promote comments.
5. Feature Ledger (`.specify/memory/roadmap.md`) update.
6. Commit + push (`speckit.git.commit-push` conventions); completion report —
   no PR without owner approval (FR-014).

## Complexity Tracking

None — Constitution Check passed with no violations. (Two interpretation
notes, carried in research and flagged for owner awareness in the completion
report, not constitution violations: the build-inlines reading of FR-002
(R12), and the walk staying a manual `node` gate with no npm/CI wiring (R8 as
adapted).)