# Phase 1 Data Model: Skill Token Allocation & Stat Mastery

**Feature**: `010-skill-token-allocation` · **Phase**: 1 · **Status**: design

Two surfaces: **content** (declarative skill definitions, Constitution II/XI) and **state** (persisted
player progress, Constitution V). All gameplay quantities are `Decimal` (III); native `number` is used only
for token counts, chain indices, and authored content literals. Math lives in
[contracts/skill-market.md](./contracts/skill-market.md).

---

## Content entity — `CombatSkill` (rewritten)

Authored in `src/content/skills.ts`; typed in `src/engine/model.ts`. **Replaces** the old
`{ attackPerLevel, unlockCost, refineRatePerMin }` fields. Adding a skill = one array entry (SC-008).

| Field | Type | Meaning | Rules |
|-------|------|---------|-------|
| `id` | `string` | Stable identifier | unique; persisted as the `skills` key |
| `name` | `string` | Display name | — |
| `attribute` | `"str" \| "agi" \| "int"` | The primary attribute this skill grows (FR-001) | one of the three |
| `statAmount` | `number` | Base per-level stat magnitude `a` | `> 0` |
| `statGrowth` | `number` | Stat compound factor `g_s` | `> 1` (compounding, FR-001) |
| `basePrice` | `number` | Spirit-Stone price of the **first** token (FR-006) | `> 0`; distinct per skill (SC-003) |
| `priceGrowth` | `number` | Token price compound factor `g_p` | `> 1` (monotonic increase, FR-006) |
| `xpBase` | `number` | XP-curve base for this skill (FR-010) | `> 0` |
| `xpExponent` | `number` | XP-curve exponent | `≥ 1` |
| `xpPerTokenPerMin` | `number` | XP/min contributed per allocated token (FR-011) | `> 0` |

> **Chain position** is **implicit in array order** (D5): skill at index `i` unlocks when the skill at
> `i − 1` reaches level 5; index 0 is always available (FR-008/009). No explicit `unlocks` field needed.

Shared constant in `src/content/tuning.ts`:

| Key | Value | Used by |
|-----|------:|---------|
| `skillUnlockLevel` | `5` | chain gate (FR-009) |

## State entity — `SkillProgress` (new) on `GameState.skills`

`GameState.skills` changes from `Record<string, number>` (id → unlock epoch ms) to
`Record<string, SkillProgress>`. A skill **absent** from the map = never allocated into (level 0, 0 tokens).

| Field | Type | Meaning | Invariants |
|-------|------|---------|------------|
| `tokens` | `number` | Allocated token count | integer `≥ 0`; `0` ⇒ leveling paused (FR-012) |
| `level` | `Decimal` | Earned skill level | `≥ 0`; never decreases on token removal (FR-014) |
| `xp` | `Decimal` | XP banked toward `level + 1` | `0 ≤ xp < skillXpRequired(level)` after settle |

**Settle anchor**: the existing persisted `GameState.lastTick` (epoch ms) is the "skills settled through"
timestamp. `settleSkills` advances all skills from `lastTick` to `nowMs`, then sets `lastTick = nowMs`
(D4). No new top-level field is added.

### Derived (never stored)

| Name | From | Notes |
|------|------|-------|
| `skillStatBonus(skill, level)` | content + `level` | geometric-sum attribute bonus (D2); `0` at level 0 |
| `skillsAttributeBonus(state, content)` | sum over skills | `{ str, agi, int }` Decimal deltas |
| `effectiveAttributes(state, content)` | base + skill bonus | fed to existing `deriveStats` |
| `isSkillUnlocked(state, content, index)` | chain rule | `index 0 \|\| prevLevel ≥ 5` (D5) |
| `tokenPrice(skill, allocated)` | content | `round(basePrice × priceGrowth^allocated)` (D1) |

## Serialization (schema v4)

`SerializedState.skills` becomes `Record<string, { tokens: number; level: string; xp: string }>`
(Decimals as strings, matching existing convention). `CURRENT_SAVE_VERSION = 4`.

| Concern | Handling |
|---------|----------|
| Decimal fields | `level`, `xp` serialized via `.toString()`, parsed via `parseDecimal` |
| Missing `skills` | loads as `{}` (no skills) — tolerant, as today |
| Unknown ids | dropped in `reconcileWithContent` (existing behavior, new shape) |
| Malformed entry | dropped (tolerant), never throws on a valid envelope |

## Migration map — v3 → v4 (`migrateV3toV4`, D6)

| v3 (`skills: Record<string, number>`) | v4 (`skills: Record<string, SkillProgress>`) |
|---------------------------------------|----------------------------------------------|
| `{ "iron-body": 1700000000000, ... }` | `{ "iron-body": { tokens: 0, level: "0", xp: "0" }, ... }` |
| (no `skills`) | `{}` |

Everything else (Spirit Stones, player level/attributes, position, clearedZones, stats, rng, activeRun,
`lastTick`) passes through unchanged. Preserves all protected progress (SC-009); only the brand-new
token/XP mechanic starts fresh, which the spec sanctions as tuning.

## Entity relationships

```text
content.skills[i] (CombatSkill, ordered)
   └─ unlocked when skills[i-1].level ≥ skillUnlockLevel   (i=0 always unlocked)

GameState.skills[id] (SkillProgress) ── settled against ──> GameState.lastTick
   ├─ tokens ── priced by ──> tokenPrice(skill, tokens)           (Spirit Stones sink)
   ├─ xp/level ── advanced by ──> settleSkills(nowMs) when tokens ≥ 1
   └─ level ── feeds ──> skillStatBonus ──> skillsAttributeBonus
                                              └─> effectiveAttributes ──> deriveStats ──> single Attack
```

## Validation rules (enforced at boundaries)

- **Allocate** (`allocateToken`): skill must exist **and** be unlocked **and** be affordable
  (`spiritStones ≥ tokenPrice(skill, tokens)`, inclusive); else identity (no state change) — FR-007, SC-007.
- **Remove** (`removeToken`): no-op when `tokens === 0`; otherwise `tokens -= 1`, refund
  `tokenPrice(skill, tokens-1)` to Spirit Stones; `level` unchanged — FR-013/014.
- **Settle** runs before any token mutation and on load (rate depends on `tokens`) — D4.
- All comparisons/arithmetic use `Decimal`; token counts are integers — FR-016.
