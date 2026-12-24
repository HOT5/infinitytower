# Feature Specification: Village Art Assets — Licensed Open-Source Pixel Art (Item 78)

**Feature Branch**: `HOT5/sturgeon` (specify step only; no implementation, no download, no PR in this step)

**Created**: 2026-12-24

**Status**: Draft

**Input**: Item 78 — "Village art assets: licensed open-source pixel art (houses, mine, lab, production, villagers)". Research open-source pixel-art sources (OpenGameArt, itch.io CC0/CC-BY packs, Kenney.nl, Liberated Pixel Cup, Openclipart) and specify the asset set for the village view. 2D top view only (no 3D). npm only (no pnpm).

## Background

The village view shipped in features 076/077 (`src/ui/components/VillageView.tsx`) renders a 640×640 PixiJS scene from **procedural rectangles**: flat-colour boxes for the engine house, mine entrance, lab, Steelworks plot, campfire, and houses, plus 14×14 colour squares for villagers (`VillageView.tsx:55-103`). It is readable but not beautiful, and the owner wants real pixel-art sprites.

Verified against this branch:

- **Scene contract**: top-down 640×640 canvas, background `0x12151d`, ground `0x1e232e` (`VillageView.tsx:41,53`). Buildings are placed in fixed slots (engine house 80×60 at x=80,y=100; mine 90×60; lab 80×60; houses 60×44 in a 6-wide grid) and villagers walk to job anchors (stoker/miner/researcher/idle) — art must drop into these slots without changing anchors, counts, or behaviour (076/077).
- **Palette in use**: charcoal ground `#12151d` / `#1e232e`, brown engine house `#3a2f1e`, slate `#2a3040`, amber lit windows `#f2b135`, campfire orange `#e8873a`, villager tints idle `#8b93a4`, stoker `#e8873a`, miner `#f2b135`, researcher `#6ea8fe`. The **Charcoal Forge** palette below codifies these as the target for all new art.
- **No assets exist yet**: `public/` contains only `fonts/`; there is no `public/assets/` tree and no license ledger.
- **Research status**: live source pages were unreachable from the worker environment on 2026-12-24 (OpenGameArt and Kenney.nl returned 403, Liberated Pixel Cup DNS failed). Source licenses below are recorded from established knowledge and **must be re-verified against the source page at download time** (FR-010); no pack is approved by this spec alone.

This feature is an **asset acquisition/specification** feature only: it defines what art is needed, where it comes from, what license it must carry, and where it lives. Downloading, integrating, and rendering sprites is the next step (plan/tasks/implement), not this one.

## Scope decisions (resolved here — flagged for owner visibility)

1. **Top view only, one consistent style.** All sprites are 2D top-down pixel art in the Charcoal Forge palette. No 3D, no isometric, no side-view art mixed in — a single pack (or one style) per asset class, never a collage of styles.
2. **Licensed open source first; original drawing is the fallback, not the plan.** Preferred order: (a) one CC0 pack that covers the whole set; (b) CC-BY packs with attribution recorded; (c) if no suitable licensed set is found after checking all five sources, draw the set originally (owner's explicit alternative). CC-BY-SA (e.g. Liberated Pixel Cup) is last resort only, because share-alike terms complicate the game's own license — see Research.
3. **CC0 preferred, CC-BY acceptable with attribution, nothing else.** GPL, CC-BY-NC, "free for personal use", paid, and unknown licenses are rejected outright. Every accepted asset gets a row in the license ledger (`ASSETS.md`) before it is used.
4. **Static buildings, animated villagers.** Buildings are single-frame PNGs (lit/unlit window variants where the view needs them). Villagers need walk animation: 4 frames per direction is the target, 2 frames minimum; a single static sprite with a bob is the degraded fallback, not the goal.
5. **Native pixel resolution, scaled up.** Buildings authored at 64×48 or 96×64 px, villagers at 16×16 or 24×24 px; the view renders them at integer scale (×2 for villagers, ×1–×2 for buildings) so pixels stay crisp. No pre-scaled blurry exports.
6. **Assets live in `public/assets/village/`, ledger beside them.** One directory per asset class (`houses/`, `buildings/`, `villagers/`, `props/`), plus `public/assets/village/ASSETS.md` as the license ledger. No asset is committed without a ledger row.
7. **No gameplay change.** This spec changes only art. Anchors, slot positions, job counts, lit/unlit derivation, and the DOM `+`/`−` fallback from 076/077 are untouched; the art step replaces rectangles with sprites and nothing else.
8. **No combat, no countdowns, no buried goals** in art or copy (standing Constitution XI/XIII). Villagers carry job tools (shovel, pickaxe, flask) as markers only — never weapons.

## Research — candidate sources (verify license at download)

| Source | License (known) | Fit for this set | Verdict |
|---|---|---|---|
| Kenney.nl | CC0 (all packs) | Strong: large CC0 2D/top-down packs, consistent style, houses/props/characters available; exact pack for this set to be confirmed at download | **First choice** — CC0 removes attribution burden; check for a top-down village/house pack and a top-down character pack with walk frames |
| itch.io (CC0 / CC-BY packs) | Per-pack: CC0, CC-BY, or other | Strong breadth: many pixel-art village packs; license varies per pack and must be read on the pack page, not assumed from search tags | **Second choice** — filter strictly to CC0/CC-BY; reject NC, paid, and "free for personal use" packs |
| OpenGameArt.org | Per-asset: CC0, CC-BY, CC-BY-SA, GPL, etc. | Good for individual buildings/characters, but mixing assets risks style drift; per-asset license check is mandatory | **Gap-filler only** — use only if a single pack leaves a gap (e.g. mine entrance), and only CC0/CC-BY |
| Liberated Pixel Cup | CC-BY-SA 3.0 | Excellent character sprites and walk animations, but side-view 32×32 oriented; top-down fit is poor and share-alike terms are a last resort | **Fallback for villagers only** if no top-down CC0/CC-BY character set exists; owner approval required before use |
| Openclipart | Public domain / CC0 | Mostly vector clip art, not pixel art; no top-down building sets | **Rejected** for this set — noted for completeness only |

**Honest limitation**: no source was browsable from the worker on 2026-12-24, so no specific pack name is endorsed here. The download step MUST record, for each accepted pack: source URL, author, license text as shown on the source page, and download date in `ASSETS.md`. A pack whose license cannot be confirmed on its source page is rejected, however good it looks.

**Drawn fallback**: if none of the five sources yields a suitable top-down set, the set is drawn originally in Charcoal Forge. Drawn assets are marked `Original` in the ledger with author and date; they must meet the same style, size, and palette requirements as licensed art, and the first drawn asset is shown to the owner for style approval before the rest are drawn.

## Target art style — Charcoal Forge

- **View**: 2D top-down. Buildings read from above (roof, chimney, entrance marker visible); villagers read as top-down figures with a visible head and shoulders.
- **Palette** (codified from the shipped view; new art MUST use only these hues, lit variants brighter, unlit darker):

  | Role | Hex | Used for |
  |---|---|---|
  | Charcoal ground | `#12151d`, `#1e232e` | ground, shadows |
  | Slate | `#2a3040`, `#3a4556` | mine, unlit buildings |
  | Forge brown | `#3a2f1e`, `#5a4a22` | engine house, roofs, wood |
  | Amber lit | `#f2b135` | lit windows, miner tint |
  | Campfire orange | `#e8873a` | campfire, stoker tint |
  | Steel blue | `#24365e`, `#6ea8fe` | lab, researcher tint |
  | Idle grey | `#8b93a4` | idle villager tint |

- **Pixel discipline**: hard pixels, no anti-aliasing, no gradients beyond 2–3 shade steps per material, 1–2 px outlines in a darker shade of the same hue. One light direction (top-left) across the whole set.
- **Mood**: cosy coal-era settlement — warm lit windows against dark charcoal ground; quiet when unpowered. No combat imagery, no weapons, no horror.

## Required asset list

| # | Asset | Variants / frames | Native size | Notes |
|---|---|---|---|---|
| 1 | House | 3 variants (A/B/C, differing roof shape and window count) | 64×48 | Covers all 12 house slots by cycling variants; each variant in lit and unlit window states (6 files) |
| 2 | Engine house (production) | 1, plus chimney-smoke prop (optional) | 96×64 | Stoker workplace; smoke only when generators run (existing behaviour) |
| 3 | Mine entrance | 1 | 96×64 | Miner workplace; cart/track detail allowed |
| 4 | Lab | 1 | 96×64 | Researcher workplace; flask/pipe detail allowed |
| 5 | Campfire / camp | 1 | 48×48 | Idle anchor; flame state optional |
| 6 | Steelworks plot | 1 empty-plot marker | 96×64 | Era-goal preview only; no building yet (076 decision) |
| 7 | Villager — idle | 4 walk frames × 4 directions (N/S/E/W) | 16×16 or 24×24 | Base body; job tint/marker added per job (below) |
| 8 | Villager — stoker | walk frames as above, shovel marker | same as 7 | Orange tint `#e8873a` |
| 9 | Villager — miner | walk frames as above, pickaxe marker | same as 7 | Amber tint `#f2b135` |
| 10 | Villager — researcher | walk frames as above, flask marker | same as 7 | Steel-blue tint `#6ea8fe` |
| 11 | Props (optional) | fence, crate, barrel, tree | 32×32 | Only if a chosen pack includes them coherently; never required for the village to read |

Minimum viable set: items 1–9 (houses, three workplaces, campfire, three job villagers). Items 6 and 11 are desirable, not blocking. Total file count target: ≤ 40 PNGs (houses 6, buildings 4, campfire 1, plot 1, villagers 48 frames if 4×4 per job — frame-sheets allowed, see FR-004).

## User Scenarios & Testing

### User Story 1 — Buildings replace rectangles (Priority: P1)

The player opens the village view and sees real pixel-art houses, an engine house with a chimney, a mine entrance, and a lab — all top-down, all in the same charcoal-and-amber palette. Houses glow when lit and go dark when power is short, exactly as before, only now it reads as a village instead of coloured boxes.

**Why this priority**: buildings are the largest visual mass of the scene; without them the view still looks like a placeholder.

**Independent Test**: with a seeded state (1 house lit, 1 house unlit, all workplaces present), the view shows house variant A lit, variant A unlit, engine house, mine, and lab sprites in their existing slots; job counts and lit/unlit derivation unchanged from 076/077. Delivers the building art on its own.

**Acceptance Scenarios**:

1. **Given** 2 houses owned with 1 lit, **When** the view renders, **Then** one house sprite shows lit windows and one shows unlit windows, in the same slots as the current rectangles.
2. **Given** 12 houses owned, **When** the view renders, **Then** all 12 slots show one of the 3 house variants (cycled), none blank.
3. **Given** generators starved, **When** the view renders, **Then** windows are dark and no chimney smoke shows — the same state signals as today, in sprite form.
4. **Given** the Steelworks plot, **When** the view renders, **Then** an empty-plot marker shows (no building), keeping the era goal visible.

### User Story 2 — Villagers walk to their jobs (Priority: P1)

Villagers are pixel people, not coloured squares: they walk (animated frames) from the campfire to the engine house, mine, or lab, carrying a shovel, pickaxe, or flask. Idle villagers stay at the campfire. Assigning a villager still moves them instantly in production terms — the walk is cosmetic only.

**Why this priority**: people are the feature's soul (076: "people you can see"); squares undermine it.

**Independent Test**: with a seeded state (1 stoker, 1 miner, 1 researcher, 1 idle), the view shows four distinct villager sprites at the four anchors, each with its job marker and walk animation; DOM `+`/`−` controls still dispatch assignment. Delivers villager art on its own.

**Acceptance Scenarios**:

1. **Given** a stoker assigned, **When** the view renders, **Then** an orange-tinted villager with a shovel walks to the engine house anchor and animates.
2. **Given** a miner and a researcher assigned, **When** the view renders, **Then** amber/pickaxe and blue/flask villagers appear at the mine and lab anchors respectively.
3. **Given** an idle villager, **When** the view renders, **Then** they stay at the campfire anchor.
4. **Given** a villager assigned, **When** the assignment changes, **Then** production changes on the next tick regardless of whether the walk animation has finished (cosmetic only, as in 076 FR-011).

### User Story 3 — Every asset is licensed and recorded (Priority: P1)

Before any sprite is committed, the license ledger proves where it came from: source URL, author, license, and download date. CC0 assets need no attribution display; CC-BY assets carry their attribution in the ledger and in the game's credits. A reviewer can audit the whole set from `ASSETS.md` alone.

**Why this priority**: unlicensed art is a legal risk for a published game; the ledger is the control that prevents it.

**Independent Test**: audit `public/assets/village/ASSETS.md` against the files on disk — every PNG has exactly one ledger row with a CC0/CC-BY (or Original) license and a source URL; no file exists without a row. Delivers the license guarantee on its own.

**Acceptance Scenarios**:

1. **Given** a sprite committed, **When** the ledger is checked, **Then** a row names its source URL, author, license, and date.
2. **Given** a CC-BY asset, **When** the game ships, **Then** its attribution appears in `ASSETS.md` and in the credits.
3. **Given** an asset whose license cannot be confirmed, **When** the download step reviews it, **Then** it is rejected and never committed.
4. **Given** a drawn (original) asset, **When** it is committed, **Then** its ledger row says `Original` with author and date.

### User Story 4 — One style, one palette (Priority: P2)

All sprites look like they belong to the same settlement: same top-down angle, same Charcoal Forge hues, same light direction. A house from the chosen pack and a villager from the same pack sit side by side without a visible seam.

**Why this priority**: a collage of packs from different artists reads worse than the rectangles; consistency is the owner's "beautiful" requirement.

**Independent Test**: render the full village at a seeded mid-game state and inspect — every sprite uses only Charcoal Forge hues, top-down angle, and hard-pixel discipline; no sprite uses a colour outside the palette table.

**Acceptance Scenarios**:

1. **Given** the full asset set, **When** inspected, **Then** no sprite uses a colour outside the Charcoal Forge palette table.
2. **Given** a candidate pack, **When** evaluated, **Then** it is rejected if its style (side-view, isometric, smooth-shaded, 3D-rendered) differs from top-down pixel art.
3. **Given** two packs both pass individually, **When** combined, **Then** the combination is rejected if the styles visibly clash; the set comes from one pack per class or is re-drawn to match.

### Edge Cases

- **Missing sprite**: if a sprite fails to load, the view falls back to the current rectangle placeholder for that slot and the game stays playable (076 FR-011 precedent); the missing asset is logged, never a crash.
- **Frame-count shortfall**: a pack with only 2 walk frames per direction is acceptable (minimum); 1 static frame per direction is the degraded fallback and must be flagged in the ledger as incomplete.
- **Palette clash in a CC0 pack**: if the only suitable CC0 pack uses a brighter palette, recolouring is allowed only where the license permits (CC0 always does; CC-BY does, with attribution) and must be recorded in the ledger as "recoloured to Charcoal Forge".
- **CC-BY-SA candidate**: Liberated Pixel Cup characters are usable only with explicit owner approval (share-alike), and only as a last resort for villagers; buildings must not come from a share-alike source.
- **Scale mismatch**: a pack authored at 32×32 for villagers must be rendered at integer scale ×2 on the 640×640 canvas; non-integer scaling is forbidden (blurry pixels).
- **No combat creep**: job markers are tools (shovel, pickaxe, flask), never weapons; no enemy, HP, attack, or defence imagery anywhere in art or copy.
- **Duplicate work**: if a suitable pack covers houses and villagers, do not draw those classes; drawing is reserved for gaps only.

## Functional Requirements

- **FR-001**: All village sprites MUST be 2D top-down pixel art in the Charcoal Forge palette (table in Target art style), with hard pixels, no anti-aliasing, and one shared light direction. No 3D, isometric, or side-view art.
- **FR-002**: The asset set MUST include: 3 house variants (each lit and unlit), engine house, mine entrance, lab, campfire, Steelworks empty-plot marker, and villager walk sets for idle, stoker, miner, and researcher (job tint + tool marker per job).
- **FR-003**: Villager walk animation MUST have 4 frames per direction (N/S/E/W) as the target and 2 frames per direction as the minimum; a single static frame per direction is the degraded fallback and MUST be flagged in the ledger.
- **FR-004**: Sprites MUST be native-resolution PNGs with transparency: buildings 64×48 or 96×64 px, villagers 16×16 or 24×24 px, props 32×32 px. Frame-sheets (multiple frames in one PNG) are allowed if the sheet's frame grid is recorded in the ledger.
- **FR-005**: Assets MUST live under `public/assets/village/` in per-class subdirectories (`houses/`, `buildings/`, `villagers/`, `props/`), with `public/assets/village/ASSETS.md` as the license ledger beside them.
- **FR-006**: Every committed asset MUST have exactly one `ASSETS.md` row recording: file path, source URL, author, license, download date (or `Original` + author + date for drawn assets), and any recolouring. No asset without a row.
- **FR-007**: Only CC0, CC-BY, and original drawn assets are acceptable. CC-BY-SA is last-resort, villagers only, with explicit owner approval. GPL, CC-BY-NC, paid, "free for personal use", and unconfirmed licenses MUST be rejected.
- **FR-008**: CC-BY attributions MUST appear in `ASSETS.md` and in the game's credits; CC0 assets require no attribution display but MUST still be ledgered.
- **FR-009**: Art integration MUST NOT change gameplay: anchors, slot positions, job counts, lit/unlit derivation, production rates, and DOM `+`/`−` fallback from 076/077 are unchanged; animation remains cosmetic only.
- **FR-010**: Source licenses MUST be re-verified against the source page at download time (worker research on 2026-12-24 could not browse source pages); a pack whose license cannot be confirmed on its source page MUST be rejected.
- **FR-011**: If no suitable licensed top-down set is found across all five researched sources, the set MUST be drawn originally in Charcoal Forge, with the first drawn asset approved by the owner before the rest are drawn.
- **FR-012**: A sprite that fails to load MUST fall back to the current rectangle placeholder for its slot without blocking play or controls.
- **FR-013**: This specify step MUST NOT download assets, write code, or open a PR. Those belong to the plan/tasks/implement steps.

## Key Entities

- **Asset**: a single PNG sprite. Attributes: file path, native size, asset class (house/building/villager/prop), source URL, author, license, download date, recolour flag.
- **License ledger (`ASSETS.md`)**: the audit record for the whole set. One row per asset; CC0/CC-BY/Original only.
- **House variant**: one of 3 house designs, each in lit and unlit window states; cycled across all 12 house slots.
- **Villager job set**: walk frames for one job (idle/stoker/miner/researcher), distinguished by tint and tool marker.
- **Charcoal Forge palette**: the fixed hue table every sprite must use; the style contract for the set.

## Success Criteria

- **SC-001**: The village view renders all required buildings and villager job sets as sprites (no rectangle placeholders) in the existing slots and anchors, with lit/unlit states matching 076 behaviour.
- **SC-002**: Villagers animate walking (≥2 frames per direction, target 4) and carry the correct job tint and tool marker; production never waits for animation.
- **SC-003**: 100% of committed assets have a ledger row with a verified CC0, CC-BY, or Original license; 0 assets with unconfirmed, NC, paid, or share-alike (unapproved) licenses.
- **SC-004**: Every sprite uses only Charcoal Forge palette hues, top-down angle, and hard-pixel discipline — one consistent style across the set.
- **SC-005**: Existing village tests (076/077) continue to pass unchanged; no gameplay, anchor, or save behaviour changes.
- **SC-006**: If the licensed route fails, a drawn set exists with the first asset owner-approved and all assets ledgered as Original.

## Out of Scope

- Downloading, integrating, or rendering sprites (next SDD steps: plan → tasks → implement).
- New buildings, eras, jobs, or gameplay (076/066 scope).
- Side-view, isometric, or 3D art of any kind.
- Sound, UI chrome, and non-village screens.
- Recolouring or editing third-party assets beyond palette adjustment permitted by their license.

## Assumptions

- The five researched sources (Kenney.nl, itch.io, OpenGameArt, Liberated Pixel Cup, Openclipart) are the candidate pool; the download step verifies each pack's license on its source page before use, because source pages were unreachable from the worker on 2026-12-24.
- Kenney.nl packs are CC0 and Liberated Pixel Cup assets are CC-BY-SA 3.0 as established knowledge; both are re-verified at download (FR-010).
- The shipped 640×640 top-down scene, anchors, and slot layout from 076/077 are the integration target; art drops into them without layout changes.
- Charcoal Forge palette values are taken from the shipped `VillageView.tsx` hexes; the palette is a style contract, not a gameplay input.
- npm only (no pnpm) for any tooling in later steps; no new runtime dependency is expected for static PNG assets.
- No owner questions were asked for this specify step; open decisions take the coherent minimal choice recorded in Scope decisions and flagged for owner visibility.
