# Phase 0 Research: Forest Trees — Multi-Direction Fall & Density

All Technical Context unknowns resolved during planning; no NEEDS CLARIFICATION remained.

## R1. How do fall directions reach the renderer?

- **Decision**: Reuse the existing `CedarShape.ux/uy` fall-vector plumbing; inject the assigned vector in `ForestScene.treeShape()` only during `fall`/`bounce`/`down` phases.
- **Rationale**: `forestSceneArt.ts` already projects any horizontal vector — at `angle = π/2` the trunk tip lands at `x + ux·h`, `y + 0.59·uy·h`, so the adopted set (right `[1,0]`, left `[-1,0]`, diagonal `[-0.72,0.694]`, all unit-length) works with zero math changes. `treeShape()` is the single choke point every falling-tree consumer reads (paint, shadow, creak/land particle anchors), so one injection covers all of them.
- **Alternatives considered**: (a) authoring `ux/uy` per roster entry — rejected because `ux/uy` also shapes the standing pose (hero's `[1,-0.08]` is visible standing) and FR-003 freezes standing appearance; (b) mirroring via `ctx.scale(-1,1)` — rejected: flips bark shading/highlights and breaks the pixel-art light direction; (c) rotating the whole scene per tree — rejected: no such seam exists and it would violate the no-refactor constraint.

## R2. How is per-tree direction assigned deterministically?

- **Decision**: `fallDir(shape) = FALL_DIRS[treeSeed(shape) % 3]`, where `treeSeed(x,y) = Math.floor(x·853 + y·43)` is the hash already used for audio pitch variance — moved into `forestSceneArt.ts` so one formula serves both.
- **Rationale**: FR-002 demands seeded, placement-derived, stable across sessions and regrowths. The hash exists, is pure, and needs no persistence (scene is presentational; trees live in a `useRef`, never serialized — confirmed no save impact). Coordinator adopted the three-vector set as-is.
- **Alternatives considered**: (a) per-strike cycling — rejected by spec Assumptions (direction must be a stable tree identity, SC-001); (b) explicit per-entry direction field on roster entries — rejected as more data surface for the same result; recorded as the ponytail upgrade path if hash coverage ever fights authored placement (it does not for this roster — validated coverage: all 3 residues appear among band trees).
- **Validation**: hand-computed + scripted check (2026-12-26) over the authored 26-tree roster: band residues cover {right, left, diagonal}; every band tree's hash direction keeps its fallen trunk + 0.15h margin inside the 500×500 square.

## R3. Where do the ≥24 trees go without breaking the composition?

- **Decision**: Extend the declarative `BACKDROP_TREES` roster by 14 `shape(x, y, h, r)` entries with default standing vector, authored against the live tile rules (river `riverY(y) = 207 + 15·sin((y−37)/40) + 0.075y` with ≥56 clearance, path band `168 + 9·sin(x/24)` clear by ≥14, bridge rects at [121,172]/[279,166] clear, trunk separation ≥24, crown margins inside the 400×250 tile, spread across depth bands y ≈ 44–240).
- **Rationale**: FR-005 requires authored deterministic data on land, non-overlapping, crown-margined. The existing painter/layer bake already handles any count and depth-sorts by `y`, so placement data is the whole change. The chosen spots pass all rule checks in one scripted validation pass.
- **Alternatives considered**: procedural placement from `seededRng` — rejected: roster is authored data per FR-005 and the declarative pattern; rejection sampling at runtime — rejected: unnecessary indirection for 14 static entries.

## R4. Tile-edge vs square-edge interpretation for fallen trunks

- **Decision**: standing trees stay inside the authored 400×250 tile (FR-007: extended region stays passive decor); a fallen trunk may cross the tile edge into the passive border provided it stays inside the 500×500 square surface (spec Edge Cases: "room for the fallen trunk inside the 500×500 square surface").
- **Rationale**: FR-006's operative constraint is the square surface; the spec explicitly allows fallen trunks to lie over river/path terrain, and today's rightward falls of band trees already stay well inside both bounds, so no visible behavior class changes. The canvas clips at 500×500, which is exactly the clipping FR-006 forbids.
- **Alternatives considered**: strict tile containment for fallen trunks — rejected: it would force hero (x=132, h=143) off left/diagonal directions and fight FR-002's band coverage for no visual gain.

## R5. Verification approach

- **Decision**: Playwright text-only — an in-page readout (precedent: 137's canvas pixel digest) exposing roster count, band count, and recent fall directions; scripted harvests at breakpoints 1440/959/470/365 check SC-001–SC-004; visual sanity via subagent text verdict; gates typecheck/lint/test; zero comments in diff.
- **Rationale**: owner no-screenshot rule; SC-002/SC-003 are DOM/attribute measurable; direction variety needs the animation's own state, which the readout exposes as text.
- **Alternatives considered**: pixel-diff assertions on canvas — rejected as heavier than the readout and against the text-only rule.