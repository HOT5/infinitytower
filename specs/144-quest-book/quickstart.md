# Quickstart: Quest Book Validation Guide

DOM-only validation of the implemented feature (FR-013: no screenshots, no image reads anywhere — every check below is DOM text, CSS text, state read, or measurement). Tests run in **CI only**; local gates are typecheck + lint + build. npm only, never pnpm.

## Prerequisites

- Node + repo deps installed (`npm ci` if needed).
- `designs/quest-book.html` openable in a browser as the parity reference (optional; parity is verified structurally, not visually).
- A free temporary port that is **not 5173** (e.g. 5199).

## 1. Local gates (implement step, in order)

```bash
npm run typecheck
npm run lint
npm run build
```

All green before handoff. Zero code comments introduced (owner rule).

## 2. Unit coverage (CI)

- `tests/unit/steam/quest-book.test.ts` (new): fresh state → 4 Available at 0 progress, 8 Locked with correct Requires titles; after the `q-wood` gather fact → completed + Handwork 1/4; proof triple targets 6/30/12; content-module coverage (12 ids, objective-label counts, glyph keys).
- `tests/smoke/steam-mvp.test.tsx` (updated): `.quest` count 0 while closed; open → 12 quest rows; Escape → closed + focus restored.
- `tests/unit/ui/SteamMvpScreen.test.tsx` (updated call): 3-arg `selectSteamView`.

Run only in CI (owner policy). Locally, the typecheck/lint/build above are the gates.

## 3. Playable-build DOM verification (headless Playwright, text-only)

Start a dev server on the temporary port, drive it headlessly, then kill the server:

```bash
npm run dev -- --port 5199 --strictPort   # background; kill after checks
```

Checks (each a DOM query or text assertion; verdicts recorded as text):

1. **Bar swap (SC-001)**: on each of the six tabs — `#open-quest-book` present; zero matches for `#bar-wood|#bar-flint|#bar-copper-ingot|#bar-iron-ingot` and `.wallet`; brand, `#era`, `#settings-toggle` present.
2. **Removal (US3)**: zero matches for `#quest-title|#pin-name|#pin-meter|#pin-jump|#stock-jump|#goal-details|#quest-goals` on every tab; `aside.summary` still contains the scene caption and scene surface; Inventory tab `#ledger` rows still show resource counts (FR-003).
3. **Open/close (US1)**: click `#open-quest-book` → `role="dialog"` visible with 12 quest buttons; press Escape → dialog gone, `document.activeElement` is `#open-quest-book`; underlying tab selection unchanged.
4. **Fresh-profile statuses (SC-003)**: chapter counts read 0/4 ×3 + All chapters 0/12; "Gather two wood" detail shows Available, objective 0/2, mock description/reward wording; "Alloy bronze" shows Locked + "Requires craft a stone pick."
5. **Live progress (US2 scenario 4)**: gather 2 wood in the Forest (real clicks or dispatch via UI), reopen → `q-wood` Completed stamp, objective 2/2, Handwork 1/4.
6. **Parity (SC-004)**: field-by-field DOM comparison against `designs/quest-book.html` — chapter list, counts, quest names, stamp words, detail sections (hero/description/requires/objectives/rewards/back) present with mock wording; art-source audit: glyph masks/palette/stamps in `src/content/quest-book.ts` match the mock constants verbatim (text diff, no images).
7. **Contracts + responsive (SC-005)**: at 1440/959/470/365 window widths — six-tab rail order, 65/35 split (desktop), square scene surfaces, no horizontal overflow at 365, `#open-quest-book` touch target ≥44px; book panels stack at narrow width (mock's ≤720 behavior); zero console errors.
8. **Save integrity (SC-007)**: reload with the pre-feature localStorage save — loads without console warning, progress intact, book statuses match persisted facts/counters.

After the checks: kill the dev server (background job) and confirm the port is released.

## References

- Entity shapes and derivation rules: [data-model.md](./data-model.md)
- DOM identities, removed surfaces, frozen contracts, scope guards: [contracts/ui-contract.md](./contracts/ui-contract.md)
- Decision rationale (art integration, copy location, selector, sweep): [research.md](./research.md)