# Quickstart Validation: Screen Cleanup Bundle (Feature 153)

DOM/programmatic validation only — no vision, no screenshots (owner rule). Maps to
SC-001…SC-008 in [spec.md](./spec.md); edit pins live in [plan.md](./plan.md) and
ripple analysis in [research.md](./research.md).

## Prerequisites

- Branch `HOT5/153-scene-title-stockpile` with the implement commits.
- `npm install` done; `/frontend-design` gate run before implement (Principle XII).
- Dev server detached on a NON-5173 temp port (Invoke-CimMethod Win32_Process Create,
  log `%TEMP%\it-dev-156.log`, killed after validation):
  `npx vite --port <TEMP_PORT> --strictPort` (npm only, never pnpm).

## Local gates (run first)

```bash
npm run typecheck   # must be clean — catches dead-symbol leftovers from the removals
npm run lint        # must be clean
```

Test suite is CI-only (owner rule); CI is the counting authority for the updated tests
listed in plan.md §(d)/(e).

## Static sweep (after implement, before playtest)

Grep the working tree for the removed symbols — every hit must be gone from `src/`:

- `worksite-stock`, `quickStock`, `veinBalance`, `Stockpile`
- `offline`, `offlineSummary`, `While you were away`, `REASON_TEXT`, `handleOfflineDismiss`
- `forest-route`, `flintPick`, `Next at the Workshop`, `Go to Workshop`

Expected survivors: `#recovery` (Save recovery — different feature), `STOCK_LABELS`
(shortfall text at SteamMvpScreen.tsx ~994/~1004), `ReplaySummary` in the engine,
catch-up simulation in `advanceSteam`.

## Headless DOM validation (web-game-playtest skill)

Open the dev-server URL headless; iterate all six tabs (Forest, Mine, Workshop, Power,
Tower, Inventory) via the tab rail; capture console errors throughout.

| Check | Scenario | Expected |
|-------|----------|----------|
| SC-001 | Every tab: scan rendered text for "Stockpile" | 0 occurrences on all six tabs |
| SC-002 | Every tab: first **visible** (non-hidden, non-zero-rect) text-bearing element of `.work` | its tab title: Forest / Mine / Workshop / Power / Tower / Inventory (Inventory led by the `#stock` summary) |
| SC-003 | Viewport 1280px: `getBoundingClientRect().height` of the scene frame on Forest, Mine, Workshop | 345px ± 2px, identical on all three |
| SC-004 | Viewport 800px, then 320px | ≈304px at 800; 128px at 320 (floor) |
| SC-005 | Seed an away save: walkthrough state saved at T, `Date.now()` advanced ≥30 s before load; render every tab | 0 occurrences of "While you were away" / "s simulated"; no Dismiss / Inspect Tower buttons; `#offline` element absent; **and** inventory ledger shows the copper ingots earned during catch-up |
| SC-006 | Every tab: scan for "Next at the Workshop" and "Go to Workshop" | 0 occurrences |
| SC-007 | Visit all six tabs; click one action button per scene tab (e.g. Cut wood, Dig stone, a craft row) | zero console errors; each click changes state (inventory/stock increments or feedback line updates) |
| SC-008 | Export save (`store.exportSteam()`), import it back through the store; also load a save written by the pre-change build if available | round-trips with no console warning, no data loss; no migration involved |

Also confirm (FR-003, FR-005):

- Forest/Workshop: the `#feedback` aria-live line still renders in `.worksite-readouts` after a gather click.
- Mine: `#tool-state` equipped readout still appears inside the Mine section under the heading.
- Power/Tower/Inventory side scene keeps its square aspect (base `.scene-surface` untouched).

## Cleanup

Kill the detached dev server process; confirm `%TEMP%\it-dev-156.log` holds no console
errors beyond expected vite HMR noise. Then commit + push per the SDD flow, update the
Feature Ledger (`.specify/memory/roadmap.md`), and run `/ponytail-debt` (expect zero
new `ponytail:` comments — the diff is pure deletion).