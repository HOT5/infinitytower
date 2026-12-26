# Contract: Content Tables — GTNH Overworld Vein Universe

**Feature**: 115-gtnh-vein-mining · **Binding for**: `src/content/` (new vein/mix/material/pickaxe/
smelt data), the content validator, and every consumer of the vein universe (engine, UI, migration).

Source of truth: questbook vault `ores/GT Vein Tables.md` (GTNH 2.9.3, Overworld & shared section,
OW-dim filter) + `ores/Ore Mining Levels.md` (material mining levels) + `ores/Pickaxe Tiers.md`
(level names) + the processing/fuel quests `Copper.md`, `Getting Iron.md`, `Another Fuel Source.md`
(smelt sources and the fuel exemption list). The designer's 79-mix catalog
(`sabrefish/designs/mine-veins.html`) is 2.8.4-era art browsing data and does NOT override this
contract. Numbers marked *first guess* are authored tuning — structure is fixed, values may be
retuned at plan/implement without breaking this contract.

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
graphite). Resources outside the material table: **gathered** — wood (Forest, existing), flint
(Forest, new per FR-009), both used directly; **processed** — `copperIngot`, `ironIngot` (§4).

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

## 4. Processing (smelting) and pickaxe tiers — MVP = 3 of the 9-tier GTNH ladder

### 4a. Smelt recipes (owner default 3 modified: pickaxes craft from SMELTED materials, not raw)

One smelt step per ingot, **1 raw ore → 1 ingot** (first guess — the MVP collapses GTNH's
multi-step crushing/washing chains into a single smelt; structure fixed, quantities tunable).
Source lists are GTNH 2.9.3 questbook-verbatim:

| Ingot | Smelt sources (raw ore ids) | Vault source |
|---|---|---|
| `copperIngot` | copper, chalcopyrite, malachite | `quests/002 - Tier 0 - Stone Age/Copper.md`: "Copper ingots can be created by smelting copper, chalcopyrite, or malachite ore." |
| `ironIngot` | magnetite, brownlimonite, yellowlimonite, bandediron, graniticmineralsand, basalticmineralsand | `quests/002 - Tier 0 - Stone Age/Getting Iron.md`: "many types of ores that will smelt down into iron ingots such as magnetite, brown / yellow limonite, banded iron, roasted iron, and granitic / basaltic mineral sand" (roasted iron has no OW vein — excluded) |

Smelting renders in the Workshop as mining-loop processing rows (worker decision 4); station/
build-gating details are a plan decision. Smelting an ore that is not a listed source for the
chosen ingot is visibly blocked with a reason.

### 4b. Direct-use exemption list (owner default 3: coal-named or fuel-capable ores may be used directly)

**`coal`, `lignite`** — the complete list for this 60-material universe, investigated in GTNH
2.9.3:

- **coal** — name contains "coal"; boiler fuel (vault `Another Fuel Source.md`: "Lignite and
  regular coal are the fuel sources you'll definitely need"); GTNH further processes it into coal
  coke, out of scope here.
- **lignite** — fuel-capable (same quest: "Lignite you can toss in a boiler once you have one");
  GTNH's display name is "Lignite Coal", so it also satisfies the coal-name test.
- Investigated and excluded: **graphite** (electrode material, not a fuel — no fuel/boiler usage
  in the vault), **oilsands** (fuel only as processed oil), **charcoal** (processed wood — not an
  ore material of this universe).

Exemption semantics: a material on this list may be used directly by any recipe that calls for an
ore, without smelting. No MVP pickaxe tier consumes coal or lignite today (the ladder heads are
flint/copper/iron); the list is recorded so the rule is enforced correctly now and for future
tiers. Coal keeps no fuel role in this rewrite (owner default 1 accepted) — it is a stockpiled
level-1 material.

### 4c. Pickaxe tiers

| Tier | Name | GTNH level name | Level | Head input | Prerequisite | Recipe inputs (first guess) |
|---|---|---|---|---|---|---|
| 1 | Flint pickaxe | 01-Copper | 1 | flint (gathered, direct) | none | flint ×5 + wood ×2 |
| 2 | Copper pickaxe | 02-Iron | 2 | copperIngot (smelted) | tier 1 owned (worker decision 1 — flagged) | copperIngot ×5 + wood ×2 |
| 3 | Iron pickaxe | 03-Tin | 3 | ironIngot (smelted) | tier 2 owned (worker decision 1 — flagged) | ironIngot ×8 + wood ×2 |

One-time Workshop crafts (existing recipe idiom: `oneTime`, station gating per plan); owned
permanently; equipped = highest owned (FR-011, owner default 7). Tiers 4–9 (Bronze 04-Redstone,
Steel 05-Obsidian, Obsidian 06-Ardite, Ardite 07-Cobalt, Cobalt 08-Manyullyn, Manyullyn 09) MUST
NOT be authored in this feature. Head-input levels follow the vault TiC/Iguana config values
(flint 1, copper 2, iron 3), NOT raw GT ore levels of the same names. The prerequisite chain is
kept because material-only gating would allow a tier-1 → tier-3 skip: brownlimonite (level 1) and
the mineral sands (level 1) are iron-ingot sources minable with the Flint pickaxe.

Progression coherence (why the ladder works with these levels): tier 1 mines the copper mix
(chalcopyrite/pyrite/copper all level 1) and the Iron mix's malachite/brown-limonite roles →
smelt copper ingots (and, via limonite/mineral sands, iron ingots — gated by the prerequisite
chain) → tier 2 mines the magnetite/gold mixes and the copper mix Iron role (magnetite smelts to
iron ingots) → tier 3 mines the cassiterite mix (tin ×3 roles + cassiterite) plus tantalite and
the cassiterite roles in copper-tin/mica.

## 5. Generation, discovery, and the persistent min-2 floor (FR-003 / FR-005 / FR-007 / default 5 modified)

- Initial field: 120 cells; **≥2 cells per mix guaranteed** (42 cells minimum), remaining 78 drawn
  by weighted lottery over §1 weights (total 1520); all draws from the seeded RNG in state.
- Lottery idiom: the existing weighted-selection pattern (authored array order, cumulative weight,
  strict `>` boundary with last-entry fallback — the 025 contract precedent).
- Discovery flow (owner Q2): the discover action walks the character to the next unknown cell
  (first unknown in row-major staircase scan order, top-left → bottom-right; blocked-current-cell
  skip per worker decision 3); 10 successful blocks in that region identify the vein and append a
  discovered-list row; extraction proceeds from the rows.
- **Respawn — persistent min-2 floor (owner default 5 modified)**: when a vein is mined out, count
  the living instances of its mix across the whole world (all 120 cells — unknown cells count as
  instances; their identity is hidden from the player but present in the world model). If the mix
  was down to its last 2 instances, **the same mix respawns** (the floor holds forever — a mix
  never drops below 2 living instances); otherwise the respawn mix is drawn by the GTNH weight
  lottery. Respawn lands in the **same cell** (a depleted cell is never left empty), the cell
  returns to **unknown** state (re-discoverable), and its discovered-list row is removed. The world
  therefore always holds exactly 120 vein instances — the "120 visible" cap is the grid itself.
- Determinism: identical seed → identical field and identical yield sequence (SC-003); respawn
  draws thread the same seeded RNG.

## 6. Visual contract (FR-001 / FR-005 / FR-018 — `/frontend-design` gate owns final decisions)

- Field: 400×250 canvas, 25×25-logical-px cells, 15×8 grid at columns 0–14 × rows 1–8
  (the designer's approved 120-layout region `[0,25,375,200]`), slate rock background outside the
  grid — `mine-five.html` (owner-approved "Split stone" variant 1) is the art reference.
- Cell states, code-drawn and visually distinct: **unknown** (plain rock — vein identity hidden),
  **character's current cell** (walk destination marker), **identified vein** (ore texture per the
  mix/material palette). Mined-state marker on the mined stone (pixel-pickaxe overlay per
  `mine-veins-pickaxe.png` reference; pickaxe colors: silhouette `#17222C`, handle `#EDB879`,
  metal `#EFFBFF`, highlight `#FFFFFF`).
- Palette source: `mine-ore-palettes.json` (`material:<Id>` / `mix:<Id>` keys, exact opaque colors
  + pixel counts, slate-field palette, neutral missing-role tone `#77756A`); materials absent from
  the designer catalog get gate-derived colors in the same idiom. Key reference colors: Chalcopyrite
  rock `#292A2B/#393A39/#494847/#64625A/#827C6B`, gleam/patina `#685131/#C99F57/#F9DDA0/#54766F`;
  coal `#50535B`, iron `#AA8C7D`, copper `#CC875F`, tin `#C0BFC4`, gold `#DCBA55`.
- Mine-screen chrome (new surface, gate decides layout): the counter "discovered veins: X of max
  (120)", the "discover a new vein" action button, the character walk animation (staircase
  top-left → bottom-right; reduced-motion → instant placement), and the discovered list (row per
  vein: "<Mix display name> vein" + mine button; blocked rows show the tool-gap reason).
- Interaction: no free cell selection (navigation is the discover walk); the discover action,
  discovered-list mine buttons, and grid states are keyboard-operable with visible focus;
  `prefers-reduced-motion` honored throughout.
- No external image assets for veins; no GTNH texture imports (vault glyphs/markers are reference
  only — `ores/map-markers/` stays out of the repo per the designer handoff).

## 7. Validator rules (load-time, existing `validateMiningContent` idiom)

The content validator MUST reject, with a named problem string:

1. mix table size ≠ 21, any weight ≤ 0, any density/size ≤ 0, or any role material not in §2;
2. material table size ≠ 60, any level outside 0–4, or any duplicate id;
3. any role material referencing a level-4 material in a way that makes a mix unmineable at every
   tier (not applicable today — redstone/diamond mixes keep level-≤3 roles — but guarded);
4. tier table size ≠ 3, any level ≠ its contract value, prerequisite chain broken, recipe input id
   not in §2/wood/flint/§4a ingots, or any input quantity ≤ 0;
5. smelt tables: an ingot with no sources, a source id not in §2, a duplicate source across the two
   ingots' lists is allowed only if intentional (today the lists are disjoint), or a smelt quantity
   ≤ 0; the exemption list (§4b) must be a subset of §2 ids;
6. initial-field guarantee infeasible (21 × 2 > 120) — constant-time check;
7. per-vein minable-block budget < identification threshold (10) for any mix at its lowest
   reachable tier band.