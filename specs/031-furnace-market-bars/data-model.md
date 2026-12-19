# Phase 1 Data Model: Furnace Bars in Inventory + Market Bars Tab

This feature adds **no new persisted state** and **no save-schema change**.
It models three existing entities plus one transient UI value.

## 1. Entities

### 1.1 Bar type (`BarDef` — existing, `src/content/mining.ts:270`)

| Field | Type | Rules |
|-------|------|-------|
| `id` | string | Stable, lowercase kebab (`/^[a-z][a-z0-9-]*$/`); the key into holdings. |
| `displayName` | string | Human-readable ("Copper Bar"); shown in Market Bars rows, Inventory strip. |
| `sellPrice` | `Decimal` | Flat credits per bar, > 0 (content validator). NEVER varies with market ticks (FR-007). |

Content today defines **9** bar types; every consumer iterates `content.bars`
(row count is content-driven — FR-004, spec Assumptions). Research-gated types
(gold, redstone) are listed with held = 0 until smelted.

### 1.2 Bar holdings (`state.mine.bars` — existing, `src/engine/model.ts:176`)

| Aspect | Value |
|--------|-------|
| Type | `Record<string, Decimal>` (optional-typed for graceful old-save degradation; reads use `bars ?? {}`). |
| Provenance | Written ONLY by `settleFurnace` on batch completion (`outputQty` per completed recipe). |
| Capacity | NOT subject to backpack capacity — `backpackUsed` reads `inventory` only (FR-002). |
| Persistence | Already in the v17 save schema (029). Loads unchanged; no migration (FR-010). |
| Invariant | Never negative; entries may be `d(0)` (sellBars clears all authored ids to zero). |

### 1.3 Market tab (transient UI state — NEW, not persisted)

| Aspect | Value |
|--------|-------|
| Values | `"ores"` (default) \| `"bars"`. |
| Lifetime | `useState` inside `MarketScreen`; never serialized, never in engine state. |
| Rule | Switching tabs changes nothing about ore prices, ore holdings, or Ores-tab behavior (spec Edge Cases). |

### 1.4 Held-bars view (derived, transient — NEW)

Computed at render time in `InventoryScreen` / `MarketScreen`:
`content.bars.map(bar => ({ id, displayName, amount: bars[bar.id] ?? ZERO }))`,
filtered to `amount > 0` for the Inventory strip; unfiltered for Market Bars
rows. Derived only — never stored.

## 2. State transitions (selling)

| Transition | Precondition | Effect | Reject (same reference) |
|------------|--------------|--------|------------------------|
| `sellBar(state, content, barId)` | `barId ∈ content.bars` ∧ held(barId) > 0 | `credits += held × sellPrice`; `bars[barId] = d(0)`; all other bars, ore inventory, market state untouched. | Unknown `barId`; held ≤ 0. |
| `sellBars(state, content)` (existing, unchanged) | Σ held × sellPrice > 0 | All authored bar types → `d(0)`; credits gain Σ. | Nothing held anywhere. |
| Ore sells (`sellOre`/`sellAll`) | — | UNCHANGED — no interaction with bars in any path. | — |

No clock, no RNG, no settlement in any bar transition (flat prices, Principle IV).
Store actions stay clock-free for this feature (contrast: ore sells settle
first — bars deliberately do NOT, since `state.market` is not read).

## 3. Validation rules carried from requirements

- FR-005/FR-009: per-type Sell is all-or-nothing for that type; zero-held
  controls are disabled in UI AND the reducer no-ops (defense in depth).
- FR-007: price read is `bar.sellPrice` — a constant per content entry.
- SC-002: credits delta must equal exactly Σ(held × fixed price) over the sold
  scope (unit-tested).