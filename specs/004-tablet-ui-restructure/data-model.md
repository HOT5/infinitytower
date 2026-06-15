# Phase 1 Data Model: Tablet UI Restructure

**Feature**: 004-tablet-ui-restructure | **Date**: 2026-06-15 | **Plan**: [plan.md](./plan.md)

This feature introduces **no persisted/save data** and **no change** to the existing domain model
(`src/engine/model.ts`), content, or `SaveEnvelope`/`version`. The "model" here is (a) **ephemeral
UI state** (the active screen) and (b) **derived, read-only projections** computed by pure engine
selectors from existing `GameState` + `GameContent`. Everything below is rendered, never stored.

> **Save-schema impact: NONE.** No new fields in `GameState`, `PlayerState`, `Position`,
> `GameStats`, or `SaveEnvelope`. No migration. A pre-restructure save loads identically (FR-027,
> SC-008).

---

## A. Ephemeral UI state (not persisted)

### `Screen`

```ts
type Screen = "home" | "tower" | "stats";
```

- The active screen, held in `App` via `useState<Screen>("home")`.
- **Default**: `"home"` (FR-005). **Lifetime**: component state only — gone on reload; never
  written to `localStorage` or the save.
- Drives which screen renders and which `NavRail` item is `aria-current`.

### `NavItem` (static config, not state)

| Field | Type | Notes |
|-------|------|-------|
| `screen` | `Screen` | target screen |
| `label` | `string` | accessible name (e.g., "Home", "Tower", "Stats") |
| `icon` | inline SVG / glyph | decorative (`aria-hidden`) |

### Settings popover open state

- `useState<boolean>` in `App` (or `SettingsMenu`) for open/closed; ephemeral. No data model
  impact. Hosts the existing Export/Import/Reset actions (no new state).

---

## B. Derived read-only projections (pure selectors → `engine/preview.ts`)

All of the following are **computed on render** from existing `GameState` + `GameContent` by pure
functions (Constitution IV). None are stored. Unbounded numbers are `Decimal` (Constitution III);
the UI only formats them for display.

### `CompactPlayerStatus` (Home)

A strict **subset** of the full character sheet (FR-006, FR-023). Projected from existing
`PlayerState` + `deriveStats()` — no new computation:

| Field | Source (existing) |
|-------|-------------------|
| `level` | `player.level` |
| `currentHp` / `maxHp` | `player.currentHp` / `deriveStats(...).maxHp` |
| `currentMp` / `maxMp` | `player.currentMp` / `deriveStats(...).maxMp` |

> Invariant: every value shown here MUST equal its counterpart on the Stats screen (SC-006). It is
> a projection, so equality is structural.

### `ResourceSummary` (Stats)

Read-only currency/lifetime view (FR-024). Projected from existing state — no new state:

| Field | Source (existing) |
|-------|-------------------|
| `spiritStones` | `state.spiritStones` |
| `totalSpiritStonesEarned` | `state.stats.totalSpiritStonesEarned` |
| `totalEnemiesDefeated` | `state.stats.totalEnemiesDefeated` |
| `totalPunches` | `state.stats.totalPunches` |

### `ZoneProgress` (Tower)

Per-zone defeated/remaining (FR-014). From `position` + `clearedZones` (see research §4):

| Field | Type | Derivation |
|-------|------|-----------|
| `total` | `number` | `zone.enemies.length` |
| `defeated` | `number` | cleared → `total`; current zone → `position.enemyIndex`; else `0` |
| `remaining` | `number` | `total − defeated` |
| `cleared` | `boolean` | `zone.id ∈ clearedZones` |

### `ZoneEnemyRosterEntry` (Tower preview)

Per distinct enemy type in a zone (FR-017c). Effective stats via existing `enemyEffectiveStats`:

| Field | Type | Derivation |
|-------|------|-----------|
| `name` | `string` | enemy display name (group key) |
| `minHp` / `maxHp` | `Decimal` | min/max effective HP across that type's appearances |
| `minAttack` / `maxAttack` | `Decimal` | min/max effective Attack |
| `minDefence` / `maxDefence` | `Decimal` | min/max effective Defence |
| `count` | `number` | appearances of this type in the zone |

### `ZoneRecommendedStats` (Tower preview)

Derived target **player** stats from the zone's toughest enemy (FR-018; formulas in research §5 /
[contracts/preview-selectors.md](./contracts/preview-selectors.md)):

| Field | Type | Derivation (k = `tuning.mitigationConstant`) |
|-------|------|----------------------------------------------|
| `attack` | `Decimal` | `ceil( (HPₜ / TARGET_HITS) · (k + DEFₜ) / k )` |
| `defence` | `Decimal` | `DEFₜ` (toughest enemy's effective Defence) |
| `hp` | `Decimal` | `ceil( damage(ATKₜ, defence) · SURVIVE_HITS )` |

### `ZoneAverageDrop` (Tower preview)

Average rewards across the zone's enemies (FR-017b), reusing existing reward formulas:

| Field | Type | Derivation |
|-------|------|-----------|
| `avgXp` | `Decimal` | `round(mean(enemyXp(eᵢ)))` over the zone's enemies |
| `avgStones` | `Decimal` | `round(mean(stonesDrop(eᵢ)))` over the zone's enemies |

### `ZonePreview` (aggregate, Tower)

Convenience bundle returned to the UI for a focused/hovered zone:

```ts
interface ZonePreview {
  recommended: ZoneRecommendedStats;
  averageDrop: ZoneAverageDrop;
  roster: ZoneEnemyRosterEntry[];
  progress: ZoneProgress;
  unlocked: boolean;   // from existing zoneUnlocked()
}
```

---

## C. Relationships & invariants

```text
GameContent ──┐
              ├─▶ engine/preview.ts (PURE, read-only)
GameState  ───┘        │
                       ├─ zoneProgress()        → ZoneProgress
                       ├─ zoneEnemyRoster()     → ZoneEnemyRosterEntry[]
                       ├─ zoneAverageDrop()     → ZoneAverageDrop
                       ├─ zoneRecommendedStats()→ ZoneRecommendedStats
                       └─ zonePreview()         → ZonePreview (aggregate)
                       ▼
                 ui/ screens & components (render only; dispatch existing intents)
```

- **No new persisted state**: all projections are recomputed each render; nothing is written back.
- **Determinism**: combat has no randomness, so every projection is a pure function of
  `(state, content, position)` — stable across re-previews (US4 scenario 2).
- **Consistency**: average drop and recommended stats reuse the **same** formulas combat uses, so
  previews match real fights (FR-019, SC-005).
- **Subset invariant**: `CompactPlayerStatus ⊂` the Stats sheet (SC-006).
- **Layering**: selectors live in `engine/` (downward-only deps); the UI imports them and never
  computes math itself (Constitution IV).

## D. Explicitly unchanged (regression boundary)

- `src/engine/model.ts`, `state.ts`, `combat.ts`, `stats.ts`, `leveling.ts`, `progression.ts`,
  `tick.ts`, `validate.ts` — **unchanged** (only `engine/preview.ts` is **added**).
- `src/content/*`, `src/state/store.ts` (Action union + reducers), `src/engine/save/*`,
  `src/lib/*` — **unchanged**.
- `SaveEnvelope` shape and `version` (= 2) — **unchanged**; no migration added.
