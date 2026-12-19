# Phase 1 Data Model: 035 — Market BARS Tab: Bar Icons

**No data model change.** This feature is display-only (FR-004): no schema,
migration, content, engine, or state change. Read-only surface for reference:

| Entity | Source | Role here |
|--------|--------|-----------|
| `BarDef` (`content.bars`) | `src/content/mining.ts` | Row set driver — one row per entry (`id`, `displayName`, `sellPrice: Decimal`). Ids are `${oreId}-bars`, the exact input `IngotIcon` expects. Unchanged. |
| `state.mine.bars` | `Record<barId, Decimal>` holdings | Row held-amount display (`"N held"` / `"none held"`). Read-only; unchanged. |
| `ORE_COLORS` (027 palette) | `src/ui/components/oreColors.ts` | Tint source for `IngotIcon`. Verified to cover all 9 bar ores. Unchanged. |

Save schema stays **v6**; no migration ships.