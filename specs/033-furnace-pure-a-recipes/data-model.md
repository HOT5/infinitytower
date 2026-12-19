# Phase 1 Data Model: 033 — Furnace Pure-A Recipe Rows + Copper Bar Icon

## §1. Content model change (the only data change)

`SmeltRecipeDef` (`src/content/mining.ts`) gains one optional field:

```ts
/** Pure-A icon-flow row (033): the row's main line is ore icon → arrow →
 *  ingot icon with the conversion demoted below. Absent/false = the classic
 *  icon + name + detail layout. Display-only; never persisted. */
iconFlow?: boolean;
```

- Set on `smelt-copper` only. All other recipes omit it (classic layout;
  FR-007/FR-008 keep them byte-identical apart from the name).
- Not validated: an optional display flag needs no `validateMiningContent`
  branch (no invariant to protect — an incorrect value only changes layout).
- The 9 `displayName` values change ("Smelt X" → "X"); `id`, `inputOreId`,
  `inputQty`, `outputBarId`, `outputQty`, `durationMs` are untouched.
- Two research-node `description` strings are reworded to stop quoting the
  old recipe names (gold-smelting, redstone-smelting).

## §2. Save / state: no change

- Saved state references recipes by `id` (`queue[].recipeId`,
  `researchedNodeIds` for `unlockRecipe` effects). `displayName` and
  `iconFlow` are never serialized — renaming and the new flag cannot affect
  an existing save. **No migration, no schema version bump** (Principle V).
- Engine (`engine/furnace.ts`) is untouched: queueing, settling, timing all
  key on ids and quantities.

## §3. No new entities

The copper ingot icon is presentation (a component's SVG art), not content
data. No new ore, bar, recipe, or research entry is added — the bar
`copper-bars` already exists; the flow row consumes its `displayName` for the
sub-line exactly as the classic row does.