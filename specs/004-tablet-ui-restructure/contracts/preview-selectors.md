# Contract: Pure Preview Selectors (`engine/preview.ts`)

**Feature**: 004-tablet-ui-restructure | **Type**: pure engine API contract

This contract defines the **additive, pure, read-only** module the UI calls for advisory values.
All functions are deterministic (no `Date.now()`, DOM, React, or randomness), operate on existing
`GameState` + `GameContent`, and **reuse existing formulas** (`enemyEffectiveStats`, `enemyXp`,
`stonesDrop`, `damage`, `deriveStats`, `zoneUnlocked`). They **mutate nothing** and add **no**
save state (Constitution III–V; FR-019, FR-027).

> Floor/zone indices are 0-based into the existing content arrays, identical to the rest of the
> engine. Unbounded numbers are `Decimal`.

---

## Advisory constants (presentation tuning)

```ts
/** Hits the recommendation assumes to defeat the toughest enemy (advisory only — not gameplay). */
export const TARGET_HITS = 5;
/** Exchanges the recommendation assumes the player must survive (advisory only — not gameplay). */
export const SURVIVE_HITS = 5;
```

These shape **only** the recommended-stat output; they never affect combat, rewards, or saved
state. They are named constants so balance/playtest can adjust the *advice* without touching any
gameplay formula.

## Types (returned to the UI)

```ts
export interface ZoneProgress {
  total: number;
  defeated: number;
  remaining: number;
  cleared: boolean;
}

export interface ZoneRecommendedStats {
  attack: Decimal;
  defence: Decimal;
  hp: Decimal;
}

export interface ZoneAverageDrop {
  avgXp: Decimal;
  avgStones: Decimal;
}

export interface ZoneEnemyRosterEntry {
  name: string;
  count: number;
  minHp: Decimal; maxHp: Decimal;
  minAttack: Decimal; maxAttack: Decimal;
  minDefence: Decimal; maxDefence: Decimal;
}

export interface ZonePreview {
  recommended: ZoneRecommendedStats;
  averageDrop: ZoneAverageDrop;
  roster: ZoneEnemyRosterEntry[];
  progress: ZoneProgress;
  unlocked: boolean;
}
```

## Function signatures

```ts
export function zoneProgress(
  state: GameState, floorIndex: number, zoneIndex: number, content: GameContent,
): ZoneProgress;

export function zoneEnemyRoster(
  floorIndex: number, zoneIndex: number, content: GameContent,
): ZoneEnemyRosterEntry[];

export function zoneAverageDrop(
  floorIndex: number, zoneIndex: number, content: GameContent,
): ZoneAverageDrop;

export function zoneRecommendedStats(
  floorIndex: number, zoneIndex: number, content: GameContent,
): ZoneRecommendedStats;

/** Aggregate used by the Tower screen's preview popover. */
export function zonePreview(
  state: GameState, floorIndex: number, zoneIndex: number, content: GameContent,
): ZonePreview;
```

## Behavioral contract

### `zoneProgress`
- `total = zone.enemies.length`.
- If `zone.id ∈ state.clearedZones` → `{ total, defeated: total, remaining: 0, cleared: true }`.
- Else if `floorIndex === position.floorIndex && zoneIndex === position.zoneIndex` →
  `defeated = position.enemyIndex`, `remaining = total − enemyIndex`, `cleared: false`.
- Else → `{ total, defeated: 0, remaining: total, cleared: false }`.
- Out-of-range indices → `{ total: 0, defeated: 0, remaining: 0, cleared: false }` (no throw).

### `zoneEnemyRoster`
- Group the zone's enemies by `name`; for each group compute min/max of effective HP/Attack/
  Defence via `enemyEffectiveStats(archetype, floorIndex, zoneIndex, level, content)`.
- Order: first appearance in the zone. Empty/invalid zone → `[]`.

### `zoneAverageDrop`
- `avgXp = round(Σ enemyXp(floorIndex, zoneIndex, eᵢ.level, content) / n)`.
- `avgStones = round(Σ stonesDrop(floorIndex, zoneIndex, eᵢ.level, content) / n)`.
- `n = 0` → both `0` (no division by zero).
- MUST use the same reward functions enemies award (FR-019).

### `zoneRecommendedStats` (toughest enemy `eₜ`, `k = tuning.mitigationConstant`)
- **Toughest** = max effective HP; tie-break: max effective Attack, then highest index.
- `defence = DEFₜ`.
- `attack  = ceil( (HPₜ / TARGET_HITS) · (k + DEFₜ) / k )`.
- `hp      = ceil( damage(ATKₜ, defence, content) · SURVIVE_HITS )`.
- Empty/invalid zone → all-zero stats (no throw).

### `zonePreview`
- Aggregates the four selectors + `unlocked = zoneUnlocked(state, floorIndex, zoneIndex, content)`.
- Pure; safe to call for **locked** zones (preview informs; selection stays disabled — US4/US3).

## Invariants (verified by `tests/unit/preview.test.ts`)

| # | Invariant |
|---|-----------|
| P1 | Deterministic: same `(state, content, indices)` ⇒ identical output (US4-2). |
| P2 | `avgXp`/`avgStones` equal the mean of `enemyXp`/`stonesDrop` for the zone (FR-019, SC-005). |
| P3 | `zoneProgress` matches cleared/current/other rules; `defeated + remaining === total`. |
| P4 | Roster min ≤ max for every stat; `Σ count === zone.enemies.length`. |
| P5 | Recommended stats use the closed forms above with `TARGET_HITS`/`SURVIVE_HITS`; `damage()` reused. |
| P6 | No mutation of `state`/`content`; no `Date.now()`/DOM/React/random; returns `Decimal` for numbers. |
| P7 | Generic over content: works for any floor/zone/enemy cardinality (Constitution II). |
