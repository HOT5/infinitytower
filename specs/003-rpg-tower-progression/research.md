# Research: RPG Tower Progression

**Feature**: `003-rpg-tower-progression` · **Date**: 2026-06-15 · **Phase**: 0

Consolidated decisions resolving the Technical Context. No `NEEDS CLARIFICATION` remained after
the spec's Clarifications session (5 questions answered); the items below record the **design**
rationale that informs Phase 1 contracts and the implementation. All formulas are frozen
authoritatively in [contracts/formulas.md](./contracts/formulas.md).

---

## 1. Stat math system — primary attributes → derived stats

**Decision**: Three primary attributes drive four derived stats via simple linear coefficients:

- `Max HP = STR × 10` · `Attack = STR × 2` · `Defence = AGI × 1` · `Max MP = INT × 1`
- Starting attributes **10 / 10 / 10** ⇒ **HP 100 · Attack 20 · Defence 10 · MP 10** (the
  requested "≈100 HP, 10 MP" baseline).

**Rationale**: Linear, integer coefficients are **teachable** ("+1 STR = +10 HP and +2 Attack")
and make the level-up preview trivially predictable, which is the explicit goal ("a good math
system … using different examples"). STR doubles as survivability + offense so it is never a dump
stat; AGI owns mitigation (reserved for future evasion/speed); INT owns the mana pool (reserved
for future abilities). Distinct builds (Bruiser/Duelist/Adept — see spec Table A) emerge from one
linear rule with no special cases.

**Alternatives considered**:
- *Non-linear (e.g., `HP = STR² )` or breakpoints* — rejected: harder to explain, unpredictable
  level-up previews, no MVP benefit.
- *Each derived stat blends multiple attributes (e.g., HP from STR+AGI)* — rejected for the MVP:
  blending obscures the "+1 STR ⇒ +10 HP" clarity the spec's acceptance scenarios assert.
  Coefficients live in tuning data, so blending can be added later without an engine change.

---

## 2. Leveling curve — XP required per level

**Decision**: `XPreq(L) = round(100 × L^1.5)` (XP to advance **from** level `L` **to** `L+1`).
XP banked toward the next level is stored; a single award may cross **multiple** levels (loop and
carry the remainder).

**Rationale**: A `L^1.5` polynomial grows faster than linear (so later levels feel earned) but far
slower than exponential (so the climb never stalls behind an impossible wall) — a standard,
well-behaved RPG pacing curve. With the enemy-XP curve (§4) it yields the intended "kill a handful
of enemies per early level" feel (Table B: 100, 283, 520, 800, 1118 …).

**Alternatives considered**:
- *Linear `k·L`* — rejected: late game trivializes; no sense of milestone.
- *Exponential `base^L`* — rejected: quickly demands astronomically more XP per level than enemies
  can supply, hard-blocking progress and fighting the "always grindable" requirement (SC-007).

---

## 3. Damage model — attack vs. defence

**Decision**: `damage = max(1, round(Attacker.Attack × 100 / (100 + Defender.Defence)))`
— percentage mitigation with diminishing returns, floored at 1.

**Rationale**: Multiplicative mitigation means each point of Defence is worth progressively less
(50% mitigation at DEF 100, 75% at DEF 300 — Table D), so Defence never makes an enemy *immortal*
and the `max(1, …)` floor guarantees every hit advances the fight (no stalemates / division
oddities). It pairs naturally with the multiplicative enemy scaling (§4) to keep "hits to kill" in
a readable band across depths.

**Alternatives considered**:
- *Flat subtraction `ATK − DEF`* — rejected: produces 0-damage stalemates when DEF ≥ ATK and
  swings wildly with scaling; violates "every enemy is beatable by grinding."
- *Armor/penetration systems* — rejected: unnecessary complexity for the MVP; not in scope.

**Determinism note**: damage is a pure function of the two stats — **no randomness, no crits** —
preserving Constitution IV. A future seeded-RNG variance layer would be its own spec.

---

## 4. Enemy & reward scaling — floor / zone / level

**Decision**: Enemy effective stats and rewards scale **multiplicatively** from authored bases by
three independent factors — floor `F` (0-based), zone `Z` (1-based), and enemy level `L`:

```
Enemy Max HP  = round(baseHP  × archHP  × (1 + 0.5·F) × (1 + 0.4·(Z−1)) × L)
Enemy Attack  = round(baseATK × archATK × (1 + 0.4·F) × (1 + 0.25·(Z−1)) × L)
Enemy Defence = round(baseDEF × archDEF × (1 + 0.3·F) × (1 + 0.2·(Z−1)) × L)
enemyXP       = round(5 × (1 + 0.5·F) × (1 + 0.3·(Z−1)) × L)
stones        = round(2 × (1 + 0.5·F) × (1 + 0.3·(Z−1)) × L)
```

Authored bases default to `(HP 20, ATK 4, DEF 2)`; **archetype multipliers default to 1** (so the
spec's worked example Table E holds for the default "grunt" archetype).

**Rationale**: Three orthogonal factors let a content author dial difficulty along any axis
independently, and `F`/`Z` derive from **array position** so authoring stays DRY (no hand-entered
indices to desync). HP scales fastest, then Attack, then Defence — so deeper enemies are
spongier and hit harder but mitigation stays bounded, keeping "hits to kill" readable. XP and
Stones share the floor/zone shape (× level), so reward tracks risk. Worked values are frozen in
Tables C & E of the spec and re-derived in [contracts/formulas.md](./contracts/formulas.md).

> **Spec example correction (found during planning)**: spec Table E originally listed
> F0/Z5/L3 = HP 144 / ATK 21 / DEF 7 and F1/Z1/L4 DEF 11; recomputing the FR-014 formulas gives
> **HP 156 / ATK 24 / DEF 11** and **DEF 10** respectively. The spec table was corrected so the
> examples match the authoritative formulas (required by SC-002). Tests assert the **formulas**.

**Alternatives considered**:
- *Additive scaling* `(base × (1 + aF + bZ + cL))` — rejected: a single sum can't keep XP-vs-risk
  proportionate across very different depths and flattens late-game differentiation.
- *Storing each enemy's absolute stats in content* — rejected: violates Constitution II
  (open-ended content) — every enemy would be hand-tuned and re-balancing would touch every entry.

---

## 5. Content hierarchy — Floors → Zones → Enemies (+ archetypes)

**Decision**: Model the tower as nested **ordered arrays**: `Tower.floors: FloorDef[]`,
`FloorDef.zones: ZoneDef[]`, `ZoneDef.enemies: EnemyDef[]` — each of **arbitrary length**. `F` and
`Z` come from array position; each `EnemyDef` carries a stable `id`, display `name`, an
`archetype` reference, and its own `level`. `EnemyArchetype` is a named base-stat template
(optional HP/ATK/DEF multipliers, default 1).

**Rationale**: Plain ordered arrays give "any number of zones/enemies" for free (no fixed
cardinality anywhere — FR-017/018, SC-004) and keep authoring declarative (FR-019). Deriving F/Z
from position avoids index drift. Archetypes satisfy FR-020's "archetype/base-stat reference" and
add visual/stat variety (grunt/brute/skirmisher) without per-enemy absolute tuning. The engine
reads the hierarchy generically, so new content is data-only.

**Alternatives considered**:
- *Flat enemy list with explicit `floor`/`zone` fields* — rejected: invites inconsistent
  duplicates and loses natural ordering; arrays encode order + position directly.
- *Inline base stats on each enemy (no archetypes)* — rejected: FR-020 wants an archetype
  reference, and shared templates reduce repetition and enable theming.

**Validation (FR-021)**: a pure `validateTower(content)` checks unique floor/zone/enemy ids
(globally), non-empty floors and zones, valid archetype references, and `level ≥ 1`, returning a
list of problems. Startup logs/throws on problems so authoring errors surface instead of producing
a silently broken climb.

---

## 6. Progression & unlock frontier

**Decision**: Persist a **cleared-zone set** (`clearedZones: string[]` of stable zone ids) plus the
**current position** (`floorIndex`, `zoneIndex`, `enemyIndex`). Derive unlock predicates purely:

- `zoneCleared(zoneId)` = id ∈ clearedZones
- `floorCleared(F)` = every zone on floor F is cleared
- `floorUnlocked(F)` = `F === 0` **or** every floor `< F` is cleared
- `zoneUnlocked(F, Z)` = `floorUnlocked(F)` **and** (`Z === 0` **or** previous zone on F cleared)

Defeating the **last** enemy of a zone marks it cleared and **respawns the zone** (enemyIndex → 0)
for in-place grinding; the next zone / next floor becomes **selectable**. Advancing is **player-
confirmed**: `selectZone(F, Z)` (any unlocked zone) and `ascend()` (= select Zone 1 of the next
floor) are explicit intents.

**Rationale**: A cleared-set + derived predicates is the minimal serializable state that supports
sequential gating ("Floor 3 locked until Floors 0–2 cleared"), free re-selection of any unlocked
zone, and respawn grinding — exactly the Q5 clarification. Deriving unlock state (rather than
storing it) keeps it consistent when content changes and avoids a redundant source of truth.

**Alternatives considered**:
- *Store a single "furthest reached" pointer* — rejected: can't represent "this zone cleared but I
  chose to grind an earlier one," and complicates free selection.
- *Auto-advance through zones/floors* — rejected: the clarification chose player-confirmed
  ascension and respawn-in-place; auto-advance would contradict it (kept as a possible future UX
  toggle, not now).

---

## 7. Currency rename + save migration (v1 → v2)

**Decision**: Rename **Essence → Spirit Stones** and bump `CURRENT_SAVE_VERSION` to **2**. A pure
migration step `v1 → v2`:

- maps `essence` → `spiritStones` (value preserved),
- seeds a fresh **level-1 dao** (10/10/10, full HP/MP, position 0/0/0, empty clearedZones) —
  v1 had no character,
- **parks** the legacy `ownedGenerators` / `unlockedSkills` under an opaque `legacy` field
  (retained, never read by the engine — FR-028),
- maps prior `stats.totalEssenceEarned` → `stats.totalSpiritStonesEarned`.

`reconcileWithContent` then clamps position to valid bounds, drops unknown cleared/zone ids, and
restores `enemyHp` to the current enemy's max when missing/out of range.

**Rationale**: Honors Constitution V (never crash, never silently lose progress): the player's
*currency* survives verbatim, and parked legacy data is preserved rather than deleted (literal
reading of "retained only as migratable save data"). Seeding a fresh dao is correct because the
combat character is brand-new this feature. Keeping `legacy` opaque avoids polluting active engine
logic.

**Alternatives considered**:
- *Delete legacy generator/skill data* — rejected: contradicts "retained as migratable save data."
- *Reuse `essence` field name in v2* — rejected: the rename is part of the spec; a clean
  `spiritStones` field plus migration is clearer than overloading the old name.

---

## 8. Number-type policy (Decimal vs. number)

**Decision**: Use `Decimal` for **every unbounded gameplay quantity** — player **level**, XP &
`XPreq`, attributes (STR/AGI/INT), unspent points, derived stats, current/Max HP & MP, enemy
effective stats, damage, Spirit Stones, and reward amounts. Use native `number` only for **authored
content constants** (tuning coefficients, archetype multipliers, each enemy's authored `level`) and
**position indices** (`floorIndex`/`zoneIndex`/`enemyIndex`, which index finite arrays).

**Rationale**: An "infinity tower" pushes level and stats without bound, so Constitution III
requires `Decimal` for them (native `number` silently breaks past `2^53`/`1e308`). Position indices
address finite authored arrays and are naturally `number` (needed for indexing) — mirroring the
existing `costGrowth: number` vs `baseProduction: Decimal` split. Pure-math functions lift authored
`number` constants into `Decimal` as needed.

**Alternatives considered**:
- *Keep `level` as `number`* — rejected: violates the "grows without bound" rule for an endless
  climb; `Decimal` everywhere unbounded is the safe, consistent choice.

---

## 9. Combat cadence seam (active now, auto-attack later)

**Decision**: Ship **active** click-to-Punch. Each `punch` intent runs a single deterministic
**exchange** in `engine/combat.ts` (player hits; surviving enemy counter-hits). Keep
`engine/tick(state, dt, content)` pure and currently **inert** for income — reserved as the future
home for idle **auto-attack**, which will call the **same** `resolvePunch`/exchange function.

**Rationale**: Matches the Q2 clarification (active now; auto-attack is a future purchasable upgrade
gated on the out-of-scope spend economy) while satisfying FR-007's "engine MUST be architected so a
future auto-attack drives the same deterministic resolution." Making combat event-driven removes
the need for a per-frame income loop; the tick seam keeps the door open with zero present cost.

**Alternatives considered**:
- *Build idle auto-combat now* — rejected: out of scope (depends on the unbuilt spend system) and
  would add untested surface area.
- *Delete tick/loop entirely* — rejected: retaining a pure seam is cheaper than re-introducing it
  later and documents the intended extension point.

---

## 10. File restructure approach

**Decision**: Split the former monolithic `engine/economy.ts` into a **type hub** (`engine/model.ts`)
plus focused pure modules (`stats`, `combat`, `leveling`, `progression`, `validate`); move all
balancing into `content/tuning.ts`; replace `content/{generators,skills}.ts` with
`content/{archetypes,tower}.ts`; replace the four Essence UI components with character/combat/tower
components. The store's `Action` union and `createInitialState` are updated; `save/storage.ts` and
`lib/decimal.ts` are largely untouched.

**Rationale**: Focused modules keep each formula family independently testable and the engine
framework-free (Constitution IV), and concentrating constants in `tuning.ts` means re-balancing is
data-only (Constitution II). The whiteboard theme (spec 002) is presentation and carries over via
`styles.css` tokens applied to the new components.

**Alternatives considered**:
- *Extend `economy.ts` in place* — rejected: the "economy" framing no longer fits combat, and a
  single growing module would mix unrelated math and hurt testability.

---

## 11. Constitution vision-text tension (flagged, non-gating)

**Decision**: Proceed; record the tension. The constitution's *Purpose & Vision* prose still centers
on Essence/passive generators, while this rework re-themes the loop to combat. All **architectural**
principles (I–VIII) remain satisfied (see plan Constitution Check).

**Rationale**: The Constitution Check governs the *principles*, which this plan honors. The
narrative reconciliation (and the future Spirit-Stones spend economy) is out of scope here; a
follow-up **constitution amendment** can update the vision prose. Surfaced so it is not lost.

**Alternatives considered**:
- *Amend the constitution within this feature* — rejected: amendments are deliberate, versioned
  governance changes and exceed this feature's scope; flagging is the correct lightweight action.
