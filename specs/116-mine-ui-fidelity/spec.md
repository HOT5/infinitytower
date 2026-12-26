# Feature Specification: Mine UI Fidelity

**Feature Branch**: `HOT5/116-mine-ui-fidelity`

**Created**: 2026-12-26

**Status**: Draft — specify step complete, ready for the plan step

**Input**: Owner complaint on the shipped mining rewrite (feature 115, merged to `main`): the Mine UI does not match what the UI designer bot made. Two binding points: (1) **the Mine screen size must be like the Forest screen** — the same screen dimensions/layout contract as the Forest tab's scene; (2) **use the exact images and animations the UI designer bot made** — the designer's frozen mockups contain the real sprite sheet, palettes, drawing code and animation logic; the shipped canvas approximated them instead of reproducing them.

## Background — frozen designer reference

The UI designer's materials live at `C:/Users/danii/orca/workspaces/infinitytower/sabrefish/designs/` (reference-only; never modified). They are the authoritative source for every visual fact below:

- **`mine-veins.html`** — the canonical generator ("GTNH vein atlas"). Draws a **400×250** slate-rock field on a **16×10 atlas of 25×25-pixel cells** with three mine layouts: **160** = rect `[0,0,400,250]` (16×10), **120** = rect `[0,25,375,200]` (15×8, atlas origin top-left cell 0,1), **80** = rect `[75,25,250,200]` (10×8, origin cell 3,1). The game uses the **120** layout (15×8 = 120 cells, matching the shipped `gridCells: 120` / `gridCols: 15` tuning).
- **`mine-veins.pxo`** — the editable Pixelorama sheet: **400×425**, 16×17 cell grid, **269 filled cells + 3 empty**; layer 1 "Idle ores - 269 specimens", layer 2 "Mining pickaxe - optional" (hidden by default).
- **`mine-veins-cell-index.csv`** — the sprite index: 269 rows, 1-based `index`, 0-based `column`/`row`/`x`/`y` pixel coords; **79 vein mixes first in source order, then 190 unique materials by ID**.
- **`mine-ore-palettes.json` / `.csv`** — exact per-sprite color data: 269 records keyed `type:id` (e.g. `mix:Copper`, `material:Copper`) with idle/mining color sets, the full slate-field pixel histogram, pickaxe colors, layout parameters. The JSON is already vendored in-repo at `src/ui/components/mine-ore-palettes.json`.
- **`mine-five.html`** — the five-chalcopyrite design study; the owner approved **design #1 "Split stone"** (recorded in `README-mine-handoff.ru.md`).
- **`README-mine-handoff.ru.md`** — the designer handoff document: approved visual decisions, field/layout pixel rects, color tokens, and the sprite-sheet structure.

### The designer's exact rendering logic (must be reproduced, not approximated)

- **Slate backdrop** (one 400×250 image, drawn once): deterministic LCG seeded `3919` (`state = (state × 1664525 + 1013904223) mod 2³²`); 7-color rock palette `['#222b34','#303b45','#3c4954','#4a5963','#596971','#70828a','#96a6a8']`; 5 authored rim polylines rendered as layered stone faces (ribbon + facet polygons + edge lines); a warm lamp glow at pixel `(348,84)` (per-pixel RGB shift over rows 27–142, strength `max(0, 4 − floor(radius/17))`, radius `hypot((x−348)×0.95, (y−84)×1.15)`); 1640 seeded speckle polygons, with lit-speckle colors `['#596268','#646e73','#758184']` inside the lamp radius.
- **Ore sprites** (25×25 each): per-ID FNV-1a hash seed (`seedFor`); host-rock outline chosen from 4 authored shape variants with a seeded host tone; the mineral habit comes from the designer's **paint catalog** — 6 habit types (`seam`, `crown`, `bands`, `pocket`, `cubes`, `nugget`) with one authored hex tone per material (190 materials); light/dark derivation by seeded channel shifts (`shadeOf`); 6 seeded glint specks per sprite. **Chalcopyrite is the special case**: it renders the owner-approved **Split stone** design with its exact polygon/line palette (`#292a2b`, `#494847`, `#64625a`, `#827c6b`, `#393a39`, `#685131`, `#c99f57` brass, `#f9dda0` glint, `#54766f` patina).
- **Mix sprites** (25×25 each): seeded from the mix ID (`mix:<id>`); four ore layers painted from the mix's four role tones (primary/secondary/in-between/sporadic) with seeded bend/dip/mirror variation, plus a primary-material habit accent (crown/cubes/bands/pocket/nugget variant); neutral fallback tone `#77756a` for an unmapped role.
- **Pickaxe sprite** (25×25, from the hidden sheet layer): dark silhouette `#17222c`, handle `#edb879`, metal head `#effbff`, single white glint `#ffffff` — drawn with the designer's exact polygon and line coordinates.
- **Animation states** (the designer's "animation logic"): **idle** = the bare ore sprite; **mining** = the idle sprite plus the pickaxe overlay composited on top; toggling back restores the **exact idle pixels** (the designer's stated contract: "re-click returns to exact Idle pixels"). Field chrome colors: selected-cell focus ring `#ffe3a2`, grid guide `#d6e0e580`. There are no continuous/timed animations in the mockups — the two sprite states plus the focus ring are the full visual state machine.

### The Forest screen size contract (what "like the Forest screen" means)

The Forest tab's scene (`ForestScene`, `src/ui/components/ForestScene.tsx`) renders a **400×250** native canvas — the same native dimensions as the designer's mine field — placed directly after the tab's intro text inside the `#forest` tab panel, and displayed via `.steam-screen #forest-scene`: **fills the panel's available width (`width: 100%`), height auto (aspect-preserving), `image-rendering: pixelated`, 1px border, 8px corner radius, dark background `#202529`, 12px bottom margin**. The Mine tab's field today uses a different display treatment (native 400px width, no radius/background/width rule), which is why the Mine screen reads as smaller than Forest. Point 1 of the owner complaint: the Mine field adopts the Forest display contract.

### What 115 shipped (and what stays frozen)

Feature 115 shipped `VeinField.tsx` inside the `#mine` tab panel of `SteamMvpScreen`: heading, muted intro, "discovered veins: X of max (120)" counter, "Discover a new vein" / "Mine block" controls, the 400×250 field canvas (15×8 grid, variant 120), and the discovered-vein rows below. Its rendering **approximated** the designer's art: per-cell random rectangle speckles for rock, random rectangle ore blobs from palette colors, a rectangle-block pickaxe glyph — none of which reproduce the designer's polygons, lines, seeds, or sprites. Frozen by 115 and **out of scope here**: the vein engine (generation, layers, roles, identification threshold, tier gating, respawn floor), save schema v22, the discover-walk flow, the 240ms character-walk interpolation, the counter/controls/discovered-rows behavior, and the steam economy. All game ore IDs (21 mixes, 60 materials) already map 1:1 (case-insensitively) to atlas sprite IDs — verified against the vendored palette JSON; no mapping table work is needed.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Mine scene sized and framed like the Forest scene (Priority: P1)

The player opens the Mine tab and sees the rock field occupying the same screen real estate as the Forest tab's scene: the field stretches to the panel width, scales pixel-perfectly without blur, and sits in the same framed slot treatment (border, rounded corners, dark backing) directly under the Mine intro text — instead of floating as a smaller native-resolution rectangle.

**Why this priority**: This is the owner's first binding point and the most visible half of the complaint; it is also independently verifiable with no rendering changes present.

**Independent Test**: Open the Forest tab and the Mine tab at the same window size; measure the scene boxes — the Mine field must occupy the same footprint rules as the Forest scene (full panel width, aspect-preserving height), with no change to any Mine-tab control, row, or counter.

**Acceptance Scenarios**:

1. **Given** the Steam shell at any window width, **When** the player switches between the Forest and Mine tabs, **Then** both scenes fill the panel width identically and scale with crisp pixel edges (no smoothing artifacts).
2. **Given** the Mine tab, **When** the field renders, **Then** it sits in the same framed slot position the Forest scene occupies in its panel (after the intro text, before the action rows) and carries the same frame treatment.
3. **Given** any Mine-tab state, **When** the display sizing changes, **Then** the counter, Discover/Mine-block controls, discovered-vein rows, and all their behavior are byte-for-byte unchanged from 115.

---

### User Story 2 — The field renders the designer's exact art (Priority: P1)

The player looks at the mine field and sees exactly what the UI designer made: the authored slate rock face with its lamp glow and speckle texture (not random gray rectangles), each discovered vein drawn as the designer's exact 25×25 mix sprite for that vein (host rock, mineral habit, seeded glints — not colored blob rectangles), Chalcopyrite veins rendered as the approved Split stone design, and the active cell marked with the designer's pickaxe sprite and focus ring.

**Why this priority**: This is the owner's second binding point; the approximation-vs-reproduction gap is the core of the complaint.

**Independent Test**: Render a fixed field state (fixed seed, a few known veins identified) and compare it pixel-for-pixel against the designer mockup's output for the same sprite IDs: slate backdrop, each of the 21 in-game mix sprites, and the Split stone Chalcopyrite sprite must match the frozen reference exactly.

**Acceptance Scenarios**:

1. **Given** a fresh field, **When** it renders, **Then** the slate backdrop reproduces the designer's backdrop exactly — same rim faces, lamp glow at (348,84), and speckle pattern (deterministic seed 3919), pixel-identical to the reference at 400×250.
2. **Given** a discovered vein of any of the 21 in-game mixes, **When** its cell renders, **Then** the cell shows the designer's exact mix sprite for that mix ID (same shape variant, role tones, habit accent, glints — derived from the designer's seeded scheme keyed to the mix ID).
3. **Given** a discovered Copper vein (Chalcopyrite role), **When** its cell renders, **Then** it shows the owner-approved Split stone design with its exact polygon palette, matching the `mine-five.html` reference.
4. **Given** an undiscovered cell, **When** it renders, **Then** it shows only the slate backdrop (115 behavior: unknown cells reveal no ore), and its slate pixels come from the exact backdrop, not per-cell random rectangles.
5. **Given** a content mix ID or material ID with no atlas entry, **When** validation runs, **Then** load-time content validation fails loudly (an unmapped role falls back to the designer's neutral tone `#77756a` only where authored; every current game ID maps, so this is a guard, not a live path).

---

### User Story 3 — Mining states and walk behavior use the designer's state machine (Priority: P2)

The player walks the miner to a cell, mines blocks, and watches the field respond exactly as the designer defined: the working cell carries the designer's pickaxe overlay over its sprite, the focus ring uses the designer's selection color, and any cell that returns to idle restores its exact bare-sprite pixels. The 115 walk-to-unknown flow, its movement interpolation, and reduced-motion snapping all keep working over the exact art.

**Why this priority**: Animation/state fidelity completes the owner's "exact images and animations" point, but it builds on Story 2's rendering and cannot ship without it.

**Independent Test**: With a crafted pickaxe, discover a vein, mine blocks, and mine out a discovered row: verify the pickaxe/focus rendering matches the designer's pickaxe sprite and `#ffe3a2` ring, the toggle-back state restores exact idle pixels, and every 115 loop behavior (walk, identify, extract, respawn, save) is unchanged.

**Acceptance Scenarios**:

1. **Given** the character standing on a cell, **When** the field renders, **Then** the cell is marked with the designer's exact 25×25 pickaxe sprite (silhouette `#17222c`, handle `#edb879`, head `#effbff`, glint `#ffffff`) and the selection ring uses `#ffe3a2`.
2. **Given** a cell transitioning from working to idle state, **When** it repaints, **Then** the restored pixels equal the bare sprite exactly (the designer's "return to exact Idle pixels" contract).
3. **Given** the 115 walk flow, **When** the character walks between cells, **Then** the walk interpolation, staircase targeting, and reduced-motion snapping behave exactly as shipped in 115, drawn over the exact backdrop.
4. **Given** rendering, **When** any state changes, **Then** all visual output is deterministic for the same cell state (seeded per the designer's scheme; no unseeded randomness in the field).

---

### Edge Cases

- **A vein respawns after depletion**: its cell returns to unknown and renders bare slate — no sprite, no pickaxe residue from its previous life.
- **Character sprite over sprites**: the game-side character is not part of the designer catalog; it draws on top of the exact backdrop/sprite without altering either.
- **Very narrow windows**: the Forest display contract already governs scaling; the Mine field inherits it with no separate breakpoint.
- **Palette JSON drift**: the vendored `mine-ore-palettes.json` must stay consistent with the frozen mockups; if the designer materials ever change, this spec's reference facts are re-frozen by a new spec — not silently adapted.
- **Save compatibility**: no state shape changes; a v22 save from 115 loads into 116 untouched (rendering reads the same cell state).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine field MUST be displayed under the same screen-size contract as the Forest scene: fill the panel's available width, preserve its 400×250 aspect ratio, scale with crisp pixelated edges, and use the same framed slot treatment (1px border, 8px radius, dark backing, spacing) within the Mine tab panel.
- **FR-002**: The field MUST keep the designer's native geometry: 400×250 canvas, 25×25-pixel cells, 15×8 active grid (the "120" layout, pixel rect `[0,25,375,200]`); the inactive margin around the grid shows slate rock.
- **FR-003**: The slate backdrop MUST reproduce the designer's exact backdrop drawing — 7-color rock palette, the 5 authored rim polylines as layered stone faces, lamp glow at (348,84) with the designer's falloff, 1640 seeded speckles, deterministic seed 3919 — as one 400×250 image, pixel-identical to the frozen reference.
- **FR-004**: Every discovered vein cell MUST render the designer's exact 25×25 mix sprite for its mix, selected from the designer's 269-entry catalog (79 mixes + 190 materials, indexed per `mine-veins-cell-index.csv` / the PXO sheet `400×425`, 16×17, layers "Idle ores" + hidden "Mining pickaxe"), using the designer's seeded per-ID scheme (FNV-1a seed, 4 host shapes, 6 mineral habits, paint-catalog tones, `shadeOf` derivations, glint specks).
- **FR-005**: Chalcopyrite MUST render the owner-approved Split stone design (`mine-five.html` design #1) with its exact polygon/line palette tokens.
- **FR-006**: Undiscovered cells MUST render slate backdrop only (115 behavior preserved) — ore sprites appear only on identified veins.
- **FR-007**: The working/active cell MUST be marked with the designer's exact pickaxe sprite (25×25; colors `#17222c` / `#edb879` / `#effbff` / `#ffffff` at the designer's exact coordinates) and the designer's selection-ring color `#ffe3a2`.
- **FR-008**: Idle↔mining state changes MUST restore exact reference pixels — the mining state composites the pickaxe over the idle sprite; the idle state is the bare sprite with zero pickaxe residue.
- **FR-009**: All 115 Mine-tab behavior MUST be unchanged: the discover-walk flow and 240ms interpolation, the 10-block identification threshold, tier gating, the discovered-vein counter and rows with mine buttons, respawn floor/lottery, reduced-motion snapping, and the v22 save round-trip. Zero engine or save-schema changes.
- **FR-010**: Field rendering MUST be deterministic for a given cell state (all seeded per the designer's scheme; no unseeded randomness under rendering).
- **FR-011**: Sprite rendering MUST be data-driven per Constitution II: the mineral habit/tone data comes from the designer catalog data; adding an ore to the game requires only a content entry, never a rendering-code edit.
- **FR-012**: Every game ore ID in use (21 mixes, 60 materials) MUST map to an existing atlas sprite; load-time validation MUST fail loudly on any unmapped ID.

### Key Entities

- **Vein cell** (existing, unchanged): position in the 15×8 grid, identified flag, mix ID, layer progress — the render input.
- **Atlas sprite catalog** (frozen designer data): 269 entries keyed `type:id`; each entry carries its sprite geometry (via the designer's seeded drawing scheme) and exact color set (vendored in `mine-ore-palettes.json`).
- **Game-ore → atlas mapping**: case-insensitive 1:1 over all current IDs (verified complete; no stone entry exists in the catalog because stone is not a vein ore).
- **Field display contract**: the Forest scene's sizing/framing rules, adopted by the Mine field.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: At equal window widths, the Mine field's on-screen box follows the same size rules as the Forest scene's (same panel-width fraction and aspect), verified by measuring both scenes in the running app.
- **SC-002**: The rendered 400×250 field is pixel-identical to the frozen designer reference for: the fresh slate backdrop, and the idle sprites of all 21 in-game mixes plus the Split stone Chalcopyrite sample (0 differing pixels).
- **SC-003**: The pickaxe overlay and focus-ring pixels match the designer's pickaxe sprite and `#ffe3a2` ring exactly (0 differing pixels on the marked cell).
- **SC-004**: Every 115 acceptance scenario covering the mine loop (discovery, identification, extraction, depletion/respawn, save round-trip) passes unchanged, with no diff under the engine or save layers.
- **SC-005**: The owner, reviewing the Mine tab side-by-side with the Forest tab and the designer mockups, confirms the Mine UI matches the designer's work with no remaining approximation.

## Assumptions

- The designer materials under `sabrefish/designs/` are **frozen reference** — read-only for this feature; the spec's visual facts (dimensions, seeds, palettes, sprite index, layout rects) are extracted from them and become the acceptance baseline.
- Per 115's binding requirement 5, graphics stay **drawn in code** (no external vein image assets); the PXO sheet and palettes serve as the exact data reference the code must reproduce.
- The mockups' atlas-tool chrome — grid toggle, hover coordinate readout, gallery/search, keyboard cell navigation — is prototype tooling, **not** game UI; it stays out of scope. The game keeps 115's controls.
- The prototype's idle/mining toggle is a click-driven preview affordance; in the game the states are driven by the existing 115 loop (active cell / identified veins) — only the rendered pixels and state semantics are binding.
- The character sprite and its walk are game-side additions from 115, not designer catalog content; they are preserved as-is (FR-009).
- Owner rule: implementation ships with **no code comments**; this spec and its contracts carry none either.
- Constitution XII applies at implement time: the `/frontend-design` gate must run before the Mine-field implementation begins (data-only extraction from the mockups may precede it).
- Tests run in CI only (owner policy); npm only, never pnpm.