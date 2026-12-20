# Quickstart: Mock Set Validation Guide

**Feature**: 041-full-app-redesign | **Date**: 2026-12-20

How to build, open, walk, and verify the mock set end to end. Contracts and
entity rules live in [contracts/mock-page-contract.md](./contracts/mock-page-contract.md)
and [data-model.md](./data-model.md) — referenced, not duplicated.

## Prerequisites

- Node (repo toolchain) with `node_modules` installed (`npm install` — npm
  only, never pnpm; ignore the untracked `pnpm-lock.yaml` /
  `pnpm-workspace.yaml` at the worktree root).
- Playwright chromium present locally (confirmed: ms-playwright cache has
  chromium builds; `npx playwright --version` works).
- `python` on PATH for the logo-design skill scripts (Windows: use `python`,
  not `python3`).
- Network once, to fetch the two IBM Plex Mono latin-subset woff2 files
  (R2 in research.md) — after that everything works offline.

## Build the pages

```bash
node docs/mocks/041/_shared/build.mjs          # writes index.html + logo.html
node docs/mocks/041/_shared/build.mjs --check  # fail if committed pages differ from block sources (contract C8)
```

Pages are committed build output — edit `_shared/blocks/`, never the pages
directly (C8).

## Open and walk by hand (the owner's phone path)

1. Open `docs/mocks/041/index.html` (or share it as a single artifact link —
   it is strictly self-contained, works over `file://` and offline).
2. Tap through the tab strip: Mine → Inventory → Equipment → Shop → Market →
   Furnace → Research. Expected: each surface renders as a portrait
   single-column flow, shell (status strip + tabs) stays visible, no
   horizontal scrolling, every blocked state shows its exit guidance.
3. On Mine: tap MINE. Expected: vein remainder drops, ring gauge fill moves,
   yield floats, credits/XP tick; at zero remainder the depleted state shows
   Resurvey guidance.
4. Tap the gear → settings overlay with every current entry (UI size, cloud
   save, export, import, admin panel, reset). Entries open their dialogs;
   `#dialogs` shows all three dialog states stacked. `#admin` is marked
   dev-only.
5. Deep-link any surface: append the hash (`index.html#market`). Expected:
   that surface renders standalone with the shell intact.
6. Open `logo.html`: three concepts, each with its one-line idea, true
   64/32/16 px tests, one-colour + palette variants, stated recommendation,
   and the kit offer. Stop at the checkpoint — no kit work (FR-021).
7. Toggle OS reduced-motion: glow/ambient animation suppresses, content stays
   readable (US1 SA4).

## Automated verification (owner-mandated Playwright walk, FR-023/FR-024)

```bash
node docs/mocks/041/_shared/verify.mjs
```

Loads both committed pages over `file://` (no server, no dev-server rule
needed) and asserts every contract invariant:

| Check | Contract |
|---|---|
| All 10 routes render standalone with shell intact; click-only tab walk | C2 |
| Zero external requests (`file:`/`data:` only), zero console errors | C1 |
| No horizontal overflow at 390×844 and 320×568; ≥ 44 px targets | C3 |
| Backdrop `rgb(10, 14, 24)`; computed font IBM Plex Mono; anchors present; glowing tabular counters | C4 |
| Ring gauge on `#mine`, fill bound to depicted vein state, swing micro-sim moves it | C5 |
| Popovers open on tap; focus styles; reduced-motion emulation | C6 |
| Combat-regex + unslop vocabulary scans over rendered text; guidance presence on blocked states | C7 |
| Build freshness (`--check` equivalent) and zero `src/` diff | C8 |

Expected outcome: exit 0 with a per-route report, all checks green. Any red
line is fixed in `_shared/blocks/` and re-verified before the feature is
"done". Screenshots are a last resort per owner policy — the walk is
assertion-based, not visual.

## Logo pass (logo-design skill)

```bash
python "C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/scripts/svg_audit.py" docs/mocks/041/_shared/logo/concept-a.svg docs/mocks/041/_shared/logo/concept-b.svg docs/mocks/041/_shared/logo/concept-c.svg
python "C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/scripts/preview_sheet.py" <svgs> -o preview.html
```

Size ladder (64/32/16 px), one-colour, and palette-on-dark tests per the
skill's Phase 5; concept sheet for chat presentation per Phase 6. The
checkpoint (recommendation + kit offer) goes to the owner through the
coordinator — the cycle stops there.

## Copy pass

Run `/unslop` over `_shared/blocks/` after all fragments are drafted, then
re-run `verify.mjs` — C7's text scans must come clean (SC-006/SC-007).

## Quality gates for this feature

- Playwright walk green (above) — the feature's verification.
- `npm run typecheck` + `npm run lint` green (repo unchanged for `src/`;
  `_shared` scripts stay lint-clean, R7).
- Zero diff under `src/` (SC-009): `git diff --name-only <base>..HEAD | grep ^src/`
  is empty.
- `/frontend-design` gate cleared before any markup (T0, design-record.md
  committed).
- `/ponytail-debt` run and resolved post-implementation (Principle X).
- Feature Ledger (`.specify/memory/roadmap.md`) updated.
- No PR without explicit owner approval (FR-006).