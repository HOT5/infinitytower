# Phase 1 Data Model: GTNH Vein Rework (feature 026)

**Date**: 2026-12-17 · All tables below are the **authored content decisions**
(FR-005/FR-009) — derivation rules in research.md R1–R8; every row traces to
`docs/gtnh-ore-veins-tool-requirements.csv` (vein/slot/tier data) or
`docs/gtnh-2.9.3-ore-reference.md` §1 + §5 adaptation rules. Decimal =
`d(...)`; native `number` only for tier codes / `spawnWeight` / `rareFreq`
(025 precedent).

No state-shape change: `SiteState`, `MineState`, `MarketState`,
`OwnedMinerState`, `MiningState` keep their shipped shapes; only the schema
**version** advances (14 → 15) and the **content data** behind it changes.

---

## 1. Ore channels — 49 (replaces the 15)

Derivation: id = lowercase-kebab of the GTNH material name; displayName =
GTNH name (spaced); tier = `f(CSV slot tier)` per research R4
({1→2, 2→3, 3→4, 4→6}), hardness = density = tier, `earliestPickaxeTier` =
game tier admitting that hardness (H2→1, H3→2, H4→3, H6→5); price band per
research R8 (base by tier; ×2 when the material is sporadic in **every**
occurrence).

| # | id | displayName | price min–max | H | D | earliest | source slot(s) / tier |
|---|----|-------------|---------------|---|---|----------|----------------------|
| 1 | lignite | Lignite | 0.5 – 1 | 2 | 2 | 1 | LigniteCoal P/S/I t1 (merged) |
| 2 | coal | Coal | 0.5 – 1 | 2 | 2 | 1 | Coal P/S/I t1; LigniteCoal sporadic t1 |
| 3 | chalcopyrite | Chalcopyrite | 0.5 – 1 | 2 | 2 | 1 | Copper P t1; CopperTin P t1 |
| 4 | copper | Copper | 1 – 2 | 2 | 2 | 1 | Copper sporadic t1 (×2 premium) |
| 5 | iron | Iron | 1 – 3 | 3 | 3 | 2 | Magnetite I t2; Copper S t2; Europa I t2 |
| 6 | pyrite | Pyrite | 1 – 3 | 3 | 3 | 2 | Copper I t2 |
| 7 | magnetite | Magnetite | 1 – 3 | 3 | 3 | 2 | Magnetite P/S t2; Gold P/S t2 |
| 8 | rock-salt | Rock Salt | 1 – 3 | 3 | 3 | 2 | Salts P t2 |
| 9 | salt | Salt | 1 – 3 | 3 | 3 | 2 | Salts S t2 |
| 10 | lepidolite | Lepidolite | 1 – 3 | 3 | 3 | 2 | Salts I t2 |
| 11 | spodumene | Spodumene | 1 – 3 | 3 | 3 | 2 | Salts sporadic t2 (×2) |
| 12 | cinnabar | Cinnabar | 2 – 6 | 3 | 3 | 2 | Redstone sporadic t2 (×2) |
| 13 | soapstone | Soapstone | 1 – 3 | 3 | 3 | 2 | Soapstone P t2 |
| 14 | talc | Talc | 1 – 3 | 3 | 3 | 2 | Soapstone S t2 |
| 15 | glauconite | Glauconite | 1 – 3 | 3 | 3 | 2 | Soapstone I t2 |
| 16 | pentlandite | Pentlandite | 1 – 3 | 3 | 3 | 2 | Soapstone sporadic t2 (×2) |
| 17 | oilsands | Oilsands | 1 – 3 | 3 | 3 | 2 | OilSand all slots t2 (merged) |
| 18 | vermiculite | Vermiculite | 1 – 3 | 3 | 3 | 2 | CopperTin S t2 |
| 19 | cassiterite | Cassiterite | 1 – 3 | 3 | 3 | 2 | CopperTin I t2; Mica I t2 |
| 20 | alunite | Alunite | 1 – 3 | 3 | 3 | 2 | CopperTin sporadic t2 (×2) |
| 21 | basaltic-mineral-sand | Basaltic Mineral Sand | 1 – 3 | 3 | 3 | 2 | MineralSand P t2 |
| 22 | granitic-mineral-sand | Granitic Mineral Sand | 1 – 3 | 3 | 3 | 2 | MineralSand S t2 |
| 23 | fullers-earth | Fullers Earth | 1 – 3 | 3 | 3 | 2 | MineralSand I t2; KaoliniteZeolite I t2 |
| 24 | gypsum | Gypsum | 1 – 3 | 3 | 3 | 2 | MineralSand sporadic t2 (×2) |
| 25 | cassiterite-sand | Cassiterite Sand | 1 – 3 | 3 | 3 | 2 | GarnetTin P t2 |
| 26 | garnet-sand | Garnet Sand | 1 – 3 | 3 | 3 | 2 | GarnetTin S t2 |
| 27 | asbestos | Asbestos | 1 – 3 | 3 | 3 | 2 | GarnetTin I t2 |
| 28 | diatomite | Diatomite | 1 – 3 | 3 | 3 | 2 | GarnetTin sporadic t2 (×2) |
| 29 | kaolinite | Kaolinite | 1 – 3 | 3 | 3 | 2 | KaoliniteZeolite P t2 |
| 30 | zeolite | Zeolite | 1 – 3 | 3 | 3 | 2 | KaoliniteZeolite S t2 |
| 31 | glauconite-sand | Glauconite Sand | 1 – 3 | 3 | 3 | 2 | KaoliniteZeolite sporadic t2 (×2) |
| 32 | kyanite | Kyanite | 1 – 3 | 3 | 3 | 2 | Mica P t2 |
| 33 | mica | Mica | 1 – 3 | 3 | 3 | 2 | Mica S t2 |
| 34 | pollucite | Pollucite | 1 – 3 | 3 | 3 | 2 | Mica sporadic t2 (×2) |
| 35 | dolomite | Dolomite | 1 – 3 | 3 | 3 | 2 | Dolomite P t2 |
| 36 | wollastonite | Wollastonite | 1 – 3 | 3 | 3 | 2 | Dolomite S t2 |
| 37 | trona | Trona | 1 – 3 | 3 | 3 | 2 | Dolomite I t2 |
| 38 | andradite | Andradite | 1 – 3 | 3 | 3 | 2 | Dolomite sporadic t2 (×2) |
| 39 | magnesite | Magnesite | 1 – 3 | 3 | 3 | 2 | Europa P t2 |
| 40 | sulfur | Sulfur | 2 – 6 | 3 | 3 | 2 | Europa sporadic t2 (×2) |
| 41 | opal | Opal | 2 – 6 | 3 | 3 | 2 | Europa sporadic t2 (×2) |
| 42 | brown-limonite | Brown Limonite | 1 – 3 | 3 | 3 | 2 | Iron P t2 |
| 43 | yellow-limonite | Yellow Limonite | 1 – 3 | 3 | 3 | 2 | Iron S t2 |
| 44 | banded-iron | Banded Iron | 1 – 3 | 3 | 3 | 2 | Iron I t2; Europa I t2 |
| 45 | malachite | Malachite | 1 – 3 | 3 | 3 | 2 | Iron sporadic t2 (×2) |
| 46 | vanadium-magnetite | Vanadium Magnetite | 6 – 12 | 4 | 4 | 3 | Magnetite sporadic t3; Gold I t3 |
| 47 | ruby | Ruby | 6 – 12 | 4 | 4 | 3 | Redstone I t3 |
| 48 | gold | Gold | 80 – 160 | 6 | 6 | 5 | Gold sporadic t4 (×2) |
| 49 | redstone | Redstone | 40 – 80 | 6 | 6 | 5 | Redstone P/S t4 |

Count check: 49 = distinct materials of the 17 CSV rows (recountable per the
"source slot(s)" column; SC-002). The validator's ore-count invariant becomes
**exactly 49** (FR-006) with this table referenced in a comment.

## 2. Shafts — 17 (replaces the 4)

Each shaft = one `MineDef` (site + single-vein `NodeTypeDef`). Content order =
the unlock ladder below (UI selector order). Vein band template (research
R2/R7; always-present total ≈ 115–135 keeps the 025 pacing rule — §5 rule 4):

- **Template A** (4 distinct materials): primary 65–90, secondary 26–38,
  in-between 13–21, sporadic 6–12 → total midpoint ≈ 126.
- **Template B** (duplicate-slot merge — one primary entry): primary
  108–132 → total midpoint ≈ 120.
- **Template C** (P/S merged + in-between + sporadic — Magnetite/Gold rows):
  primary 85–110, in-between 16–24, sporadic 6–12 → total midpoint ≈ 117.

`rareFreq` rule (025 SC-002, all ≤ 25): **25** common bulk swaps (the
Coal↔Lignite pair), **20** standard sporadic, **15** rare/precious finds
(VanadiumMagnetite, Gold, Pollucite).

`tierBand` rule: min = pickaxe tier admitting the primary material;
max = min(7, max(primary tier, rarest-material tier) + 1). `refreshPolicy`:
starter free-unlimited; others percent-of-value — 0.25 common bulk, 0.28
mid-rare, 0.30 rare bodies (validator band [0.25, 0.30]).

| # | shaft id | displayName (FR-010) | vein (CSV row, w) | unlock rule | tierBand | refresh | richness | dominantOreIds |
|---|----------|----------------------|-------------------|-------------|----------|---------|----------|----------------|
| 1 | copper | Copper Vein | Copper (80) | **starter — none** | 1–2 | free | Surface | chalcopyrite, copper |
| 2 | lignite-coal | Lignite Coal Vein | LigniteCoal (160) | credits 10 | 1–2 | 0.25 | Surface | lignite |
| 3 | coal | Coal Vein | Coal (80) | credits 25 | 1–2 | 0.25 | Surface | coal |
| 4 | copper-tin | Copper-Tin Vein | CopperTin (80) | credits 50 | 1–2 | 0.25 | Surface | chalcopyrite, cassiterite |
| 5 | magnetite | Magnetite Vein | Magnetite (160) | credits 75 | 2–4 | 0.25 | Rich | magnetite |
| 6 | iron | Iron Vein | Iron (120) | credits 100 | 2–4 | 0.25 | Rich | brown-limonite, banded-iron |
| 7 | europa | Europa Vein | Europa (110) | credits 150 | 2–3 | 0.25 | Rich | magnesite, banded-iron |
| 8 | mineral-sand | Mineral Sand Vein | MineralSand (80) | credits 250 | 2–3 | 0.25 | Rich | basaltic-mineral-sand, granitic-mineral-sand |
| 9 | garnet-tin | Garnet Tin Vein | GarnetTin (80) | credits 350 | 2–3 | 0.25 | Rich | cassiterite-sand, garnet-sand |
| 10 | kaolinite-zeolite | Kaolinite Zeolite Vein | KaoliniteZeolite (60) | credits 500 | 2–3 | 0.28 | Rich | kaolinite, zeolite |
| 11 | salts | Salts Vein | Salts (50) | credits 700 | 2–3 | 0.28 | Rich | rock-salt, salt |
| 12 | soapstone | Soapstone Vein | Soapstone (40) | credits 900 | 2–3 | 0.28 | Rich | soapstone, talc |
| 13 | oil-sand | Oil Sand Vein | OilSand (40) | credits 1 100 | 2–3 | 0.28 | Rich | oilsands |
| 14 | dolomite | Dolomite Vein | Dolomite (40) | credits 1 400 | 2–3 | 0.30 | Deep Rich | dolomite, wollastonite |
| 15 | mica | Mica Vein | Mica (20) | credits 1 800 | 2–3 | 0.30 | Deep Rich | kyanite, mica |
| 16 | gold | Gold Vein | Gold (160) | credits 2 500 | 2–6 | 0.30 | Deep Rich | magnetite, gold |
| 17 | redstone | Redstone Vein | Redstone (60) | **pickaxe-tier: diamond** | 5–6 | 0.30 | Late | redstone, ruby |

Ordering rule (research R7): T1 "early game" group first (CSV notes), then
T2 bulk by **CSV weight descending → credits ascending** (commoner veins open
earlier); two documented deviations (§5 adaptation notes): **Gold** gates
last-of-bulk (2 500) despite w160 — precious body, its H6 sporadic is the
late-game draw; **Redstone** gates on the diamond pickaxe — the CSV's own
"requires diamond pickaxe" note.

Per-vein material tables (slot, band, rareFreq) — Template letters from above:

| vein | materials (slot · band · rareFreq) |
|------|-------------------------------------|
| lignite-coal (B) | lignite primary 108–132 · coal sporadic 6–12 · 25 |
| coal (B) | coal primary 108–132 · lignite sporadic 6–12 · 25 |
| copper (A) | chalcopyrite primary 65–90 · iron secondary 26–38 · pyrite in-between 13–21 · copper sporadic 6–12 · 20 |
| copper-tin (A) | chalcopyrite primary 65–90 · vermiculite secondary 26–38 · cassiterite in-between 13–21 · alunite sporadic 6–12 · 20 |
| magnetite (C) | magnetite primary 85–110 · iron in-between 16–24 · vanadium-magnetite sporadic 6–12 · 15 |
| gold (C) | magnetite primary 85–110 · vanadium-magnetite in-between 16–24 · gold sporadic 8–16 · 15 |
| iron (A) | brown-limonite primary 65–90 · yellow-limonite secondary 26–38 · banded-iron in-between 13–21 · malachite sporadic 6–12 · 20 |
| salts (A) | rock-salt primary 65–90 · salt secondary 26–38 · lepidolite in-between 13–21 · spodumene sporadic 6–12 · 20 |
| redstone (C) | redstone primary 85–110 · ruby in-between 16–24 · cinnabar sporadic 6–12 · 20 |
| soapstone (A) | soapstone primary 65–90 · talc secondary 26–38 · glauconite in-between 13–21 · pentlandite sporadic 6–12 · 20 |
| oil-sand (B) | oilsands primary 108–132 |
| mineral-sand (A) | basaltic-mineral-sand primary 65–90 · granitic-mineral-sand secondary 26–38 · fullers-earth in-between 13–21 · gypsum sporadic 6–12 · 20 |
| garnet-tin (A) | cassiterite-sand primary 65–90 · garnet-sand secondary 26–38 · asbestos in-between 13–21 · diatomite sporadic 6–12 · 20 |
| kaolinite-zeolite (A) | kaolinite primary 65–90 · zeolite secondary 26–38 · fullers-earth in-between 13–21 · glauconite-sand sporadic 6–12 · 20 |
| mica (A) | kyanite primary 65–90 · mica secondary 26–38 · cassiterite in-between 13–21 · pollucite sporadic 6–12 · 15 |
| dolomite (A) | dolomite primary 65–90 · wollastonite secondary 26–38 · trona in-between 13–21 · andradite sporadic 6–12 · 20 |
| europa (A) | magnesite primary 65–90 · banded-iron secondary 26–38 · sulfur in-between 13–21 · opal sporadic 6–12 · 20 |

Every `VeinDef`: `spawnWeight: 1` (single-vein node type — the weight is
irrelevant to the draw but must stay > 0 per the validator), `displayName` =
the GTNH vein name (now player-facing via the shaft name, FR-010).

SC-006 check (every shaft has ≥ 1 material minable at its unlock tier):
starter copper — chalcopyrite/copper H2 = rusty ✓; T1 group — lignite/coal
H2 ✓; T2 bulk — primaries H3 = iron pickaxe, gates at credits while the iron
pickaxe (15 cr) is affordable by then ✓; magnetite — vanadium-magnetite H4
covered by tierBand max 4 ✓; gold — magnetite H3 + gold H6, tierBand 2–6 ✓;
redstone — redstone/ruby H6/H4 at the diamond gate (H6 = diamond tier) ✓.

## 3. Migration v14 → v15 — remap + value-preserve table

Binding algorithm: `contracts/save-migration-v15.md`.

**Remap (role-nearest counterpart; amounts merge into the target channel):**

| old id (v14) | → new channel | note |
|--------------|---------------|------|
| copper | copper | same GTNH material |
| gold | gold | same GTNH material |
| iron-ore | iron | GTNH Iron channel |
| tin | cassiterite | GTNH Cassiterite **is** tin ore |

**Value-preserve (no counterpart → credits = amount × legacy midpoint;
one-shot constants in the migration, `ponytail:` comment):**

| old id | legacy midpoint (cr/unit) |
|--------|---------------------------|
| silver | 6.5 |
| titanium | 13 |
| platinum | 32.5 |
| obsidian | 52.5 |
| uranium | 77.5 |
| palladium | 107.5 |
| iridium | 190 |
| osmium | 250 |
| mythril | 335 |
| adamantite | 435 |
| voidstone | 600 |

Applies to the player `inventory` **and** every robot `OwnedMinerState.
inventory` (same table). Over-capacity results are preserved, never truncated
(023 FR-025 precedent). Unknown/malformed keys → graceful default + warn.

## 4. Validator deltas (`validateMiningContent`)

- Ore-count invariant: `!== 15` → `!== 49` (comment points at §1 of this
  file). **All other invariants unchanged** — they are content-generic and
  already accept 1-vein node types, 17 mines, arbitrary channel counts
  (FR-006/FR-007).
- No new invariants (FR-007: data edit, not engine work).

## 5. Reference-document deltas (`docs/gtnh-2.9.3-ore-reference.md` §5)

1. **Roster reconciliation bullet** (FR-009): §1 OW filter = 18 rows; CSV
   curates 17 — drops Manganese (gem/rare-earth class, no OW-band fit) and
   Apatite (fertilizer class), adds Europa (curated "Europa-like" mid-band
   body). The CSV roster is the feature's source of truth. *(Authored in the
   plan phase — lands with the content edit.)*
2. **Tier-mapping note**: CSV slot tiers {1,2,3,4} → game H/D {2,3,4,6};
   max-over-occurrences rule; the Gold row's prose ("iron pickaxe") vs its
   `sporadic_tier = 4` contradiction — column wins, prose flagged stale;
   accepted consequences: 41/49 materials at H3, H5 gates no ore.
3. **Per-vein authored notes**: one bullet per new `VeinDef` (17) in the
   existing §5 "Per-vein authored notes" style, replacing the 025-era bullets
   for deleted content (old notes stay in git history; §5 keeps the new set +
   the standing rules 1–6 with rule 1/2 reworded for the 17-shaft model).