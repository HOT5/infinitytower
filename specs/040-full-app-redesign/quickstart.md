# Quickstart: Validating the 040 Mock Pages

**Feature**: 040-full-app-redesign | **Date**: 2026-12-20

How to prove the mock set works end to end. Contract details live in
[contracts/mock-pages.md](./contracts/mock-pages.md); snapshot values in
[data-model.md](./data-model.md).

## Prerequisites

- Node 20+ and `npm ci` at the repo root (playwright is already a devDependency).
- Chromium for Playwright: `npx playwright install --with-deps chromium` (once).
- Python (`python`, not `python3`) for the logo-design skill scripts.
- No dev server. The mocks are static files; everything below runs from the
  filesystem.

## 1. Automated walk (primary gate)

```bash
npm run mocks:walk
```

Opens all 8 pages plus `logo.html` from `file://` in headless chromium at
390×844 and asserts, per contract §6: no horizontal scroll, zero network
requests, shell present with one active tab, tap targets ≥44 px, background
exactly `#0a0e18`, full tab + inner-tab navigation, per-page content strings,
and the banned-filler copy scan. Exit 0 = pass. Screenshots are never taken
(owner policy: programmatic DOM verification only).

## 2. Phone review (owner acceptance)

1. Copy `docs/mocks/040/` to the phone (or serve the folder from any static
   host — the pages need no server logic).
2. Open `index.html`. Expected (US1): status strip with glowing `420` credits,
   `50` RP, `95 / 100` backpack; shaft chips Surface/Iron/Gold with the Gold
   lock hint; vein rows Chalcopyrite/Iron/Pyrite/Copper; ring-gauge MINE
   button; no horizontal scroll at 390 px.
3. Tap through Mine → Haul → Tools → Furnace → Research → gear → Settings →
   dialogs → Admin without a dead end (SC-005). Expected per US2–US4: Haul
   inner tabs show prices/sell controls/storage; Tools shows the pickaxe
   ladder with craft preview and rig rows; Furnace shows the running batch and
   locked Gold/Redstone recipes; Research shows all five nodes with statuses;
   Settings has four separated sections; dialogs show the three states; Admin
   is labeled dev-only.
4. Tap MINE once: strike animation, ore pop, ring step-down. Reload resets the
   mock (static state).

## 3. Token + copy audits (SC-006, SC-007)

- Colors: `grep -c` the exact hex values in `assets/mocks.css` — background
  `#0a0e18`, accents `#58c4dd` / `#9d7bd8` present; no other hues outside the
  derived token table (data-model §3).
- Copy: unslop pass completed before the walk (research R11); the walk's
  banned-filler scan is the mechanical backstop. Game terms must match
  `src/content/mining.ts` exactly (the walk asserts the listed strings).

## 4. Repo hygiene gates

```bash
npm run typecheck   # unchanged src/ — must stay green
npm run lint        # includes scripts/mocks-walk.mjs (keep it lint-clean)
git diff --stat main...HEAD -- src/   # SC-008: zero changes under src/
```

Vitest is **not** run locally (standing rule: tests in CI only). The Playwright
walk is a verification gate, not a test-suite run (037 precedent), and CI
re-runs it per contract §7.

## Expected outcomes summary

| Check | Command / action | Pass condition |
|-------|------------------|----------------|
| Walk | `npm run mocks:walk` | exit 0, all pages |
| Horizontal scroll | walk assertion 1 | none at 390 px |
| Network | walk assertion 2 | zero http(s) requests |
| Tokens | walk assertion 5 + grep | exact hex values only |
| src/ untouched | `git diff` | empty for `src/` |
| Phone review | manual (§2) | US1–US4 acceptance scenarios hold |