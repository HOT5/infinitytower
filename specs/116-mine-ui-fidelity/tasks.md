---

description: "Task list for feature 116 — Mine UI Fidelity"
---

# Tasks: Mine UI Fidelity (116)

**Input**: Design documents from `specs/116-mine-ui-fidelity/` (spec.md, plan.md, research.md D1–D10, data-model.md, contracts/display-contract.md, quickstart.md)

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/display-contract.md — all complete on branch `HOT5/116-mine-ui-fidelity` (tip 3395899).

**Tests**: One unit test file requested (plan Testing section, Constitution X): golden tests for the ported pure pieces, CI-only execution (owner policy — the suite never runs locally).

**Standing rules for every task** (recorded gates from plan.md):
- GATE (Constitution XII): `/frontend-design` and `/pixelorama` must be cleared (Phase 2) **before any visual/UI code is written** — `veinFieldArt.ts`, `VeinField.tsx`, `SteamMvpScreen.tsx`, `styles.css` edits. Data-only extraction may precede the gates, but Phase 2 runs first anyway.
- NO external vein image assets (spec Assumptions; research D1): graphics stay drawn in code; `mine-veins.pxo` / CSV / HTML under `sabrefish/designs/` are read-only reference — never modified, never converted to PNG/base64.
- NO code comments anywhere (owner rule) — the port is verbatim logic, comment-free.
- Tests run in CI only; npm only, never pnpm.
- No diff permitted under the vein engine, `src/content/`, save schema v22, walk flow, counter/controls/rows behavior, steam economy (FR-009, frozen-out contract §5).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1 = display contract, US2 = exact art, US3 = mining states

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace sanity before any work.

- [X] T001 Verify branch `HOT5/116-mine-ui-fidelity` (tip should be 3395899, the plan commit) and `npm install` if `node_modules` is missing; abort and report if the tip differs

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Skill gates that MUST be cleared before any UI code is written. ⚠️ **No story implementation task below may start until both pass.**

- [X] T002 Run the `/frontend-design` gate (Constitution XII) and record its decision: this feature reproduces the frozen designer contract — Forest display treatment for the Mine field, designer's exact sprite art; no new visual direction is invented (plan "Skill gates at implement time" #1)
- [X] T003 Run the `/pixelorama` gate (Constitution XII) for the code-drawn pixel art reproduced from `mine-veins.pxo`'s designer logic (plan "Skill gates at implement time" #2)

**Checkpoint**: Gates cleared — story phases may begin (US1 and US2 in parallel; US3 after US2).

---

## Phase 3: User Story 1 — Mine field sized and framed like the Forest scene (Priority: P1) 🎯 MVP

**Goal**: The Mine field adopts the Forest scene's display contract (full panel width, aspect-preserving, pixelated, framed slot) with zero behavior change elsewhere (FR-001).

**Independent Test**: Open Forest and Mine tabs at the same window width; both scenes fill the panel width identically with crisp pixel edges; counter/controls/rows unchanged from 115 (quickstart "Visual validation").

### Implementation for User Story 1

- [X] T004 [P] [US1] Replace the `.steam-screen .vein-field` rule in `src/ui/styles.css` (line ~1269) with exactly the `.steam-screen #forest-scene` declarations per `contracts/display-contract.md` §1: `display:block; width:100%; height:auto; margin:0 0 12px; background:#202529; border:1px solid var(--border); border-radius:8px; image-rendering:pixelated` — the frozen forest rule itself stays untouched (research D9)
- [X] T005 [P] [US1] Move the `{tab === "mine" ? <VeinField .../> : null}` line in `src/ui/screens/SteamMvpScreen.tsx` (line ~1595, after the controls block) to directly after the Mine intro `<p className="muted">` (line ~1569) and before `<p id="vein-counter">` (line ~1572) — the slot the Forest scene occupies; no other markup change; `#vein-counter`, controls, and `#vein-list` keep 115 markup and logic (FR-009, contract §1)

**Checkpoint**: US1 fully functional and independently verifiable (SC-001) — this is the MVP increment.

---

## Phase 4: User Story 2 — The field renders the designer's exact art (Priority: P1)

**Goal**: The slate backdrop, mix sprites, and Split stone design reproduce the designer's frozen reference pixel-for-pixel (FR-002…FR-006, FR-010…FR-012).

**Independent Test**: Render a fixed field state (fixed seed, known veins identified) and diff against `sabrefish/designs/mine-veins.html` output for the same sprite IDs: 0 differing pixels for backdrop, mix sprites, Split stone (quickstart "Pixel validation" items 1–3).

### Tests for User Story 2 (TDD — write FIRST, ensure they FAIL before implementation)

> **NOTE**: Golden values come from the frozen reference (`mine-veins.html` logic / `README-mine-handoff.ru.md`); CI-only execution.

- [ ] T006 [US2] Write `tests/unit/vein-field-art.test.ts` (Constitution X, plan §D): golden FNV-1a `seedFor` value, golden `shadeOf` derivations, and the scanline `polygon` rasterization asserted via a stub `CanvasRenderingContext2D` recording `fillRect` calls for one known Split-stone polygon (quickstart "Determinism check"); do not run the suite locally

### Implementation for User Story 2

- [ ] T007 [US2] Create `src/ui/components/veinFieldArt.ts` with ported primitives and constants from `sabrefish/designs/mine-veins.html` (read-only reference): `box`, `polygon` (scanline fill, `ceil(x−0.5)` edge rounding), `line` (1px stepped) with an explicit `ctx: CanvasRenderingContext2D` parameter (research D4 — do NOT reuse `makePaint`'s poly/segment); extracted verbatim constants `ROCK`, `RIMS`, `HOST_SHAPES`, `SPLIT_STONE`, `PICKAXE` geometry per data-model "Extracted art constants"; `seedFor` (FNV-1a) and `shadeOf` ported; import `seededRng` from `forestSceneArt.ts` — bit-identical to the designer's LCG, research D3; no comments
- [ ] T008 [US2] Add the FR-012 load-time guard to `src/ui/components/veinFieldArt.ts` per data-model "Validation rules (FR-012)": every `veinContent.mixes[].id` exists as a `mix` sprite and every role material + `veinContent.materials[].id` exists as a `material` sprite in `mine-ore-palettes.json` (case-insensitive); any miss throws listing offending IDs (`veins.ts` idiom; `veins.ts` itself untouched — dependency direction, research D10)
- [ ] T009 [US2] Port the backdrop into `veinFieldArt.ts`: `ribbon`, `stoneFace`, and `buildBackdrop(ctx)` reproducing the designer's `drawRock()` per `contracts/display-contract.md` §3.1 — base fill `ROCK[2]`, 5 `RIMS` polylines as layered faces, lamp glow at (348,84) over rows 27–142 (strength `max(0, 4 − floor(hypot((x−348)×0.95, (y−84)×1.15)/17))`, RGB shift `+5s/+2s/−2s`), 1640 seeded speckles with lit colors `#596268 #646e73 #758184` inside the lamp radius; stream `seededRng(3919)` reset per bake (FR-003, FR-010)
- [ ] T010 [US2] Port the mix sprites into `veinFieldArt.ts`: `host`, `crystal`, `mixArt(mix)` per `contracts/display-contract.md` §3.2 — four ore layers from the JSON mix entry's `roles.{primary,secondary,inBetween,sporadic}.tone` in primary→sporadic order with seeded bend/dip/mirror variation, primary-material `habit` accent (crown/cubes/bands/pocket/nugget), 6 seeded glint specks, neutral `#77756A` fallback (`fallback.missingMixRoleTone`, data-model "Atlas catalog entry"); stream `seededRng(seedFor("mix:" + id))` reset per sprite build; `materialArt` is NOT ported (research D6) (FR-004, FR-011)
- [ ] T011 [US2] Port `splitStonePaint(ctx)` into `veinFieldArt.ts`: the fixed `SPLIT_STONE` polygons/polylines/box with its 9 color tokens `#292a2b #494847 #64625a #827c6b #393a39 #685131 #c99f57 #f9dda0 #54766f`, no randomness (FR-005)
- [ ] T012 [US2] Add `mixSpriteFor(mixId)` + module-level cache to `veinFieldArt.ts` per data-model "Sprite cache entry": keyed `mix:<id>`, `idle` = `splitStonePaint` when the mix's primary role maps case-insensitively to `chalcopyrite` (research D5 — coordinator-approved; covers Copper and CopperTin on current content), else `mixArt` output; ≤21 entries, immutable after first build
- [ ] T013 [US2] Rewire `src/ui/components/VeinField.tsx` render path: delete the approximation code (`drawRock`, `drawOre`, `drawPickaxeGlyph`, `oreColorsFor`, `hashString`, `mulberry`, `SLATE_COLORS`, the `VEIN_LAYER_ROLE_KEYS` import — `layerIndex` is no longer a render input); bake the backdrop once into an offscreen canvas via `useRef` (ForestScene `terrainRef` pattern, research D7); `drawScene` = backdrop blit → cached `idle` sprite per `identified` cell at cell origin (`x = (i % 15) * 25`, `y = 25 + floor(i / 15) * 25`, values read from JSON `layout.scene` — keep existing origin math) → frozen `drawCharacter`; undiscovered cells show bare slate only (FR-002, FR-006); UNCHANGED: 240ms walk interpolation + rAF effects, reduced-motion snapping, canvas attributes `width={400} height={250}`, `role="img"`, aria-label (FR-009)

**Checkpoint**: US2 fully functional — backdrop and all mix sprites pixel-identical to the reference (SC-002, minus the pickaxe/ring which land with US3).

---

## Phase 5: User Story 3 — Mining states and the designer's state machine (Priority: P2)

**Goal**: The active cell carries the designer's pickaxe overlay and `#FFE3A2` focus ring; idle restoration is exact with zero residue (FR-007, FR-008).

**Independent Test**: Stand on a cell → pickaxe + ring match `mine-veins-pickaxe.png`; walk away → previous cell restores exact bare-sprite pixels; every 115 loop behavior unchanged (quickstart "Pixel validation" item 4 + "Loop regression").

**Depends on**: Phase 4 (US2) complete — same files (`veinFieldArt.ts`, `VeinField.tsx`).

### Implementation for User Story 3

- [ ] T014 [US3] Port `drawPickaxe(ctx, x, y)` into `veinFieldArt.ts`: the designer's exact 25×25 silhouette polygon, handle/head polylines, and glint box (geometry from the `PICKAXE` constant, T007) with colors from JSON `screen.pickaxeColors` `#17222C #EDB879 #EFFBFF #FFFFFF` (FR-007)
- [ ] T015 [US3] Extend the `mixSpriteFor` cache in `veinFieldArt.ts` to `{ idle, mined }` entries per data-model "Sprite cache entry": `mined` = `idle` composited with the pickaxe at (0,0), mirroring the designer's `spriteFor`; idle state carries zero pickaxe residue (FR-008)
- [ ] T016 [US3] Extend `drawScene` in `src/ui/components/VeinField.tsx`: active cell draws the `mined` composite (or bare pickaxe over backdrop when the active cell is undiscovered — no ore sprite, FR-006 holds) → focus ring `strokeRect(x + 0.5, y + 0.5, 24, 24)` with `strokeStyle` = JSON `screen.cellFocus` (`#FFE3A2`), default 1px width — replacing the 115 approximation ring (`strokeRect(x+1, y+1, 23, 23)`, lineWidth 2) → frozen `drawCharacter` last (research D8, contract §3 draw order); full-redraw-per-frame semantics keep idle restoration residue-free (FR-008)

**Checkpoint**: All stories functional — the complete designer state machine over exact art.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T017 Run `/web-game-playtest` for playable-build verification (plan gate #3): quickstart scenarios with real inputs — US1 box measurement (SC-001), backdrop/mix-sprite/Split-stone pixel diffs vs `mine-veins.html` (SC-002), pickaxe/ring diffs vs `mine-veins-pickaxe.png` (SC-003), 115 loop regression (SC-004), v22 save round-trip; delegate screenshot verdicts to a subagent (text-only verdict; never read images in the coordinating context)
- [ ] T018 Run local gates in order: `npm run typecheck`, then `npm run lint` (owner policy: do NOT run the test suite locally; npm only)
- [ ] T019 Run `/ponytail-debt` and resolve all `ponytail:` comments introduced (none expected — the port is verbatim; plan Constitution Check row X)
- [ ] T020 [P] Update the Feature Ledger (`.specify/memory/roadmap.md`) with the 116 row and decision-log entry (Split stone primary-role trigger, research D5 approval)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup; skill gates BLOCK all story implementation
- **US1 (Phase 3) and US2 (Phase 4)**: Both depend on Phase 2; touch disjoint files (`styles.css`/`SteamMvpScreen.tsx` vs `veinFieldArt.ts`/`VeinField.tsx`/tests) → can run in parallel
- **US3 (Phase 5)**: Depends on US2 complete (shared files `veinFieldArt.ts`, `VeinField.tsx`)
- **Polish (Phase 6)**: Depends on US1 + US2 + US3 complete

### User Story Dependencies

- **US1**: Independent of US2/US3 — no art-module work needed
- **US2**: Needs Phase 2 gates only
- **US3**: Needs US2 (sprites + cache + VeinField rewire exist)

### Within Each User Story

- TDD tests first (T006 fails before T007–T012 make it pass)
- Primitives/constants before backdrop before sprites before cache before component rewire
- Commit after each task or logical group; commit+push to `origin/HOT5/116-mine-ui-fidelity` (verify with `git show --stat` that only intended files landed — PS 5.1 wrapper gotcha)

### Parallel Opportunities

- T004 ∥ T005 (different files)
- Phase 3 (US1) ∥ Phase 4 (US2) (disjoint file sets)
- Within Phase 6: T020 [P] with the rest

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 → T002/T003 (gates) → T004/T005
2. **STOP and VALIDATE**: SC-001 — Mine field footprint matches Forest at equal window widths

### Incremental Delivery

1. Gates + US1 → display contract ships and verifies on its own
2. US2 (TDD: T006 first) → exact backdrop + mix sprites + Split stone (SC-002)
3. US3 → pickaxe overlay + focus ring + residue-free idle restoration (SC-003)
4. Polish → playtest (SC-004), local gates, ponytail-debt, ledger

### Notes

- Frozen reference is read-only: `C:/Users/danii/orca/workspaces/infinitytower/sabrefish/designs/`
- Split stone trigger (primary role → chalcopyrite) is coordinator-APPROVED (research D5); treat as settled
- `mine-ore-palettes.json` is vendored and untouched; `ForestScene.tsx` and `forestSceneArt.ts` are untouched (seededRng reused by import only)