# Quickstart: Validating the 040 One-Scroll-Canvas Mock (v2)

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20 | **Revision**: 2

How to prove the canvas works end to end. Contract details live in
[contracts/mock-pages.md](./contracts/mock-pages.md); snapshot values in
[data-model.md](./data-model.md).

## Prerequisites

- Node 20+ and `npm ci` at the repo root (playwright is already a devDependency).
- Chromium for Playwright: `npx playwright install --with-deps chromium` (once).
- No dev server, no Python, no font downloads — everything is already on disk
  (`docs/mocks/040/fonts/`) and the build inlines it. The mocks are static
  files; everything below runs from the filesystem.

## 1. Build the deliverables

```bash
node docs/mocks/040/build.mjs
```

Inlines `_shared/` blocks + base64 fonts into each `_pages/*.html` source and
writes the two deliverables: `index.html` (the canvas) and `logo.html` (the
concept sheet). Commit both sources and outputs, as v1 did.

## 2. Automated walk (primary gate)

```bash
node docs/mocks/040/mocks-walk.mjs
```

Opens both deliverables from `file://` in headless chromium at 390×844 and
asserts, per contract §6: no horizontal scroll, zero network requests, zero
relative subresource refs, sticky-header hooks, six anchor chips, the paradigm
audit (no tab semantics, no hover-gated detail, exact section order), chip
anchor jumps landing below the header with passive highlight, free-scroll
coverage, dialog overlays opening/closing from Settings rows, the deterministic
MINE micro-sim, per-section content strings, tap targets ≥44 px, background
exactly `#0a0e18`, and the banned-filler copy scan. Exit 0 = pass. Screenshots
are never taken (owner policy: programmatic DOM verification only).

## 3. Phone review (owner acceptance)

1. Copy `docs/mocks/040/index.html` (the single file — it is fully
   self-contained) to the phone, or serve the folder from any static host.
2. Open it. Expected (US1): sticky header with glowing `420` credits, `50` RP,
   `95 / 100` backpack; the anchor-chip row under it; the Mine hero with shaft
   chips, the ring-gauge MINE button, vein rows
   Chalcopyrite/Iron/Pyrite/Copper; no horizontal scroll at 390 px.
3. Tap chips to jump between Mine → Haul → Tools → Furnace → Research →
   Settings; scroll freely through all seven sections plus Admin; open the
   three dialogs from Settings rows; close them back to the canvas without a
   dead end (SC-005). Expected per US2–US4: Haul stacks Ore carry / Bars /
   Backpack with prices and sell controls; Tools stacks the pickaxe ladder
   above the rigs rows; Furnace shows the running batch and locked
   Gold/Redstone recipes; Research shows all five nodes; Settings has four
   separated blocks; Admin is labeled dev-only.
4. Tap MINE once: strike animation, ore pop, ring step-down, backpack
   increment. Reload resets the mock (static state).

## 4. Token + copy audits (SC-006, SC-007)

- Colors: `grep -c` the exact hex values in `_shared/tokens.css` /
  `_shared/shell.css` — background `#0a0e18`, accents `#58c4dd` / `#9d7bd8`
  present; no other hues outside the derived token table (data-model §3).
- Copy: unslop pass completed before the walk (research R11); the walk's
  banned-filler scan is the mechanical backstop. Game terms must match
  `src/content/mining.ts` exactly (the walk asserts the listed strings).

## 5. Repo hygiene gates

```bash
npm run typecheck   # unchanged src/ — must stay green
npm run lint        # must stay green (walk script is plain node, not linted app code)
git diff --stat main...HEAD -- src/   # SC-008: zero changes under src/
```

Vitest is **not** run locally (standing rule: tests in CI only). The Playwright
walk is a verification gate, not a test-suite run (037 precedent). No CI step
is wired for the walk (contract §7).

## Expected outcomes summary

| Check | Command / action | Pass condition |
|-------|------------------|----------------|
| Build | `node docs/mocks/040/build.mjs` | 2 deliverables written |
| Walk | `node docs/mocks/040/mocks-walk.mjs` | exit 0, canvas + logo sheet |
| Horizontal scroll | walk assertion 1 | none at 390 px |
| Network / refs | walk assertion 2 | zero http(s) requests, zero relative refs |
| Paradigm | walk audit | no tabs, no hover-detail, section order exact |
| Tokens | walk assertion 4 + grep | exact hex values only |
| src/ untouched | `git diff` | empty for `src/` |
| Phone review | manual (§3) | US1–US4 acceptance scenarios hold |