# Phase 1 Data Model: Forest Trees — Multi-Direction Fall & Density

This feature adds no persisted data. All entities below are in-memory / module-level scene data.

## Forest tree roster entry (authored, `forestSceneArt.ts`)

- **Identity**: position in `BACKDROP_TREES` / `HERO` export.
- **Fields** (existing `shape(x, y, h, r)` signature, unchanged): `x`, `y` (tile coords, 400×250), `h` (height px), `r` (trunk radius px). Standing vector stays the `shape()` default `[1, 0]` for all new entries.
- **Derived (new)**: fall direction `FALL_DIRS[treeSeed(x, y) % 3]` where `FALL_DIRS = [[1,0], [-1,0], [-0.72,0.694]]` and `treeSeed(x, y) = Math.floor(x·853 + y·43)`. Pure function of authored placement; never stored, never re-rolled.
- **Validation rules (authored-data invariants, FR-005/FR-006)**:
  - on land: `|x − riverY(y)| ≥ 56`
  - path clearance: `|y − (168 + 9·sin(x/24))| ≥ 14` where on land
  - clear of bridge rects `[121..148]×[170..174]` and `[279..304]×[164..168]`
  - trunk separation: pairwise distance ≥ 24
  - inside tile: `y − h ≥ 2`, `4 ≤ x ≤ 396`, `y ≤ 246`
  - band edge rule: fallen reach `36 + x + ux·h ± 0.15h ∈ [0, 500]` and `116 + y + 0.59·|uy|·h + 0.15h ≤ 500`
- **Counts**: total ≥ 24 (authored: 26); inside harvest band `x ∈ [68, 318]` ≥ 8 (authored: 12); all 3 directions represented among band trees.

## Fall direction (new module constants)

- `FALL_DIRS`: readonly tuple of 3 unit scene vectors — right `[1, 0]`, left `[-1, 0]`, down-left diagonal `[-0.72, 0.694]` (coordinator-adopted from the withdrawn 137 mockup demo).
- `treeSeed(shape)`: moved from `ForestScene.tsx` (same formula, same values — audio pitch seeds unchanged).
- `fallDir(shape)`: pure mapping shape → direction. Deterministic; stable across regrowth.

## FallState (existing, unchanged)

`{ phase, angle, velocity, age, creak, growth }` — phase machine `ready → fall → bounce → down → grow → ready` with `DOWN_REST_SECONDS = 0.8`, `GROW_SECONDS = 1.1` untouched (FR-004). Direction is **not** a FallState field: it is re-derived from the shape at draw time and applied only while `phase ∈ {fall, bounce, down}`.

## State transitions (render pose selection)

| phase | drawn shape vector | pose |
|-------|--------------------|------|
| `ready` | shape's own `ux/uy` (unchanged from today) | standing, identical pixels (FR-003) |
| `fall`, `bounce`, `down` | `fallDir(shape)` | creaking / landing / resting in assigned direction (FR-001) |
| `grow` | shape's own `ux/uy` | upright regrowth, identical to today |

## Persistence

None. Trees are initialized from module constants into a `useRef` on mount; nothing is serialized. No save-schema, migration, or version impact (FR-008, confirmed against `src/engine/save/schema.ts` consumers — none read scene data).