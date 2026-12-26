# Contract: Content Tables — GTNH Overworld Vein Universe

**Feature**: 115-gtnh-vein-mining · **Binding for**: `src/content/` (new vein/mix/material/pickaxe
data), the content validator, and every consumer of the vein universe (engine, UI, migration).

Source of truth: questbook vault `ores/GT Vein Tables.md` (GTNH 2.9.3, Overworld & shared section,
OW-dim filter) + `ores/Ore Mining Levels.md` (material mining levels) + `ores/Pickaxe Tiers.md`
(level names). The designer's 79-mix catalog (`sabrefish/designs/mine-veins.html`) is 2.8.4-era art
browsing data and does NOT override this contract. Numbers marked *first guess* are authored
tuning — structure is fixed, values may be retuned at plan/implement without breaking this contract.

## 1. Vein mixes — exactly 21 (Overworld dims only; Bauxite excluded, no OW dim)

Columns: **id** (GTNH enum id, kept verbatim), weight **W** (lottery weight, GTNH verbatim),
density **D** (GTNH verbatim), size **S** (GTNH verbatim), Y (reference flavor only — the grid has
no depth axis), roles = Primary / Secondary / In-between / Sporadic (GTNH material names verbatim).
Total weight = **1520**.

| id | W | D | S | Y (ref) | Primary | Secondary | In-between | Sporadic |
|---|---|---|---|---|---|---|---|---|
| Coal | 80 | 5 | 32 | 30–80 | Coal | Coal | Coal | Lignite |
| LigniteCoal | 160 | 7 | 32 | 80–210 | Lignite | Lignite | Lignite | Coal |
| Magnetite | 160 | 2 | 32 | 60–180 | Magnetite | Magnetite | Iron | VanadiumMagnetite |
| Gold | 160 | 2 | 32 | 30–60 | Magnetite | Magnetite | VanadiumMagnetite | Gold |
| Iron | 120 | 3 | 24 | 10–40 | BrownLimonite | YellowLimonite | BandedIron | Malachite |
| Cassiterite | 50 | 4 | 24 | 60–220 | Tin | Tin | Cassiterite | Tin |
| Copper | 80 | 3 | 24 | 5–60 | Chalcopyrite | Iron | Pyrite | Copper |
| Salts | 50 | 2 | 24 | 50–70 | RockSalt | Salt | Lepidolite | Spodumene |
| Redstone | 60 | 2 | 24 | 5–40 | Redstone | Redstone | Ruby | Cinnabar |
| Soapstone | 40 | 2 | 24 | 20–50 | Soapstone | Talc | Glauconite | Pentlandite |
| Diamond | 40 | 1 | 16 | 5–20 | Graphite | Graphite | Diamond | Coal |
| Apatite | 60 | 2 | 16 | 40–60 | Apatite | Apatite | TricalciumPhosphate | Pyrochlore |
| Lapis | 40 | 4 | 16 | 20–50 | Lazurite | Sodalite | Lapis | Calcite |
| Manganese | 20 | 2 | 16 | 20–30 | Grossular | Spessartine | Pyrolusite | Tantalite |
| OilSand | 40 | 5 | 16 | 50–80 | Oilsands | Oilsands | Oilsands | Oilsands |
| CopperTin | 80 | 3 | 24 | 80–200 | Chalcopyrite | Vermiculite | Cassiterite | Alunite |
| MineralSand | 80 | 3 | 24 | 50–60 | BasalticMineralSand | GraniticMineralSand | FullersEarth | Gypsum |
| GarnetTin | 80 | 3 | 24 | 50–60 | CassiteriteSand | GarnetSand | Asbestos | Diatomite |
| KaoliniteZeolite | 60 | 4 | 16 | 50–70 | Kaolinite | Zeolite | FullersEarth | GlauconiteSand |
| Mica | 20 | 2 | 16 | 20–40 | Kyanite | Mica | Cassiterite | Pollucite |
| Dolomite | 40 | 4 | 24 | 150–200 | Dolomite | Wollastonite | Trona | Andradite |

## 2. Materials — exactly 60, with GTNH mining levels

Resource id = lowercase GTNH material name (existing id convention: `coal`, `copper`, …).
Display name = GTNH localized name (spaces for compound names). Level = GT 2.9.3 mining level
(vault `Ore Mining Levels.md`); the mine gate compares level ≤ equipped pickaxe level.

| Level | ids (2) |
|---|---|
| 0 | lignite, pyrochlore |
| 1 | coal, chalcopyrite, pyrite, copper, brownlimonite, malachite, rocksalt, salt, cinnabar, soapstone, apatite, lazurite, sodalite, lapis, calcite, grossular, oilsands, basalticmineralsand, graniticmineralsand, gypsum, cassiteritesand, garnetsand, asbestos, diatomite, mica, trona, dolomite, andradite |
| 2 | magnetite, iron, vanadiummagnetite, gold, yellowlimonite, bandediron, lepidolite, spodumene, ruby, talc, glauconite, pentlandite, graphite, tricalciumphosphate, spessartine, pyrolusite, vermiculite, alunite, fullersearth, kaolinite, zeolite, glauconitesand, kyanite, pollucite, wollastonite |
| 3 | tin, cassiterite, tantalite |
| 4 | redstone, diamond |

Counts: 2 + 28 + 25 + 3 + 2 = 60. Level-4 materials (redstone, diamond) are unreachable below
tier 4 (bronze — out of scope); their mixes still offer level-≤3 roles (cinnabar, coal, ruby,
graphite). Gathered resources outside the material table: **wood** (Forest, existing),
**flint** (Forest, new per FR-009).

## 3. Vein layer structure — 4 layers (owner decision; GTNH 9-layer map compressed)

GTNH places ore over 9 layers bottom→top (−1/0/1: Secondary+Sporadic ×1/7 · 2: Secondary+Between+
Sporadic · 3: Between+Sporadic · 4/5: Between+Primary+Sporadic · 6/7: Primary+Sporadic). The game
vein compresses this to **4 layers, top→bottom**, preserving role order and the Sporadic ×1/7 rarity:

| Layer | Roles present (mining order top→bottom: L1 → L4) |
|---|---|
| L1 (surface) | Primary + Sporadic |
| L2 | In-between + Primary + Sporadic |
| L3 | In-between + Secondary + Sporadic |
| L4 (deepest) | Secondary + Sporadic |

- **Internal weights (first guess)**: within a layer, each present role draws with weight 1;
  Sporadic draws with weight 1/7 (GTNH's ×1/7 roll). Roles absent from a layer are not drawn.
  A role whose material repeats across roles (e.g. Coal mix: Coal in P/S/B) collapses to one
  material entry — weights never double-count the same material in one draw.
- **Block budget per layer (first guess)**: `3 + D` blocks (D = mix density 1–7 → 4–10 blocks per
  layer → 16–40 blocks per vein). Every fresh vein MUST offer at least 10 minable blocks for its
  level band at the matching tier so identification (FR-006) is always reachable — validator-checked.
- Mining exhausts the current layer before descending (FR-004); layer index per cell persists.

## 4. Pickaxe tiers — MVP = 3 of the 9-tier GTNH ladder

| Tier | Name | GTNH level name | Level | Head material | Prerequisite | Recipe inputs (first guess) |
|---|---|---|---|---|---|---|
| 1 | Flint pickaxe | 01-Copper | 1 | flint | none | flint ×5 + wood ×2 |
| 2 | Copper pickaxe | 02-Iron | 2 | copper | tier 1 owned | copper ×5 + wood ×2 |
| 3 | Iron pickaxe | 03-Tin | 3 | iron | tier 2 owned | iron ×8 + wood ×2 |

One-time workbench crafts (existing recipe idiom: `oneTime`, `emitsFactIds`, station `workbench`);
owned permanently; equipped = highest owned (FR-011). Tiers 4–9 (Bronze 04-Redstone, Steel
05-Obsidian, Obsidian 06-Ardite, Ardite 07-Cobalt, Cobalt 08-Manyullyn, Manyullyn 09) MUST NOT be
authored in this feature. Head-material levels follow the vault TiC/Iguana config values
(flint 1, copper 2, iron 3), NOT raw GT ore levels of the same names.

Progression coherence (why the ladder works with these levels): tier 1 mines the copper mix
(chalcopyrite/pyrite/copper all level 1) → copper material → tier 2 mines magnetite/gold mixes and
the copper mix Iron role → iron material → tier 3 mines the cassiterite mix (tin ×3 roles +
cassiterite) plus tantalite and the cassiterite roles in copper-tin/mica.

## 5. Generation & field contract (FR-003 / FR-007)

- Initial field: 120 cells; **≥2 cells per mix guaranteed** (42 cells minimum), remaining 78 drawn
  by weighted lottery over §1 weights (total 1520); all draws from the seeded RNG in state.
- Lottery idiom: the existing weighted-selection pattern (authored array order, cumulative weight,
  strict `>` boundary with last-entry fallback — the 025 contract precedent).
- Respawn of a barren cell: pure weighted lottery (the ≥2 guarantee applies to the initial field
  only — recorded decision, spec Edge Cases).
- Determinism: identical seed → identical field and identical yield sequence (SC-003).

## 6. Visual contract (FR-001 / FR-018 — `/frontend-design` gate owns final decisions)

- Field: 400×250 canvas, 25×25-logical-px cells, 15×8 grid at columns 0–14 × rows 1–8
  (the designer's approved 120-layout region `[0,25,375,200]`), slate rock background outside the
  grid — `mine-five.html` (owner-approved "Split stone" variant 1) is the art reference.
- Cell art: code-drawn rock + ore texture per the approved Split-stone idiom; mined-state marker on
  the mined stone (pixel-pickaxe overlay per `mine-veins-pickaxe.png` reference; pickaxe colors:
  silhouette `#17222C`, handle `#EDB879`, metal `#EFFBFF`, highlight `#FFFFFF`).
- Palette source: `mine-ore-palettes.json` (`material:<Id>` / `mix:<Id>` keys, exact opaque colors
  + pixel counts, slate-field palette, neutral missing-role tone `#77756A`); materials absent from
  the designer catalog get gate-derived colors in the same idiom. Key reference colors: Chalcopyrite
  rock `#292A2B/#393A39/#494847/#64625A/#827C6B`, gleam/patina `#685131/#C99F57/#F9DDA0/#54766F`;
  coal `#50535B`, iron `#AA8C7D`, copper `#CC875F`, tin `#C0BFC4`, gold `#DCBA55`.
- Selection/grid overlay idioms per the prototype: selection outline `#ffe3a2`, grid lines
  `#d6e0e580`, "Show grid" toggle; arrow keys move selection, Enter/Space mine.
- No external image assets for veins; no GTNH texture imports (vault glyphs/markers are reference
  only — `ores/map-markers/` stays out of the repo per the designer handoff).

## 7. Validator rules (load-time, existing `validateMiningContent` idiom)

The content validator MUST reject, with a named problem string:

1. mix table size ≠ 21, any weight ≤ 0, any density/size ≤ 0, or any role material not in §2;
2. material table size ≠ 60, any level outside 0–4, or any duplicate id;
3. any role material referencing a level-4 material in a way that makes a mix unmineable at every
   tier (not applicable today — redstone/diamond mixes keep level-≤3 roles — but guarded);
4. tier table size ≠ 3, any level ≠ its contract value, prerequisite chain broken, recipe input
   id not in §2/wood/flint, or any input quantity ≤ 0;
5. initial-field guarantee infeasible (21 × 2 > 120) — constant-time check;
6. per-vein minable-block budget < identification threshold (10) for any mix at its lowest
   reachable tier band.