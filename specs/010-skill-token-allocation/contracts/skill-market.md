# Contract: Skill Market API & Formulas

**Feature**: `010-skill-token-allocation` · **Phase**: 1 · **Status**: FROZEN

The **authoritative** function and math surface for the skill token market. Every value the game shows or
computes MUST equal these formulas. All literal constants are **tuning data** (`content/skills.ts`,
`content/tuning.ts`, FR-015) — the *shape* here is the contract; numbers are starting balance. All
quantities are `Decimal` (Constitution III) except token counts, chain indices, and authored constants.
The engine is pure: `nowMs` is always an argument, never read from a clock (Constitution IV).

## Symbols

| Symbol | Meaning | Type |
|--------|---------|------|
| `a` | `statAmount` — base per-level stat magnitude | number → Decimal |
| `g_s` | `statGrowth` — stat compound factor (`> 1`) | number → Decimal |
| `P0` | `basePrice` — first-token price | number → Decimal |
| `g_p` | `priceGrowth` — token-price compound factor (`> 1`) | number → Decimal |
| `n` | tokens already allocated to a skill (`≥ 0`) | number |
| `L` | a skill's earned level (`≥ 0`) | Decimal |
| `xpB, xpE` | `xpBase`, `xpExponent` for a skill | number |
| `r1` | `xpPerTokenPerMin` — XP/min per token | number → Decimal |
| `U` | `skillUnlockLevel` (= 5) | number |

`round` = half-up via `Decimal.round()`. Prices, levels, and XP thresholds are integers; XP banked may be
fractional between level-ups.

## Tuning (starting values — re-tuned in playtest)

`content/tuning.ts`: `skillUnlockLevel = 5`.

`content/skills.ts` (5 launch skills, distinct `basePrice` per SC-003; illustrative):

| id | attribute | a | g_s | P0 | g_p | xpB | xpE | r1 |
|----|-----------|--:|----:|---:|----:|----:|----:|---:|
| iron-body | str | 1 | 1.15 | 50 | 1.6 | 60 | 1.5 | 1 |
| sword-intent | agi | 1 | 1.15 | 250 | 1.6 | 60 | 1.5 | 1 |
| thunder-step | agi | 2 | 1.15 | 1200 | 1.6 | 90 | 1.5 | 1 |
| spirit-palm | int | 2 | 1.15 | 6000 | 1.6 | 90 | 1.5 | 1 |
| heaven-cleave | str | 4 | 1.15 | 30000 | 1.6 | 120 | 1.5 | 1 |

## 1. Token price (FR-006, FR-013) — `tokenPrice(skill, n)`

```
tokenPrice(skill, n) = round( P0 × g_p^n )          # n = tokens already allocated (0-based)
```

- First token: `n = 0` ⇒ `round(P0)` = base price (spec "base first-token price").
- Allocation cost = `tokenPrice(skill, tokens)`. Strictly increasing in `n` since `g_p > 1` (SC-003).
- Refund on removal = `tokenPrice(skill, tokens − 1)` (exact LIFO; next price returns to that value).

Example (`P0 = 50`, `g_p = 1.6`): tokens 0→1 costs **50**; 1→2 costs `round(80)=80`; 2→3 `round(128)=128`;
3→4 `round(204.8)=205`.

## 2. Stat bonus (FR-001, FR-002) — `skillStatBonus(skill, L)`

```
skillStatBonus(skill, L) = a × (g_s^L − 1) / (g_s − 1)          # geometric series sum; 0 at L=0
```

- `L = 0` ⇒ `0` (an untouched / level-0 skill grants nothing — SC-001).
- The L-th level adds increment `a × g_s^(L−1)`; the bonus **compounds** (FR-001).
- Bonus is added to the skill's `attribute`; multiple skills targeting the same attribute sum.

Example (`a = 1`, `g_s = 1.15`): `L=1` → 1; `L=2` → 2.15; `L=5` → ≈ 6.742; `L=10` → ≈ 20.30.

### Folding into power — `skillsAttributeBonus` / `effectiveAttributes`

```
skillsAttributeBonus(state, content) = Σ over owned skills:  skillStatBonus(skill, level) → skill.attribute
effectiveAttributes(state, content)  = { str: base.str + Δstr, agi: base.agi + Δagi, int: base.int + Δint }
totalAttack(state, content, nowMs)   = deriveStats( effectiveAttributes(settle(state, nowMs), content) ).attack
```

The single Home **Attack** uses `deriveStats(effectiveAttributes)` — skills compound through the existing
attribute → derived-stat pipeline (Constitution XI). The old additive `skillsAttackBonus` is removed.
With no owned/leveled skills, `effectiveAttributes = base` ⇒ no regression (SC-001).

## 3. XP curve & rate (FR-010, FR-011, FR-012)

```
skillXpRequired(skill, L) = round( xpB × (L + 1)^xpE )          # XP to go from level L to L+1
skillXpRate(skill, tokens) = r1 × tokens                        # XP per minute; 0 when tokens = 0
```

- `tokens = 0` ⇒ rate `0` ⇒ no XP, level retained (FR-012).
- Rate strictly increases with `tokens` (FR-011): a 3-token skill gains 3× a 1-token skill over equal time.

Example (`xpB = 60`, `xpE = 1.5`): L0→1 needs 60; L1→2 `round(60×2^1.5)=170`; L4→5 `round(60×5^1.5)=671`.

## 4. Settle / leveling (FR-010, FR-017) — `settleSkills(state, content, nowMs)`

Pure; deterministic in `nowMs`. Banks elapsed XP and applies multi-level catch-up, then advances the anchor.

```
elapsedMin = max(0, nowMs − state.lastTick) / 60000
for each (id, p) in state.skills:
    if p.tokens ≥ 1:
        p.xp += skillXpRate(skill, p.tokens) × elapsedMin
        while p.xp ≥ skillXpRequired(skill, p.level):
            p.xp   -= skillXpRequired(skill, p.level)
            p.level += 1
state.lastTick = nowMs
```

- A single long `elapsedMin` (offline) may cross many thresholds (spec "Multi-level XP").
- Determinism: same saved state + same `nowMs` ⇒ identical `level`, `xp`, bonuses (SC-010). Engine reads no
  clock; the caller supplies `nowMs`.
- Called by every state-advancing action (punch/allocate/remove) and on load — and **before** any token
  change, because the rate depends on the pre-change token count.

## 5. Unlock chain (FR-008, FR-009) — `isSkillUnlocked(state, content, index)`

```
isSkillUnlocked(state, content, 0)     = true
isSkillUnlocked(state, content, index) = levelOf(state, content.skills[index − 1]) ≥ U      # U = 5
levelOf(state, skill) = state.skills[skill.id]?.level ?? 0
```

Allocation into a locked skill is rejected with no state change (spec "Allocate into a locked skill").
Because `level` is read from settled state, an offline span crossing level 5 unlocks the next skill on the
next interaction (spec "Level-5 unlock timing").

## 6. Allocate / remove (FR-005, FR-007, FR-013, FR-014)

`allocateToken(state, content, skillId, nowMs)` → `GameState`:

```
state = settleSkills(state, content, nowMs)
skill = content.skills.find(id == skillId);                  if none → return state
index = content.skills.indexOf(skill)
if not isSkillUnlocked(state, content, index)               → return state          # locked (SC-007)
price = tokenPrice(skill, tokens(state, skillId))           # tokens default 0
if state.spiritStones < price                               → return state          # unaffordable (FR-007)
return { ...state,
         spiritStones: state.spiritStones − price,
         skills: { ...skills, [skillId]: { tokens: t+1, level, xp } } }             # FR-005
```

`removeToken(state, content, skillId, nowMs)` → `GameState`:

```
state = settleSkills(state, content, nowMs)
p = state.skills[skillId];           if !p or p.tokens == 0 → return state           # no-op (edge)
refund = tokenPrice(skill, p.tokens − 1)                                             # LIFO (FR-013)
return { ...state,
         spiritStones: state.spiritStones + refund,
         skills: { ...skills, [skillId]: { tokens: p.tokens − 1, level: p.level, xp: p.xp } } }   # level kept (FR-014)
```

Both are identity (`=== state`) on rejection — no partial mutation, mirroring the existing `buySkill`
contract. Reducing `tokens` to 0 leaves `level`/`xp` intact; the next `settleSkills` adds no XP (FR-012).

## Invariants

- `tokens` integer `≥ 0`; `level ≥ 0`; after settle `0 ≤ xp < skillXpRequired(level)`.
- `tokenPrice` strictly increasing in `n`; allocate then remove returns Spirit Stones to the exact prior
  amount (full LIFO refund) and the next-token price to its prior value.
- `skillStatBonus(_, 0) = 0`; with no leveled skills, `effectiveAttributes = base` (SC-001).
- `removeToken` never lowers `level` (FR-014); `settleSkills` never lowers `level` or makes `xp` negative.
- Engine functions take `nowMs`; none read `Date.now()` / `Math.random()` (Constitution IV).
