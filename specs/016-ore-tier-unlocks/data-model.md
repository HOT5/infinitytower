# Phase 1 — Data Model: Ore Tier Unlocks & Mine Restock Economy

**Feature**: `016-ore-tier-unlocks` · **Date**: 2026-06-24

## 1) OreDefinition (authored)

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Stable ore key (kebab-case). |
| `displayName` | `string` | Player-facing name. |
| `hardnessTier` | `number` | Required hardness tier. |
| `densityTier` | `number` | Required density tier. |
| `sellPriceMin` / `sellPriceMax` | `Decimal` | Value bounds used for economy valuation. |
| `earliestPickaxeTier` | `number` | Balance hint + validation target. |

Validation:
- Exactly 15 ores authored.
- `hardnessTier >= 1`, `densityTier >= 1`.
- `sellPriceMin > 0`, `sellPriceMax >= sellPriceMin`.

## 2) PickaxeDefinition (authored)

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Stable pickaxe id. |
| `displayName` | `string` | UI label. |
| `tier` | `number` | Progression order (1..7). |
| `maxHardnessTier` | `number` | Maximum ore hardness mineable. |
| `maxDensityTier` | `number` | Maximum ore density mineable. |
| `upgradeCost` | `Decimal?` | Purchase cost except starter. |
| `prereqTierId` | `string?` | Previous tier id in chain. |

Validation:
- Single starter, linear tier chain.
- Rusty (tier 1) must only satisfy coal/tin.
- Costs monotone increasing for progression pacing.

## 3) MineDefinition (authored)

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Mine/shaft identifier. |
| `tierBand` | object | Allowed pickaxe tier band + ore threshold band. |
| `sites` | `SiteDef[]` | Existing site mapping. |
| `refreshPolicy` | object | `free-unlimited` (Mine 1) or `percent-of-value` (Mine 2+). |
| `refreshPercent` | `Decimal?` | In [0.25, 0.30] when percent policy. |

Validation:
- Mine 1 only includes ores mineable by pickaxe tiers 1–2.
- Mine 2+ include at least one ore requiring tier 3+.
- Percent refresh policies constrained to [25%, 30%].

## 4) MineRuntimeState (persisted)

| Field | Type | Notes |
|---|---|---|
| `sites[siteId].remaining` | `Record<oreId, Decimal>` | Current stock per ore. |
| `sites[siteId].regenCount` | `number` | Existing counter (keep). |
| `depleted` | `boolean` | True when mine stock is exhausted for refresh flow. |
| `lastRefreshCost` | `Decimal?` | Last computed refresh cost (for UI transparency). |

State transitions:
- `stocked -> depleted` when total mine stock reaches zero.
- `depleted -> refreshed` after successful refresh transaction.
- No state change on blocked refresh.

## 5) PlayerProgressionState (persisted)

| Field | Type | Notes |
|---|---|---|
| `credits` | `Decimal` | Spendable currency. |
| `ownedPickaxeIds` | `string[]` | Purchased/unlocked pickaxes. |
| `equippedPickaxeId` | `string` | Active pickaxe id. |
| `activeMineId` | `string` | Current mine selection. |
| `unlockedShaftIds` | `string[]` | Existing mine unlock state. |

Validation:
- `equippedPickaxeId` must be in `ownedPickaxeIds`.
- Starter pickaxe always owned.

## 6) RefreshTransaction (derived operation)

| Field | Type | Notes |
|---|---|---|
| `mineId` | `string` | Mine being refreshed. |
| `policy` | enum | `free-unlimited` or `percent-of-value`. |
| `computedCost` | `Decimal` | 0 for Mine 1; else percent of total stock value. |
| `affordable` | `boolean` | `credits >= computedCost`. |
| `result` | enum | `success` / `blocked-insufficient-funds` / `blocked-not-depleted`. |

Guarantees:
- Deterministic for identical state + content.
- Mine type/level unchanged after refresh.

## 7) Relationships

- One **PickaxeDefinition** mines many **OreDefinition** entries by threshold compatibility.
- One **MineDefinition** exposes a constrained subset of **OreDefinition** entries.
- **PlayerProgressionState** references current owned/equipped pickaxes and mine context.
- **RefreshTransaction** consumes **MineRuntimeState** + **PlayerProgressionState** and outputs new mine stock/currency state.
