# Phase 1 Data Model: Pickaxe Repair Discoverability UX Fix

**Feature**: 037-pickaxe-repair-ux | **Date**: 2026-12-19

## New entities: NONE

This is a presentation-only feature. It introduces no new state fields, no new
content entries, and no save-schema change — **schema stays v19, no migration**
(FR-007/FR-009; Constitution V untouched).

## Read-only state the displays consume (existing, unchanged)

| Field | Shape | Read by | Notes |
|-------|-------|---------|-------|
| `state.mine.equippedPickaxeId` | `string` | MineScreen → VeinPanel; EquipmentScreen hero | selects the equipped tier |
| `state.mine.ownedPickaxeIds` | `string[]` (optional; equipped always counts as owned) | EquipmentScreen ladder | gates the owned-card repair surface |
| `state.mine.pickaxeDurability` | `Record<string, Decimal>` (optional map) | both surfaces | fallback idiom `?? tier.durabilityMax` — kept exactly as today |
| `state.mine.inventory` | `Record<string, Decimal>` | `coversCost` + `MaterialsRow` | have side of the have/need chips |

## Read-only content the displays consume (authored in 028, unchanged)

| Field (`PickaxeTier` / tuning) | Example (Wooden) | Used for |
|--------------------------------|------------------|----------|
| `durabilityMax: Decimal` | 200 | bar max, full-state check |
| `repairCost: OreCost[]` | 5 × lignite | enablement + `MaterialsRow` entries |
| `wearPerSwing: Decimal` | 1 | (engine only — displays never read it) |
| `tuning.wornThresholdFraction` | 0.25 | worn band inside `DurabilityReadout` |

## Derived presentation values (pure, UI-side)

- `worn = current.lt(durabilityMax × wornThresholdFraction)` — already computed
  inside `DurabilityReadout` (mirror of resolver §4); no new derivation.
- `pct = xpFillPercent(current, durabilityMax)` — existing helper.
- `canRepair = !current.lt(durabilityMax) ? false : coversCost(repairCost, inventory)`
  — enablement for the always-visible Repair control (research R3); mirrors the
  reducer's reject paths, never replaces them.

## State transitions

None added. The repair action dispatch (`{ type: "repairPickaxe", tierId }`) and
the swing wear path are byte-identical to today; the displays re-render through
the existing store subscription.