# Contract: Formulas (Stat & Progression Math)

**Feature**: `003-rpg-tower-progression` · **Phase**: 1 · **Status**: FROZEN

This is the **authoritative** mathematical surface for the feature. Every value the game shows or
computes MUST equal these formulas exactly (spec **SC-002**). All constants are **tuning data**
(`content/tuning.ts`, FR-015) — the *shape* below is the contract; the literal numbers are the
starting balance and may be re-tuned without code changes. All quantities are `Decimal`
(Constitution III) except authored constants and indices.

## Symbols

| Symbol | Meaning | Type |
|--------|---------|------|
| `STR, AGI, INT` | player primary attributes | Decimal |
| `L` (player) | player level (≥ 1) | Decimal |
| `F` | floor index, **0-based** (Floor 0 = start) | number |
| `Z` | zone index within a floor, **1-based** (Zone 1 = first) | number |
| `Le` | an enemy's authored level (≥ 1) | number → Decimal in math |
| `archHP, archATK, archDEF` | enemy archetype multipliers (default 1) | number |

> Internally the engine stores zone position **0-based** (`zoneIndex`); `Z = zoneIndex + 1`.

## Tuning constants (starting values)

| Key | Value | Used by |
|-----|------:|---------|
| `baseAttributes` | STR 10 / AGI 10 / INT 10 | initial state |
| `hpPerStr` | 10 | Max HP |
| `attackPerStr` | 2 | Attack |
| `defencePerAgi` | 1 | Defence |
| `mpPerInt` | 1 | Max MP |
| `pointsPerLevel` | 5 | level-up award |
| `xpBase` | 100 | XP curve |
| `xpExponent` | 1.5 | XP curve |
| `mitigationConstant` | 100 | damage |
| `enemyBaseHP / baseATK / baseDEF` | 20 / 4 / 2 | enemy stats |
| `enemyHpFloorFactor / ZoneFactor` | 0.5 / 0.4 | enemy HP |
| `enemyAtkFloorFactor / ZoneFactor` | 0.4 / 0.25 | enemy Attack |
| `enemyDefFloorFactor / ZoneFactor` | 0.3 / 0.2 | enemy Defence |
| `xpRewardBase` | 5 | enemy XP |
| `xpRewardFloorFactor / ZoneFactor` | 0.5 / 0.3 | enemy XP |
| `stonesRewardBase` | 2 | Spirit Stones |
| `stonesFloorFactor / ZoneFactor` | 0.5 / 0.3 | Spirit Stones |

## 1. Derived stats (FR-010)

```
Max HP  = STR × hpPerStr           ( = STR × 10 )
Attack  = STR × attackPerStr       ( = STR × 2  )
Defence = AGI × defencePerAgi      ( = AGI × 1  )
Max MP  = INT × mpPerInt           ( = INT × 1  )
```

At base 10/10/10 ⇒ **HP 100 · Attack 20 · Defence 10 · MP 10**. Examples (spec Table A):

| STR | AGI | INT | Max HP | Attack | Defence | Max MP |
|----:|----:|----:|-------:|-------:|--------:|-------:|
| 10 | 10 | 10 | 100 | 20 | 10 | 10 |
| 20 |  8 |  6 | 200 | 40 |  8 |  6 |
| 10 | 22 |  6 | 100 | 20 | 22 |  6 |
|  8 |  8 | 22 |  80 | 16 |  8 | 22 |
| 16 | 16 |  6 | 160 | 32 | 16 |  6 |

## 2. Leveling (FR-011)

```
XPreq(L) = round(xpBase × L^xpExponent)   ( = round(100 × L^1.5) )
```

XP to go from level `L` → `L+1`. On award, while `bankedXP ≥ XPreq(level)`: subtract `XPreq(level)`,
`level += 1`, `unspentPoints += pointsPerLevel`; repeat (a single award may cross multiple levels).

| L | XPreq(L) | | L | XPreq(L) |
|--:|---------:|-|--:|---------:|
| 1 | 100 | | 10 | 3162 |
| 2 | 283 | | 20 | 8944 |
| 3 | 520 | | 50 | 35355 |
| 4 | 800 | | 100 | 100000 |
| 5 | 1118 | | 1000 | 3162278 |

## 3. Damage (FR-013)

```
damage(atk, def) = max(1, round(atk × mitigationConstant / (mitigationConstant + def)))
                 = max(1, round(atk × 100 / (100 + def)))
```

Used both ways: player→enemy uses player Attack vs enemy Defence; enemy→player uses enemy Attack
vs player Defence. Examples (spec Table D), attacker Attack = 20:

| Attack | Defence | damage | mitigation |
|-------:|--------:|-------:|-----------:|
| 20 | 2 | 20 | ~2% |
| 20 | 10 | 18 | ~9% |
| 20 | 50 | 13 | ~33% |
| 20 | 100 | 10 | 50% |
| 20 | 300 | 5 | 75% |

## 4. Enemy effective stats (FR-014)

```
HP(F,Z,Le)  = round(enemyBaseHP  × archHP  × (1 + 0.5·F) × (1 + 0.4·(Z−1)) × Le)
ATK(F,Z,Le) = round(enemyBaseATK × archATK × (1 + 0.4·F) × (1 + 0.25·(Z−1)) × Le)
DEF(F,Z,Le) = round(enemyBaseDEF × archDEF × (1 + 0.3·F) × (1 + 0.2·(Z−1)) × Le)
```

Default archetype multipliers = 1. Examples (spec Table E, default archetype; player ATK 20 / DEF 10):

| F | Z | Le | Enemy HP | Enemy ATK | Enemy DEF | Player hits to kill | Dmg taken/hit |
|--:|--:|---:|---------:|----------:|----------:|--------------------:|--------------:|
| 0 | 1 | 1 | 20 | 4 | 2 | 1 | 4 |
| 0 | 5 | 3 | 156 | 24 | 11 | 9 | 22 |
| 1 | 1 | 4 | 120 | 22 | 10 | 7 | 20 |

*Derivations:* F0/Z5/L3 HP = 20·(1)·(1+0.4·4)·3 = 20·2.6·3 = **156**; ATK = 4·(1)·(1+0.25·4)·3 =
4·2·3 = **24**; DEF = 2·(1)·(1+0.2·4)·3 = 2·1.8·3 = 10.8 → **11**. Player hits = ⌈156 /
damage(20,11)⌉ = ⌈156/18⌉ = **9**; dmg taken = damage(24,10) = round(2400/110) = **22**.

## 5. Rewards (FR-012, FR-012a)

```
enemyXP(F,Z,Le) = round(xpRewardBase     × (1 + 0.5·F) × (1 + 0.3·(Z−1)) × Le)   ( base 5 )
stones(F,Z,Le)  = round(stonesRewardBase × (1 + 0.5·F) × (1 + 0.3·(Z−1)) × Le)   ( base 2 )
```

Examples (spec Table C):

| F | Z | Le | enemyXP | stones |
|--:|--:|---:|--------:|-------:|
| 0 | 1 | 1 | 5 | 2 |
| 0 | 3 | 2 | 16 | 6 |
| 0 | 5 | 3 | 33 | 13 |
| 1 | 1 | 4 | 30 | 12 |
| 2 | 4 | 8 | 152 | 61 |
| 5 | 5 | 15 | 578 | 231 |

## 6. Combat exchange (one Punch — FR-005/006/007/008a)

Pure, deterministic. Given player + current enemy (effective stats from §4):

```
1. dmgToEnemy = damage(player.Attack, enemy.Defence)
2. enemy.hp  -= dmgToEnemy
3. if enemy.hp ≤ 0:               # enemy defeated — no counterattack
      award enemyXP (§5) → applyXp (§2, may multi-level)
      award stones (§5)
      advance position (§7); set next enemy.hp = its Max HP
   else:                          # enemy survives → it counterattacks once
      dmgToPlayer = damage(enemy.Attack, player.Defence)
      player.hp  -= dmgToPlayer
      if player.hp ≤ 0: defeat → heal to full; respawn at enemy 0 of current zone (FR-008a)
```

Invariants: `0 ≤ player.hp ≤ Max HP`, `0 ≤ player.mp ≤ Max MP`, `enemy.hp` clamped to `[0, Max]`.

## 7. Progression & unlock predicates (FR-022–025)

```
zoneCleared(zoneId) = zoneId ∈ clearedZones
floorCleared(F)     = every zone on floor F is cleared
floorUnlocked(F)    = (F == 0) OR (floorCleared(0..F−1) all true)
zoneUnlocked(F,Z0)  = floorUnlocked(F) AND (Z0 == 0 OR zoneCleared(prevZoneId))   # Z0 = 0-based

on defeat of last enemy in a zone:  add zoneId to clearedZones; respawn zone (enemyIndex → 0)
selectZone(F, Z0):  require zoneUnlocked(F,Z0); set position = {F, Z0, enemy 0}; reset enemy.hp
ascend():           selectZone(currentFloor + 1, 0)   # requires next floor unlocked
```

## Rounding

`round` is half-up to the nearest integer via `Decimal.round()`. Damage and all enemy
stats/rewards are integers. `XPreq` is an integer. Derived stats are integers when attributes are
integers (always true here).
