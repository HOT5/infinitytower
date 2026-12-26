# Contract: Forest Scene Module Surface (138)

Internal UI module contract — the only surface this feature changes. No public app, engine, or save API is touched.

## `src/ui/components/forestSceneArt.ts`

- **Added exports**:
  - `FALL_DIRS: readonly (readonly [number, number])[]` — exactly `[[1, 0], [-1, 0], [-0.72, 0.694]]`, unit-length, order fixed (index = hash residue).
  - `treeSeed(shape: CedarShape): number` — moved from `ForestScene.tsx`, formula unchanged (`Math.floor(x·853 + y·43)`); existing audio-pitch behavior identical.
  - `fallDir(shape: CedarShape): readonly [number, number]` — `FALL_DIRS[treeSeed(shape) % 3]`; pure, deterministic.
- **Changed export**: `BACKDROP_TREES` grows from 11 to 25 entries (same `CedarShape` shape, default standing vector). `HERO` unchanged.
- **Unchanged exports (regression contract)**: `CedarShape`, `paintCedar`, `cedarProject`, `createFall`, `strikeFall`, `stepFall`, `DOWN_REST_SECONDS`, `GROW_SECONDS`, `burst`, `stepParticles`, `drawParticles`, `buildTerrain`, `drawWater`, `buildGlints`, `riverY`, `paintExtended`, `extendBackdrop`, `createForestAudio`, `SCENE_W/H`, `SQUARE`, palette constants — signatures and behavior untouched.

## `src/ui/components/ForestScene.tsx`

- `treeShape(tree)` returns the drawn shape with `ux/uy` overridden by `fallDir(tree.shape)` **iff** `tree.fall.phase ∈ {fall, bounce, down}`; otherwise identical to today's return.
- `ForestSceneHandle.fell()` signature and band-strike logic (`CROP_X = 68`, `CROP_W = 250`, reduced-motion early return) unchanged.
- Component props, canvas attributes (`width/height = SQUARE`, `id="forest-scene"`), and the 136/137 square-surface contract unchanged.

## Invariants the contract pins

1. Standing (`ready`) and `grow` renders are pixel-identical to pre-138 output.
2. Fall-cycle event sequence and timings are identical regardless of direction (direction never enters `stepFall`).
3. `fallDir` is a pure function of authored placement — same roster ⇒ same directions across sessions and regrowths.
4. No new dependency, no engine/save/resolver import in either file.