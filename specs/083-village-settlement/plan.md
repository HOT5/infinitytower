# Implementation Plan: Village Settlement Scene (Variant C)

**Branch**: `HOT5/083-village-settlement` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Scope decisions (binding for tasks/implement)**:

- **Variant C approved 2026-12-24 with corrections** (spec section "Owner approval and corrections"): cozy CC0 farm pack + verified industrial crops, owner corrections folded into the spec as FR-018 (buildable plots) and FR-019 (house growth stages), FR-006 amended (anchors are layout data), honest lab-exterior fallback recorded.
- **House convention**: Phase 0/1 artefacts (research, data model, contracts, quickstart) are folded into this single `plan.md` — precedent: specs 077–080. No separate `research.md`, `data-model.md`, or `contracts/`.
- **Deviation flag (R3)**: the approved Variant C preview captioned villagers as "cozy pack", but the cozy villager slices (129–132) are single static 16×16 poses. FR-006/FR-012 freeze the existing 4-direction × 4-frame animated villager sheets and the work-trip animation, so **the plan keeps the original animated villager sheets**; the cozy villager slices are not used in-game. If the owner wants cozy villagers instead, the spec must be amended first (animation loss) — not a plan decision.
- **Frontend-design gate (Principle XII)** is scheduled as the first implement task: it finalizes exact coordinates, palette harmony, placeholder labels, and attribution placement. The coordinates in this plan are authored defaults that satisfy the exclusion rules, not final pixels.
- Tests run in CI only per owner policy. Local gates: `npm run typecheck`, `npm run lint`, `npm run build`.

## Summary

Rebuild the 640×640 `VillageView` scene on the approved Variant C composition: grass-tiled ground, three upper sectors (mine / electricity / lab) built from verified industrial crops, a center rest zone with tables and the campfire, dirt paths connecting everything, and a lower settlement band with **12 marked buildable plots** (`content.village.maxHouses`). Houses render as cozy-pack sprites at growth stage 0 and transform into larger original-drawn multi-storey houses at stages 1–2, driven deterministically by the existing `population` and house-count state — **scene-rendering only, zero engine/store/save changes**. All existing behavior is preserved: house purchase fills the next plot, click-to-assign on sectors keeps working, villagers walk and commute on animated work trips (`walker.ts` semantics frozen), every asset class degrades to a drawn fallback, and the ticker stays walker+smoke-only per frame.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, PixiJS v8 (existing)

**Primary Dependencies**: none new — `pixi.js` (existing), assets via existing `Assets.load` + `BASE_URL` pattern (spec assumption, confirmed by 082 fix)

**Storage**: N/A — no save changes; all new scene data is derived from existing `villageView()` state or authored constants

**Testing**: Vitest + existing Pixi-mock harness (`tests/unit/ui/VillageView.test.tsx`, `walker.test.ts`); one ad-hoc Playwright/Chromium script for the network-200 acceptance check (precedent: preview asset verification, commit 2483774). No Playwright suite exists in-repo today; the spec's "village suite" is the Vitest village tests (081 pattern).

**Target Platform**: web (Vite build, GitHub Pages `--base=/infinitytower/` — all asset paths BASE_URL-prefixed per 082)

**Project Type**: single web app (existing structure)

**Performance Goals**: 60 fps on the 640×640 scene; ~500 static sprites + ≤24 walkers + ≤6 smoke puffs; zero per-frame scene rebuilding (SC-004/FR-005)

**Constraints**: fixed 640×640 viewport; no engine/store/save/production changes (spec Out of Scope); no new PixiJS dependency; every asset needs an `ASSETS.md` ledger row with source + license + hash (FR-010, SC-005); CC-BY sources need in-game attribution at implement

**Scale/Scope**: one component rebuild (`VillageView.tsx`), one new pure module (`villageLayout.ts`), coordinate sourcing in `walker.ts`, ~30 asset files, test updates

## Constitution Check

*GATE: passed before Phase 0; re-checked after Phase 1 — no violations, Complexity Tracking empty.*

| Principle | Status |
|-----------|--------|
| I — Spec-Driven | spec.md amended with owner corrections 2026-12-24; this plan follows it; tasks/implement come only at their own SDD steps |
| II — Data-Driven Content | no engine content added; the layout table is UI presentation data in `src/ui/` (like `walker.ts` constants today), not `src/content/` game data |
| III — Decimal Everywhere | no new gameplay quantities; scene coordinates are px numbers (presentation, not ore/credits/costs) |
| IV — Deterministic Engine | engine untouched; no `Math.random()`/`Date.now()` added under `src/engine/`; scene randomness (wander pauses) stays UI-side as today |
| V — Save Versioning | no state change → no save version bump (v20 stays); growth stages and plot occupancy derive from existing persisted state |
| VI — Composable Resolver / no combat | no resolver change; no HP/attack/defence/enemy code; smoke-test combat-regex gate unaffected |
| VII — Honest UX | objectives stay visible (steelworks plot remains on screen, Principle XIII adjacency); no dark patterns; placeholders are honestly labelled |
| VIII — (retired) | n/a |
| IX — Tier Routing | untouched |
| X — Ponytail Minimalism | active at implement: reuse existing `Assets.load`/`draw()`/`Graphics` fallback patterns; one new pure data module; no TilingSprite/bake/particle machinery (R2, R9); `ponytail:` comments resolved via `/ponytail-debt` after implement |
| XI — Extraction Resolver | untouched |
| XII — Frontend-Design Gate | **required**: scheduled as the first implement task (final coordinates, palette, labels, attribution surface) |
| XIII — Visible Goals | steelworks plot and all sectors remain visible; growth is decorative, not a hidden goal |

## Research (Phase 0 — folded per house convention)

### R1 — Single authored layout table; walker semantics frozen

**Decision**: new pure module `src/ui/components/villageLayout.ts` exports `LAYOUT` (all authored geometry: sector rects, doors, anchors, plot cells, path runs, prop positions, spawn point, smoke origin) plus pure derivations (`houseStage`, `STAGE_DISPLAY`). `walker.ts` keeps `wanderPoints`, `workplaceDoor`, and `stepWalker` with **frozen semantics**; their hardcoded coordinates are replaced by `LAYOUT` reads. `VillageView.tsx` imports `LAYOUT` for drawing.

**Rationale**: the spec amendment (FR-006) says anchors move with buildings "via a single authored layout table" — one source of truth for geometry, testable in isolation. `stepWalker`'s internal `workplaceDoor` call keeps working with the new doors via a pure→pure import; no runtime import cycle (`villageLayout.ts` imports nothing).

**Alternatives considered**: (a) keep coordinates hardcoded in `walker.ts` — rejected: two sources of truth, spec forbids; (b) pass layout into `stepWalker` as a parameter — rejected: signature churn through the frozen movement machine and its tests; (c) move `wanderPoints`/`workplaceDoor` into `villageLayout.ts` — rejected: no benefit over keeping them where their tests live.

### R2 — Ground: 400 static grass sprites, no tiling machinery

**Decision**: render the ground as a 20×20 grid of 32 px cells (400 sprites) sharing two textures — `slice-034` (base grass) and `slice-035` (variant) placed by the preview's proven pattern `(x*7+y*13) % 13 === 0` → variant. Sprites are `scale = 2` (16 px native tiles, nearest-neighbour crisp — same as villagers today; Pixi v8 default scaleMode, confirmed by existing ×2 villager rendering). Built once per `draw()`, static thereafter.

**Rationale**: reproduces the approved preview's speckled ground exactly; 400 sprites sharing ≤2 sources batch cleanly; zero per-frame cost (SC-004).

**Alternatives considered**: `TilingSprite` — rejected: one texture only, loses the speckle variant; baked `RenderTexture`/`cacheAsTexture` — rejected: machinery for a problem not measured (YAGNI; noted as the upgrade path if `draw()` cost ever matters).

### R3 — Villagers keep the original animated sheets

**Decision**: the 16 original villager sheet files (`{job}-{dir}.png`, 4 dirs × 4 frames, animation baked in sheets) stay as-is; cozy slices 129–132 are not used in-game (see deviation flag above).

**Rationale**: FR-006 freezes frame/direction animation and the 080 work-trip behaviour; cozy slices are static single poses (ledger-verified). Owner correction #4 keeps "villagers walk, work trips animate".

**Alternatives considered**: cozy static villagers — rejected: kills the animation the spec freezes; would need a spec amendment and owner re-approval first.

### R4 — House growth: stage formula, per-stage sprites, unified lit glow

**Decision**: per-plot stage is a pure function of existing state:

```
houseStage(population, index, starterPopulation) =
  clamp(floor((population − starterPopulation − index) / 6), 0, 2)
```

with `starterPopulation = 2` (`content.village`), divisor 6 (one stage per 6 arrivals past the previous plot's threshold), and per-index stagger 1 (plot *i* upgrades later than plot *i−1*). Example thresholds: plot 0 → stage 1 at pop 8, stage 2 at pop 14; plot 11 → stage 1 at pop 19, stage 2 at pop 25 (max population 26 = 2 + 12×2 beds, so every plot can reach stage 2). Display sizes: stage 0 = cozy `slice-128` (80×96 native) at scale 0.5 → 40×48; stage 1 = new original drawn house 56×68; stage 2 = new original drawn multi-storey house 60×80. Lit state (`i < litHouses`) renders as a warm-glow `Graphics` overlay (small rect + soft circle, existing lit-window colour family) on top of **any** stage sprite — no per-stage lit art, no CC0 derivative.

**Rationale**: FR-019 requires growth tied to population growth, deterministic from existing state, scene-rendering only. The staggered formula makes houses transform gradually as the village grows instead of in one artificial wave, and needs zero new persisted state (FR-013).

**Alternatives considered**: global house-count thresholds — rejected: owner said "as population grows"; all houses would upgrade simultaneously. Per-house persisted level — rejected: new save state violates FR-013/FR-019 and the no-migration constraint.

### R5 — Buildable plots: 12 authored cells, purchase fills the next

**Decision**: `LAYOUT.plots` is an authored array of 12 cells (72×84 px each), two staggered rows in the lower settlement band (defaults: row A y=452, row B y=552, x = 44 + i×96 per row). A plot is **occupied** iff `index < villageView().houses` (purchase fills the next plot — existing `buyHouse` mechanics untouched); occupied plots render the house sprite for their stage; empty plots render a dashed-rect marker `Graphics` (the preview's placeholder visual language — visibly distinct from bare ground, FR-018). A consistency test asserts `LAYOUT.plots.length === content.village.maxHouses`.

**Rationale**: FR-018 requires one plot per house the village can own, visible where houses will be built, with purchase filling the next plot. Authored cells keep exclusion rules (paths/trees/props never intersect plots) pure-testable.

**Alternatives considered**: reuse the old 6-column house grid — rejected: it collides with the approved layout's path columns and band structure. Scattered procedural plots — rejected: untestable and a gate-tuning burden for no visual gain.

### R6 — Sectors replace single-building sprites; steelworks/campfire/smoke/spawn relocate

**Decision**: the three workplaces become sector groups from industrial crops (mine: elevator + grid + frame + hazards + rocks; power: plant + cooling tower; lab: labelled placeholder shell + equipment crops), each with a per-sector transparent interactive `hitArea` rect preserving click-to-assign (`eventMode 'static'`, `cursor 'pointer'`, same dispatch as today). The old `engine-house`/`mine`/`lab` textures stop loading (files stay on disk, ledger rows remain — harmless, recorded). Relocations, all authored in `LAYOUT`: **steelworks plot** moves to the corridor rect between upper sectors and rest plaza (~270,190,100×60 — its old position 270,40 collides with the power sector); **campfire** keeps its original sprite, moves into the rest plaza beside the tables (the wander tag stays `"campfire"` — internal name, meaning "rest-zone social point"; renaming the tag would churn `pickTarget` and tests for zero gain); **walker spawn** moves from (320,560) to the plaza centre; **smoke origin** moves from the engine-house chimney to the power-plant chimney (`LAYOUT.smokeOrigin`, authored at implement under the gate); smoke despawn threshold adapts to the new origin. Smoke semantics frozen: spawn only while `running` (staffed generators, not starved), max 6, rise + grow per frame.

**Rationale**: sectors are the approved composition; relocation keeps every existing behaviour (assign, trips, smoke-when-running) while resolving the preview-proven collisions.

**Alternatives considered**: keep old building sprites alongside sectors — rejected: double workplaces, visual clash. Rename the campfire tag — rejected: churn without benefit.

### R7 — Asset integration: verbatim copies, ledger rows, attribution

**Decision**: copy 17 cozy slices + 11 industrial crops **verbatim** (original filenames, zero renaming — the ledger maps 1:1) into `public/assets/village/settlement/`; load them in `VillageView` via the existing `assetPath = BASE_URL + path` pattern and per-asset `try/catch` into the `textures` map. Two new original-drawn house sprites (`house-stage1.png`, `house-stage2.png`) go to `public/assets/village/houses/`. `public/assets/village/ASSETS.md` gains a row per new file (source pack/page, author, license, SHA-256); rows reuse the hashes already recorded in the preview ledgers. CC-BY sources (TBS power plant/cooling tower, industrial pack) get **in-game attribution** — candidate surface: a small credit line in `VillagePanel` (DOM, accessible); the frontend-design gate confirms placement. Note: cozy slices 023 and 049 share one hash (identical tile) — copy `slice-049.png` once and use it for both path roles.

**Rationale**: FR-010/SC-005 require a ledger row per file and re-verification of chosen downloads at implement; verbatim copies keep provenance traceable; the existing load pattern is proven (082 fixed the BASE_URL bug).

**Alternatives considered**: role-renamed files — rejected: breaks 1:1 ledger traceability. Loading from `previews/` — rejected: previews are not shipped app assets.

### R8 — Per-class fallback matrix (FR-008)

**Decision**: every asset class degrades independently; the village never goes blank:

| Class | Fallback when texture missing |
|-------|------------------------------|
| Grass tiles | single flat ground rect (existing dark base colour) |
| Sector crops | dashed labelled placeholder rect per sector + interactive hitArea (assign still works) |
| House sprite (any stage) | rect house with yellow lit window (existing pattern) + glow overlay still applies |
| Decorative (trees, rocks, fences, water, paths) | silently skip — scene stays playable |
| Campfire / steelworks | existing circle/rect fallbacks (unchanged) |
| Villager sheets | existing coloured-rect walker fallback (unchanged) |

**Rationale**: extends the proven per-asset try/catch pattern; acceptance criterion 3 (deliberately missing texture falls back without breaking the canvas) is testable per class in the Pixi-mock suite.

**Alternatives considered**: all-or-nothing fallback — rejected: one bad file would blank the whole settlement.

### R9 — Performance: static scene, frozen ticker

**Decision**: `draw()` rebuilds the whole scene only on signature change (signature unchanged: `[houses, litHouses, stokers, miners, researchers, idle, population]` — stages depend on population, plots on houses, glow on litHouses, so redraw cadence is unchanged: ~every arrival/purchase). The ticker keeps touching only walkers (movement/direction/frame) and smoke (FR-005/SC-004). ~500 static sprites share ≤30 textures — Pixi v8 batches them; no per-frame allocation in the ticker.

**Rationale**: matches the existing draw/ticker split; 400-sprite ground is static and batched.

**Alternatives considered**: incremental scene diffing — rejected: premature; `draw()` runs at arrival cadence (~30 s), not per frame. Baked ground — see R2 ceiling note.

### R10 — Placeholders: lab exterior and tables

**Decision**: the lab sector renders as a dashed-outline shell `Graphics` + small static `Text` label ("LAB — placeholder sprite") plus its four equipment crops; the rest-zone tables render as simple drawn table shapes (the preview's `tableSVG` language: top + legs) + one small shared `Text` label ("tables — placeholder"). Both are original art (no CC0 derivative), ledger rows recorded as drawn placeholders, per FR-017 and the honest-fallback ruling in the spec's approval section. Labels use the placeholder colour family from the preview.

**Rationale**: no verified pixel-art top-down lab exterior exists (spec evidence table: three CC0 near-misses hashed, none adopted); owner's correction #1 says record that and keep a drawn placeholder. "Clearly labeled" is satisfied in-game by the static Text labels.

**Alternatives considered**: shipping without labels — rejected: FR-017 requires clearly labeled. Hiding the placeholders — rejected: dishonest scene. Adopting a near-miss CC0 asset — rejected: style clash recorded in the spec.

## Data Model (Phase 1 — folded)

No persisted state changes. All scene entities derive from existing state or authored constants:

| Entity | Shape | Source |
|--------|-------|--------|
| `LAYOUT` | pure constant: `{ cell, sectors: { mine, power, lab } (each { rect, door, anchor }), steelworks: { rect }, rest: { plaza: { rect }, tables: {x,y}[], campfire: {x,y} }, plots: {x,y,w,h}[12], paths: rect[], trees/rocks/fences/water: cell refs, spawn: {x,y}, smokeOrigin: {x,y} } }` | authored in `villageLayout.ts` |
| Plot occupancy | `occupied(i) = i < villageView().houses` | existing state, read-only |
| House growth stage | `houseStage(population, index, starterPopulation) → 0\|1\|2` (R4 formula) | existing state, pure function |
| `STAGE_DISPLAY` | `[{ w:40, h:48 }, { w:56, h:68 }, { w:60, h:80 }]` | authored constant |
| `WanderPoint` | unchanged shape (`x, y, tag: "anchor"\|"campfire"\|"house"\|"ground"`) | `walker.ts`, coordinates now from `LAYOUT` |
| Walker / trip state | unchanged (phases, cooldowns, frames) | `walker.ts` frozen |

**State transitions**: plot empty → occupied on house purchase (redraw via unchanged signature); stage 0 → 1 → 2 when population crosses the plot's thresholds (redraw, sprite swap only); lit window glow toggles with `litHouses`. No new transitions, no engine involvement.

## Contracts (Phase 1 — folded)

| Contract | Rule |
|----------|------|
| `villageLayout.ts` | pure module: no imports (not even type imports), no Pixi, no RNG; exports `LAYOUT`, `houseStage`, `STAGE_DISPLAY`; every rectangle/point in scene px within 0–640 |
| `walker.ts` | `stepWalker`/`wanderPoints`/`workplaceDoor` signatures and semantics frozen (FR-006); coordinates sourced from `LAYOUT` only; no behaviour change to phases, pauses, cooldowns, frame cycling |
| Exclusion rules (pure, testable) | no plot cell intersects any path run, tree, rock, fence, or water cell; every door/anchor lies on open ground outside all footprints; ground-grid wander points never fall inside sector rects, steelworks, campfire, or occupied plots; `LAYOUT.plots.length === content.village.maxHouses` |
| `VillageView` integration | existing `Assets.load` + per-asset try/catch + `BASE_URL` pattern extended to settlement files; `draw()` rebuilds only on signature change; ticker walks + smoke only; cleanup destroys all created display objects (no shared-texture destroy) |
| Interaction | sector hitAreas dispatch the same assign actions as today; house plots and decorative props are non-interactive (`eventMode 'none'` / no listeners) |
| Asset ledger | every file under `public/assets/village/` has an `ASSETS.md` row (source, author, license, hash); scriptable diff test (acceptance criterion 6) |
| Attribution | CC-BY sources credited in-game (VillagePanel credit line, gate-confirmed) + ledger rows |
| Fallbacks | per-class matrix (R8); a missing texture never throws, never blanks the scene, never breaks assignment |

## Project Structure

### Documentation (this feature)

```text
specs/083-village-settlement/
├── spec.md              # amended 2026-12-24 (owner corrections folded in)
├── checklists/requirements.md
└── plan.md              # this file (Phase 0/1 folded per house convention)
```

### Source Code (repository root)

```text
src/ui/components/
├── VillageView.tsx        # touched — scene rebuild on LAYOUT (sectors, plots, ground, glow)
├── walker.ts              # touched — coordinates sourced from LAYOUT; semantics frozen
└── villageLayout.ts       # NEW — pure authored layout table + houseStage + STAGE_DISPLAY

public/assets/village/
├── settlement/            # NEW — 17 cozy slices + 11 industrial crops, verbatim copies
├── houses/
│   ├── house-stage1.png   # NEW — original drawn, 56×68
│   ├── house-stage2.png   # NEW — original drawn multi-storey, 60×80
│   └── (house-a/b/c-*.png stay on disk, unused, still ledgered)
└── ASSETS.md              # touched — row per new file

tests/unit/ui/
├── villageLayout.test.ts  # NEW — pure: stage thresholds, plot count, exclusion rules
├── walker.test.ts         # touched — coordinate assertions follow LAYOUT; semantics tests unchanged
└── VillageView.test.tsx   # touched — Pixi-mock extended: plots, stage swap, glow, fallbacks, draw-cadence guard
```

**Structure Decision**: existing single-app layout; one new pure module beside its consumers (`walker.ts`), assets under the existing `public/assets/village/` tree, tests in the existing `tests/unit/ui/` suite.

## Scene Layout (authored defaults — finalize at the frontend-design gate)

640×640 px, 32 px cell grid (cell origin (0,0); `PX(n) = 32n`):

- **Upper sectors, y 12–184**: mine (elevator ~128,12 64×65; grid ~24,60 66×63; frame ~8,116 48×49; hazards ~60,140 + 96,152; rocks around cells [0,3],[1,4],[2,1],[3,2],[4,3],[5,4]); power (plant ~232,20 160×113; cooling tower ~392,64 56×52; smoke origin at the plant chimney); lab (placeholder shell ~452,20 156×76 + labelled; equipment ~456,112 / 528,124 / 576,100 / 456,160).
- **Corridor, y 184–256**: steelworks plot ~270,190 100×60 (moved from 270,40 — collision with power sector), visible, non-clickable, existing stroke-rect fallback.
- **Rest plaza, y 256–384** (cells x6–13, y8–11): pebble/dirt path row; 3 drawn tables (~196,264 / 324,264 / 260,336) + shared placeholder label; campfire ~392,300 (original sprite); spawn point ~320,320.
- **Paths**: dirt runs connecting plaza → settlement through the inter-plot gap columns (defaults x≈128 and x≈512, y 384–632 — gap centres between plot columns, so paths never intersect any plot cell); sector access runs from the plaza row up to each sector door (y 184–256 corridor).
- **Lower settlement, y 432–640**: 12 plots, cell 72×84, row A y=452, row B y=552, x = 44 + i×96 (i 0–5 per row); houses centred in cells at `STAGE_DISPLAY` sizes; empty plots = dashed marker rects; fence runs and trees only in boundary/gap positions (never on plots or paths).
- **Water pond**: upper-left cells [1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2],[1,3] (preview-proven).
- **Ground**: full-bleed 20×20 grass grid under everything (R2).

Exact pixels, palette harmony with the Charcoal Forge identity, marker style, and label wording are finalized by the frontend-design gate; the rules above (exclusion, bands, gap-column paths) are binding and tested.

## Asset Integration

**Copy list** (from `previews/083-variants/`, verbatim filenames → `public/assets/village/settlement/`):

- Cozy farm pack (CC0, 17 files): `slice-034` base grass, `slice-035` grass variant, `slice-040` pond water, `slice-049` dirt path (also serves the 023 pebble role — identical hash), `slice-107` fence run, `slice-111` fence post, `slice-116/117/118/119` trees, `slice-120/121/122/123/124/126` rocks, `slice-128` house (80×96).
- Industrial crops (11 files): `tbs-power-plant`, `tbs-cooling-tower` (CC-BY — attribution required), `mine-elevator`, `mine-grid`, `mine-frame-red`, `mine-hazard-a`, `mine-hazard-b`, `lab-hazard-machine`, `lab-console`, `lab-vial-machine`, `lab-panel`.
- New original art (2 files → `public/assets/village/houses/`): `house-stage1.png` (56×68), `house-stage2.png` (60×80 multi-storey) — drawn at implement in a palette harmonizing with the cozy grass; ledger rows as original.

**Ledger**: `public/assets/village/ASSETS.md` gains one row per new file — source page, author, license, SHA-256 (cozy hashes already recorded in the preview ledger; industrial crops carry their verified-pack hashes from `previews/083-variants/assets-industrial/ASSETS.md`). SC-005: chosen downloads re-verified with a real HTTP request before implement merges.

**Attribution**: in-game credit line for the two CC-BY sources (VillagePanel surface candidate; gate confirms) — spec FR-017 obligation.

## Tuning (presentation constants — authored in `villageLayout.ts`)

| Constant | Default | Note |
|----------|---------|------|
| Stage divisor | 6 arrivals per stage | R4 formula |
| Stage stagger | 1 population per plot index | offsets plot thresholds |
| Stage display sizes | 40×48 / 56×68 / 60×80 | cell 72×84 fits all |
| Plot cell | 72×84 | row A y=452, row B y=552 |
| Grass variant pattern | `(x*7+y*13) % 13 === 0` | preview-proven speckle |
| Ground grid | 80 px step, x 40–600 / y 40–600 | unchanged from walker.ts |
| Glow overlay | warm rect + soft circle, lit-window colour family | gate refines |

No gameplay tuning changes — all constants are presentation-side.

## Integration Procedure (for tasks/implement)

1. `/frontend-design` gate first (Principle XII): final coordinates, palette, marker/label style, attribution surface.
2. Copy assets (R7 list) + draw the two house sprites + write ledger rows; re-verify downloads (SC-005).
3. Create `villageLayout.ts` (LAYOUT + houseStage + STAGE_DISPLAY); write `villageLayout.test.ts` (stage thresholds, plot count vs `maxHouses`, exclusion rules).
4. Rewire `walker.ts` coordinates to LAYOUT; update `walker.test.ts` coordinate assertions (semantics tests untouched).
5. Rebuild `VillageView.tsx` draw(): ground grid → paths/water/props → sectors (+hitAreas) → steelworks → rest zone → plots/houses (+glow) → campfire → walkers; extend asset loading; move smoke origin/spawn; keep ticker + cleanup semantics.
6. Extend `VillageView.test.tsx` (Pixi mock): plot markers, purchase fills next plot, stage swap at thresholds, glow on lit, fallback matrix, draw-cadence guard (one `draw()` per signature change), aria-label updates after purchase.
7. Ledger diff check (file list vs `ASSETS.md` rows) + ad-hoc Playwright network-200 script (acceptance criterion 3).
8. Gates: typecheck, lint, build; CI runs the suite. `/ponytail-debt` after implement.

## Test Strategy

| Layer | File | Coverage |
|-------|------|----------|
| Pure layout | `tests/unit/ui/villageLayout.test.ts` (new) | stage formula exact thresholds + clamping + monotonicity; `plots.length === maxHouses`; exclusion rules (plots vs paths/props, doors/anchors on open ground, ground-grid points vs footprints); LAYOUT bounds within 640×640 |
| Walker purity | `tests/unit/ui/walker.test.ts` (touched) | all movement/trip/pause/frame semantics unchanged; coordinate assertions follow LAYOUT; 081 frame-by-frame walk pattern preserved |
| Scene (Pixi mock) | `tests/unit/ui/VillageView.test.tsx` (touched) | 12 markers when houses<12; purchase fills next plot + aria-label update; stage sprite swap on population thresholds; glow when lit; per-class fallbacks (missing texture → no throw, assign still dispatches); sector click-to-assign; draw() called once per signature change not per frame (SC-004); mount/hide/unmount clean (SC-006) |
| Network | ad-hoc Playwright/Chromium script | every settlement asset request BASE_URL-prefixed and 200 (acceptance criterion 3); precedent: commit 2483774 |
| Ledger | script/test | file list under `public/assets/village/` vs `ASSETS.md` rows (acceptance criterion 6, SC-005) |

Local gates: typecheck + lint + build. Full suite in CI only (owner policy).

## Risks & Mitigations

| Risk | Mitigation |
|------|------------|
| Coordinate collisions (paths × plots × props) as the gate tunes pixels | exclusion rules are pure tests, not eyeballing; gap-column path principle documented |
| Stage formula drift (thresholds unreachable at max population) | pure test pins thresholds against `starterPopulation`/`maxHouses`/beds math; plot 11 stage-2 at pop 25 ≤ max 26 |
| Fallback gaps leave a blank or unclickable sector | per-class matrix (R8) + mock test per class; sector hitAreas independent of crop textures |
| Performance regression from ~500 sprites | static build once per draw; ≤30 shared textures batch; ticker untouched; draw-cadence test guards SC-004 |
| CC-BY attribution missed | ledger rows + in-game credit line are implement tasks; ledger diff test enforces rows |
| Scope creep into gameplay | engine/store/save untouched by construction (Out of Scope); layout module is pure UI data; no signature changes |
| Pixel-art blurriness at scale 0.5 / ×2 | nearest scaleMode (Pixi v8 default, proven by existing ×2 villagers); half-scale house is preview-approved |

## Verification (quickstart — folded)

```bash
npm run typecheck && npm run lint && npm run build   # local gates
npx vitest run tests/unit/ui/villageLayout.test.ts   # pure layout/stage/exclusion
npx vitest run tests/unit/ui/walker.test.ts          # frozen semantics, new coordinates
npx vitest run tests/unit/ui/VillageView.test.tsx    # scene behaviour under Pixi mock
npm run dev                                          # manual: buy houses → plots fill → stages grow as population rises; assign villagers → trips animate; smoke from power plant when running
```

Expected: no console errors; settlement layer fully BASE_URL-prefixed; ticker walker+smoke only; ledger diff clean.

## Out of Scope

Everything in the spec's Out of Scope section stands: engine/store/save/production/tick changes, new buildings/jobs/interiors/weather/day-night, animated props, mobile/resize, asset downloads during planning, tasks/implement/PR (they start at their own SDD steps). Additionally: cozy villager slices (R3), `TilingSprite`/bake/particle machinery (R2/R9), old `house-a/b/c` file deletion (cleanup belongs to a later feature), any save-version work.

## Sequencing for Tasks Step

Suggested story order (tasks.md will formalize): (1) frontend-design gate + asset copy/draw/ledger; (2) `villageLayout.ts` + pure tests; (3) walker rewiring + test updates; (4) `VillageView` rebuild + mock tests; (5) network/ledger checks + gates + `/ponytail-debt`. Each story is independently verifiable with the local gates.

## Extension Hooks

- `before_plan` (mandatory, session gate): **executed and passed** — only this session in working state (self excluded per gate rules); `orca bot work list` reported no live workers.
- `after_plan` (optional): `agent-context.update`, `obsidian-mind.log-plan` — registered but optional; per the skill wording and the 080 precedent they are reported, not executed by this worker (dispatch forbids extra side effects beyond the plan commit).

```text
## Extension Hooks

**Optional Hook**: agent-context
Command: `/speckit-agent-context-update`
Description: Record the processed plan path and feature context.

Prompt: Update the agent context with specs/083-village-settlement/plan.md (Variant C approved; scene rebuild planned).
To execute: `/speckit-agent-context-update`

**Optional Hook**: obsidian-mind
Command: `/obsidian-mind-log-plan`
Description: Log the plan to the owner's mind store.

Prompt: Log plan 083-village-settlement (Variant C settlement scene).
To execute: `/obsidian-mind-log-plan`
```

## Complexity Tracking

No Constitution Check violations — table intentionally empty.
