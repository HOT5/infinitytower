# Feature Specification: Ore/Vein Icon Set Swap

**Feature Branch**: `HOT5/143-ore-vein-icons`

**Created**: 2026-12-27

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner report (Orca item 144): the in-game ore/vein pictures are "completely different" from the set the UI designer redrew (~300 icons); the designer's set must be used instead of what the game draws now. The designer's redrawn ore/vein set is the 269-cell "GTNH vein atlas" in `designs/mine-veins.pxo` / `designs/mine-veins.html` (read-only reference).

## Background — what the game draws today (frozen inventory)

An exhaustive read of the mounted UI found exactly **two modules that draw ore/vein icons**; every other visual site draws scene, building, or chrome art with no ore iconography.

### Drawing modules

| Module | Mechanism today | Where it shows |
|---|---|---|
| `src/ui/components/veinFieldArt.ts` (`oreCellArt` / `drawCoin`) | Code-drawn "ore coin": host-rock polygon shaded 4 ways + a vein path line tinted by `mixTone(mixId)` from the vendored `mine-ore-palettes.json` (tones only — the JSON carries **no pixel art**) | Mine tab vein-field tiles only (via `VeinField.tsx`, the sole caller) |
| `src/ui/components/PixelIcon.tsx` | 10×10 canvas letter-mask icons (12×12 char masks + palette + per-name shade overrides), scaled by CSS | Every DOM icon in `SteamMvpScreen.tsx` — the only mounted screen |

### Every UI place an ore/vein icon appears (mounted app)

`App.tsx` renders only `SteamMvpScreen`; the whole `MineScreen` subtree (`ProductionOverview`, `CoalResearchPanel`, `PowerPanel`, `VillagePanel`, `VillageView`, `SwingButton`) is **unmounted dead code** and out of scope.

| # | Place | Mechanism | Sizes (CSS) | In swap scope |
|---|---|---|---|---|
| 1 | Mine vein-field tiles (identified cells) | `veinFieldArt.oreCellArt` coin | 25×25 scene px in a 500×500 canvas | **Yes — P1** |
| 2 | Vein rows list, `mine-vein-{i}` rows (identified cells) | `PixelIcon` generic `ore` mask (`veinRowIconName` fallback) | 26×26 (20×20 mobile) | **Yes — P2** (per-mix sprite) |
| 3 | Inventory ledger rows (`.pixel-ledger-name`) | `PixelIcon` with raw steam resource ids; `copper/tin/iron/gold → ore` mask, `coal → stone` mask, unknown ids (`gravel`, `dirt`, `science`) fall back to `stone` | 20×20 | **Yes — P2** for atlas-covered ids (copper, tin, iron, coal, gold); gaps keep chrome |
| 4 | Wallet tokens (wood, "Flint"/stone, Cu ingot, Fe ingot) | `PixelIcon` masks `wood` / `stone` / `ingot` | 20×20 desktop, 12×12 mobile | No — all four are atlas gaps (FR-006) |
| 5 | Vein rows: forest (wood, flint), riverbank (water, clay, gravel, dirt), workshop `smelt-*` (ingot), `craft-pickaxe-*` | `PixelIcon` masks `wood` / `flint→stone` / `water` / `clay` / `ingot` / `ore` | 26×26 | No — gaps or non-ore (FR-006, FR-012) |
| 6 | Action-row stamps, vein-row stamps, header mark, tab rail, Quest Book heading | `PixelIcon` chrome masks (`bench`, `forest`, `water`, `pick`, `quest`, …) | 19–20×20 | No — UI chrome from the 118 port, not ore art |
| 7 | Announcements / feedback line | **Text only — no icons** | — | No |

Sites verified to carry **no** ore icons: `ForestScene` / `forestSceneArt` / `forestRiverbankArt` (terrain, trees, clay/flint surface patches), `OutpostMap` / `outpostMapArt` (buildings), `VillageView` (PNG building/villager sprites), unmounted panels (ore names as text only).

### The designer's set (frozen facts)

- `designs/mine-veins.pxo` — 400×425 canvas, 16×17 grid of 25×25 cells. Layer 1 "Idle ores - 269 specimens" holds the raster art (raw RGBA cel 394×417 at offset (3,4)); layer 2 "Mining pickaxe - optional" is a hidden overlay and is **not** part of the set.
- `designs/mine-veins-cell-index.csv` — 269 cells: **79 vein mixes** (source order first) then **190 materials**; columns include 1-based `index`, 0-based `column`/`row`, pixel `x`/`y`.
- `designs/mine-veins.html` — offline preview; composites a 400×250 slate backdrop per cell + the 25×25 specimen sprite (idle state; the "mined" variant is just the same shared pickaxe overlay stamp). It is the **verification reference** for extracted pixels.
- `mine-ore-palettes.json` is already vendored verbatim at `src/ui/components/mine-ore-palettes.json` — it carries tones/layout/pickaxe colors, **not** specimen pixels. The specimen raster has never entered the game.
- Lineage: 116 froze this atlas as the canonical mine art; 118 superseded the field art with the mockup's simplified "ore coin" grid (Feature Ledger 2026-12-26). This feature restores the designer's actual specimen art per the owner's report.

### Coverage — verified by id cross-check (game content vs cell index)

All 21 game vein mixes (`src/content/veins.ts` `veinContent.mixes`) map 1:1 (case-insensitive) to designer `mix:<Id>` cells; all 60 game vein materials map 1:1 to designer `material:<Id>` cells; every smelt source ore and the legacy ores (coal, iron, copper, gold) are covered. **The atlas covers 100% of the game's ore/vein id space.**

Game mix → designer cell mapping (field tiles + vein rows):

| Game mix id | Designer cell | Index | Col,Row |
|---|---|---|---|
| `Coal` | `mix:Coal` | 1 | 0,0 |
| `LigniteCoal` | `mix:LigniteCoal` | 2 | 1,0 |
| `Magnetite` | `mix:Magnetite` | 3 | 2,0 |
| `Gold` | `mix:Gold` | 4 | 3,0 |
| `Iron` | `mix:Iron` | 5 | 4,0 |
| `Cassiterite` | `mix:Cassiterite` | 6 | 5,0 |
| `Copper` | `mix:Copper` | 7 | 6,0 |
| `Salts` | `mix:Salts` | 8 | 7,0 |
| `Redstone` | `mix:Redstone` | 9 | 8,0 |
| `Soapstone` | `mix:Soapstone` | 10 | 9,0 |
| `Diamond` | `mix:Diamond` | 11 | 10,0 |
| `Apatite` | `mix:Apatite` | 12 | 11,0 |
| `Lapis` | `mix:Lapis` | 13 | 12,0 |
| `Manganese` | `mix:Manganese` | 14 | 13,0 |
| `OilSand` | `mix:OilSand` | 15 | 14,0 |
| `CopperTin` | `mix:CopperTin` | 16 | 15,0 |
| `MineralSand` | `mix:MineralSand` | 17 | 0,1 |
| `GarnetTin` | `mix:GarnetTin` | 18 | 1,1 |
| `KaoliniteZeolite` | `mix:KaoliniteZeolite` | 19 | 2,1 |
| `Mica` | `mix:Mica` | 20 | 3,1 |
| `Dolomite` | `mix:Dolomite` | 21 | 4,1 |

Designer material cells relevant to DOM icons (case-insensitive match; designer ids are PascalCase):

| Game resource id | Designer cell | Index |
|---|---|---|
| `coal` | `material:Coal` | 121 |
| `copper` | `material:Copper` | 124 |
| `gold` | `material:Gold` | 146 |
| `iron` | `material:Iron` | 162 |
| `tin` | `material:Tin` | 247 |

Smelt-source ores (all covered, kept as ingot icons per FR-012): chalcopyrite 116, brownlimonite 105, basalticmineralsand 95, bandediron 93, graniticmineralsand 147, magnetite 176, malachite 177, yellowlimonite 267.

### Documented gaps — ids the atlas does NOT cover (keep current code-drawn chrome; do not invent art)

| Id | Where it appears | Handling |
|---|---|---|
| `wood` | Forest vein row, wallet | Keep `PixelIcon` wood mask |
| `flint` / `stone` | Forest vein row, wallet ("Flint"), unknown-id fallback | Keep `PixelIcon` stone mask |
| `water`, `clay`, `gravel`, `dirt` | Riverbank vein rows | Keep `PixelIcon` masks / stone fallback |
| `charcoal` | Ledger (aliased to stone today) | Keep current alias |
| `copper-ingot`, `tin-ingot`, `bronze-ingot` | Wallet, smelt rows | Keep `ingot` mask (ingots are not ore) |
| `science` | Ledger | Keep stone fallback |
| `pick`, `bench`, `forest`, `steam`, `tower`, `inventory-grid`, `quest` | Stamps, header, tabs, Quest heading | Keep — 118 UI chrome, not ore art |

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Designer ore specimens in the mine vein field (Priority: P1)

As a player on the Mine tab, when I identify a vein cell, the cell shows the UI designer's actual 25×25 ore specimen art for that mix — the same picture as in the designer's atlas — instead of the current simplified coin. Every one of the 21 mixes renders its own designer sprite; the slate field, grid geometry, focus ring, pickaxe overlay, and all mining behavior stay exactly as they are.

**Why this priority**: This is the owner's complaint verbatim — the vein field is where ore/vein pictures dominate the game, and it is the one place the designer's redrawn set was never used (118 approximated it with coins).

**Independent Test**: Open the Mine tab on a profile with identified cells; via a text-only subagent screenshot comparison, each identified tile's pixels match the corresponding `mix:<Id>` cell of `designs/mine-veins.html` / the extracted asset, and mining/discovery flows behave identically.

**Acceptance Scenarios**:

1. **Given** a profile with identified mine cells of different mixes, **When** the Mine tab renders, **Then** each identified cell displays the designer specimen sprite for its mix (verified per mix against the atlas), at the same 25×25 scene position, grid, and scale as today.
2. **Given** an unidentified cell, **When** the field renders, **Then** the pre-identification rock art is unchanged (contract 137).
3. **Given** any identified cell, **When** it is mined through its layers, **Then** yields, discovery, identification, layer progression, sounds, and the pickaxe overlay behave exactly as before — only the specimen artwork differs.
4. **Given** a runtime mix id absent from the atlas (defensive; all 21 are covered), **When** the field renders, **Then** it falls back to the current code-drawn art without crashing or blanking.

---

### User Story 2 - Designer ore icons in rows and ledgers (Priority: P2)

As a player, when I look at vein rows for identified mine cells or at ore resource tokens in the inventory ledger, the ore pictures are the designer's set: each `mine-vein-{i}` row shows its mix's specimen sprite instead of the generic "ore" mask, and the ledger tokens for copper, tin, iron, coal, and gold show their `material:` sprites. Resources the atlas does not cover (wood, flint, water, clay, gravel, dirt, charcoal, ingots, science) keep their current icons.

**Why this priority**: Same owner complaint in the list/ledger surfaces; smaller visual footprint than the field, and it depends on the same vendored asset pipeline as P1.

**Independent Test**: On the Mine tab, identify a cell and check its vein-row icon renders the mix's sprite (text-only DOM/canvas check); open the Inventory ledger and verify copper/tin/iron/coal/gold rows render material sprites while wood/flint/water rows keep their current icons.

**Acceptance Scenarios**:

1. **Given** an identified mine cell of mix `Copper`, **When** its vein row renders, **Then** the row icon is the `mix:Copper` sprite (index 7), not the generic ore mask.
2. **Given** the Inventory ledger with copper, tin, iron, coal, and gold stocks, **When** it renders, **Then** those five rows show their `material:` sprites (indices 124/247/162/121/146) at 20×20, and every uncovered resource row keeps its current `PixelIcon` rendering.
3. **Given** a smelt row or a pickaxe-craft row, **When** it renders, **Then** its icon is unchanged (FR-012).
4. **Given** any sprite rendered below 25×25 (20×20, 26×26, 12×12), **When** it displays, **Then** it is pixel-crisp nearest-neighbor — no smoothing or blur.

---

### User Story 3 - Regression-free swap (Priority: P2)

As the owner, I want the swap to change nothing but the pictures: no gameplay, economy, save, or contract regressions, and no test left encoding the old coin art (a recurring CI-breakage class in this repo).

**Why this priority**: A visual swap that breaks the suite or a frozen contract is worse than the mismatch it fixes; the test sweep and contract preservation are mandatory delivery criteria.

**Independent Test**: Typecheck, lint, and the full CI test suite green after the sweep; `git diff` shows zero changes under `designs/`, `src/engine/`, `src/content/`, `src/state/`, `src/lib/`; contract spot-checks for 116/118/136/137/138/140 pass.

**Acceptance Scenarios**:

1. **Given** the finished change, **When** the diff is inspected, **Then** `designs/` is untouched and no engine/content/state/save file changed; save schema stays v21 (coal) / v22 (steam).
2. **Given** `tests/unit/vein-field-art.test.ts` goldens that encode the old coin art (`HOST_OUTLINE` scanline rects, `oreCellArt` color sets, and any primitive that no longer exists), **When** the change lands, **Then** those assertions are rewritten or removed in the same commit and replaced by sprite-mapping coverage (mix id → correct atlas cell), so CI ships green.
3. **Given** contracts 116 (display-only canvas), 118 (six-tab shell), 136 (square scene surface), 137 (square canvas fill, geometry offsets), 138 (tree fall), 140 (river flow), **When** the change lands, **Then** each contract's observable behavior is unchanged.

---

### Edge Cases

- **Cel offset clipping**: the .pxo layer-1 cel starts at offset (3,4) inside the 400×425 canvas; edge cells (column 0, row 0) extend into the margin. Extraction must account for the offset and verify edge cells against the HTML preview — no shifted or clipped specimens.
- **Empty grid cells**: 3 of the 16×17 = 272 positions are empty; the 269-cell index (not grid arithmetic) is the only valid source of cell positions.
- **Hidden pickaxe layer**: layer 2 must never leak into specimen sprites.
- **Unknown id at runtime**: defensive fallback to current code-drawn art (FR-007); no crash, no blank tile.
- **Case-insensitive ids**: game ids are lowercase (`graniticmineralsand`), designer ids are PascalCase (`GraniticMineralSand`) — matching must be case-insensitive.
- **Downscaled sprites**: 25×25 → 20/26/12 px display sizes must stay nearest-neighbor crisp (existing `image-rendering: pixelated` base applies).
- **Mixed icon language**: sprite ore tokens will sit beside chrome mask tokens in the same lists/wallet; the `/frontend-design` gate (Principle XII) reviews this before implementation and may reject a specific surface — gaps then keep chrome per FR-006.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The mine vein field MUST render every identified cell's ore art from the designer's 269-cell atlas, matched by the cell's mix id to its `mix:<Id>` cell (mapping table above), replacing the current code-drawn coin.
- **FR-002**: The atlas MUST enter the game as source-controlled assets under `src/`, extracted pixel-exact (25×25, no resampling, no recoloring) from the layer-1 raster of `designs/mine-veins.pxo`; the `designs/` folder MUST NOT be modified.
- **FR-003**: A cell index (269 entries: id → sprite position) MUST be available to the UI as vendored data under `src/`, following the existing verbatim-JSON precedent (`mine-ore-palettes.json`).
- **FR-004**: All atlas sprites MUST render with nearest-neighbor (pixel-crisp) scaling at every display size the UI uses (25 px scene cell; 26×26 and 20×20 row/ledger icons; 12×12 mobile wallet).
- **FR-005**: Vein rows for identified mine cells MUST show that cell's mix sprite instead of the generic `ore` mask.
- **FR-006**: Ore resource tokens covered by the atlas (copper, tin, iron, coal, gold) MUST show their `material:` sprite in the inventory ledger; ids the atlas does not cover (wood, flint/stone, water, clay, gravel, dirt, charcoal, all ingots, science) MUST keep their current code-drawn icons — documented gaps, no new art invented.
- **FR-007**: A runtime id absent from the atlas MUST fall back to the current code-drawn art without crashing.
- **FR-008**: The swap MUST be visual-only: no changes to `src/engine/`, `src/content/`, `src/state/`, or `src/lib/`; no save-schema change (v21/v22); mining, discovery, identification, and economy behavior identical.
- **FR-009**: Contracts 116, 118, 136, 137, 138, and 140 MUST be preserved (display-only canvas, shell layout, square scene surface, square-canvas fill and geometry, tree fall, river flow).
- **FR-010**: Tests encoding the old code-drawn coin appearance MUST be rewritten or removed in the same change; the CI suite ships green (tests are CI-only per owner policy — never run locally).
- **FR-011**: The unmounted `MineScreen` subtree and text-only panels MUST NOT be modified (out of scope).
- **FR-012**: Smelt rows keep the ingot icon and pickaxe-craft rows keep their current icon (ingots and pickaxes are not in the ore atlas).
- **FR-013**: Extraction MUST be verifiable: a documented one-shot procedure (script or command) reproduces the committed assets from the untouched `designs/` sources, and the extracted pixels are validated against the `designs/mine-veins.html` preview before merge.

### Key Entities

- **Atlas cell**: one 25×25 designer specimen — `index` (1-based), `type` (`mix` | `material`), `id`, `name`, grid `column`/`row`, pixel `x`/`y`. 269 populated of 272 positions.
- **Vein mix**: the game's per-cell ore blend (21 ids) — the identity a vein-field tile and its vein row are drawn from.
- **Vein material**: the game's per-ore material (60 ids) — the identity for material-level tokens and smelt sources.
- **Sprite asset**: the extracted raster set under `src/` + its vendored index — the game-facing form of the designer's set.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the game's 21 mixes render their designer atlas sprite in the vein field and vein rows — verified per mix against the atlas (text-only subagent visual verdict + mapping test), zero mixes left on coin art.
- **SC-002**: 100% of atlas-covered resource ids (copper, tin, iron, coal, gold) render their `material:` sprite in the ledger; 100% of gap ids keep their current icons — zero invented art.
- **SC-003**: Zero diff under `designs/`, `src/engine/`, `src/content/`, `src/state/`, `src/lib/`; save schema unchanged (v21/v22); no economy/yield/cost value changes anywhere.
- **SC-004**: All six frozen contracts (116/118/136/137/138/140) pass their observable checks after the swap.
- **SC-005**: CI test suite green with the swept goldens; no test asserts the old coin appearance after the change.
- **SC-006**: Owner visual sign-off that in-game ore/vein pictures match the designer's set.

## Assumptions

- The owner's "~300 icons" is the 269-cell GTNH vein atlas (79 mixes + 190 materials) — the only redrawn ore/vein set in `designs/`; the ~300 UI-chrome icons of the 118 port are a separate designer deliverable and are not touched.
- The `.pxo` layer-1 raster is the authoritative specimen art; `designs/mine-veins.html` is the verification reference (the HTML generates the same art procedurally from the same palette data).
- The slate-field backdrop and pre-identification rock art are already ported designer art and are not part of the complaint — they stay as-is.
- The pickaxe overlay behavior (shared stamp on the active cell) is unchanged; only specimen art swaps.
- Extraction is a one-shot procedure whose output is committed; the procedure is documented for re-extraction if the designer updates the atlas.
- The `/frontend-design` gate (Principle XII) runs before implementation and owns the mixed-icon-language review (Edge Cases).
- Tests are CI-only per owner policy; the sweep is verified by CI, never locally. No code comments (owner rule); npm only.