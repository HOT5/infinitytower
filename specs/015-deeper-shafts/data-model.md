# Phase 1 — Data Model: Deeper Shafts Expansion

**Feature**: `015-deeper-shafts` · **Date**: 2026-06-24

## 1) Shaft (authored content entity)

Represents one mineable depth tier (starter or deeper).

| Field | Type | Notes |
|---|---|---|
| `id` | `string` | Stable key (kebab-case). |
| `displayName` | `string` | Player-facing shaft label. |
| `nodeTypeIds` | `string[]` | One or more node types available in this shaft. |
| `unlockRule` | `UnlockRule` | Declarative progression condition. |
| `summary.richnessTier` | `string` | Short value cue (e.g., Basic / Rich / Deep Rich). |
| `summary.dominantOreIds` | `string[]` | Dominant channels shown in selector summary. |

Validation:
- `nodeTypeIds.length >= 1`
- `dominantOreIds` subset of authored `oreTypes`
- deeper shafts must have explicit unlock rules (not implicit defaults)

## 2) UnlockRule (authored)

Declarative progression rule; no imperative callback logic in content.

| Field | Type | Notes |
|---|---|---|
| `kind` | union | `credits-earned` \| `pickaxe-tier` \| `lifetime-extracted` |
| `threshold` | `Decimal \| number \| string` | Type depends on rule kind; normalized in validator. |

Validation:
- threshold > 0
- referenced pickaxe tier must exist when `kind = pickaxe-tier`

## 3) ShaftUnlockState (persisted)

Tracks which shafts are unlocked for a save.

| Field | Type | Notes |
|---|---|---|
| `unlockedShaftIds` | `string[]` (or keyed map) | Starter always present. |
| `activeShaftId` | `string` | Must reference an unlocked shaft. |

State transitions:
- `locked -> unlocked` when unlock rule becomes true
- unlocked never re-locks
- active shaft changes only via explicit user selection

## 4) NodeType / VeinProfile (existing + authored deltas)

Node types remain declarative. Deeper shafts reference richer `regenMix` profiles.

| Entity | Delta |
|---|---|
| `NodeTypeDef.regenMix` | New deeper node types add richer channel bounds. |
| `SiteState.remaining` | Continues per-channel map; now instantiated per shaft site. |
| `SiteState.regenCount` | Unchanged semantics, tracked per site regardless of shaft depth. |

## 5) Save envelope changes (v6 -> v7)

Add unlock-state fields while preserving existing mining/market payload.

| Section | Change |
|---|---|
| `mine` | add unlock map/list and persisted active shaft linkage |
| `schema version` | bump to 7 |
| `migrateV6toV7` | preserving migration: starter unlocked, carry forward active shaft if valid |

## 6) Relationships

- One **Shaft** has one-or-more **NodeTypeDef** entries.
- Player has one **ShaftUnlockState**.
- **activeShaftId** selects which shaft's site state is used for mining actions.
- **VeinProfile** richness is fully authored per node type and drives SC-002 comparisons.
