---

description: "Task list for 1:1 GT Coke Oven Multiblock (239) implementation"
---

# Tasks: 1:1 GT Coke Oven Multiblock

**Input**: Design documents from `/specs/239-coke-oven-multiblock/`

**Prerequisites**: plan.md (required), spec.md (required), research.md, data-model.md, contracts/steam-content.md, quickstart.md

**Tests**: Requested — SC-002 mandates a fidelity test asserting recipe data against the recorded GTNH dataset facts (spec Success Criteria); quickstart V3–V5 name the engine/content/persistence checks. Tests are written locally but **run in CI only** per the owner standing rule (plan Implementation Notes 3): local gates are typecheck + lint.

**Organization**: Tasks are grouped by user story. **Sequencing note**: US4 (P2) is phased before US2 (P1) because US2's hatch recipe consumes US4's items (chest, hopper, Bronze Fluid Pipe) and `src/content/validate.ts` rejects recipe inputs referencing unknown resources. US2's recipe-removal task is atomic with the `q-t0-coke-oven` quest re-wiring (the validator also rejects quest recipe-events referencing a removed recipe id).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1–US4 map to the spec's user stories
- Exact file paths included; canonical constraint tables live in `data-model.md` (§1 resources, §2 recipes, §3 quests, §5 engine/state, §6 selectors/UI) and `contracts/steam-content.md` (C1 tools semantics, C2 binding recipe table, C3 assembly, C4 quests, C5 save envelope)

## Path Conventions

Single web project at repository root: `src/content/`, `src/engine/`, `src/state/`, `src/ui/`, `tests/unit/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace baseline for an existing repo — no new project scaffolding (ponytail rung 1: nothing to initialize).

- [ ] T001 Verify workspace baseline on branch `239-coke-oven-multiblock`: `node_modules` present (run `npm install` only if missing — research R14 found it installed), and `npm run typecheck` + `npm run lint` green before feature work (quickstart.md Prerequisites)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The generic tool seam (contract C1, research R1) — one optional `RecipeDef.tools` field plus one possession check in the shared recipe path. Every tool-using recipe in US1/US2/US4 depends on this; it is the feature's only engine touch (Constitution II).

**⚠️ CRITICAL**: No user story recipe work can begin until this phase is complete.

- [ ] T002 Invoke the `/frontend-design` gate (Constitution XII) before any UI-surface edit; scope: extending the existing `ProductionRow` "Tool required (reusable)" section to a recipe's `tools` list (plan Constitution Check row XII; R12)
- [ ] T003 Add the optional field `tools?: readonly ResourceId[]` to `RecipeDef` in `src/content/steam.ts` — held-but-not-consumed hand tools, purely additive; existing recipes omit it (contracts/steam-content.md C1; data-model.md §5 `RecipeDef.tools`)
- [ ] T004 [P] Implement the tool possession check in `applyStartRecipe` in `src/engine/steam.ts`: after requirement/busy/inputs checks and BEFORE any subtraction, verify each tool is held ≥ 1; failure returns the existing `blockReason: "missing-input"` with `args { resourceId: <tool id>, count: 1 }`; success consumes no tools (tools are absent from `inputs`, so `subtractInputs` never touches them); no new `BlockReason` variants, `SteamState` shape unchanged, no RNG/time changes (contracts C1 points 3–4; data-model.md §5 `applyStartRecipe`; Constitution IV)
- [ ] T005 [P] Extend `validateSteamContent` in `src/content/validate.ts`: every `tools` entry must be a known resource, and `tools` must be disjoint from `inputs` (an ingredient is consumed or a tool — never both) (contracts C1 points 1–2; data-model.md §5 `validateSteamContent`)
- [ ] T006 Extend `recipeAction` in `src/state/steam-selectors.ts` with the same tool possession check → identical `missing-input` blocker shape, so the UI renders "Missing 1 \<tool\>." via the existing `describeBlocker` (data-model.md §6 `recipeAction`; contracts C1 point 5)
- [ ] T007 Tool-row UI (after T002 gate): extend the `ProductionRow.tool` section in `src/ui/components/Production.tsx` from the single pickaxe tool to the recipe `tools` list, and pass recipe `tools` into `ProductionRow` from `src/ui/screens/steam/WorkshopPanel.tsx` (data-model.md §6 `WorkshopPanel`; contracts C1 point 5)
- [ ] T008 [P] New `tests/unit/steam/tools.test.ts`: engine check for the C1 seam using a synthetic fixture recipe carrying `tools` — (a) craft with tools held succeeds and tool inventory delta = 0 (instant and batched paths), (b) missing tool → refused with `missing-input` naming the tool, nothing consumed (quickstart V3; contracts C1)

**Checkpoint**: Tool seam ready — user story recipe work can now begin.

---

## Phase 3: User Story 1 — Craft the dreamcraft brick chain (Priority: P1) 🎯 MVP

**Goal**: The player crafts a Wooden Brick Form from paper and a knife, shapes three Unfired Coke Oven Bricks per craft, and fires them 1:1 in the furnace — the GTNH 2.9.3 dreamcraft chain, item for item.

**Independent Test**: With test grants for paper/knife prerequisites (or after crafting them), produce Unfired Coke Oven Bricks at the workbench and fire them in the furnace; yields and inputs match the GTNH dataset exactly (spec US1).

### Implementation for User Story 1

- [ ] T009 [US1] Add 5 resource entries to `steamContent.resources` in `src/content/steam.ts`: `knife`, `blank-pattern`, `wooden-brick-form`, `unfired-coke-oven-brick`, `coke-oven-brick` with the display names per data-model.md §1 (rows `knife` [D4 craftable deviation], `blank-pattern`, `wooden-brick-form`, `unfired-coke-oven-brick`, `coke-oven-brick`)
- [ ] T010 [US1] Add 5 recipes to `steamContent.recipes` in `src/content/steam.ts` exactly per the contracts/steam-content.md C2 table rows: `craft-knife` (workbench, ironIngot 2 + wood 2 → knife 1, ticks 0 — D4 marked deviation), `craft-blank-pattern` (paper 4 → 1), `craft-wooden-brick-form` (blank-pattern 1, `tools: [knife]` → 1; R8: knife held, not consumed), `craft-unfired-coke-oven-brick` (clay 3, sand 5, `tools: [wooden-brick-form]` → 3; sand ×5 dataset correction), `fire-coke-oven-brick` (furnace, unfired 1 → fired 1, ticks 2, requirement `{ kind: "installed", stationId: "furnace" }`) (data-model.md §2 rows; depends on T003, T009)
- [ ] T011 [P] [US1] Add the 5 `RESOURCE_NAMES` display names and 5 `RECIPE_LABELS` entries for the US1 items/recipes in `src/state/steam-selectors.ts` (data-model.md §1 Notes column names; `resource-names.test.ts` enforces coverage)
- [ ] T012 [US1] Update `tests/unit/content/steam-content.test.ts`: add the 5 new recipe ids to the recipe-id list (~lines 151–159) and add SC-002 fidelity rows asserting inputs/tools/outputs of the 5 US1 recipes against the C2 table (sand ×5; knife tool non-consumed) (quickstart V5; research R13)

**Checkpoint**: Brick chain fully craftable and fireable — MVP increment; validate with quickstart V1 steps 1–4 (admin grants allowed for materials).

---

## Phase 4: User Story 4 — The full dependency chain is real in-game (Priority: P2 — sequenced before US2)

**Goal**: Every dependency item becomes a real, craftable in-game item with dataset-sourced recipes: Chest, Hopper, Iron Plate, Iron Gear, Bronze Plate, Bronze Fluid Pipe (owner scope extension; SC-001). Sequenced before US2 because US2's hatch recipe consumes chest/hopper/pipe and the content validator rejects unknown recipe inputs.

**Independent Test**: Each new item appears on the inventory/production surface, is obtainable through its recipe, and its recipe inputs/outputs match the GTNH dataset facts (spec US4).

### Implementation for User Story 4

- [ ] T013 [P] [US4] Add 6 resource entries (`chest`, `hopper`, `iron-plate`, `iron-gear`, `bronze-plate`, `bronze-fluid-pipe` — `bronze-plate` is the 14th resource per research R11) and 6 recipes to `src/content/steam.ts` exactly per the contracts/steam-content.md C2 rows: `craft-chest` (flint 1 + wood 8 → 1 — D5 marked deviation), `craft-hopper` (chest 1 + iron-plate 5 + iron-gear 1, `tools: [hammer, file]` → 1), `craft-iron-plate` (ironIngot 2, `tools: [hammer]` → 1 — D6), `craft-bronze-plate` (bronze-ingot 2, `tools: [hammer]` → 1 — D6), `alloy-iron-gear` (furnace, ironIngot 8 → 1, ticks 5, requirement `{ kind: "installed", stationId: "furnace" }` — D7, `alloy-bronze` precedent), `craft-bronze-fluid-pipe` (bronze-plate 6, `tools: [wrench, hammer]` → 2) (data-model.md §1–§2 rows; depends on T003)
- [ ] T014 [P] [US4] Add the 6 `RESOURCE_NAMES` display names and 6 `RECIPE_LABELS` entries in `src/state/steam-selectors.ts`, and extend `steamRecipeVerb` with the `alloy-` prefix rule ("Alloy") so `alloy-iron-gear` labels correctly (data-model.md §1 names, §6 `steamRecipeVerb`)
- [ ] T015 [US4] Update `tests/unit/content/steam-content.test.ts`: SC-001 completeness assertion (all 13 owner-listed chain items plus `bronze-plate` exist as resources and are reachable through recipes) and SC-002 fidelity rows for the 6 US4 recipes against the C2 table, with D5/D6/D7 as the only allowed dataset deltas (quickstart V5; spec SC-001/SC-002)

**Checkpoint**: Dependency chain real and obtainable — hatch inputs exist for US2.

---

## Phase 5: User Story 2 — Build the 3×3×3 Coke Oven multiblock (Priority: P1)

**Goal**: Craft the three structure parts — controller (8 bricks + installed furnace), 24 casings (4 bricks each), hatch (6 bricks + hopper + chest + Bronze Fluid Pipe) — and assemble via the reused `build-coke-oven` id, replacing the old brick+stone build. Total fired bricks for assembly: **110** (controller 8 + casings 24×4 + hatch 6 — data-model.md §4 ledger is authoritative; the spec's "38" prose is a known erratum, research R7).

**Independent Test**: With parts granted/test-crafted, assembly consumes controller ×1 + casings ×24 + hatch ×1 and installs the coke-oven station; missing any part blocks assembly with a visible reason (spec US2).

### Implementation for User Story 2

- [ ] T016 [US2] Add 3 structure resources (`coke-oven-controller`, `coke-oven-casing`, `coke-oven-hatch`; data-model.md §1 rows) and 3 recipes to `src/content/steam.ts` per the C2 rows — `craft-coke-oven-controller` (coke-oven-brick 8 → 1, ticks 0, requirement `{ kind: "installed", stationId: "furnace" }` per R2 mapping: the GT furnace ingredient is an installed-station requirement, not a consumed item), `craft-coke-oven-casing` (coke-oven-brick 4 → 1), `craft-coke-oven-hatch` (coke-oven-brick 6 + hopper 1 + chest 1 + bronze-fluid-pipe 1 → 1) — then rewrite `build-coke-oven` (id deliberately reused, research R9): inputs controller 1 + casing 24 + hatch 1, `stationId: "hand"`, `durationTicks: 0`, `installsStationId: "coke-oven"`, requirement EMPTY (D1 materials-only gating), and REMOVE the `craft-coke-oven-brick` recipe (generic `brick` stays — `fire-brick` / `build-primitive-blast-furnace` unchanged); the old inputs brick 8 + stone 4 must not exist in any recipe afterwards (data-model.md §2; contracts C2/C3; depends on T013)
- [ ] T017 [US2] **Atomic with T016** — re-wire `q-t0-coke-oven` in `src/content/quest-book.ts` (~line 150): objective 0 → `{ kind: "recipe", recipeId: "craft-unfired-coke-oven-brick", target: 37 }` with label "Shape Unfired Coke Oven Bricks ×37" (37 × 3 = 111 unfired ≥ 110 assembly need, research R3/R7); objective 1 (install `coke-oven` ×1) unchanged; description/reward text refreshed to the dreamcraft chain wording (form → unfired → fired → parts → assemble), glyph stays `furnace` (data-model.md §3 rows `q-t0-coke-oven`; contracts C4; FR-019). The validator rejects quest recipe-events referencing a removed recipe id (`src/content/validate.ts`), so this edit must land in the same commit as T016's removal
- [ ] T018 [P] [US2] Add the 3 `RESOURCE_NAMES` display names and `RECIPE_LABELS` entries for controller/casing/hatch in `src/state/steam-selectors.ts`; change the `build-coke-oven` label to the assembly wording and REMOVE the `craft-coke-oven-brick` label (~line 257) (data-model.md §6 `RECIPE_LABELS`)
- [ ] T019 [P] [US2] New `tests/unit/steam/assembly.test.ts`: assembly consumes exactly controller 1 + casing 24 + hatch 1 and installs `coke-oven`; missing part → refused `missing-input` naming the first short part with nothing consumed (US2 scenario 5, quickstart V2); second assembly → refused `already-installed` via the existing `installationFull` path (contracts C3)
- [ ] T020 [US2] Update `tests/unit/content/steam-content.test.ts`: recipe-id list (remove `craft-coke-oven-brick`, add the 3 part ids), fidelity rows for controller/casing/hatch and the `build-coke-oven` assembly amounts against C2/C3, and an assertion that no recipe references `craft-coke-oven-brick` or the old brick 8 + stone 4 inputs (quickstart V5)

**Checkpoint**: Multiblock assembles from craftable parts; old abstracted build gone; quest tracks the new chain.

---

## Phase 6: User Story 3 — Run the oven for charcoal, coke and creosote (Priority: P2)

**Goal**: Oven recipes match GTNH 1:1 per owner decision D8 (wood → 1 charcoal + creosote; coal → 1 coke + creosote — `coke-oven-coke` already 1:1, unchanged); the `q-t0-copper-sky` prerequisite is re-wired off `q-t0-coke-fuel` (D1, owner-approved) to break the oven→hatch→bronze→copper→charcoal deadlock; quest texts follow the yield change. FR-021 companion quest SKIPPED per owner — quest count stays 35.

**Independent Test**: Install the oven (test state), run each recipe once, verify outputs/yields (charcoal ×1, coke ×1, creosote ×1) and that quest objectives advance; `q-t0-copper-sky` becomes available after sand+clay without `q-t0-coke-fuel` (spec US3; quickstart V1).

### Implementation for User Story 3

- [ ] T021 [P] [US3] Change the `make-charcoal` recipe outputs in `src/content/steam.ts` from `{ charcoal: 2, creosote: 1 }` to `{ charcoal: 1, creosote: 1 }` (D8/R5; duration ticks stay 3; creosote stays 1 unit — no millibucket scale) (data-model.md §2 Changed recipes; contracts C2 row `make-charcoal`)
- [ ] T022 [P] [US3] Edit `src/content/quest-book.ts`: `q-t0-coke-fuel` objective label "(charcoal ×2)" → "(charcoal ×1)" and reward text "2 charcoal" → "1 charcoal" (D8 ripple, data-model.md §3 row `q-t0-coke-fuel`); `q-t0-copper-sky` prerequisite (~line 171) from `{ fact q-t0-coke-fuel }` to `{ kind: "all", terms: [{ kind: "fact", id: "q-t0-sand" }, { kind: "fact", id: "q-t0-clay" }] }` (D1/R4 — the `all` prerequisite shape already exists in the file, e.g. ~line 201; contracts C4)
- [ ] T023 [US3] Update test fixtures and yield expectations (research R13): `tests/unit/steam/fixtures.ts` — re-order the walkthrough coke-oven segment (the old schedule built the oven at 139 s before furnace/lathe/paper existed; the new chain is workbench → furnace → barrel/lathe → paper → pattern → form → knife (iron) → bricks → firing → parts → assembly) and drop the `craft-coke-oven-brick` batches (~line 49); `tests/unit/steam/manual.test.ts` — "fixture schedule to the coke-oven opening" block (~127–207) and charcoal ×2 assertions (~205, 268, 277–287) → ×1 per D8; `tests/unit/steam/budget.test.ts` — charcoal stock expectation (~125)
- [ ] T024 [US3] Update `tests/unit/steam/quest-book.test.ts` and add gating checks: facts row `["recipe", "craft-coke-oven-brick", 9]` (~line 230) → `["recipe", "craft-unfired-coke-oven-brick", 37]`; new assertions — `q-t0-copper-sky` available after sand+clay facts without `q-t0-coke-fuel` (D1 re-wiring visibility, quickstart V1 step 2, SC-003), `q-t0-coke-fuel` label/reward say ×1, quest count stays 35 and `REMOVED_GOAL_IDS` untouched (FR-021 skipped; contracts C4)

**Checkpoint**: Oven runs GTNH-faithful 1:1 yields; quest chain unlocks in parallel with the brick chain; no circular prerequisite.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [ ] T025 [P] Update `tests/unit/steam/persistence.test.ts` for the no-migration save contract (research R6, contracts C5): a pre-feature v27–v30 envelope loads without throwing — new 14 resources seeded at ZERO by `seedCatalogResources`; an installed `coke-oven` still runs `make-charcoal` (1:1) and `coke-oven-coke`; an in-flight `make-charcoal` batch completes with the new output; old `q-t0-coke-oven#0` counter carry-over is benign (target 37 > old 9). `STEAM_SAVE_VERSION` stays 30 — no migration added (quickstart V4; SC-005, FR-024)
- [ ] T026 [P] Icon coverage: add `pixelAliases` entries mapping the 14 new resource ids to existing stone-mask-style masks in `src/ui/components/PixelIcon.tsx`; bespoke `stockPixels.ts` sprite entries only if the pixel-art gate demands them (then via `/pixelfx` or `/pixelorama`) (research R12; Constitution XII)
- [ ] T027 Run quality gates (SC-006): `npm run typecheck` + `npm run lint` green locally; `/web-game-playtest` on the dev build (`npm run dev`) covering quickstart V1–V3 with real inputs and zero console errors; new UI strings clear of the combat-regex gate words (Constitution XI)
- [ ] T028 Post-implementation ritual: run `/ponytail-debt` and resolve every `ponytail:` comment introduced; update the Feature Ledger `.specify/memory/roadmap.md` (row for 239); commit + push the feature branch (CLAUDE.md SDD workflow)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Setup — BLOCKS all user stories (the tool seam gates every recipe that uses `tools`)
- **US1 (Phase 3)**: Depends on Foundational — no dependencies on other stories → **MVP**
- **US4 (Phase 4)**: Depends on Foundational; **sequenced before US2** (hatch inputs must exist as resources — validator rejects unknown recipe inputs). Independent of US1/US3 except file-level ordering in `src/content/steam.ts`
- **US2 (Phase 5)**: Depends on Foundational + **US4 completion** (T013 provides chest/hopper/pipe resources); T016 and T017 must land atomically (validator couples recipe removal to the quest recipe-event)
- **US3 (Phase 6)**: Depends on US1 (quest objective references `craft-unfired-coke-oven-brick`) and US2 (quest re-wiring must not reference the removed recipe; fixtures cover the full chain). Can overlap with US2 only after T016/T017 land
- **Polish (Phase 7)**: Depends on all stories complete

### Within Each User Story

- Content data (resources → recipes) before selectors/labels before tests
- Tests assert against the canonical C2 table — write them after the data they assert, but they are the story's acceptance gate
- Story complete before moving to the next phase

### Parallel Opportunities

- T004 ∥ T005 (engine vs validator, different files); T008 alongside once T004 lands
- T011 ∥ T013, T014 ∥ T013 (selectors vs content data, different files)
- T018 ∥ T017 (selectors vs quest-book, different files); T019 ∥ T018
- T021 ∥ T022 (content vs quest-book, different files)
- T025 ∥ T026 (test vs UI icons, different files)

### Parallel Example: User Story 4

```text
# After Foundational + US1, launch together (different files):
Task: "T013 — add 6 dependency resources + 6 recipes in src/content/steam.ts"
Task: "T014 — add names/labels + alloy- verb rule in src/state/steam-selectors.ts"
# Then T015 fidelity test in tests/unit/content/steam-content.test.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001)
2. Complete Phase 2: Foundational tool seam (T002–T008) — CRITICAL, blocks all stories
3. Complete Phase 3: User Story 1 brick chain (T009–T012)
4. **STOP and VALIDATE**: quickstart V1 steps 1–4 (admin grants allowed) — brick chain craftable and fireable

### Incremental Delivery

1. Setup + Foundational → tool seam ready
2. US1 → brick chain (MVP demo)
3. US4 → dependency items real (hatch inputs exist)
4. US2 → parts craftable + multiblock assembles + old build removed (feature headline)
5. US3 → 1:1 yields + quest re-wiring (full loop per SC-003)
6. Polish → save-compat proof, icons, gates, ledger

### Notes

- Spec errata (research R7 "38 bricks" prose, R8 knife-consumption wording): implement the FRs and the data-model.md §4 ledger (110 fired bricks / 37 shaping crafts) as written — do NOT encode "38" anywhere; spec-note correction is an owner follow-up, not a task here
- FR-021 companion quest: SKIPPED per owner — no task, quest count stays 35
- Data rule: any recipe/quest fact re-verification uses the committed gtnh-recipe-browser datasets (2.9.3-v7); if the REST API is started (`npm run api` in `C:/Users/danii/orca/gtnh-recipe-browser`), stop it and confirm port 8787 is clear before finishing
- All amounts via `d()` from `src/lib/decimal.ts` (Constitution III); quest targets use the existing `target: number` convention
- Commit after each task or logical group; T016+T017 always in one commit

---

## Generated from

- `/speckit-tasks` on branch `239-coke-oven-multiblock` — spec.md, plan.md, research.md (R1–R14), data-model.md (§1–§6), contracts/steam-content.md (C1–C5), quickstart.md (V1–V6)