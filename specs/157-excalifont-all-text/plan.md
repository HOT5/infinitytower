# Implementation Plan: Excalifont for ALL Game Text

**Branch**: `HOT5/165-excalifont-font` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

Owner decision: every piece of game text renders in the bundled hand-drawn Excalifont.
Root cause is dead/misleading font plumbing in `src/ui/styles.css`: `--sans` points at
"Space Grotesk" (not bundled anywhere → silent system Segoe UI fallback), the Steam Age
root hardcodes `system-ui`, `--mono` (Consolas) heads Steam/quest-book sections, and
Excalifont appears in only ~9 scattered selectors. The fix is a styling/asset-only
change: delete the three dead variables, repoint every font declaration to the single
`--excali` stack, remove the save-code textarea's monospace line, and vendor the OFL
license. No engine, state, save-schema, or gameplay change (FR-006). No canvas text
exists to migrate (verified, R5). Verification is program-first per owner rule: static
grep audit + a Playwright computed-style sweep, no screenshots.

## Technical Context

**Language/Version**: TypeScript 5 + React 18, Vite (dev/build), plain CSS (`src/ui/styles.css`)

**Primary Dependencies**: React 18; Vitest 2 (jsdom) for the unit suite; Playwright 1.61.1
(installed, chromium builds present under `%LOCALAPPDATA%/ms-playwright`) for the
one-off verification sweep; break_infinity.js via `src/lib/decimal.ts` (untouched)

**Storage**: N/A — no persisted state touched (FR-006); the font is a static asset in `public/fonts/`

**Testing**: `npm run test` (vitest, jsdom — CSS vars do not resolve there, so dynamic
font checks run in real chromium via Playwright, not vitest); quality gates typecheck/lint/test

**Target Platform**: Desktop browser, fixed 1280×720 stage with fit-to-window scaling (`src/lib/viewport.ts`)

**Project Type**: Web game (Vite SPA)

**Performance Goals**: Zero network font requests (SC-005); `font-display: swap` already
in place; no runtime cost beyond the existing 52 KB woff2

**Constraints**: Offline/self-hosted only (Principle VII); no code comments (owner rule,
FR-008); no screenshots — program-first verification (FR-005); no engine/content/state
edits (FR-006); ponytail minimalism — deletion over addition, no new variables (Principle X)

**Scale/Scope**: One stylesheet (`src/ui/styles.css`, ~21 font declarations), one asset
folder (`public/fonts/`), zero TSX changes (no inline `fontFamily` anywhere in `src/ui`)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status |
|-----------|--------|
| I. Spec-Driven | PASS — spec exists (`specs/157-excalifont-all-text/spec.md`), plan follows the SDD flow |
| II. Data-Driven Content | N/A — no game content touched |
| III. Decimal Everywhere | N/A — no gameplay quantities touched |
| IV. Deterministic Engine | N/A — no engine files touched (FR-006) |
| V. Save Compatibility | N/A — no save-schema or persisted-state change |
| VI. Composable Extraction / No Combat | N/A — no resolver/mining change; no combat words introduced, smoke combat-regex gate stays green |
| VII. Player-Respecting | PASS — font stays self-hosted, offline-capable, zero network font requests (SC-005) |
| VIII. (RETIRED) | N/A |
| IX. Model-Tiered Delegation | N/A — single small worker step, no delegation needed |
| X. Ponytail Minimalism | PASS — deletes 3 dead variables and 1 redundant declaration; adds zero new variables, zero new abstractions; no `ponytail:` comments needed (owner rule bans code comments anyway, FR-008) |
| XI. Composable Extraction | N/A — extraction pipeline untouched |
| XII. Frontend-Design Gate | **ACTION REQUIRED at implement start** — this is a typography change, so `/frontend-design` MUST be invoked before any CSS edit. The design decision is already fixed by the owner (single typeface: Excalifont for all text); the gate run records it and checks fallback/metric implications. |
| XIII. Power Allocation | N/A — gameplay untouched |

No violations → Complexity Tracking table stays empty. Post-design re-check (after
Phase 1): unchanged — still PASS, with the Principle XII gate carried into tasks as the
mandatory first implement action.

## Project Structure

### Documentation (this feature)

```text
specs/157-excalifont-all-text/
├── plan.md              # This file
├── research.md          # Phase 0 — decisions R1–R7 (all verified)
├── data-model.md        # Phase 1 — font variable/declaration inventory
├── quickstart.md        # Phase 1 — program-first verification scenarios
└── tasks.md             # Phase 2 output (/speckit-tasks — NOT created here)
```

No `contracts/` directory: this feature exposes no external interface — it is an
internal styling change; the verification contract lives in `quickstart.md`.

### Source Code (repository root)

```text
src/ui/styles.css        # the only code file edited: font vars + declarations
public/fonts/
├── excalifont.woff2     # existing bundled font (unchanged, bundled as-is per FR-002)
├── OFL.txt              # NEW: vendored SIL OFL 1.1 license text (FR-007)
└── README.md            # status block updated (vendoring no longer outstanding)
```

**Structure Decision**: Single web app; no new files under `src/`. No TSX, engine,
content, or state file changes.

## Complete Selector Inventory (styles.css)

### Delete (variable definitions and dead declarations)

| Line | Selector/scope | Change |
|------|----------------|--------|
| 43 | `:root` | delete `--sans: "Space Grotesk", ...` |
| 44 | `:root` | delete `--ink-font: var(--excali)` (defined, never referenced) |
| 435 | `.save-code-area` | delete `font-family: ui-monospace, SFMono-Regular, monospace` line (inherits Excalifont; R4) |
| 1001 | `.steam-screen` scope | delete `--mono: Consolas, monospace` |

### Repoint `var(--sans)` → `var(--excali)` (8 sites)

| Line | Selector |
|------|----------|
| 57 | `:root` (global default `font-family`) |
| 77 | `body` |
| 151 | `.sketch-btn` |
| 202 | `.sketch-ghost` |
| 255 | `.topbar-nav__btn` |
| 805 | `.machine-card__buy` |
| 846 | `.tap-target__chip` |
| 953 | `.research-sequence__buy` |

### Replace `system-ui` / `var(--mono)` → `var(--excali)` (11 sites)

| Line | Selector | Declaration |
|------|----------|-------------|
| 1031 | `body:has(.steam-screen)` | `font: 14px/1.45 system-ui, sans-serif` → `font: 14px/1.45 var(--excali)` (var() is valid inside the `font` shorthand) |
| 1039 | `.steam-screen .brand, .steam-screen .mine strong, .steam-screen h2` | `font-family: var(--mono)` → `var(--excali)` |
| 1212 | `.steam-screen .stock-panel summary` | `font: 700 23px/1.45 var(--mono)` → `var(--excali)` |
| 1258 | `.quest-book h1, .quest-book .hero h2` | `font: 700 1.8rem/1.12 var(--mono)` → `var(--excali)` |
| 1260 | `.quest-book .eyebrow, .subhead, .progress-count, .plate-label` | `font: 13px/1.4 var(--mono)` → `var(--excali)` |
| 1271 | `.quest-book .chapter-count` | `font: 12px var(--mono)` → `var(--excali)` |
| 1274 | `.quest-book .group-title` | `font: 12px/1.4 var(--mono)` → `var(--excali)` |
| 1278 | `.quest-book .state` | `font: 12px/1.3 var(--mono)` → `var(--excali)` |
| 1336 | `.steam-screen :is(.kv dd, .ledger b, .action-row > div:nth-child(2) small, .progress small)` | `font-family: var(--mono)` → `var(--excali)` (keep the `font-variant-numeric: tabular-nums` on line 1337 — R3) |
| 1453 | `.steam-screen .compact-group h3` | `font: 700 14px/1.45 var(--mono)` → `var(--excali)` |
| 1465 | `.steam-screen .compact-measure` | `font: 13px/1.45 var(--mono)` → `var(--excali)` |

### Untouched (verified)

- `@font-face` block (62–63) and `--excali` definition (42) — the surviving single source
- `--num-features: tabular-nums` (45) + its 4 usages (307, 523, 703, 786) and the
  explicit `tabular-nums` declarations (1102, 1106, 1143, 1337) — no-op on Excalifont,
  active on fallback fonts (R3)
- The ~9 existing `var(--excali)` selectors (242, 305, 394, 581, 600, 665, 699, 768, 831)
- `index.html` — no font references anywhere (SC-005)
- All `.tsx` files — no inline `fontFamily` styles exist

### Assets

- Add `public/fonts/OFL.txt` (SIL OFL 1.1 full text; Excalifont © its authors) — FR-007
- Update `public/fonts/README.md` status block: vendoring complete

## Numeric alignment decision (explicit, per task brief)

Owner default was "Excalifont everywhere, tabular-nums via `--num-features` if it
works". **It does not work**: the bundled woff2's GSUB has no `tnum` feature (only
`liga`, `locl`, `ordn`, `zero` — fontTools-verified). Numeric alignment via
tabular figures is therefore **dropped** as a mechanism; columns keep alignment through
existing `text-align: right` rules. `tabular-nums` declarations are left in place as a
no-op on the primary font and a live rule for fallback fonts.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

## Implementation order (for /speckit-tasks)

1. `/frontend-design` gate (Principle XII — mandatory before any CSS edit)
2. `src/ui/styles.css` edits per the inventory above (delete vars, repoint declarations)
3. Vendor `public/fonts/OFL.txt`, update `public/fonts/README.md`
4. Verification per `quickstart.md` (static audit → Playwright sweep → quality gates)
5. `/web-game-playtest` before declaring the build verified; `/ponytail-debt` (expect
   zero new `ponytail:` comments); Feature Ledger row update