# Implementation Plan: Full App Redesign — UX + Singularity Visual Layer

**Branch**: `HOT5/040-redesign` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

## Summary

Ship the redesign as **static mock pages only** (FR-014: zero changes under
`src/`): eight self-contained phone-friendly HTML pages under `docs/mocks/040/`
covering all 11 surfaces per the spec's coverage table, plus a logo concept
sheet. The five-tab loop-order IA (Mine / Haul / Tools / Furnace / Research),
the persistent shell (glowing credits/RP/backpack status strip + tab bar), and
the Singularity token system are specified bindingly; this plan fixes the
mechanics around them:

1. **Shared assets, not duplicated inlines** (research R1/R3): one
   `assets/mocks.css` (tokens, base64 IBM Plex Mono, shell CSS) and one
   `assets/mocks.js` (shell renderer, inner-tab hash logic, decorative mock
   interactions) referenced relatively by every page; page files carry only
   surface content + inline page styles. Zero external references — every page
   opens from `file://` with no server.
2. **Static snapshot state** (research R6, data-model §1): one consistent
   early-to-mid-game snapshot (420 cr balance, 50 RP, level 2, Iron Pickaxe
   240/400, Crawler Drone owned, one research node bought) baked into every
   page, traced value-by-value to `src/content/mining.ts`. Unlock semantics
   verified against the engine (`store.ts:160` checks current balance), so
   locked/unaffordable/affordable states all coexist plausibly.
3. **Walkable without screenshots** (FR-010, research R2/R8): real `<a>` tab
   links + hash-driven inner tabs; a standalone Playwright script
   `scripts/mocks-walk.mjs` (already-installed `playwright` dep) asserts
   navigation, geometry, zero network, tokens, content strings, and banned
   filler from `file://` URLs; wired into `pr-checks.yml`.
4. **Logo via the logo-design skill, fast-track** (research R7): three
   concepts, text-based audits, standalone `logo.html` concept sheet; the
   recommended mark sits in the shell brand slot; the Phase 7 kit waits for the
   owner's pick (worker cannot relay a mid-task answer).
5. **Copy pipeline** (research R11): write from real content names → unslop
   pass → walk validates final copy.

Gates: `/frontend-design` before any page code (Principle XII), ponytail active
throughout (Principle X), `/ponytail-debt` + Feature Ledger update after
implementation.

## Technical Context

**Language/Version**: Static HTML5 + CSS3 + vanilla ES2020 JS (no framework, no
build step for the mocks). Repo stack unchanged: TypeScript strict + React 18 +
Vite 5.

**Primary Dependencies**: NONE new. Reuse in-repo: `playwright@^1.61.1`
(devDependency, library mode). External at build time only: IBM Plex Mono
woff2 download from Google Fonts (runtime must be zero-network, FR-002), and
the logo-design skill's dependency-free Python scripts (`python` on Windows).

**Storage**: N/A — mocks are static; no localStorage, no save schema touched
(save v6 untouched, Constitution V).

**Testing**: Playwright walk `scripts/mocks-walk.mjs` via `npm run mocks:walk`
(local verification gate per 037 precedent + CI step in `pr-checks.yml`).
Vitest suite untouched; standing rule keeps `npm test` CI-only.

**Target Platform**: phone browsers at 360–430 px (owner review on a phone via
`file://` or folder copy), expanding to desktop width; headless chromium in CI.

**Project Type**: docs/mocks addition to the existing single-project repo —
nothing under `src/`, `tests/`, or the save schema changes (SC-008).

**Performance Goals**: pages render instantly from disk; single shared CSS/JS
payload (< 250 KB total incl. base64 fonts); no ambient animation loops
(FR-012).

**Constraints**: zero external references at runtime (FR-002); exact owner
tokens `#0a0e18` / `#58c4dd` / `#9d7bd8` + IBM Plex Mono (FR-003/SC-006); tap
targets ≥44 px, no horizontal scroll at 390 px (FR-009/SC-003); no combat
vocabulary anywhere (Constitution XI); no reference to any other redesign or
mock set (FR-016); npm only; no PR without owner approval.

**Scale/Scope**: 9 HTML files (8 pages + logo sheet), 2 shared assets, 1 walk
script, 1 npm script, 1 CI step. No engine/content/state edits.

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 design — still passes.*

| Principle | Status | How |
|-----------|--------|-----|
| I Spec-Driven | ✅ | This plan follows `constitution → spec → plan → tasks → implement`; spec at `db40993`. |
| II Data-Driven Content | ✅ N/A | No engine content; mock copy sourced FROM `content/mining.ts` (FR-008), never invented. |
| III Decimal Everywhere | ✅ N/A | No gameplay math in mocks; numbers are static display strings in compact notation (`format.ts` behavior). |
| IV Deterministic Engine | ✅ | Engine untouched. Mock JS uses a scripted deterministic sequence, no `Math.random` (contract §5) — keeps the walk stable. |
| V Save Versioning | ✅ | Save schema v6 untouched; no storage code. |
| VI Incremental Slices | ✅ | Work packages ordered P1→P4 (WP1 Mine+shell alone is a reviewable increment, US1). |
| VII Player-Respecting | ✅ | Copy states consequences plainly (reset dialog), errors give direction, empties are invitations (data-model §2). |
| VIII Knowledge Capture | ✅ N/A | Retired (v3.0.0); durable record = this spec/plan + Feature Ledger update at implement. |
| IX Model-Tiered Delegation | ✅ | Implement step runs under the coordinator's routing; design decisions (this plan) at orchestrator tier, page authoring delegable to sonnet tier, walk/audit chores to haiku tier. |
| X Ponytail | ✅ | Skill active for every implement task; shared-asset strategy minimizes files/diff (ladder rung 5: playwright already installed); `/ponytail-debt` scheduled in WP6. |
| XI Composable Extraction, No Combat | ✅ | No engine code; all copy in mining/extraction vocabulary; the smoke combat-regex gate scans the rendered React app, unaffected by `docs/`. |
| XII Frontend-Design Gate | ✅ Scheduled | `/frontend-design` runs as WP0's first action, before any page code, using the spec's binding direction + token table as the brief input. |

No violations → Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/040-full-app-redesign/
├── plan.md              # This file
├── research.md          # Phase 0 — R1–R11 decisions
├── data-model.md        # Phase 1 — snapshot state + tokens + page map
├── quickstart.md        # Phase 1 — validation guide
├── contracts/
│   └── mock-pages.md    # Phase 1 — page/shell/nav/walk contract
└── tasks.md             # Phase 2 output (tasks step — NOT this plan)
```

### Source Code (repository root)

```text
docs/mocks/040/
├── index.html           # Mine (home)
├── haul.html            # Haul — Ores | Bars | Storage
├── tools.html           # Tools — Pickaxes | Rigs
├── furnace.html         # Furnace
├── research.html        # Research
├── settings.html        # Display / Save / Danger / Dev
├── dialogs.html         # #reset / #export / #import
├── admin.html           # Dev-only grants
├── logo.html            # Logo concept sheet
└── assets/
    ├── mocks.css        # tokens + base64 fonts + shell CSS
    ├── mocks.js         # shell renderer + tab logic + mock interactions
    └── fonts/           # source woff2 (kept for regeneration)

scripts/
└── mocks-walk.mjs       # Playwright walk (new)

.github/workflows/
└── pr-checks.yml        # + playwright install + npm run mocks:walk step

package.json             # + "mocks:walk" script
```

**Structure Decision**: Mocks live under the existing `docs/` tree (which
already hosts reference material); no new top-level directory. The walk script
follows the repo's flat `scripts/` convention (new directory — none exists
today; one file justifies it over burying the script in `docs/`). `src/`,
`tests/`, engine, content, and save schema are untouched (SC-008).

## Implementation Work Packages

Ordered; the tasks step turns these into the checklist. WP1 is independently
reviewable (US1/P1); later WPs assume the shell from WP0.

### WP0 — Gates, scaffold, assets, logo

1. Run `/frontend-design` (Principle XII) with the spec's Design Direction +
   token table as the brief; record the design decisions it binds.
2. Session gate check; confirm branch `HOT5/040-redesign` at latest.
3. Download IBM Plex Mono woff2 (400/500/700, latin subset) → `assets/fonts/`;
   base64-embed `@font-face` into `mocks.css` (research R5).
4. Author `assets/mocks.css`: token custom properties (data-model §3), shell
   layout (status strip, bottom tab bar ≤900 px / left rail above), shared
   components (panels, dense rows, counters + glow classes, ring gauge, chips),
   motion + `prefers-reduced-motion`.
5. Author `assets/mocks.js`: shell renderer (contract §3 hooks), inner-tab hash
   logic (R4), scripted MINE/sell interactions (contract §5).
6. Logo-design skill, fast-track (research R7): brief from assumptions
   (name "Infinity Miner", Telegram idle-mining audience, adjectives:
   deep-space / precise / luminous / industrial; constraints: 16 px, one
   colour, on `#0a0e18`); category cliché scan (pickaxe literalism is the
   trap); 3 concepts across mark types; build black-first SVGs;
   `svg_audit.py` + `preview_sheet.py` loops (text/HTML output; any PNG review
   routes through a subagent per owner memory); emit `logo.html` concept sheet
   (3 concepts, 64/32/16 px ladder, recommendation); pick the recommended mark
   for the brand slot. Stop at the concept checkpoint; describe the kit in the
   completion report.

### WP1 — Mine page (US1, P1)

`index.html`: shaft chip row (Surface active / Iron unlocked / Gold locked +
hint), vein readout with dense ore-channel rows + block-hit progress, ring-gauge
MINE button (signature element), level + XP bar (level 2, 37/174), Resurvey,
compact ops summaries (top haul, next-pickaxe preview, rig status), edge-variant
cards (depleted vein, backpack full). Copy from data-model §1; unslop rules
applied inline.

### WP2 — Haul + Tools (US2, P2)

`haul.html`: Ores (held + live prices + sell controls + tooltip bands), Bars
(flat prices, per-row sell), Storage (backpack 95/100, capacity upgrade row,
robot backpack). `tools.html`: Pickaxes (equipped hero + repair, Steel craft
preview with have/need, full ladder with locked prereqs, Neutronium hidden),
Rigs (Crawler owned: shaft assignment + upgrade rows; Mining Bot purchase row
"Need 500"; Industrial/Quantum locked). Edge-variant cards (no rigs, max tier).

### WP3 — Furnace + Research (US3, P3)

`furnace.html`: Basic Furnace header, running batch with countdown, seven
icon-flow recipe rows, Gold/Redstone locked rows, upgrade control.
`research.html`: RP balance, conversion row (disabled at 420 cr with
direction), five-node tree with researched/available/short/locked statuses and
verbatim descriptions. Edge-variant cards (empty queue, zero RP).

### WP4 — Shell states (US4, P4)

`settings.html` (Display / Save / Danger separated / Dev), `dialogs.html`
(`#reset` confirm with plain consequences, `#export` code + Copy, `#import`
error state), `admin.html` (dev-only badge, six grant sections). Wire all
cross-links (contract §4).

### WP5 — Copy polish

Unslop pass over every page's text (research R11): banned list scan, sentence
case, plain verbs, exact `mining.ts` game terms, no exclamation marks, no
"Welcome to". Fix before the walk so the walk validates final copy.

### WP6 — Walk, audits, hygiene, ship

1. `scripts/mocks-walk.mjs` implementing contract §6 (all pages, geometry,
   network, tokens, navigation, content strings, filler scan); npm script
   `mocks:walk`; CI step in `pr-checks.yml`.
2. Run the walk until exit 0 (local verification gate; CI re-runs on PR).
3. Token audit (SC-006) + `git diff --stat main...HEAD -- src/` empty (SC-008).
4. `/ponytail-debt` over everything introduced; resolve or promote comments.
5. Feature Ledger (`.specify/memory/roadmap.md`) update.
6. Commit + push (`speckit.git.commit-push` conventions); completion report —
   no PR without owner approval (FR-014).

## Complexity Tracking

None — Constitution Check passed with no violations. (The shared-assets reading
of FR-002 is a documented interpretation, research R1, flagged for owner
awareness in the completion report — not a constitution violation.)