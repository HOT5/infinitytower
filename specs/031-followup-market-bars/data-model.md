# Phase 1 Data Model: 031 Follow-up — Bars Display Scope + Market Full Width

**No data model changes.** This feature touches display placement and CSS width
only:

- `state.mine.bars` (bar balances, Decimal, shipped in save v17 by 029) is read
  by the Inventory strip and the Market Bars tab as before — unchanged.
- No new state fields, no schema change, no migration (Constitution V trivially
  satisfied).
- No content definitions change (`content.bars`, market prices, recipes stay).
- No engine functions change; `settleFurnace`/`sellBar` are untouched.

Entities referenced by the spec ("bars balance", "market view state") exist
already and are only re-rendered, never mutated, by this feature.