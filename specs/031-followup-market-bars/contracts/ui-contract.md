# UI Contract: 031 Follow-up — Bars Display Scope + Market Full Width

This feature has no external interfaces; the contract is the expected DOM/CSS
shape after implementation. Tests in CI assert the DOM half.

## Furnace view (FR-001, FR-002)

- `FurnaceScreen` renders NO passive bars section: no element with class
  `.furn-bars-row`, no `furn-section__eyebrow` reading "Bars", no "No bars
  held" text — with or without bars held.
- Unchanged on the Furnace screen: header (tier + Upgrade), Queue section
  (incl. its "Nothing smelting" empty state via `.furn-empty`), Recipes
  section.
- `heldRows`/`bars` locals are gone; `ZERO` import and `content.bars` recipe
  usage remain.
- Inventory tab: held-bars strip unchanged (FR-002) — `InventoryScreen.tsx`
  is NOT touched by this feature.

## Market view (FR-003, FR-004, FR-005)

- CSS-only change in `src/ui/styles.css`:
  - `.mkt-head`, `.mkt-row`, `.mkt-tabs`: remove `max-width: 760px;` and
    `margin: 0 auto;` (each keeps `width: 100%`).
  - Stale 760px-rationale comments updated to state the full-width policy.
- No `.tsx` edits: `MarketScreen.tsx` and `MarketPanel.tsx` unchanged.
- `--mkt-cols` templates (ore and bars variants) unchanged; `fr` weights
  stretch to the wider grid; the 152px sell column stays fixed.
- Behavior unchanged (FR-005): prices, countdown, trends, per-row sell,
  sell-all dispatch the same store actions.

## Scope guard (FR-006)

- Shared `mkt-row__sell` class (also used by the Furnace Upgrade button and
  Research buttons) has no width rules and is not edited — those screens are
  visually unchanged.
- No other selector outside the three `.mkt-*` width rules and the dead
  `.furn-bars-row*` rules changes.

## Dead CSS removed (ponytail: deletion)

- `.furn-bars-row`, `.furn-bars-row__name`, `.furn-bars-row__bal`,
  `.furn-bars-row__value` (styles.css ~2699–2731) — no remaining consumers.
- Kept: `.furn-empty` (Queue empty state), `.furn-section__head`/`__eyebrow`
  (Queue/Recipes + ResearchScreen).