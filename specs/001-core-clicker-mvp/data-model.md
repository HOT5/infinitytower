# Data Model: Core Clicker MVP

**Feature**: `001-core-clicker-mvp` · **Date**: 2026-06-14 · **Phase**: 1 (design)

Defines the entities, their fields, relationships, validation rules, and the persisted save
schema. **Content** entities are declarative data (Constitution II); **state** entities are
the serializable player progress. All gameplay numbers are `Decimal` (Constitution III);
in saves they are serialized as strings.

## Entity Overview

```
GameContent (static, authored)            GameState (dynamic, per-player)
├── generators: GeneratorDef[]   ◄───────  ownedGenerators: Record<id, count(Decimal)>
├── skills: SkillDef[]           ◄───────  unlockedSkills: Set<id>
└── config (baseClick, …)                  essence: Decimal
                                           lastTick: number (ms epoch, UI-supplied)
                                           version: number
```

Content defines *what can exist*; state records *what the player has*. The engine combines
them: effective values = f(content, state).

## Content Entities (declarative data)

### GeneratorDef (Tower Floor)
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | unique, stable, kebab-case (save key — never reuse/rename) |
| `name` | string | display |
| `description` | string | display |
| `baseCost` | Decimal | > 0; cost of the 1st copy |
| `costGrowth` | number | > 1 (e.g., 1.15); `nextCost = baseCost × costGrowth^owned` |
| `baseProduction` | Decimal | ≥ 0; Essence/sec per copy before multipliers |
| `unlock` | UnlockCondition? | optional gate (e.g., min total essence, prior generator owned) |

### SkillDef
| Field | Type | Rules |
|-------|------|-------|
| `id` | string | unique, stable, kebab-case (save key) |
| `name` | string | display |
| `description` | string | display |
| `cost` | Decimal | > 0; Essence price (one-time) |
| `modifiers` | Modifier[] | ≥ 1; effects applied while unlocked |
| `unlock` | UnlockCondition? | optional gate |

### Modifier
| Field | Type | Rules |
|-------|------|-------|
| `target` | `"click" \| "floor-production" \| "global"` | what it scales |
| `op` | `"add" \| "multiply"` | additive bonus vs multiplicative |
| `value` | Decimal | magnitude (e.g., `multiply 2` = +100%) |
| `appliesTo` | string? | optional generator id to scope a floor modifier |

**Aggregation rule** (pure, in `economy.ts`): for a target, effective multiplier =
`(∏ multiply values) × (1 + Σ add values)`. `global` applies to both click and all floor
production. Resolves FR-003, FR-007, FR-008.

### UnlockCondition (MVP minimal)
| Field | Type | Meaning |
|-------|------|---------|
| `type` | `"essenceTotal" \| "generatorOwned"` | condition kind |
| `value` | Decimal/number | threshold |
| `ref` | string? | generator id when `generatorOwned` |

> MVP may ship all content unlocked (no conditions); the field exists so later content can
> gate without schema changes (Constitution II — room to grow).

## State Entity (serializable)

### GameState
| Field | Type | Rules |
|-------|------|-------|
| `version` | number | save schema version; current = **1** |
| `essence` | Decimal | ≥ 0; current balance |
| `ownedGenerators` | `Record<string, Decimal>` | id → count (≥ 0); missing = 0 |
| `unlockedSkills` | `string[]` | unique skill ids; dedup on load |
| `lastTick` | number | epoch ms of last processed tick (UI-supplied input) |
| `stats` | `{ totalEssenceEarned: Decimal; totalClicks: number }` | optional; for SC + future achievements |

**Invariants**:
- `essence ≥ 0` always (purchases that would go negative are rejected — FR-005).
- Every key in `ownedGenerators` must be a known `GeneratorDef.id`; unknown keys are
  dropped on load (graceful, FR-013).
- Every id in `unlockedSkills` must be a known `SkillDef.id`; unknown ids dropped on load.

## Derived (computed, never stored)

| Value | Formula |
|-------|---------|
| `clickValue` | `baseClick × clickMultiplier(state, content)` |
| `floorProduction(g)` | `g.baseProduction × owned(g) × floorMultiplier(state, content, g)` |
| `essencePerSecond` | `Σ floorProduction(g)` over all generators |
| `nextCost(g)` | `g.baseCost × g.costGrowth^owned(g)` |
| `canAfford(cost)` | `essence ≥ cost` |

Derived values are recomputed from state+content each tick/render — never persisted
(prevents drift; keeps saves small and migration-safe).

## Save Schema (persisted)

### SaveEnvelope (the JSON written to localStorage)
```jsonc
{
  "version": 1,                       // schema version (drives migrate())
  "savedAt": 1739491200000,           // epoch ms (informational)
  "state": {
    "essence": "1.2345e10",           // Decimal -> string
    "ownedGenerators": { "spark-floor": "12", "ember-floor": "3" },
    "unlockedSkills": ["focused-mind"],
    "lastTick": 1739491200000,
    "stats": { "totalEssenceEarned": "9.9e12", "totalClicks": "415" }
  }
}
```

**Serialization rules**:
- Every `Decimal` is stored as a string (`d.toString()`) and revived with `new Decimal(s)`.
- `version` MUST be present; absence ⇒ treat as legacy ⇒ run migrations from 0.
- Load pipeline: `read → JSON.parse → validate → migrate(to current) → revive Decimals →
  reconcile against content (drop unknown ids)`. Any failure ⇒ log + start fresh (never
  overwrite a still-valid save silently). Satisfies Constitution V, FR-011..FR-013.

### Migration contract
`migrate(envelope) → envelope'` applies ordered steps `v(n) → v(n+1)` until `version ===
CURRENT`. Each future schema change adds one pure step + a test. Current set is empty
(version 1 is the baseline).

## Starter Content (proposed defaults — tuned in implementation)

| Generator | baseCost | costGrowth | baseProduction (Essence/s) |
|-----------|----------|------------|-----------------------------|
| Spark Floor | 10 | 1.15 | 0.1 |
| Ember Floor | 150 | 1.15 | 1 |
| Pulse Floor | 2,000 | 1.16 | 8 |

| Skill | cost | modifiers |
|-------|------|-----------|
| Focused Mind | 100 | `click × 2` |
| Resonance | 500 | `floor-production × 1.5` |
| Overcharge | 5,000 | `global × 2` |

Base click value = 1. These prove the loop (SC-001..SC-006); exact balance is data, not
code, and lives in `src/content/`.
