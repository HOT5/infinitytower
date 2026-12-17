# Phase 0 Research: GTNH Vein Rework (feature 026)

**Date**: 2026-12-17 · Resolves every content/roster/migration unknown the spec
left to planning (FR-005, FR-009, Assumptions). Sources:
`docs/gtnh-2.9.3-ore-reference.md` (§1 vein table, §5 adaptation rules),
`docs/gtnh-ore-veins-tool-requirements.csv` (17 curated rows with per-slot
tiers + min pickaxe/hammer tiers), `src/content/mining.ts` (current 4 shafts /
15 ores / validator), `specs/025-gtnh-ore-deposits/` (vein engine + save v14),
`src/engine/save/migrate.ts` (walker precedents), `src/engine/market.ts`,
`src/state/store.ts` (`evaluateShaftUnlocks`).

---

## R1 — Roster reconciliation (§1 yields 18 OW rows; CSV curates 17)

**Decision**: the roster is the **CSV's 17 rows** — LigniteCoal, Coal,
Magnetite, Gold, Iron, Copper, Salts, Redstone, Soapstone, OilSand, CopperTin,
MineralSand, GarnetTin, KaoliniteZeolite, Mica, Dolomite, Europa.

**Rationale**:
- The §1 dimension filter marks 18 rows as Overworld-bearing (the 16 CSV rows
  that carry "OW" in §1 + Copper, whose §1 dims list is truncated "+7"). The
  CSV diverges from that filter in exactly three places:
  - **drops Manganese** (§1: Grossular/Spessartine/Pyrolusite/Tantalite, Y
    20–30) — gem/rare-earth-class materials whose tier profile does not fit
    the Overworld starter–mid band and which the curated CSV excludes;
  - **drops Apatite** (§1: Apatite/TricalciumPhosphate/Pyrochlore, Y 40–60) —
    fertilizer-class materials, likewise excluded by the curation;
  - **adds Europa** (§1 dims: Horus, DimensionDef.Europa, TcetiE — not OW) —
    curated as an "Europa-like vein" whose mix (Magnesite/BandedIron/Sulfur/
    Opal) sits squarely in the mid-game T2–T3 band the CSV's tier columns
    describe.
- The CSV is the only source that carries **per-slot tier columns and min
  pickaxe/hammer tiers** — the data FR-005's ladder retune must trace to.
  §1 has no tier data at all.
- The spec's requirement is "the GTNH base Overworld set", not a hard-coded
  count; the curated CSV **is** that set as maintained by the project.

**Alternatives considered**: (a) §1's raw 18-row OW filter + Europa = 19 —
rejected: admits Manganese/Apatite with no tier-band justification and
breaks the CSV's curation; (b) CSV minus Europa = 16 — rejected: Europa is
curated in and fits the band; dropping it loses a mid-game body for no reason.

**Recorded in**: `docs/gtnh-2.9.3-ore-reference.md` §5 adaptation notes
(FR-009) — the reconciliation bullet lands with the content edit.

## R2 — Shaft model: 17 shafts, one vein each

**Decision**: 17 `MineDef`s; each owns one `SiteDef` → one `NodeTypeDef`
holding **exactly one `VeinDef`** (the CSV row's slot mix, duplicates
collapsed per the spec edge case: LigniteCoal's three Lignite slots merge into
one primary entry; OilSand's four Oilsands slots collapse to one).

**Rationale**: FR-001 says the generation engine stays as-is and "a one-vein
shaft simply draws that vein" — `selectVein` over a 1-element set with
`spawnWeight > 0` deterministically returns that vein (contract
vein-generation.md §1 needs no change); `expectedDeposit`/`veinMaterialIds`/
`robotFillRates` all reduce to the single vein's semantics with zero code
change. The 025 validator constraints (veins ≥ 1, ≥ 1 primary) already accept
1-vein node types; the 025 **test constraint** "authored ≥ 2 veins per shaft"
is superseded by this feature (1 vein is now the authored norm).

**Alternatives considered**: keeping multi-vein shafts (rejected — owner:
"каждая вена это и есть своя шахта"); a new engine branch for fixed-vein
shafts (rejected — violates FR-007/Principle XI for zero benefit).

## R3 — Ore universe: 49 distinct GTNH material channels

**Decision**: every distinct material across the 17 veins' slot cells becomes
one `OreType` — **49 channels** (full list with derived values:
data-model.md §1). Duplicates across veins (Coal in Coal+LigniteCoal,
Chalcopyrite in Copper+CopperTin, Cassiterite in CopperTin+Mica, FullersEarth
in MineralSand+KaoliniteZeolite, BandedIron in Iron+Europa, Magnetite/Vanadium-
Magnetite in Magnetite+Gold, Iron in Magnetite+Copper+Europa) are ONE shared
channel (FR-003). The old 15 fantasy channels are removed (full switch).
`Glauconite` (Soapstone) and `GlauconiteSand` (KaoliniteZeolite) are distinct
GTNH materials → distinct channels. Ids are lowercase-kebab of the GTNH name
(`rock-salt`, `brown-limonite`, `basaltic-mineral-sand`, …); displayNames are
the GTNH material names with spaces.

**Rationale**: FR-003 owner decision; the count is derivable, not authored by
arbitrary choice — data-model.md §1 lists the full derivation so a reviewer
can recount (SC-002). Validator: the "exactly 15" invariant becomes "exactly
49" (FR-006) — same idiom, new constant, with the derivation referenced in a
comment.

## R4 — Tier mapping: CSV slot tiers → game hardness/density tiers

**Decision**: game tier = `f(CSV slot tier)`, per material taking the **max
over all its slot occurrences**:

| CSV slot tier | GTNH/Minecraft band | Game hardness = density tier | Mining pickaxe |
|---|---|---|---|
| 1 | Wood | **2** | rusty (T1, H2) |
| 2 | Stone | **3** | iron (T2, H3) |
| 3 | Iron | **4** | steel (T3, H4) |
| 4 | Diamond | **6** | diamond (T5, H6) |

Resulting distribution: H2 ×4 (Lignite, Coal, Chalcopyrite, Copper — the four
T1 "early game" veins), H3 ×41 (the Stone-band bulk), H4 ×2 (Vanadium-
Magnetite, Ruby), H6 ×2 (Gold, Redstone). `earliestPickaxeTier` = the game
pickaxe tier whose `maxHardnessTier` first admits the material (1/2/3/5).

**Rationale**:
- The CSV's tier words (Wood/Stone/Iron/Diamond) are Minecraft material tiers;
  the mapping anchors them to the game's same-named rungs (iron pickaxe T2 =
  H3; diamond pickaxe T5 = H6), which reproduces the CSV's own prose gates:
  Redstone "requires diamond pickaxe" (slot tier 4 → H6 = diamond ✓) and
  Magnetite/Iron/Salts "requires stone pickaxe or better" (tier 2 → H3,
  mineable from iron pickaxe up ✓).
- **Known divergence, recorded in §5**: the Gold row's prose ("requires iron
  pickaxe for sporadic gold") contradicts its own `sporadic_tier = 4`; the
  structured tier column wins (Gold → H6, diamond era), the prose note is
  flagged as stale in the adaptation note.
- **Consequence, recorded in §5**: 41/49 materials sit at H3 — the CSV's
  Overworld band really is overwhelmingly "Stone" tier. Progression
  differentiation therefore comes from **shaft unlock rules** (R7) and price
  bands, not from a wide ore-tier spread. The H5 gap (tungsten pickaxe gates
  no ore) is accepted: tungsten remains a yield/hits upgrade rung, and no
  validator invariant forbids tier gaps. Fabricating a wider spread (e.g.
  weight-scaled tier bumps) was rejected as untraceable data invention
  (FR-009).

**Alternatives considered**: {1→2, 2→3, 3→4, 4→5} (rejected: contradicts the
CSV's explicit "diamond pickaxe" prose for Redstone/Gold); spread-by-vein-
weight (rejected: not traceable to GTNH data).

## R5 — Save migration v14 → v15

**Decision** (binding algorithm: `contracts/save-migration-v15.md`):

1. **Sites**: all 17 new sites seeded fresh through the existing vein model
   (`selectVein` + `rollDeposit`, threading the save's own RNG — the
   `migrateV13toV14` precedent); old site ids (deleted content) are dropped;
   `blockProgress = null`, `regenCount = 0` per new site.
2. **Ore remap** (player `inventory` + each robot `OwnedMinerState.inventory`):
   role-nearest counterpart where one exists —
   `copper→copper`, `gold→gold`, `iron-ore→iron`, `tin→cassiterite` (GTNH
   Cassiterite **is** tin ore); amounts merge into the surviving channels.
3. **Value-preserve** for the 11 removed channels with no counterpart
   (silver, titanium, platinum, obsidian, uranium, palladium, iridium,
   osmium, mythril, adamantite, voidstone): `amount × legacy midpoint price`
   (one-shot constant table of the old `sellPriceMin/Max` midpoints, carried
   in the migration with a `ponytail:` comment) added to `mine.credits`.
   Nothing silently vanishes (FR-008/SC-005).
4. **Shaft state**: `unlockedShaftIds` recomputed from retained progress using
   the `migrateV6toV7` precedent, improved to check the **owned** pickaxe set
   (`ownedPickaxeIds`, matching `store.ts::isUnlockSatisfied`) instead of the
   equipped id; `activeShaftId` kept when still authored+unlocked, else the
   starter shaft.
5. **Market**: `prices` keeps surviving ids (copper, gold), seeds new
   channels at `sellPriceMin`, drops dead keys — `settleMarket` rewrites the
   whole map from `content.oreTypes` on the next tick anyway
   (`src/engine/market.ts` iterates oreTypes, so stale keys cannot leak into
   a sell).
6. `lastRefreshCostByMine` dropped (keyed by deleted mine ids; recomputed by
   Resurvey). Everything else — credits (after remap gains), pickaxe
   ownership/equipped, backpack upgrades/capacity, robot instances+upgrades,
   `lastTick`, `rng.seed` — **1:1**. Over-capacity remapped inventory is
   preserved, never truncated (023 FR-025 precedent). Malformed input →
   graceful default + `console.warn`; the step never throws (Constitution V).
7. `CURRENT_SAVE_VERSION = 15`; `MIGRATIONS[14] = migrateV14toV15`; walker
   loop unchanged.

**Rationale**: follows the two closest shipped precedents (v13→v14 re-seed,
v6→v7 unlock re-evaluation); the legacy price table is the only deterministic
way to value-preserve removed channels after their content is gone (market
prices for old ids survive only until the next settle and would be
non-deterministic across saves at different ticks).

**Alternatives considered**: converting everything to credits (rejected:
loses the "nearest channel" continuity the spec asks for); keeping dead
inventory keys (rejected: ghost channels can never be mined or sold).

## R6 — Pickaxe ladder: unchanged shape and costs

**Decision**: the 7-tier ladder (rusty/iron/steel/tungsten/diamond/plasma/
quantum; costs 15/300/4 000/60 000/1 M/20 M; yields and hitsPerSwing) ships
**unchanged**. FR-005's "retune" lands entirely on the gates that bind the
universe switch: ore hardness/density tiers (R4), shaft unlock rules (R7),
price bands (R8).

**Rationale**: every existing ladder invariant still holds under the new
content (monotone costs, ratio ≥ 4, top `yieldMax` 80 ≤ max backpack capacity
3 100); the mapped ore tier range (2–6) sits inside the ladder's capacity
range (2–8) with the starter rung admitting the starter shaft (SC-006).
Retuning costs/yields would be untraceable number churn — the spec's
Assumptions only require ladder *compatibility* with the new universe, and
the tool rework that would genuinely reshape the ladder is M-004.1,
explicitly out of scope (FR-013).

**Alternatives considered**: re-costing the ladder for the 49-ore economy
(rejected: no invariant breaks, no dead-end emerges; balance tuning belongs
to playtest feedback, not to a traceability-driven plan).

## R7 — Shaft unlock rules (17 shafts)

**Decision**: one free **starter shaft = Copper** (continuity: the current
starter shaft plays the Copper/surface-copper role since 012; its T1 mix is
minable with the rusty pickaxe — Chalcopyrite + Copper at H2, satisfying
SC-006 scenario 1). The other 16 gate as:

- **Early T1 bulk** (LigniteCoal, Coal, CopperTin): cheap `credits-earned`
  ladder 10 / 25 / 50 — mirrors the old fractured-depths 10-cr opening.
- **T2 Stone-band bodies** (Iron, Magnetite, Salts, Soapstone, OilSand,
  MineralSand, GarnetTin, KaoliniteZeolite, Mica, Dolomite, Europa):
  ascending `credits-earned` ladder 75 → 2 000 ordered by CSV vein weight
  (rarer/lighter veins later: Mica w20 and Dolomite/OilSand/Soapstone w40
  near the top; Magnetite/Iron w120–160 early).
- **Gold**: `credits-earned` 2 500 (precious body last of the bulk era).
- **Redstone**: `pickaxe-tier: diamond` — the CSV's explicit "requires
  diamond pickaxe" gate; its H6 materials (Redstone body) become minable
  exactly when the gate opens (SC-006 scenario 3: Magnetite-band neighbors
  aside, the shaft's own primary Redstone is H6 = diamond tier ✓).

Exact thresholds: data-model.md §2 (authored table). `tierBand` per shaft:
min = the pickaxe tier admitting its primary material, max = min + 2
(capped at 7). `refreshPolicy`: starter `free-unlimited`; the other 16
`percent-of-value` at 0.25–0.30 (validator band), scaled by rarity rank
(light bulk veins 0.25, rare bodies up to 0.30).

**Rationale**: `isUnlockSatisfied` (store.ts) reads **current credit balance**
for `credits-earned` rules, so an ascending balance ladder spreads the 17
shafts across the whole early–mid economy instead of dumping them all open at
once; GTNH vein weights supply the traceable ordering within the ladder.

**Alternatives considered**: unlocking all T1 veins free (rejected: the
validator requires an unlockRule on every non-starter mine, and 4 free shafts
flatten the opening); pickaxe gates for every shaft (rejected: the 7-rung
ladder has too few rungs to gate 17 shafts meaningfully).

## R8 — Price bands

**Decision**: price band = f(game tier, slot role), Decimal, following the old
ladder's geometric shape compressed onto the mapped tier range (R4):

| Tier | Base band (primary/secondary/in-between) | Sporadic-only premium (×2) |
|---|---|---|
| H2 | 0.5 – 1 | 1 – 2 |
| H3 | 1 – 3 | 2 – 6 |
| H4 | 6 – 12 | 12 – 24 |
| H6 | 40 – 80 | 80 – 160 |

A material's role for the premium = "sporadic in **every** occurrence"
(Copper, Cinnabar, Sulfur, Opal, Gold get the premium; shared materials like
Coal — primary in the Coal vein — do not). Full 49-row table:
data-model.md §1.

**Rationale**: preserves the old universe's price-ratio feel (bulk ~0.5–1 at
the bottom, precious ~100+ at the top) while 41/49 materials compress into
the Stone band (R4 consequence); the sporadic premium keeps rare finds worth
hunting (GTNH's sporadic slot is a bonus material by definition). Validator
only enforces `min > 0`, `min ≤ max` — all rows pass by construction.

**Alternatives considered**: per-material hand pricing (rejected: 49
arbitrary numbers, untraceable); price by GTNH smelting value (§3.1 —
rejected: smelting is out of the game's economy; sell-price bands are the
shipped idiom since v6).

## R9 — UI widening approach

**Decision**: additive widening only, after the `/frontend-design` gate
(Principle XII): the shaft selector renders the 17 `ShaftSelectorItem`s in the
existing list idiom (verify scroll/grouping at 17 vs 4 — the gate decides);
ore rows, market cards, inventory grid and the undiscovered strip already
iterate content generically (013/018/022 made them data-driven) — confirm no
hardcoded 4-shaft/15-ore assumptions leak (e.g. grid columns tuned for 15);
shaft summaries now show player-facing GTNH vein names (FR-010 supersedes
025 FR-011 — vein `displayName` becomes renderable for shaft naming, but the
vein-selection UI stays hidden: shafts ARE veins, there is no deeper "which
vein" surface).

**Rationale**: FR-011/FR-012 — every keyed-channel path (inventory, market,
backpack, robot fill, sell-all) is content-generic since 013/018; the feature
changes N, not the rendering code, except for layout headroom at 17/49.

**Alternatives considered**: a grouped/filtered shaft picker with vein icons
(rejected as unrequested redesign — the gate may still require minimal layout
adjustments; anything beyond widening goes through the gate's decision log).