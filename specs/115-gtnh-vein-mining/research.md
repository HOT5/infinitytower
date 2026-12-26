# Research — 115 GTNH Vein Mining Rewrite

Research notes for the specify step. Sources read on 2026-12-26 at `origin/main` = `c116e7e`.

## R1. GTNH truth — the Overworld vein universe (questbook vault, GTNH 2.9.3)

Source of truth: `C:/Users/danii/orca/questbook-vault/ores/GT Vein Tables.md` (extracted from
GregTech 5.09.54.279 = GTNH 2.9.3 server pack; the 122-mix table re-derived 2026-12-26).
The "Overworld & shared" section lists 22 mixes; **Bauxite is excluded** because its dim list
has no `OW` entry — the Overworld universe is the **21 mixes** below (matches the owner brief).
Weights are the GTNH selection-lottery weights (column `W`); total = **1520**.

| Mix | Y | W | D | Size | Primary / Secondary / In-between / Sporadic |
|---|---|---|---|---|---|
| Coal | 30–80 | 80 | 5 | 32 | Coal / Coal / Coal / Lignite |
| LigniteCoal | 80–210 | 160 | 7 | 32 | Lignite / Lignite / Lignite / Coal |
| Magnetite | 60–180 | 160 | 2 | 32 | Magnetite / Magnetite / Iron / VanadiumMagnetite |
| Gold | 30–60 | 160 | 2 | 32 | Magnetite / Magnetite / VanadiumMagnetite / Gold |
| Iron | 10–40 | 120 | 3 | 24 | BrownLimonite / YellowLimonite / BandedIron / Malachite |
| Cassiterite | 60–220 | 50 | 4 | 24 | Tin / Tin / Cassiterite / Tin |
| Copper | 5–60 | 80 | 3 | 24 | Chalcopyrite / Iron / Pyrite / Copper |
| Salts | 50–70 | 50 | 2 | 24 | RockSalt / Salt / Lepidolite / Spodumene |
| Redstone | 5–40 | 60 | 2 | 24 | Redstone / Redstone / Ruby / Cinnabar |
| Soapstone | 20–50 | 40 | 2 | 24 | Soapstone / Talc / Glauconite / Pentlandite |
| Diamond | 5–20 | 40 | 1 | 16 | Graphite / Graphite / Diamond / Coal |
| Apatite | 40–60 | 60 | 2 | 16 | Apatite / Apatite / TricalciumPhosphate / Pyrochlore |
| Lapis | 20–50 | 40 | 4 | 16 | Lazurite / Sodalite / Lapis / Calcite |
| Manganese | 20–30 | 20 | 2 | 16 | Grossular / Spessartine / Pyrolusite / Tantalite |
| OilSand | 50–80 | 40 | 5 | 16 | Oilsands / Oilsands / Oilsands / Oilsands |
| CopperTin | 80–200 | 80 | 3 | 24 | Chalcopyrite / Vermiculite / Cassiterite / Alunite |
| MineralSand | 50–60 | 80 | 3 | 24 | BasalticMineralSand / GraniticMineralSand / FullersEarth / Gypsum |
| GarnetTin | 50–60 | 80 | 3 | 24 | CassiteriteSand / GarnetSand / Asbestos / Diatomite |
| KaoliniteZeolite | 50–70 | 60 | 4 | 16 | Kaolinite / Zeolite / FullersEarth / GlauconiteSand |
| Mica | 20–40 | 20 | 2 | 16 | Kyanite / Mica / Cassiterite / Pollucite |
| Dolomite | 150–200 | 40 | 4 | 24 | Dolomite / Wollastonite / Trona / Andradite |

Unique materials across the 21 mixes: **60** (the owner brief's "~60 materials").

### R1.1 Material mining levels (vault `Ore Mining Levels.md`, GT 2.9.3)

Ore block level = the material's GT mining level (clamped 0–7). A tool below the block level
makes **zero progress and drops nothing** (GT `getDigSpeed` = 0 below block level).
Hand-crafted GT pickaxe level = the head material's mining level (base quality 0).

| Level | Materials in the 21-mix Overworld universe |
|---|---|
| 0 | Lignite, Pyrochlore |
| 1 | Coal, Chalcopyrite, Pyrite, Copper, BrownLimonite, Malachite, RockSalt, Salt, Cinnabar, Soapstone, Apatite, Lazurite, Sodalite, Lapis, Calcite, Grossular, Oilsands, BasalticMineralSand, GraniticMineralSand, Gypsum, CassiteriteSand, GarnetSand, Asbestos, Diatomite, Mica, Trona, Dolomite, Andradite |
| 2 | Magnetite, Iron, VanadiumMagnetite, Gold, YellowLimonite, BandedIron, Lepidolite, Spodumene, Ruby, Talc, Glauconite, Pentlandite, Graphite, TricalciumPhosphate, Spessartine, Pyrolusite, Vermiculite, Alunite, FullersEarth, Kaolinite, Zeolite, GlauconiteSand, Kyanite, Pollucite, Wollastonite |
| 3 | Tin, Cassiterite, Tantalite |
| 4 | Redstone, Diamond |

### R1.2 GTNH vein layer mechanics (9 layers → owner's 4)

Real GTNH veins place ore over **9 layers** (`tMinY−1 … tMinY+7`), bottom → top:
layers −1/0/1 = Secondary + Sporadic(×1/7 roll); layer 2 = Secondary + In-between + Sporadic;
layer 3 = In-between + Sporadic; layers 4/5 = In-between + Primary + Sporadic; layers 6/7 =
Primary + Sporadic. Within a layer roles are tried Primary → In-between → Secondary → Sporadic.
**Owner decision: the game vein uses 4 layers** (not 9). A faithful compression keeps the
vertical order (primary-rich top, secondary-rich bottom) and the Sporadic ×1/7 rarity roll.

### R1.3 Pickaxe ladder (vault `Pickaxe Tiers.md` + `Ore Mining Levels.md`)

9 named levels; first obtainable material per level (Stone Age path):
00-Stone: Paper · **01-Copper: Flint** · **02-Iron: Copper** · **03-Tin: Iron** ·
04-Redstone: Bronze · 05-Obsidian: Steel · 06-Ardite: Obsidian · 07-Cobalt: Ardite ·
08-Manyullyn: Cobalt · 09: Manyullyn+.
Effective TiC/Iguana config levels for the MVP materials: **Flint 1, Copper 2, Iron 3**.
Owner scope: MVP = tiers 1–3 (Flint → Copper → Iron pickaxes); tiers 4–9 out of scope.

Level-gated progression inside the 21-mix universe:

- **No tool / bare hands**: GTNH level-0 rule means nothing ore-worthy is minable without a pickaxe (proposed: mining requires an equipped pickaxe; the first is the Flint pick).
- **Flint pick (level 1)**: unlocks every level-≤1 material (28 of the 60) — Coal, LigniteCoal (Lignite), Copper (Chalcopyrite/Pyrite/Copper), Lapis, Salts (RockSalt/Salt), Soapstone, Apatite, OilSand, MineralSand, GarnetTin, Mica (Mica role), Dolomite (Dolomite/Trona/Andradite), Manganese (Grossular), Iron-mix BrownLimonite/Malachite (YellowLimonite is level 2), plus the level-≤1 roles inside Redstone (Cinnabar) and Diamond (Coal) mixes.
- **Copper pick (level 2)**: unlocks Magnetite/Gold mixes (all level 2), Iron mix YellowLimonite/BandedIron, Soapstone gems (Talc/Glauconite/Pentlandite), Apatite TricalciumPhosphate, CopperTin (Vermiculite/Alunite), KaoliniteZeolite, Mica (Kyanite/Pollucite), Manganese (Spessartine/Pyrolusite), Salts (Lepidolite/Spodumene), Redstone (Ruby), Diamond (Graphite), Dolomite (Wollastonite), Copper mix Iron role.
- **Iron pick (level 3)**: unlocks the Cassiterite mix (Tin), CopperTin/Mica Cassiterite role, Manganese Tantalite — the whole level-≤3 universe.
- **Level-4 materials (Redstone, Diamond primaries)** are unreachable until tier 4 (Bronze) — out of MVP scope; their mixes still offer level-≤3 roles (Cinnabar, Coal, Graphite, Ruby).

### R1.4 Discovery precedent (vault `Map Vein Markers.md`)

GTNH itself hides vein identity until discovered: the Visual Prospecting mod marks a vein
*prospected* only after the player **mines ore blocks inside it**. The owner's rule
("mine 10 blocks in a vein to learn what it is") is the same mechanic with a threshold —
GTNH-faithful, not invented.

## R2. Designer assets (owner-frozen — do not edit)

Root: `C:/Users/danii/orca/workspaces/infinitytower/sabrefish/designs/` (plus
`../../tripodfish/designs/` for the overall Steam UI mock). Handoff:
`README-mine-handoff.ru.md` (2026-12-26).

- **Owner-approved cell art: "Split stone" (variant 1 of `mine-five.html`)** — a 25×25-logical-px
  rock cell: slate field, one ore rock per cell, mined state adds a static marker on the mined
  stone (the `mine-veins` prototype adds a pixel pickaxe; colors: dark silhouette `#17222C`,
  handle `#EDB879`, metal `#EFFBFF`, highlight `#FFFFFF`). Re-clicking restores the exact idle
  pixels in the prototype.
- **Field geometry (`mine-five.html`)**: canvas 400×250; three layout options —
  160 = `[0,0,400,250]` (16×10), **120 = `[0,25,375,200]` (15×8, the owner's grid — cells are
  columns 0–14 × rows 1–8 of the 16×10 canvas)**, 80 = `[75,25,250,200]` (10×8). Interaction:
  hover shows coordinates, click/tap or Enter/Space toggles, arrow keys move the selection,
  "Show grid" toggles the overlay grid (`#d6e0e580` lines, selected cell `#ffe3a2` outline).
  Inactive zones show slate rock.
- **`mine-veins.html`** — canonical generator: catalog of 79 mixes / 190 materials (2.8.4-era
  table) for browsing art variants only. The Selection of Split stone does NOT approve the other
  variants, compositions, or tiling. **The vault 2.9.3 Overworld table (21 mixes) is truth** per
  the task brief. Embedded per-mix records carry `{id, section, dims, y, weight, density, size,
  roles[4]}`.
- **`mine-veins.pxo`** — 400×425 sheet, 16×17 cells, 269 filled specimens ("Idle ores — 269
  specimens") + hidden "Mining pickaxe — optional" layer. **`mine-veins-cell-index.csv`** —
  0-based pixel coords, 1-based index: mixes first in source order, then materials by id.
- **`mine-ore-palettes.json` / `.csv`** — 269 records (`mix:<Id>` / `material:<Id>` keys) with
  exact opaque colors + pixel counts for Idle and Mining states, the slate-field palette,
  layout parameters and defaults. The four roles keep native material ids (not game ids).
  Neutral tone for a missing role in a mix: `#77756A`. Key palette: Chalcopyrite rock
  `#292A2B/#393A39/#494847/#64625A/#827C6B`, vein/gleam/patina `#685131/#C99F57/#F9DDA0/#54766F`;
  materials Coal `#50535B`, Iron `#AA8C7D`, Copper `#CC875F`, Tin `#C0BFC4`, Gold `#DCBA55`.
- **`../../tripodfish/designs/steam-idle-overview-sol.html`** — overall Steam UI: header brand +
  era + wallet tokens, tablist Overview/Forest/Mine/Workshop/Power/Tower, panel sections per tab;
  its Mine tab is the action-list mock the grid replaces. (`steam-ui-source/` holds fresh /
  steam-running Mine snapshots.)
- **Graphics rule (task brief)**: drawn in code (SVG/canvas/pixel sheets) — no external image
  assets required for veins. The palette data above is the color truth for code-drawn sprites.
- **Designer's open questions for the dev side** (handoff §"Решения, которые нужны"): which
  screen gets the grid first; the approved `game resource → atlas type+id` mapping table; which
  stages/tools/roles the first release needs; what "Mining" means in game (instant/timer/hold)
  and whether runtime PNGs are needed (the generator/PXO may suffice).

## R3. Current code facts (at `c116e7e`)

- **Two cohorts, separate saves**: `App.tsx` routes `steamRuntime.cohort === "steam"` →
  `SteamMvpScreen`, else → `MineScreen` (coal shell). Saves: coal `SAVE_KEY` v21
  (`mine.inventory` + `mine.power` slice: generators/drills/labs/science/research/village),
  steam `STEAM_SAVE_KEY` v22 (`inventory`, `machines`, `manualBatch`, `proof`, `facts`,
  `counters`, `cursorMs/remainderMs`, optional `legacy`). `loadGame` never throws; malformed
  saves start fresh with a console warning.
- **Coal MineScreen (mock per owner req 4)**: control-room 3-column layout — GeneratorCard,
  ProductionOverview, PowerSplitCard, StarvedBanner, tap-target chips (coal/iron/copper/gold),
  SwingButton (`swing` action, flat +1, no RNG); VillageView (Pixi decor), LabCard,
  CoalResearchPanel, VillagePanel. Content in `src/content/mining.ts` (4 oreTypes, generators,
  drills, labs, coalResearch, village, eraEndPreview + load-time validator).
- **Working features (steam cohort)**: Forest tab = `ForestScene` canvas (code-drawn cedars,
  Timberfall felling, PR #90: display-only scene; the **Cut wood** button dispatches the
  `gather-forest-wood` source and calls `ForestScene.fell()`). Craft = the steam recipe system:
  `SourceDef {id, tab, gain, requirement}`, `RecipeDef {id, stationId, inputs, outputs,
  durationTicks, requirement, emitsFactIds, oneTime}`, stations `hand`/`workbench`/`furnace`/
  `steam-boiler`/`steam-processor`, facts (`q-wood`, `q-bench`, `q-pick`, `q-bronze`), permanent
  stone pick (`craft-stone-pick`: 2 wood + 2 stone at workbench). Commands flow through
  `SteamCommand` (`gather`/`startRecipe`/`runMachine`/`tick`…) in `src/engine/steam.ts`;
  view model in `src/state/steam-selectors.ts`.
- **Steam economy (mock per owner req 4 — do NOT preserve)**: charcoal/smelting/alloy chain,
  boiler + processor machines, utilities (steam/water), Power/Tower tabs, 12 goals, win state.
- **Engine invariants that bind this rewrite**: pure deterministic `resolve`/settlement over a
  seeded RNG (`src/engine/rng.ts` mulberry32; `Math.random()` banned under `src/engine/`);
  Decimal via `src/lib/decimal.ts` for all unbounded quantities; declarative content in
  `src/content/` (load-time validated); fixed 1280×720 viewport with fit-to-window scaling.
- **Historical specs superseded here** (per the designer handoff): 020 hit-based mining,
  025/026/058 vein models, 084 multi-ore tap fleets describe rules different from — and older
  than — this rewrite. 027's `OreIcon` component no longer exists in `src/` (removed in the
  redesign); its 49-ore icon design is reference-only.
- **Standing owner policies**: no selling / stockpile semantics (084, 2026-12-25: "all our
  resources will be used to improve something"); tests run in CI only; no code comments;
  `/frontend-design` gate before any UI edit (Constitution XII); ponytail minimalism +
  `/ponytail-debt` after implement.

## R4. Economy contracts — proposed defaults (for spec Assumptions)

- **Flint**: gathered by the new Forest button (task req 1); consumed by the Flint pickaxe
  recipe. Not a mined ore (GTNH flint comes from gravel; here the forest is the source).
- **Wood**: keeps its Forest gather role; consumed by pickaxe recipes (handles).
- **Copper / Iron**: mined materials (Copper from the Copper mix at level ≤1 roles; Iron from
  Magnetite/Gold/Copper mixes at level 2); consumed by the Copper and Iron pickaxe recipes.
  MVP default: raw mined material feeds the workbench recipe directly — no smelting step
  (the furnace/smelting chain belongs to the steam economy being removed; add smelting when a
  furnace is rebuilt).
- **Pickaxes**: one-time crafts at the workbench (Flint → Copper → Iron); owned permanently
  (the steam "stone pick · permanent" precedent); equipped tool = highest owned tier (a higher
  level never hurts in GTNH — no downside to auto-equip); tier gates which vein materials can
  be mined (R1.3).
- **Coal**: generators/fuel are mock-to-be-rebuilt (req 4) and no fuel consumer exists in this
  rewrite → coal is a stockpiled mined material (Coal mix primary, level 1); its fuel role is
  deferred to the power-era rebuild. No selling/market anywhere (084 policy stands).
- **Starting state**: fresh profile = Forest (wood + flint gathering) → craft the Flint pick →
  Mine. Bare hands mine nothing (mining requires an equipped pickaxe).
- **Vein field**: 120 cells; initial field guarantees ≥2 of every one of the 21 mixes
  (42 cells), remaining 78 by the GTNH weight lottery (total weight 1520); depleted cells go
  barren and respawn new veins by the same weighted lottery so the field stays alive (idle-loop
  continuity; 020 auto-regen precedent) — "at most 120 ores visible at once" reads as the cap.
- **Determinism**: the whole field derives from the seeded RNG in state (Constitution IV) —
  generation, lottery draws, and per-block material draws all thread `MiningState.rng`.
- **Durability**: out of MVP scope (no repair/crafting-depth ask from the owner); add when a
  tool-wear feature is specced.

## R5. Open questions blocking the spec (asked to the coordinator 2026-12-26)

1. **Which screen/cohort receives the rewrite** — (a) unify on the Steam-style tab shell
   (recommended: the working Forest+Craft features live there, the owner's loop is single,
   req 4 permits removing mock screens); (b) rebuild the coal MineScreen as the grid screen
   (splits the loop across two cohorts/inventories); (c) both.
2. **"The character walks top-left → bottom-right in a staircase pattern to discover which ore
   is where"** — free cell navigation (click/arrow-keys, staircase is flavor), a constrained
   walking avatar (mine only where it stands), or an auto-walking idle miner.