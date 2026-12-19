# Phase 1 Data Model: 034 — Pickaxe Card Duplicate Materials Row

**No data model changes.** This feature is presentation-only (FR-005):

- `content.pickaxes[].recipe` (`OreCost[]`: ordered `{ oreId, qty: Decimal }`
  entries) is read by the surviving Materials stat row exactly as before —
  unchanged.
- `state.mine.inventory` (Decimal balances per ore id) is read by
  `MaterialsRow` / `coversCost` to derive covered/short state — read-only
  here; no new fields, no writes.
- No save schema change, no migration (Constitution V trivially satisfied);
  existing saves load identically.
- No engine, reducer, or content definition changes. `craftPickaxe`
  enablement (`coversCost(recipe, inventory)`) is untouched (FR-003).

Entities referenced by the spec ("next-tier card", "recipe materials") exist
already; this feature only removes one redundant render of them.