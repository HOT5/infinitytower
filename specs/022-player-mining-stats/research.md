# Phase 0 Research: Player Base Stats & Upgrade Bonuses

All decisions below resolve the design unknowns for the plan. No open
`NEEDS CLARIFICATION` remain (the spec's one clarification was resolved: ship at
least one non-pickaxe stat source).

## D1 — Stat model shape

**Decision**: A typed `PlayerStats` read-view produced by a **generic modifier
fold**. Stat keys are a fixed enum the extraction math consumes; sources carry a
generic `StatModifier[]`.

```ts
type StatKey = "hitPower" | "yieldMin" | "yieldMax" | "luck" | "hardnessCap" | "densityCap";
type StatOp  = "flat" | "pct" | "cap";   // flat add | percent (0.15 = +15%) | capability best-of
interface StatModifier { stat: StatKey; op: StatOp; value: Decimal; }
interface PlayerStats { hitPower: number; yieldMin: Decimal; yieldMax: Decimal; luck: Decimal; hardnessCap: number; densityCap: number; }
```

**Rationale**: Satisfies FR-002/FR-009/SC-005 (a new source or modifier is a data
entry; the fold is generic). A typed read-view keeps the stages simple and
type-safe. `value: Decimal` keeps one modifier type (Principle III) — `hitPower`
and caps convert with `.toNumber()` at the fold boundary since they are bounded
small integers (R9 counter exception, same as today's `hitsPerSwing`/tier ints).

**Alternatives considered**:
- *Fully dynamic `Record<string, Decimal>` stats* — rejected: mixing int-ish
  (hits, caps) and Decimal (yield) in one map complicates every read; the extract
  math consumes a fixed set anyway.
- *Keep named pickaxe fields as "the contribution"* — rejected: fails "new stat =
  data-only" and cannot express base + multiple stacked sources.

## D2 — Combination rule

**Decision**: Per stat *category*, not per modifier:

- **Additive stats** (`hitPower`, `yieldMin`, `yieldMax`, `luck`):
  `effective = (base + Σ flat) × (1 + Σ pct)`.
  - `hitPower` → `Math.max(1, round-or-floor(effective))` (never below 1 — spec
    edge case + FR-004 usability floor).
  - `luck` → `Decimal.min(luckCap, effective)` with base luck `0`; `luckCap`
    authored (MVP `1`).
  - `yieldMin/Max` stay `Decimal`, unrounded (the roll rounds).
- **Capability stats** (`hardnessCap`, `densityCap`), op `cap`:
  `effective = max(base, max over active sources of their cap value)` — the
  best-of rule (FR-006). `flat`/`pct` are ignored for capability stats;
  validation forbids authoring them.

**Rationale**: Matches the spec Assumptions default and FR-003/FR-005/FR-006.
`(base + Σflat) × (1 + Σpct)` is order-independent and lets flats and percents
stack predictably. Best-of capability makes acquiring a stronger source unlock its
ores immediately without additive nonsense (two tier-3 sources ≠ tier-6 reach).

**Edge handling**: zero modifiers → `effective == base` exactly (SC-001 / no
rounding drift, because `Σflat = 0`, `Σpct = 0`, `×(1+0)` is identity on Decimal).

## D3 — Where stats are computed and how threaded

**Decision**: `computePlayerStats(content, { equippedPickaxeId, statUpgradeLevels })
→ PlayerStats` lives in a new pure `engine/mining/stats.ts`. The **store** computes
it at the swing boundary (where `reduceSwing` already enriches the intent) and
passes it on `MiningAction.stats`. `buildExtractable` reads `stats.hardnessCap /
densityCap` for eligibility and puts `stats` on `Extractable`; the stages read
`stats`. The resolver **fold loop is unchanged**.

**Rationale**: The store is already the state→engine seam that enriches the bare
`{type:"swing"}` intent (today it adds `equippedPickaxeId` + `siteNodeTypeId`).
Adding `stats` there keeps the resolver signature `(action, site, content, rng)`
and the fold byte-identical (Principle XI). Purity preserved — `computePlayerStats`
reads only content + persisted source state.

**Alternatives considered**:
- *Compute inside the resolver from raw sources* — rejected: the resolver would
  need the full source state (stat-upgrade levels), widening its inputs for no
  benefit; the store already has state.
- *Synthetic "effective pickaxe"* — rejected: no home for `luck`; blocks new stats.

## D4 — Luck wiring

**Decision**: `hitExtract` calls the existing
`rollDecimal(rng, stats.yieldMin, stats.yieldMax, stats.luck)`. No RNG changes.

**Rationale**: `rollDecimal` already accepts `luck` (default `d(0)`), clamps it to
`[0,1]`, biases via `biased = roll·(1−luck) + luck`, then
`min + (max−min)·biased`, rounds, and clamps to `[min,max]`. Luck `0` → uniform;
luck `1` → always `max`; **never exceeds `max`** (FR-005/SC-004). This is ponytail
rung 4 — the capability is already installed and unit-tested (`rng.test.ts`); we
only stop passing `d(0)`.

## D5 — Non-pickaxe stat source model

**Decision**: Leveled upgrades, mirroring the existing auto-miner upgrade pattern:

```ts
interface StatUpgradeDef {
  id: string; displayName: string;
  stat: StatKey; op: "flat" | "pct";
  valuePerLevel: Decimal;          // modifier value = valuePerLevel × level
  baseCost: Decimal; costGrowth: number; maxLevel: number;
}
```

State: `MineState.statUpgradeLevels: Record<string, number>` (upgrade id → level).
A level-`L` upgrade contributes one modifier `{ stat, op, value: valuePerLevel·L }`.
Multiple upgrades and levels **stack** on the same or different stats (FR-012 /
US4). MVP authors ≥ 2 (e.g. a luck charm and a hit-power hone) to prove
heterogeneous stacking. Cost of the next level =
`baseCost × costGrowth^currentLevel` (same formula as `buyMinerUpgrade`).

**Rationale**: Reuses a proven, understood shape (021 auto-miner upgrades) — no new
mechanic invented (ponytail rung 4). Data-only to add more (SC-005).

## D6 — Pickaxe as a modifier source

**Decision**: `PickaxeTier` drops `yieldMin/yieldMax/hitsPerSwing/maxHardnessTier/
maxDensityTier` and gains `modifiers: StatModifier[]`. Only the **equipped**
pickaxe contributes (equipping replaces the previous tier's contribution — US2
scenario 2). Keep `id/displayName/tier/upgradeCost?/prereqTierId?`.

**Rationale**: FR-002 — the pickaxe *contributes* rather than *defines*. Base stats
must be self-sufficient (US1), so tiers are authored as **bonuses over base**. This
is a content rebalance (expected — the user asked to "rebuild"); numbers are
authored to preserve the current progression feel (rusty ≈ today's starter reach;
~50–100 swing depletion band unchanged). Saves are unaffected (they persist
`equippedPickaxeId`, not stats).

## D7 — Base stats

**Decision**: Author `content.baseStats: PlayerStats`-shaped block that is
**functional with zero upgrades** (US1/SC-001): `hitPower ≥ 1`, `yieldMin ≤
yieldMax` (both ≥ the smallest positive yield), `luck = 0`, `hardnessCap /
densityCap` high enough to break the starter ore (copper h1/d1). The starter
pickaxe ("rusty") becomes the first bonus source (small `+yield`, `cap` to reach
tin), giving it a purpose above bare base.

**Rationale**: The spec requires a base a bare player can mine with. Setting base to
"bare hands that can break copper" and re-expressing rusty as the first upgrade
keeps the "start broke" arc and gives every tier — including rusty — a visible
bonus.

## D8 — Auto-miner adaptation

**Decision**: Auto-miners compute a miner `PlayerStats` from their `tier.pickaxeId`
(as the equipped-source) plus their upgrade levels mapped to modifiers
(`hits-per-swing → hitPower flat`, `yield-bonus → yieldMax/Min pct`;
`swing-speed` stays a timing knob, not a mining stat). The computed block is passed
to `resolve` via `MiningAction.stats`. This **deletes** the existing
`ponytail:` inline pickaxe-patch hack (`autoMiner.ts` line ~62) and the
`offlineCatchUp` raw-field reads switch to the computed block.

**Rationale**: `resolve` now takes `stats`, so callers must produce one — a forced,
behavior-preserving adaptation that also removes a known hack (ponytail: deletion
over addition). Miner upgrade semantics are unchanged; they are just expressed as
modifiers.

## D9 — Save migration

**Decision**: Bump `CURRENT_SAVE_VERSION` 11 → 12. Add `migrateV11toV12` that adds
`statUpgradeLevels: {}` to `mine` and preserves everything else verbatim. Schema
`(de)serialize` handle the new field (defaulting to `{}` when absent).

**Rationale**: The only new persisted state is `statUpgradeLevels`; everything else
(equipped pickaxe, inventory, credits, shafts, miners) is untouched. Forward-only,
lossless (FR-010/SC-006). `loadGame` still never throws (unknown/malformed →
fresh + warning).

## D10 — UI (design-gated)

**Decision**: Three UI surfaces change and are **gated by `/frontend-design`
(Principle XII) before implementation**:
1. A **base / bonus / effective** readout per stat (FR-008/SC-008).
2. Pickaxe rows show the **modifier delta** they contribute (adapts `ToolPanel`'s
   existing `deltaLine`).
3. A **stat-upgrade shop** for the non-pickaxe sources (buy button, level, next-level
   cost, previewed contribution).

**Rationale**: These are visual/interactive changes; the constitution mandates the
design gate first. Engine/content/state slices are not gated and land first, so the
UI binds to a stable stat model.

## Determinism & test strategy

- `computePlayerStats` is pure and order-independent → unit test combination rules,
  floors (hitPower ≥ 1), capability best-of, and multi-source stacking (SC-002/003).
- Luck: fixed-seed replay comparing average yield at luck 0 vs luck max over ≥ 1000
  breaks; assert no roll > authored max and higher average at higher luck (SC-004).
- Migration: a synthetic v11 save round-trips to v12 with all prior progress intact
  (SC-006).
- Existing resolver/hitExtract tests update to build `stats` instead of a raw
  pickaxe; the combat-regex smoke gate stays green (no combat vocabulary added).
