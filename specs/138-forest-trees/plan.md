# Implementation Plan: Forest Trees — Multi-Direction Fall & Density

**Branch**: `HOT5/138-forest-trees` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

The Forest scene already carries a per-tree fall direction vector (`CedarShape.ux/uy`) through the projection math — today every roster entry uses the default rightward `[1, 0]`. This feature (a) extends the declarative `BACKDROP_TREES` roster from 11 to 25 entries (12 hero + backdrop total 26, 12 inside the harvest band) and (b) gives each tree a deterministic fall direction drawn from the coordinator-adopted three-vector set (right `[1,0]`, left `[-1,0]`, down-left diagonal `[-0.72,0.694]`), injected into the drawn shape only while the tree is in a falling/fallen phase so standing poses stay pixel-identical. No engine, save, resolver, or state changes; two files touched, both UI.

## Technical Context

**Language/Version**: TypeScript 5.x, React 18, Vite (existing project stack)

**Primary Dependencies**: none new — plain Canvas 2D + the existing `forestSceneArt.ts` painter

**Storage**: N/A — scene content is module-level declarative data; no persistence, no save-schema touch (confirmed: trees live in `treesRef`, initialized from constants, never serialized)

**Testing**: Vitest (CI-only per owner policy); Playwright text-only in-page readout for acceptance verification

**Target Platform**: web (desktop + narrow breakpoints 1440/959/470/365, fixed 500×500 square surface)

**Project Type**: web game (idle/incremental mining), Forest tab of `SteamMvpScreen`

**Performance Goals**: 26 trees at 60 fps on Canvas 2D — backdrop trees are baked into a dirty-signature layer (`rebakeLayer`), only falling trees redraw per frame; +14 static entries add one-time bake cost only

**Constraints**: no code comments anywhere (owner rule, FR-009); npm only; fall-cycle timing constants untouched (FR-004); square fill / passive border contract of 136/137 untouched (FR-007); no renderer refactor (ponytail)

**Scale/Scope**: 2 files modified (`src/ui/components/forestSceneArt.ts`, `src/ui/components/ForestScene.tsx`), 1 test file may gain assertions (`tests/unit/ui/forestScene.test.ts`); no other source touched

## Constitution Check

*Gates assessed against Constitution v3.1.1 (Principles I–XIII).*

| Principle | Status | Note |
|-----------|--------|------|
| I. Spec-Driven Development | PASS | Spec + checklist shipped at `5285c71`; this plan is step 2 of 4 |
| II. Data-Driven Content | PASS | New trees are declarative roster entries (`shape(x, y, h, r)` calls); direction set is one data constant. No resolver/engine edit |
| III. Arbitrary-Precision Numbers | PASS (N/A) | Scene geometry is pixel coordinates; no gameplay quantities involved |
| IV. Deterministic Engine | PASS | No engine change. Direction derives from authored placement via the existing `treeSeed` hash — seeded, stable, no `Math.random()` for direction (the existing UI-side strike pick in `fell()` is unchanged and UI-side) |
| V. Save Versioning | PASS (N/A) | No save, schema, or migration change; `CURRENT_SAVE_VERSION` untouched |
| VI. Incremental Shippable Slices | PASS | Single self-contained UI slice on the Forest tab |
| VII. Player-Respecting Design | PASS | Density + direction variety are pure presentation wins; objectives/timers untouched |
| VIII. Knowledge Capture | RETIRED | Feature Ledger row covers it |
| IX. Model-Tiered Delegation | PASS | Workers per orchestration; visual check delegated to subagent (text-only verdict) |
| X. Ponytail Minimalism | PASS | No new abstraction: reuse `CedarShape.ux/uy` plumbing, existing `treeSeed`, existing `shape()` helper, existing layer bake. Shortcut note (recorded here, not as a comment — owner rule bans comments): direction is hash-derived rather than a persisted/roster-authored field; ceiling is fine for ≤26 trees, upgrade path is an explicit per-entry field if coverage tuning ever fights the hash |
| XI. Composable Extraction Resolver | PASS | No mining-loop, resolver, or combat code touched |
| XII. Frontend-Design Skill Gate | **BLOCKING — recorded** | `/frontend-design` MUST run before implement begins (visual/interactive change). `pixelorama` / `pixelfx` named for the implement step |
| XIII. Power Allocation | PASS (N/A) | No economy, research, or goal changes |

No violations → Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/138-forest-trees/
├── plan.md              # This file
├── research.md          # Phase 0 decisions
├── data-model.md        # Phase 1 roster/direction entity notes
├── quickstart.md        # Verification run guide (text-only)
├── contracts/
│   └── forest-scene-module.md  # Module-surface contract for the two changed files
├── spec.md              # (shipped, 5285c71)
├── checklists/requirements.md
└── tasks.md             # (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/ui/components/
├── forestSceneArt.ts    # roster (BACKDROP_TREES +14), FALL_DIRS + fallDir(), treeSeed moved here
└── ForestScene.tsx      # treeShape() injects fall direction during fall/bounce/down phases

tests/unit/ui/
└── forestScene.test.ts  # sweep target: no stale assertions; gains roster/direction checks
```

**Structure Decision**: single web app; changes confined to the Forest scene components. No new files in `src/`.

## Implementation Mapping

### 1. Fall directions (US1)

**Where direction lives today**: `CedarShape.ux/uy` (`forestSceneArt.ts:45-54`) — normalized horizontal fall vector consumed by `cedarProject`/`paintCedar`'s projection (`along = u·cos a + z·sin a`, screen x uses `ux·along − uy·v`, screen y uses `0.59·(uy·along + ux·v)`). At `angle = π/2` the trunk tip lands at `x + ux·h, y + 0.59·uy·h` — the three-vector set therefore works through the existing math with zero projection changes. The `shape()` helper (`forestSceneArt.ts:332`) already accepts `ux, uy` params, defaulting to `[1, 0]`.

**Why not author `ux/uy` in the roster**: `ux/uy` also shapes the standing pose (the hero's `[1, -0.08]` tilt is visible standing). FR-003 forbids standing-pose change, so direction must not ride on the standing shape.

**Decision — inject at draw time**: add to `forestSceneArt.ts`:

- `export const FALL_DIRS = [[1, 0], [-1, 0], [-0.72, 0.694]] as const` (coordinator-adopted set).
- Move `treeSeed` from `ForestScene.tsx` into `forestSceneArt.ts` (exported; same formula `Math.floor(x·853 + y·43)` — one hash, one home; audio pitch seed unchanged in value).
- `export const fallDir = (t: CedarShape): readonly [number, number] => FALL_DIRS[treeSeed(t) % 3]` — deterministic from authored placement, stable across sessions and regrowths (FR-002), no new randomness, no save impact.

In `ForestScene.tsx`, `treeShape()` (line 65) becomes: when `tree.fall.phase` is `"fall" | "bounce" | "down"`, override `ux/uy` with `fallDir(tree.shape)`; otherwise keep `tree.shape`'s own `ux/uy`. Standing (`ready`) and `grow` poses therefore render exactly as today (FR-003), falling/fallen poses rotate into the assigned direction (FR-001), and every downstream consumer — creak/land particle anchors via `cedarProject(treeShape(...))`, shadow pass, depth sort — follows automatically because they all read `treeShape(tree)`. `stepFall` timings, `strikeFall`, audio seeds, and `fell()` band-strike logic are untouched (FR-004).

**Edge safety (FR-006)**: band trees span x 68–318; worst leftward reach is hero `36 + 132 − 143 ≈ 25 ≥ 0` inside the square, and hero hashes to right anyway. Placement rule 6 in the roster table below proves every band tree's hash direction keeps trunk + 0.15h crown margin inside the 500×500 surface. Interpretation recorded: standing trees stay inside the authored 400×250 tile (FR-007 passive-border rule); a fallen trunk may cross the tile edge into the passive border as long as it stays inside the square surface (the spec's Edge Cases clause — "room for the fallen trunk inside the 500×500 square surface" — is the operative constraint).

**Reduced motion (FR-010)**: `fell()` early-returns under `prefers-reduced-motion` — unchanged; direction simply isn't observable in that mode.

### 2. Density (US2)

**Roster/placement code**: `BACKDROP_TREES` (`forestSceneArt.ts:339-351`) + `HERO` — 12 entries today (4 inside band x 68–318). Add 14 declarative `shape(x, y, h, r)` entries (default `[1,0]` standing vector). Depth sorting (`byDepth`) and the layer bake already handle any count.

**Authored placements** (validated 2026-12-26 against live rules — river `riverY`, path `168 + 9·sin(x/24)`, bridges at [121,172]/[279,166], tile 400×250, `treeSeed` hash, square reach):

| x | y | h | r | band | hash dir |
|----|----|----|---|------|----------|
| 128 | 66 | 50 | 4 | ✓ | diagonal |
| 160 | 66 | 44 | 3 | ✓ | diagonal |
| 150 | 108 | 62 | 4 | ✓ | right |
| 136 | 146 | 56 | 4 | ✓ | right |
| 286 | 132 | 54 | 4 | ✓ | left |
| 312 | 152 | 72 | 5 | ✓ | diagonal |
| 270 | 190 | 64 | 4 | ✓ | left |
| 58 | 84 | 52 | 4 | — | (never struck) |
| 14 | 96 | 50 | 3 | — | |
| 352 | 88 | 44 | 3 | — | |
| 388 | 60 | 42 | 3 | — | |
| 330 | 200 | 84 | 5 | — | |
| 66 | 216 | 60 | 4 | — | |
| 88 | 240 | 46 | 3 | ✓ | (right) |

Totals: **26 trees** (≥24 ✓), **12 in band** (≥8 ✓), all three directions represented among band trees (FR-002 ✓). Placement rules enforced by the validation pass: river clearance |x − riverY(y)| ≥ 56; path clearance ≥ 14 where on land; bridge rectangles clear; trunk-trunk distance ≥ 24; crown top y − h ≥ 2, x ∈ [4, 396], y ≤ 246; edge reach inside the square with 0.15h margin. Crowns of trees at different depth bands may interleave exactly as the existing roster already does (e.g. 300,70 vs 321,105) — that is the established forest look, not an overlap violation. Final coordinates may be nudged ±few px during implement if the frontend-design pass or the visual subagent flags a collision; re-run the same checks after any nudge.

### 3. Regression slice (US3)

No file outside `src/ui/components/forestSceneArt.ts` and `src/ui/components/ForestScene.tsx` changes. No save-version bump, no state-shape change, no content-schema change.

### 4. Test sweep (grounded)

- `tests/unit/ui/forestScene.test.ts` — the only test file touching trees/fall. **No stale assertions confirmed**: "paints every backdrop cedar without errors" iterates `BACKDROP_TREES` (covers new entries automatically); the fall-cycle test drives `createFall`/`stepFall` directly (direction-agnostic); geometry tests assert tile size and tiling offsets (unchanged). Plan adds: roster count ≥ 24 / band ≥ 8, `fallDir` determinism + 3-direction coverage in band, and standing-shape invariance (`fallDir` never applied to `ready`/`grow` shapes).
- `tests/unit/ui/SteamMvpScreen.test.tsx:209-226` — only asserts the `forest-scene` canvas exists per tab; unaffected.
- `tests/smoke/app.test.tsx`, `tests/smoke/steam-mvp.test.tsx` — combat-word gate + Forest tab navigation only; unaffected.

### 5. Verification plan (text-only, no screenshots)

Per spec gates: implement step establishes an in-page text readout (precedent: 137's canvas pixel digest) exposing roster count, band count, and last-N fall directions; Playwright drives scripted wood harvests and reads it. Breakpoints 1440/959/470/365: square panel bounding box, canvas 500×500 attributes, passive border seam unchanged (SC-003). Visual sanity delegated to a subagent returning a text-only verdict. Gates: `npm run typecheck`, `npm run lint`, `npm run test` (CI-counted), zero code comments in diff.

## Complexity Tracking

No constitution violations to justify — table intentionally empty.