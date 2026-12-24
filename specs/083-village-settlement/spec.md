# Feature Specification: Village Settlement Scene — Grass, Trees, Paths and Settlement Detail (Item 83)

**Feature Branch**: `HOT5/083-village-settlement` (specify step only; no implementation, no PR in this step)

**Created**: 2026-12-24

**Status**: Owner-approved — **Variant C approved 2026-12-24 with corrections** (see "Owner approval and corrections" below); `/speckit-plan` in progress.
**2026-12-24 layout direction** (owner, after seeing the first previews): the screen is divided
into three horizontal bands — UPPER: three workplace sectors (mine, electricity station, lab);
CENTER: a rest zone with tables where workers come out of work, rest, then go home to sleep;
LOWER: the settlement/houses get built there. Buildings must be smaller. All three preview
variants were rebuilt on this layout the same day.

**Input**: Item 83 — turn the Village screen (`src/ui/components/VillageView.tsx`, 640×640 PixiJS top-down view) into a beautiful settlement scene: grass, trees, paths, settlement details. Original work only; inspiration may be studied, not copied. Research first, present variants for owner approval, then stop.

## Research — verified live, 2026-12-24

Every source below was checked with a real HTTP request from this machine (curl, browser User-Agent where the site requires it). No source was accepted from a search snippet alone.

| Source | Exact URL checked | License (as shown on the page) | Result | Format / size | Fit for top-down pixel-art grass / trees / buildings / villagers |
|---|---|---|---|---|---|
| Kenney — Tiny Town (pack page) | `https://kenney.nl/assets/tiny-town` | CC0 | HTTP 200 (403 without a browser User-Agent; 200 with one) | HTML page; 130 assets, 16×16 | Yes — top-down town tilesheet, grass, paths, trees, buildings |
| Kenney — Tiny Town (download) | `https://kenney.nl/download-link/6173736574732f74696e792d746f776e` → signed `https://kenney.nl/download/…` | CC0 | HTTP 200, `application/zip`, **182,243 bytes**, verified zip | `Tilemap/tilemap.png` + `Tilemap/tilemap_packed.png` + 132 individual `Tiles/tile_*.png` (136 PNGs total), 16×16, 12×11 sheet | Yes — the only source in this research that delivered a complete, usable pack end-to-end |
| Kenney — site / series listing | `https://kenney.nl/`, `https://kenney.nl/assets/series:Tiny` | CC0 (per pack pages) | HTTP 200 | HTML | Context only; same download flow as Tiny Town |
| OpenGameArt — search + content page | `https://opengameart.org/art-search/grass%20top%20down`, `https://opengameart.org/content/puck-overland` | Mixed per asset (CC0, CC-BY 3.0/4.0, CC-BY-SA, GPL on the search page) | HTTP 200 | HTML | Partial — individual sprites, not a coherent settlement tileset |
| OpenGameArt — direct file | `https://opengameart.org/sites/default/files/puck-ovr.png` | CC-BY 3.0 | HTTP 200, `image/png`, **7,929 bytes** (320×200) | PNG | No — a single character sprite, not grass/trees/buildings |
| OpenGameArt — file host | `https://files.opengameart.org/` | — | **Unreachable from this machine**: curl schannel `SEC_E_WRONG_PRINCIPAL` (SNI/certificate check failed); `http://` returned 301 then the same failure | — | Recorded as unreachable; do not rely on bulk downloads from this host without a browser-based check |
| itch.io | `https://itch.io/`, `https://itch.io/game-assets/free`, `https://kenney.itch.io/kenney-game-assets` | Per-game (CC0/CC-BY/free-to-use varies) | HTTP 200 on all pages | HTML | Pages reachable, but **no direct file download was verified** — itch downloads go through a session/POST flow. Not counted as downloadable evidence |
| Liberated Pixel Cup | `https://liberatedpixelcup.org/` | CC-BY-SA (last resort per task) | **DNS failure**: `Could not resolve host: liberatedpixelcup.org` (curl exit 6) | — | Unreachable; GitHub guesses (`RedXherd/LiberatedPixelCup`, `wobblylogic/LiberatedPixelCup`) returned 404. Do not use unless a live mirror is re-verified |

**Conclusion of the asset research**: Kenney CC0 is the only priority source proven downloadable end-to-end from this machine. OpenGameArt is reachable page-by-page with mixed licenses and an unreachable bulk file host. itch.io pages load but no file download was proven. Liberated Pixel Cup is unreachable. Any variant that depends on a source other than Kenney must re-verify a real file download before implementation, or fall back to original drawn work.

## Existing scene — what is there, what is missing

Verified against this branch (`d331b34`):

- **Ground**: a single flat `Graphics` rect, colour `0x1e232e`, 640×640 (`VillageView.tsx:58-60`). No grass, texture, variation, or shadow.
- **Buildings**: engine house (80, 100), mine entrance (60, 40), lab (480, 100), steelworks plot (270, 40), campfire (296, 536), and houses in a 6-wide grid from (60, 440), drawn from `public/assets/village/{buildings,houses}/` sprites with rectangle fallbacks. Workplaces are clickable to assign/unassign (`VillageView.tsx:61-97`).
- **Props on disk but never rendered**: `public/assets/village/props/` contains `tree.png`, `fence.png`, `crate.png`, `barrel.png` (native 96×64 per `ASSETS.md`), yet `VillageView.tsx` never loads or draws any prop. This is the cheapest settlement detail available: the art already exists and is unledgered as unused.
- **Walkers**: `src/ui/components/walker.ts` — `wanderPoints(houses)` anchors at job buildings, the campfire, house-row points, and a 80px open-ground grid that skips building footprints; `stepWalker` walks, pauses, and takes work trips (`to-door` → `inside` → exit) using `workplaceDoor()`. The ticker updates walker position, direction, and frame only; it never redraws the scene. `draw()` rebuilds the whole stage (removing all children) whenever the signature `[houses, litHouses, stokers, miners, researchers, idle, population]` changes, so a house purchase triggers a full redraw.
- **Assets ledger**: `public/assets/village/ASSETS.md` — every current asset is original work in the Charcoal Forge palette, drawn fallback after a 2026-12-24 Kenney re-check found only tiles/side-view packs. Rule: no asset without a row.
- **Lifecycle**: PixiJS app created in a `useEffect` with a `cancelled` flag and `app.destroy()` on cleanup; ticker stops while the tab is hidden. All asset loads go through `Assets.load` with `import.meta.env.BASE_URL` prefixes and per-asset failure falls back to rectangles (`VillageView.tsx:35-51`).

## Visual references — principles distilled, not copied

Studied: Kenney Tiny Town preview/sample (top-down tile town), and the general top-down pixel-art settlement conventions visible in LPC-style and other free top-down sets. No art or layout is copied; only these principles are carried into the variants:

1. **Layered ground**: a base grass field with sparse, varied lighter/darker patches, small flowers, and pebbles — variation at tile scale, not a single flat colour.
2. **Paths connect doors**: dirt paths run from the campfire and house row to each workplace door and to the steelworks plot; paths are the visual route walkers already take, so they must never block a `wanderPoints` target.
3. **Trees frame, never block**: trees belong on the scene border and in gaps between buildings, never on a building footprint, a path, or a wander anchor.
4. **Depth by offset**: a soft, offset shadow under trees and buildings sells top-down depth without any lighting system.
5. **Props are sparse**: fences, crates, and barrels appear in ones and twos near buildings — a handful of set pieces, not decoration scattered over the whole field.
6. **Readability first**: villagers (16×16 frames, scaled ×2) and house lit/unlit states must stay instantly legible against the new ground; the scene must never be busier than the walkers.

## Layout direction — owner, 2026-12-24 (applies to every variant)

The owner reviewed the first previews and gave a new layout direction. **Variant C was approved
2026-12-24 with corrections** — see "Owner approval and corrections" below.
All three variants show this layout in their 640×640 top-down scene:

1. **UPPER band — three workplace sectors**, side by side: **mine** (rock cluster, mine
   machinery/entrance), **electricity station** (power-plant building, cooling tower),
   **lab** (lab building + equipment). One sector per workplace; each sector reads as a
   distinct building group, not a single tile.
2. **CENTER band — rest zone**: a plaza with **tables** (and benches) where villagers come
   out of work, rest, and then head home to sleep. Work trips animate through this zone
   (exit workplace → rest → house) while keeping the walking semantics of FR-006.
3. **LOWER band — settlement**: the houses get built here, in a row/clusters along the bottom
   of the scene, connected to the rest zone by paths.
4. **Buildings are smaller** than the current 082-era footprints: workplace sprites and houses
   are drawn at reduced scale (preview: cozy house at half scale ≈ 40×48 px, power plant
   ≈ 160 px wide), leaving open ground between them.

Asset sourcing for the sectors (verified 2026-12-24, ledgered in
`previews/083-variants/assets-industrial/ASSETS.md`): the cozy pack (CC0, Ishtar Pixels) has
**no** mine/power/lab sprites — only rocks, one house, crops, fences, trees, water, villagers;
the rocks and the house are reused. Newly verified packs: Turn-Based Strategy Buildings Set
(mauriku, CC-BY 3.0 — explicit top-down power plant/cooling tower), Industrial Mine Tileset
(Spring Spring, CC0 — mine machinery/entrance frame), Laboratory tileset PixelArt 16px
(marceles/LandOfPixels, CC-BY 4.0 — lab equipment), factory tileset (rubberduck, CC0 —
downloaded, unused). Tables/benches and the lab building exterior have no verified sprite and
stay clearly labelled drawn placeholders in the previews. The post-approval lab-exterior search
of 2026-12-24 also found no fitting source — see "Owner approval and corrections" below.

## Owner approval and corrections — 2026-12-24

The owner approved **Variant C** (cozy CC0 pack + verified industrial packs) on 2026-12-24, with four corrections folded into this spec before planning:

1. **Lab exterior — real-asset search re-run.** The owner required a real verified asset (browser download, ledger row, hash) for a lab building exterior/sprite, because the cozy pack cannot supply one. A second OpenGameArt search was run through Playwright/Chromium on 2026-12-24 (queries: `laboratory building`, `lab tileset`, `hospital`, `science building`, `top down buildings`, `city building tileset`, `research facility`, `observatory pixel`, `university building`). Three files were browser-downloaded and hashed as search evidence:

   | File | Source / license | Size / dims | SHA-256 | Verdict |
   |---|---|---|---|---|
   | `Research-Globe-for-mobile-stategy-games.zip` | CityBuildingKit — https://opengameart.org/content/research-building-for-mobile-strategy-games — CC0 (credit not mandatory) | 9,616,261 bytes; contains `05 Research Globe.png` 3000×3000 (5,326,155 bytes) + Blender source | `dfd55d0b207b32996420ef8b322e5e36745902b5f403f44c32a64ba4a1fdc57c` | **Not adopted.** The page describes "a science building … taken from an isometric angle" — a hi-res isometric 3D render, not pixel art and not top-down orthogonal; it clashes with the 16px cozy pixel scene. |
   | `top_down_lab_files.zip` | Warped Top-Down Tech Lab — ansimuz — https://opengameart.org/content/warped-top-down-tech-lab — CC0 | 55,324 bytes; contains `Tileset.png` 240×176 (16px tiles), Aseprite source, license text | `8f7c832e697b3f46c728c31009b5b0410959720c871c08a5954c93f3f17fa5e3` | **Not adopted as exterior.** "Everything to create a top-down layout of a SciFi lab" — room-layout tiles (floor/wall/door/equipment), not a building exterior. |
   | `warped_top_down_tech_lab_extension.png` | Warped Top-Down Tech Lab Extension — knekko (+ ansimuz) — https://opengameart.org/content/warped-top-down-tech-lab-extension — CC0 / public domain | 20,033 bytes, 288×320 | `6e93ec30000dee2a4a06ebb2158f39b61c6d92baae1dab787e96897b8879176b` | **Not adopted.** Animated doors, wall lights, incubators, crates, displays — interior pieces, not an exterior. |

   Pages examined and rejected without download: Hospital TopDown perspective (CC-BY 4.0 — interior hospital room sheets incl. TileSheet-Labs), Sprite City Series "Hospital" (CC0 — vector art, not pixel art), University (CC0 — SVG clipart), Alien Building (CC0 — alien style), modern-city-extension (CC0 — Kenney-style modern/industrial buildings, no explicit lab), 12x12 City Tiles Top Down (CC0 — 12px building kit, grid/style mismatch), Top down city pack (CC-BY 3.0 — building-parts kit needing visual assembly decisions), The Lost Library (CC-BY 3.0 — sidescroll), Top down village elements (CC-BY 3.0 — ruined buildings only), Pixel top down buildings and tiles (GPL 3.0/2.0 — copyleft, excluded by license), Terraforming Building Pack (CC0 — 3D .fbx assets), isaiah658 Pixel Pack #2 (CC0 — general RPG pack, no explicit lab building).

   **Conclusion**: no verified pixel-art top-down lab building exterior exists among the sources reachable from this machine. Per the owner's fallback, the lab exterior **stays a clearly labelled drawn placeholder**, surrounded by the already-verified LandOfPixels equipment crops (CC-BY 4.0, ledgered in `previews/083-variants/assets-industrial/ASSETS.md`). The three downloads above are recorded here as search evidence only; none is adopted into the scene.

2. **Build zones.** The scene must show WHERE houses will be built: the LOWER settlement band renders fixed buildable plot markers (FR-018). An empty plot is visibly marked; a purchased plot shows its house.

3. **House growth.** As population grows, small houses transform into larger multi-storey houses: a deterministic visual upgrade stage per plot derived from existing village state (FR-019). Scene-rendering behaviour only — the store's house-purchase mechanics keep working unchanged.

4. **Everything else is kept.** All prior spec content stands: upper three sectors (mine/electricity/lab), center rest zone with tables, lower settlement, smaller buildings, connected paths, walking villagers, animated work trips, programmatic Playwright acceptance, license ledger, no copying.

## Variants — Variant C approved (2026-12-24)

The owner approved **Variant C** on 2026-12-24 with the corrections recorded above; A and B are retained as rejected alternatives. All three variants preserved the behaviour in "Preservation" below and the performance rules, and all three render the layout direction above; they differed only in scene composition and asset strategy.

### Variant A — Kenney CC0 tile ground + original props (recommended by research)

- **Scene composition**: Kenney Tiny Town 16×16 tilemap as the grass/path ground (tiled at 40px grid steps or scaled ×2.5 to fill 640×640), with trees, fences, crates, and barrels drawn from the existing original `props/` art; existing house/building/villager sprites unchanged.
- **Asset strategy**: live free textures first — download Tiny Town (verified above, 182,243 bytes), extract only the grass/path/tree tiles needed, credit in `ASSETS.md` (CC0, Kenney). Original drawn fallback second, for any tile the pack lacks.
- **Pros**: proven downloadable; coherent top-down style; grass/path variety is immediate; no new drawing work for the ground.
- **Cons**: Kenney's palette is brighter than the Charcoal Forge palette of the existing buildings — a tint/unify pass is needed, and the pack has no top-down house/villager set (those stay original, as today). The download flow needs a browser User-Agent and Referer; a future re-download must re-verify.
- **Cost/perf**: one-time ~180 KB download, ~132 tiles; ground is static — built once per `draw()`, no per-frame work. Lowest implementation cost of the three.

### Variant B — Fully original drawn settlement

- **Scene composition**: a new original grass base drawn in the Charcoal Forge palette (procedural or hand-authored patches), original trees/paths/props extending the existing `props/` art, all in the current palette.
- **Asset strategy**: original drawn fallback only — no external assets; every new file is original work, ledgered in `ASSETS.md` as today.
- **Pros**: palette-coherent with every existing sprite; zero license/attribution risk; no external dependency that can change or disappear.
- **Cons**: most drawing work; grass variety and path detail must be authored from scratch; risk of the scene looking flatter than a real tile set if the drawing budget is small.
- **Cost/perf**: no download cost; art cost is human time. Same static-ground performance as Variant A.

### Variant C — OpenGameArt / LPC mixed-license set

- **Scene composition**: a top-down set assembled from OpenGameArt/LPC-style assets (grass, trees, paths, buildings), with the existing original villager sprites kept.
- **Asset strategy**: live free textures, but only after re-verifying a real file download per pack (OpenGameArt bulk host was unreachable from this machine; LPC site is DNS-dead).
- **Pros**: largest pool of top-down art if a mirror works; style variety.
- **Cons**: mixed licenses (CC-BY attribution, CC-BY-SA share-alike, some GPL) complicate the ledger and future redistribution; no coherent single style; highest sourcing risk — the two priority hosts were both partially unreachable in research.
- **Cost/perf**: sourcing and license-audit cost is the highest of the three; runtime performance is the same as A/B once assets are local.

## Scope decisions (resolved here — flagged for owner visibility)

1. **Presentation only.** The settlement scene is presentational: no engine, store, save, production, assignment, or tick behaviour changes. No save-version bump.
2. **The scene is static between redraws.** Grass, paths, trees, and props are built once per `draw()` (the existing signature-change redraw) and never rebuilt per frame. The ticker keeps doing only walker movement, direction, and frame updates, plus the existing smoke behaviour.
3. **Props already on disk are in scope.** Rendering the existing `props/tree.png`, `fence.png`, `crate.png`, and `barrel.png` (currently loaded nowhere) is part of every variant.
4. **Placement rules are data, not accidents.** Tree, prop, and path placements are fixed, authored coordinates (or a seeded, deterministic placement) that exclude every building footprint, the steelworks plot, the campfire, and every `wanderPoints` target — so walking and work trips are geometrically unchanged.
5. **Fallback is preserved.** If a ground or prop texture fails to load, the scene falls back to the existing flat ground / rectangle behaviour and the game stays playable. A missing settlement layer must never blank the village.
6. **No combat, no new gameplay nouns.** No enemies, HP, attack/defence, countdowns, or buried goals (Constitution Principle VI and the game definition in `CLAUDE.md`).

## User Scenarios & Testing

### User Story 1 — The village reads as a settlement, not a flat field (Priority: P1)

The player opens the Village screen and sees a grass field with varied patches, dirt paths leading from the campfire and house row to the engine house, mine entrance, and lab, trees framing the edges, and a few props near buildings — while houses, workplaces, and villagers look exactly as before.

**Why this priority**: the settlement look is the feature. Everything else exists to keep it from breaking the village.

**Independent Test**: open the Village screen in a browser; the canvas shows grass texture, at least one dirt path, at least one tree, and at least one prop, with all existing buildings and houses still drawn. Delivers the core scene on its own.

**Acceptance Scenarios**:

1. **Given** the Village screen is open, **When** the scene renders, **Then** the ground is no longer a single flat colour — grass variation is visible across the 640×640 field.
2. **Given** the scene is rendered, **When** observed, **Then** at least one dirt path connects the campfire or house row to a workplace, and paths do not cover any building.
3. **Given** the scene is rendered, **When** observed, **Then** at least one tree is visible and no tree overlaps a building footprint, the steelworks plot, the campfire, or a wander anchor.
4. **Given** the scene is rendered, **When** observed, **Then** at least one existing prop (tree, fence, crate, or barrel) is drawn near a building, and the existing houses and workplaces are unchanged in position.
5. **Given** the Village screen is open with fewer houses than `maxHouses`, **When** the scene renders, **Then** the LOWER settlement band shows visibly marked empty buildable plots (FR-018) — one per remaining house slot — and buying a house fills the next empty plot with a house.

### User Story 2 — Villagers still walk, work, and follow house counts (Priority: P1)

The player assigns villagers and watches: they still wander, take work trips into their buildings and out again, and the number of walkers still follows the house count. Buying a house still triggers a redraw that keeps the settlement scene intact.

**Why this priority**: the walking layer is shipped behaviour (079/080/081/082). A prettier scene that breaks walking is a regression, not a feature.

**Independent Test**: assign one villager per job and watch for a minute: each walks to the correct building, disappears inside, reappears at the door, and resumes wandering; then buy a house and confirm the walker count grows and the settlement scene re-renders without losing trees or paths. Delivers the preservation contract on its own.

**Acceptance Scenarios**:

1. **Given** a stoker, miner, and researcher are assigned, **When** the view runs, **Then** each walks to the correct workplace door, enters, stays hidden for a bounded work period, reappears at the door, and resumes wandering — exactly as in 080.
2. **Given** an idle villager, **When** the view runs, **Then** the villager wanders only (campfire, house row, open ground) and never enters a building.
3. **Given** the house count changes, **When** a house is bought, **Then** the redraw rebuilds the settlement scene and the walker count follows the new house count, with no walker left without a node and no crash.
4. **Given** any game value is read during the scene, **When** observed, **Then** power, lit houses, job counts, and save data are identical to a view without the settlement scene.
5. **Given** houses and population grow, **When** the authored stage thresholds are crossed, **Then** at least one plot renders a larger multi-storey growth-stage house (FR-019), deterministically from existing state, with no engine/store/save change and no walker regression.

### User Story 3 — The scene loads cleanly and stays cheap (Priority: P1)

The player opens the Village screen repeatedly, hides and shows the tab, and unmounts the view: the scene loads without console errors, failed textures fall back gracefully, and the frame loop does no per-frame scene rebuilding.

**Why this priority**: the PixiJS lifecycle (cancelled flag, `app.destroy()`, ticker pause on hidden) is already delicate — 082 fixed production animation guards. A settlement layer that leaks or rebuilds per frame reintroduces those bugs.

**Independent Test**: open the Village screen, hide/show the tab, navigate away and back; the canvas renders, the console has no errors, and the ticker pauses while hidden. Delivers the lifecycle contract on its own.

**Acceptance Scenarios**:

1. **Given** the Village screen mounts, **When** assets load, **Then** every settlement asset request is base-prefixed and a failed texture falls back to the existing flat ground / rectangle behaviour without an unhandled rejection.
2. **Given** the tab is hidden, **When** the ticker is stopped and restarted, **Then** walkers resume from their last position with no jump, and the settlement scene is unchanged.
3. **Given** the view unmounts, **When** cleanup runs, **Then** the PixiJS app is destroyed and no ticker callback fires afterwards.
4. **Given** the scene is running, **When** frames tick, **Then** the ground, paths, trees, and props are not rebuilt per frame — only walker position, direction, and frame change.

## Functional Requirements

- **FR-001**: The 640×640 scene MUST render a grass ground with visible variation (patches, texture, or both) instead of the single flat `0x1e232e` rect, while keeping the existing building, house, and villager sprites and positions unchanged.
- **FR-002**: The scene MUST draw at least one dirt path connecting the campfire or house row to each workplace (engine house, mine entrance, lab), and paths MUST NOT cover any building footprint, the steelworks plot, or the campfire.
- **FR-003**: The scene MUST draw trees at fixed authored positions that exclude every building footprint, the steelworks plot, the campfire, and every `wanderPoints` target (job anchors, campfire point, house points, and the open-ground grid).
- **FR-004**: The scene MUST render at least one of the existing `props/` assets (tree, fence, crate, barrel) near a building; prop placements MUST follow the same exclusion rule as trees.
- **FR-005**: Settlement geometry MUST be built once per `draw()` (signature-change redraw) and MUST NOT be rebuilt per frame; the ticker MUST keep updating only walker position, direction, and frame, plus the existing smoke behaviour.
- **FR-006**: Villager walking, pauses, direction changes, frame animation, work trips (`to-door` → `inside` → exit), and the count-follows-houses rule MUST behave exactly as in 079/080/081/082; the settlement layer MUST NOT change `walker.ts` movement semantics. Wander/workplace-door anchor coordinates are scene layout data: when FR-014/FR-015 move buildings into the new bands, `wanderPoints`/`workplaceDoor` anchors move with them via a single authored layout table, while the step/walk/pause/work-trip semantics stay frozen.
- **FR-007**: A house purchase (signature change) MUST rebuild the settlement scene and the walker set together, preserving trees, paths, and props after the redraw.
- **FR-008**: Asset loading MUST use `Assets.load` with `import.meta.env.BASE_URL`-prefixed paths and MUST fall back per-asset to the existing flat ground / rectangle behaviour on failure; a failed settlement texture MUST NOT blank the village or throw an unhandled rejection.
- **FR-009**: The PixiJS lifecycle MUST be preserved: `cancelled` flag, `app.destroy()` on unmount, and ticker pause on `visibilitychange` hidden / resume on visible, with no ticker callback firing after destroy.
- **FR-010**: Every new or adopted asset MUST be recorded in `public/assets/village/ASSETS.md` with source URL, author, license, date, and native size; no asset ships without a row.
- **FR-011**: The chosen variant's asset strategy MUST be executed as approved: Variant A downloads and extracts only the Kenney CC0 tiles needed (re-verifying the download before use); Variant B uses only original drawn work; Variant C re-verifies a real file download per pack before adopting it. No variant copies another project's art or layout.
- **FR-012**: The scene MUST keep villagers (16×16 frames, scaled ×2) and lit/unlit house states legible against the new ground; settlement detail MUST NOT obscure a walker, a door, or a lit window.
- **FR-013**: No engine, store, save, production, assignment, or tick behaviour changes; no save-version bump; no new state persisted.
- **FR-014**: The 640×640 scene MUST be divided into three horizontal bands per the owner's 2026-12-24 layout direction: UPPER = three workplace sectors (mine, electricity station, lab), CENTER = rest zone with tables/benches where workers rest after a work trip before going home, LOWER = settlement band where houses are built. Workplace sectors, rest zone, and houses MUST be visually distinguishable bands, not one undifferentiated field.
- **FR-015**: Workplace buildings and houses MUST be drawn smaller than the current 082-era footprints (reduced-scale sprites), with open ground between them; the house row stays in the LOWER band and the three workplaces stay in the UPPER band.
- **FR-016**: The CENTER rest zone MUST contain at least one table prop and at least one resting villager position; work-trip animation (exit workplace → rest → house) MUST pass through the rest zone while FR-006 walking semantics (door entry/exit, wander, count-follows-houses) stay unchanged.
- **FR-017**: Any sector asset adopted from a newly verified pack MUST carry its ledger row in `previews/083-variants/assets-industrial/ASSETS.md` (source page, author, license, download hash) and, for CC-BY sources, in-game attribution at implementation time; assets with no verified sprite (tables/benches, lab building exterior) MUST be drawn as clearly labelled placeholders, never copied from another project. The lab-exterior search was re-run after approval (2026-12-24, see "Owner approval and corrections"); no fitting verified source exists, so the placeholder stands.
- **FR-018**: The LOWER settlement band MUST render a fixed set of buildable plot markers — one per house the village can own (`content.village.maxHouses`, currently 12) — at authored positions that exclude paths, trees, props, building footprints, and every `wanderPoints` target. Plot indexes below the current house count render a house; plot indexes at or above it render an empty-plot marker that is visually distinguishable from bare ground. A house purchase (FR-007) fills the next empty plot.
- **FR-019**: Each plot's house MUST render at a visual growth stage derived deterministically from existing village state (house count and population) — a small house at early stages, larger multi-storey houses as the village grows. Stage derivation is scene-rendering behaviour only: no engine, store, save, or house-purchase mechanic changes; existing purchase behaviour (price, count, beds, walkers) is unchanged; lit/unlit house states MUST stay legible at every stage; growth-stage art MUST carry an `ASSETS.md` ledger row (FR-010).

## Key Entities

- **Settlement layer**: the static ground, paths, trees, and props drawn under buildings and walkers on each `draw()`. Built once per redraw, never per frame.
- **Placement rule set**: the fixed exclusion rules (building footprints, steelworks plot, campfire, `wanderPoints` targets) that every tree, prop, and path placement obeys.
- **Asset ledger row**: one `ASSETS.md` entry per file — source URL, author, license, date, native size, notes.
- **Variant**: one of A (Kenney CC0 + original props), B (fully original), or C (OpenGameArt/LPC mixed-license) — **Variant C was approved by the owner on 2026-12-24** with corrections.
- **Buildable plot**: one of `maxHouses` authored positions in the LOWER band; index below the house count renders a house, at/above it renders an empty-plot marker (FR-018).
- **House growth stage**: a deterministic visual upgrade level per plot (small house → larger house → multi-storey), derived from existing house-count/population state; scene-rendering only, no new persisted state (FR-019).

## Success Criteria

- **SC-001**: On the Village screen, a player can distinguish grass, paths, trees, and props at a glance, and can still identify every building, house, and villager immediately.
- **SC-002**: After the change, assigned villagers still complete work trips and idle villagers still wander, with no observable change in walking behaviour over a one-minute observation.
- **SC-003**: Buying a house fills the next buildable plot, redraws the settlement scene, and grows the walker count, with zero console errors and zero failed asset requests for the settlement layer (fallbacks aside).
- **SC-004**: The settlement layer adds no per-frame scene rebuilding: the ticker's per-frame work stays limited to walker movement, direction, frame, and smoke.
- **SC-005**: Every asset in the scene has an `ASSETS.md` row with a verifiable source and license, and the chosen variant's download (if any) was re-verified with a real HTTP request before implementation.
- **SC-006**: The Village screen mounts, hides, shows, and unmounts with no console errors and no ticker callbacks after destroy.
- **SC-007**: As house count and population grow, at least one plot renders a larger multi-storey growth-stage house than at start, empty plots remain visibly marked, and every growth-stage asset has an `ASSETS.md` ledger row.

## Acceptance Criteria (programmatic — Playwright DOM/console/network, no screenshots)

These are checkable without screenshots. The implementation phase MUST add or extend the existing village Playwright tests (`tests/` village suite, e.g. the 081 frame-by-frame walk test) to assert:

1. **DOM**: the Village container renders with the existing `role="img"` and `aria-label` (population / jobs / lit houses) unchanged; after a house purchase the aria-label's house and population counts update.
2. **Console**: no console errors and no unhandled rejections during mount, hide/show, and unmount of the Village view.
3. **Network**: every asset request for the settlement layer is base-prefixed (`BASE_URL`-prefixed `/assets/village/...`) and returns 200; a deliberately missing settlement texture falls back without breaking the canvas.
4. **Behaviour**: with one assigned villager per job, a walk frame is observed (existing 081 pattern) and a work-trip entry/exit is observed (existing 080 pattern); walker count follows house count after a purchase.
5. **Performance guard**: the ticker does not rebuild the ground per frame — assertable by instrumenting `draw()` calls in a test (one call per signature change, not per frame) or by confirming walker-only state changes between frames.
6. **Ledger**: `ASSETS.md` contains a row for every file under `public/assets/village/` (scriptable diff of file list vs ledger rows).

## Assumptions

- The owner picked **Variant C** on 2026-12-24 (with corrections); the approval gate is closed and planning is in progress. Assets are still not downloaded into the repo and no code is written until the implement step.
- The existing Charcoal Forge palette remains the visual identity; the approved Variant C packs are selected/tinted to sit with it (plan detail, not a spec blocker). (Superseded 2026-12-24: this bullet originally referenced Variant A's Kenney tiles; Variant C is approved.)
- The 640×640 viewport, the `draw()` signature-redraw model, and the `walker.ts` movement model are retained; the settlement layer is additive.
- Download flows for the approved Variant C packs (cozy farm pack, industrial crops) stay reachable at implementation time for re-verification (SC-005); if a source goes down, the file stands on its already-recorded hash and ledger row rather than blocking. (Superseded 2026-12-24: this bullet originally described Variant A's Kenney download flow; Variant C is approved.)
- PixiJS v8 `Assets.load` with per-asset `try/catch` and `BASE_URL` prefixing (the existing pattern) is sufficient for settlement assets; no new PixiJS dependency is needed.

## Out of Scope

- Any engine, store, save, production, assignment, or tick changes; save-version bumps.
- New buildings, new jobs, interiors, weather, day/night, or lighting systems.
- Animation of trees, props, or paths (static settlement detail only).
- Mobile layouts, viewport resizing, or changes to the 640×640 fixed scene.
- Downloading asset packs into the repo during this step (research only).
- Tasks, implementation, and PR — these start only at their own SDD steps (plan is in progress after the 2026-12-24 owner approval).
