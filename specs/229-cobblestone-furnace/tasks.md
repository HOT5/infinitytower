# Tasks: Cobblestone Item & GTNH Furnace Recipe

**Input**: Design documents from `/specs/229-cobblestone-furnace/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R9), data-model.md (exact table rows + test-ledger anchors), contracts/content-schema.md, quickstart.md.

**Tests**: FR-010 explicitly requests new coverage and a stale-test sweep — test tasks ARE included. They run in **CI only** per owner policy: never invoke the test runner locally (`npm run test` / `npx vitest` are banned in the implement step). Local gates are `npm run typecheck` + `npm run lint`; in-game verification uses `/web-game-playtest`.

**Organization**: One tightly-coupled content/economy diff across five user stories. Phases follow plan.md's work order (data/UI diff → test sweep → gates → chores) grouped by story priority. Cross-story same-file edits (steam.ts, steam-selectors.ts, manual.test.ts, persistence.test.ts) are strictly sequential — noted in Dependencies.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Exact file paths in every description

## Global Constraints (apply to every implementation task)

- **No code comments anywhere** in shipped code (owner rule — FR-011).
- **Zero engine edits**: nothing under `src/engine/**` is touched (`furnace.ts`, `steam.ts`, `veins.ts`, `save/**`). The furnace firing-recipe seam absorbs the new recipe with no engine change (research R1; Constitution II/XI).
- **No save migration, no version bump**: `STEAM_SAVE_VERSION` stays 29; `migrate()` untouched; the change is purely additive content (FR-009, R6).
- **`tests/unit/steam/budget.test.ts` is NOT edited** — its expected ledger (BASE_MS 637000: coal "9", copper "13", copperIngot "14", charcoal "54") must stay byte-identical; the fixtures strategy keeps every walkthrough timestamp (R7).
- **No new dependencies or abstractions**; reuse `d()`/Decimal (`src/lib/decimal.ts`), `ResourceIcon`, and the existing content/selector/icon tables.
- No combat vocabulary anywhere (CI combat-regex smoke gate stays green).
- Ponytail skill active for all code tasks; `/ponytail-debt` runs after (Constitution X).
- The implement step does **not** commit — the after-implement `speckit.git.commit-push` hook owns commit + push.

## Path Conventions

Single Vite project at repo root: `src/`, `tests/`. Layer order `content/ → engine/ → state/ → ui/`; this feature touches only `src/content/`, `src/state/`, `src/ui/`, and `tests/unit/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No project initialization needed — existing TypeScript + React project on branch `HOT5/237-specify`. All SDD artifacts are already on disk (uncommitted until the after-implement hook). No setup tasks.

---

## Phase 2: Foundational — Design Gate (BLOCKS the MinePanel edit)

**Purpose**: Constitution XII mandates the frontend-design gate before any visual/interactive change.

- [ ] T001 [P] Invoke the `/frontend-design` skill (MANDATORY Constitution XII gate) BEFORE touching src/ui/screens/steam/MinePanel.tsx: it owns the final visual call on the mine row — the 8×8 stock-pixel icon vs the current 12×12 mask style, and the row/hint/announcement presentation. Name, hint, announcement, and button wording are already fixed by spec.md FR-005/FR-006 and data-model.md — the gate decides pixels only. No mockup drove this change, so no mockup-fidelity check. Also confirm the ponytail skill is active for all code tasks (Constitution X). No file changes.

**Checkpoint**: Design brief recorded — US1 UI work may begin.

---

## Phase 3: User Story 1 — Mining stone yields cobblestone (Priority: P1) 🎯 MVP

**Goal**: The `mine-stone` source yields a new `cobblestone` item (1/dig); the Mine row, dig button, announcement, inventory, and admin catalog all speak cobblestone. Source id, tab, and pickaxe gate unchanged (quest counters key by source id — R2).

**Independent Test**: Fresh profile with a Flint pickaxe digs → gains 1 Cobblestone (never Stone); Mine row reads "Cobblestone" / "+1 Cobblestone per dig"; announcement "Dug 1 cobblestone."; Inventory and Admin Resources list Cobblestone with its stock icon. (CI: SteamMvpScreen + manual gating + persistence gather tests.)

### Implementation for User Story 1

- [ ] T002 [US1] Content data in src/content/steam.ts per data-model.md → "Content-table edits" rows 1–2: insert `"cobblestone"` into `resources` directly after `"stone"` (line ~288); change the `mine-stone` source (line ~343) `gain: { stone: d(1) }` → `gain: { cobblestone: d(1) }` — id, tab, and `pickaxe-tier ≥ 1` requirement untouched (FR-001, FR-002).
- [ ] T003 [P] [US1] Icon entry in src/ui/components/stockPixels.ts: add one `cobblestone` entry — 8 rows × 8 chars using the existing palette letters (`a b s l h` grey-rock family; `gravel`/`dirt` as style reference), art direction irregular cobble chunks with dark mortar seams (FR-006, R8). Rendered via the existing `ResourceIcon` fallback chain — no other icon file touched.
- [ ] T004 [P] [US1] Display names in src/state/steam-selectors.ts per data-model.md → "Content-table edits" (selectors) rows: `RESOURCE_NAMES` (line ~165) add `cobblestone: "Cobblestone"` next to `stone`; `SOURCE_LABELS` (line ~211) `"mine-stone": "Dig stone"` → `"Dig cobblestone"`. Leave `sourceVerb("mine-stone")` → "Collect" as is (R9) (FR-005).
- [ ] T005 [US1] Mine row in src/ui/screens/steam/MinePanel.tsx per the T001 brief and data-model.md → "UI-surface edits" table: line 50 `transition?.gain["stone"]` → `gain["cobblestone"]`; line 52 announcement → `Dug ${gain.toString()} cobblestone.`; line 153 `<PixelIcon name="stone" /><b>Stone</b>` → `<ResourceIcon id="cobblestone" /><b>Cobblestone</b>` (swap the now-unused `PixelIcon` import for `ResourceIcon`); line 156 hint → "+1 Cobblestone per dig". Keep the "Loose stone" heading (line 150), all DOM ids (`mine-stone`, `mine-stone-reason`), the `gather-mine-stone` action id, and the "Requires Flint pickaxe." gate text (FR-005, FR-006). Depends on T001, T003, T004.

### Tests for User Story 1 (CI-only — do NOT run locally; written after the data rows they assert)

- [ ] T006 [US1] Stale sweep in tests/unit/ui/SteamMvpScreen.test.tsx per plan.md → Implementation notes step 4: lines 555–556 announcement "Dug 1 cobblestone."; lines 602–612 test name + `aria-label`/`textContent` "Dig cobblestone" + inventory check on `cobblestone` (blocked dig grants nothing — "0"); lines 616–626 test name, hint "+1 Cobblestone per dig", `inventory["cobblestone"]` "0"→"1"→"2", feedback "Dug 1 cobblestone."; line 566 describe name and line 714 test name ("dig stone row" → "dig cobblestone row" — cosmetic renames). Keep line 60 "Loose stone" heading and line 655 `gather-mine-stone` null-check. Grep the file for any remaining `stone`/`Stone` assertion and update per the same pattern.
- [ ] T007 [US1] Stale sweep in tests/unit/steam/manual.test.ts "denies mine-stone without a pickaxe tier…" (lines 94–102): `stock(denied.state, "stone")` → `stock(denied.state, "cobblestone")` = "0"; tiered dig → `stock(tiered.state, "cobblestone")` = "1" and stone stays "0" (assert both) (FR-010).
- [ ] T008 [US1] Stale sweep in tests/unit/steam/persistence.test.ts (lines 394–397): gather `mine-stone` → `stock(gathered.state, "cobblestone")` = "1"; keep a stone = "0" check.
- [ ] T009 [P] [US1] Verify-only sweep in tests/unit/steam/admin-grant.test.ts: the admin catalog derives from `steamContent.resources`, so Cobblestone appears automatically (US1 scenario 4); grep for resource-count assertions (none found during planning) — update only if any exist.

**Checkpoint**: US1 complete — cobblestone obtainable, visible, and grantable; MVP slice of the economy.

---

## Phase 4: User Story 2 — The furnace is built the GTNH way (Priority: P1)

**Goal**: `build-furnace` costs exactly 3 flint + 6 cobblestone (GTNH 2.9.3 shaped recipe), replacing 8 stone; the row blocker names the exact shortfall for free (R3 — no blocker work). The shared walkthrough and v23 persistence fixture survive the new cost without timestamp shifts (R7).

**Independent Test**: 3 flint + 6 cobblestone held → furnace installs, both consumed exactly; either input short by 1 → blocked "Missing …" naming it; 7 stone alone → no longer builds. (CI: new manual cost/blocker tests; the walkthrough still runs to 140000 and beyond.)

### Implementation for User Story 2

- [ ] T010 [US2] Recipe cost in src/content/steam.ts per data-model.md → "Content-table edits" row 3: `build-furnace` (line ~124) inputs `{ stone: d(8) }` → `{ flint: d(3), cobblestone: d(6) }` (FR-003). Same file as T002 — sequential. The `missing-input` blocker and its named shortfall come from the existing row selector (R3); no selector or UI work.
- [ ] T011 [US2] Helper rebuild in tests/unit/steam/manual.test.ts `toFurnace()` (lines 29–52) per research R7: after the workbench add gravel ×9 gather + `craft-flint` ×3, then `build-furnace` pays 3 flint + 6 cobblestone (the 12 `mine-stone` digs yield 12 cobblestone ≥ 6). Keep the force-installed coke oven and the fact assertions.
- [ ] T012 [US2] New tests in tests/unit/steam/manual.test.ts (FR-010a, SC-002): `build-furnace` blocked `"missing-input"` at 2 flint + 6 cobblestone and at 3 flint + 5 cobblestone; succeeds at exactly 3 + 6 consuming both inputs. Same file as T011 — sequential.
- [ ] T013 [US2] Walkthrough ripple in tests/unit/steam/fixtures.ts per research R7 (minimal-ripple strategy — **keep every existing timestamp**): gravel gather ×3 → **×12** at t=0 (line 44); add `recipeBatches`-style `craft-flint` ×3 at ~135000–137000 (before `build-furnace` at 140000, which keeps its timestamp and now pays 3 flint + 6 cobblestone); extend the `WalkthroughAction` union (line 7) with `{ kind: "adjust"; gain: Record<string, number>; spend: Record<string, number> }` and handle it in `applyWalkthroughStep` (line 86) by converting with `d()` and applying directly to inventory — `adjust` is not a `SteamCommand`, so it must not be spread into `applySteamCommand`; add one step: `adjust` +12 stone at ~138000 (coke oven −4 at 139000, mortar −8 at 252000 — stone ends 0; flint: 3 crafted −3 furnace +1 crafted −1 mortar = 0). The existing `craft-flint` ×1 at 251000 stays (gravel remainder 3). All downstream steps/facts/ledgers stay byte-identical — `budget.test.ts` (BASE_MS 637000 snapshots) and the fixtures.ts setup helpers (632000/638000/652000/666000) keep their snapshots untouched.
- [ ] T014 [US2] Fixture reseed in tests/unit/steam/persistence.test.ts v23 test (lines 518–548) per plan.md step 4: line 522 seed `stone: "8"` → `flint: "3", cobblestone: "6"`; line 531 `stock(built, "stone")` = "0" → `stock(built, "flint")` = "0" plus cobblestone "0". Timing (140000), migration expectations (`[null]` at 526, `[null, null]` at 539), and the charcoal-batch assertions are unchanged — the walkthrough keeps its timestamps (coke oven still installed at 139000).

**Checkpoint**: US2 complete — GTNH furnace cost live; shared fixtures survive it.

---

## Phase 5: User Story 3 — Cobblestone smelts back into stone (Priority: P1)

**Goal**: New declarative furnace recipe `smelt-cobblestone` (1 cobblestone → 1 stone) keeps the five stone-consuming recipes supplied (FR-007); the cobblestone row appears in the furnace load list automatically (R1). The tutorial flow test gains honest wood-fuel smelt arithmetic.

**Independent Test**: Load cobblestone into a fired furnace → "Cobblestone" row with "…makes stone" hint; smelting yields 1 Stone per unit at normal heat/fuel cost; smelted stone crafts the mortar / builds the coke oven. (CI: new smelt + shape tests; steam-content recipe list; reordered manual flow reaches the mortar.)

### Implementation for User Story 3

- [ ] T015 [US3] New recipe in src/content/steam.ts per data-model.md → "Content-table edits" row 4: insert after the `fire-clay-bucket` entry (line ~216), before `build-lathe`: `{ id: "smelt-cobblestone", stationId: "furnace", inputs: { cobblestone: d(1) }, outputs: { stone: d(1) }, durationTicks: 1, requirement: { kind: "installed", stationId: "furnace" } }` (FR-004, R1). Same file as T010 — sequential. Derived automatically, no further edits: furnace `allowedRecipeIds`, `furnaceSmeltables` load-list entry (`perUnit 1`, `recipeId`), `steamRecipeVerb` ("Smelt" via the `smelt-` prefix), validator two-way check.
- [ ] T016 [US3] Label in src/state/steam-selectors.ts per data-model.md: `RECIPE_LABELS` (line ~230) add `"smelt-cobblestone": "Smelt cobblestone"` (workshop furnace row label; otherwise the raw id renders). Same file as T004 — sequential.

### Tests for User Story 3 (CI-only — do NOT run locally)

- [ ] T017 [US3] New tests in tests/unit/steam/manual.test.ts (FR-010b/c, SC-003): (a) cobblestone smelt 1:1 — `loadFurnaceOre` cobblestone + `startFurnace` + advance → stone grows 1 per tick at the normal fuel cost (mirror the gold/copper Furnace-Workbench tests, lines 342–390); (b) load-list/`furnaceSmeltables` shape: `cobblestone → { outputId: "stone", perUnit: 1, recipeId: "smelt-cobblestone" }`. Same file as T011/T012 — sequential.
- [ ] T018 [US3] Honest reorder of the tutorial-flow test in tests/unit/steam/manual.test.ts (lines ~125–179) per research R7 and data-model.md → "Test-ledger anchors", with wood-fuel smelt arithmetic: gather wood **×7** (was ×5) and gravel **×12** (was ×3); after the workbench (120000) craft flint ×3; build the **furnace before the coke oven** (flint "0", cobblestone "6"); fuel it with wood (`setAllFurnaceFuel`); `loadFurnaceOre` cobblestone ×4 (cobblestone "2"); `startFurnace` (wood −2); advance ~4 ticks → stone "4"; then `build-coke-oven` (stone "0", brick "46"); then `make-charcoal` (charcoal "2", wood "2"). Ledger anchors: wood ×7, clay ×18, mine-stone ×12 (→ 12 cobblestone), gravel ×12; order workbench (120000) → craft-flint ×3 (flint 3, gravel 3) → build-furnace (flint 0, cobblestone 6) → fuel wood → load cobblestone ×4 → startFurnace (wood −2, capacity 4) → ~4 ticks (stone 4) → build-coke-oven (stone 0, brick 46) → make-charcoal (wood "2", charcoal "2"). Affected current lines shift accordingly: 138–140 (wood/stone/gravel gathers), 146 (wood after bench), 161–162 (brick/stone after coke oven), 165–170 (furnace block moves before the coke oven and asserts flint/cobblestone instead of stone), 176 (wood). Same file as T011/T012/T017 — sequential.
- [ ] T019 [US3] Stale sweep + new shape assertion in tests/unit/content/steam-content.test.ts per plan.md step 4: recipe-id list (lines 142–173) — insert `"smelt-cobblestone"` between `"fire-clay-bucket"` and `"build-lathe"`; source-id list (lines 124–141) unchanged (`mine-stone` stays); add a shape assertion for the new recipe (inputs/outputs/`durationTicks` 1/requirement installed-furnace); `runnable.size === recipes.length` (line 226) and the validator-equality tests (lines 215, 240–241) stay green — reachable via build-furnace; generic validation passes.

**Checkpoint**: US3 complete — stone economy intact through smelting; all three P1 stories land as one coherent diff.

---

## Phase 6: User Story 4 — The quest book tells the truth (Priority: P2)

**Goal**: Tutorial/Stone Age quest texts that point at the mine output are reworded to cobblestone; ids, events, targets, titles, and prerequisites untouched — existing counters keep filling (R2).

**Independent Test**: Tutorial chapter reads "Gather cobblestone ×32 in the Mine" (and ×12 / ×128 variants); "Fire, Fire, Grandpa!" description references the flint-and-cobblestone hearth; digging still completes the gather objectives. (CI: quest-book.test.ts verify-only.)

### Implementation for User Story 4

- [ ] T020 [US4] Text rewordings in src/content/quest-book.ts — the four rows tabled in data-model.md → "Content-table edits (quest-book)": `q-tut-stone` (line ~82) objective label/description/reward; `q-t0-basic-processing` (line ~175) label/description/reward; `q-t0-upgrade` (line ~221) label/description/reward; `q-tut-fire` (line ~112) description references the flint-and-cobblestone hearth. Cobblestone wording throughout; quest **titles** ("Get That Stone" etc.), all event objects (`{ kind: "gather", sourceId: "mine-stone", target: N }`), targets, prerequisites, and the stone-consuming quests' descriptions (mortar/boiler/processor — still accurate) untouched (FR-008, R2).
- [ ] T021 [P] [US4] Verify-only sweep in tests/unit/steam/quest-book.test.ts: it asserts quest **ids/titles** (e.g. "Fire, Fire, Grandpa!" at lines 79–80) and event structure, none of which change; grep for objective-label assertions encoding "Gather stone" (none found during planning) — update only if any exist.

**Checkpoint**: US4 complete — no quest text promises stone from the mine.

---

## Phase 7: User Story 5 — Existing saves survive untouched (Priority: P2)

**Goal**: Zero-risk rollout guarantee: v29 saves written before the change load with no error and no lost progress; cobblestone starts at 0; no migration ships.

**Independent Test**: A v29 envelope without a `cobblestone` inventory key loads cleanly — inventory/machines/facts/counters intact, cobblestone reads 0, a built furnace stays built. (CI: new persistence test; diff inspection confirms `src/engine/save/**` untouched.)

### Implementation for User Story 5

- [ ] T022 [US5] New test in tests/unit/steam/persistence.test.ts (FR-010#4, SC-004): a v29 envelope **without** a `cobblestone` inventory key loads cleanly and `stock(state, "cobblestone")` = "0" with inventory/machines/facts intact; include a built-furnace-stays-built assertion (US5 scenario 3). Same file as T008/T014 — sequential.
- [ ] T023 [US5] Diff inspection (no code): confirm nothing under `src/engine/save/**` changed, `STEAM_SAVE_VERSION` in src/engine/save/schema.ts still reads 29, and `migrate()` is untouched (FR-009, R6, quickstart §4). If any save file appears in the diff, stop and reconcile with the plan.

**Checkpoint**: US5 complete — save-survival guarantee covered.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T024 Run local gates `npm run typecheck` then `npm run lint` — both must be green (local authority). Do **not** run `npm run test` locally (CI-only owner policy); the swept/added tests are the CI authority — the implement step reports the sweep as "pending CI".
- [ ] T025 [P] Run `/ponytail-debt` to resolve any `ponytail:` comments introduced (none expected — pure table/label edits; the whole diff is rung-2 reuse per the plan's Constitution Check X).
- [ ] T026 [P] Update the Feature Ledger in .specify/memory/roadmap.md with the shipped feature row per the SDD workflow.
- [ ] T027 Validate with `/web-game-playtest` against `npm run dev` per quickstart.md §3 (all 7 scenarios: gated dig → cobblestone drops/row/hint/announcement/inventory+search → furnace blocker naming shortfalls → exact 3+6 build → furnace load list "makes stone" + smelt → quest rewordings → admin grant; console clean, combat vocabulary absent) and §4 save-survival check (pre-change v29 save reloads with zero console errors, Cobblestone reads 0, built furnace stays built).
- [ ] T028 FINAL — Verify the implementation matches spec.md: FR-001–FR-011 and every acceptance scenario (US1–US5, edge cases) against the built app; fix any mismatch. Walk every data-model.md row against the shipped diff.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: nothing to do.
- **Phase 2 (Foundational)**: T001 design gate blocks the MinePanel edit (T005) and all UI work.
- **Phase 3 (US1)**: after T001. Within it: T002 → T005; T003/T004 parallel with T002; T006–T009 after their asserted data lands.
- **Phase 4 (US2)**: after US1 (needs `cobblestone` in resources + the mine gain). T010 → T013/T014; T011 → T012 (same file, sequential).
- **Phase 5 (US3)**: after US2 (the recipe consumes cobblestone; the reorder test builds the furnace). T015 → T016; T017 → T018 (same file, sequential); T019 independent.
- **Phase 6 (US4)**: after US1 (texts reference the cobblestone item). Independent of US2/US3/US5.
- **Phase 7 (US5)**: after US2 (the v29 fixture reseed mirrors the new cost); the new persistence test needs the content diff.
- **Phase 8 (Polish)**: after all stories. T024 before T027; T028 last. T025 ∥ T026.

### User Story Dependencies

- **US1 (P1)**: Foundational gate only — the MVP slice.
- **US2 (P1)**: US1 data (cobblestone must exist as a resource and mine yield).
- **US3 (P1)**: US1 data + US2 cost (the smelt recipe and the tutorial reorder ride the same diff).
- **US4 (P2)**: US1 (display item); text-only — otherwise independent.
- **US5 (P2)**: all content diffs (verifies their save-safety); test + inspection only.

### Same-file sequencing (strictly sequential — no parallelism)

- src/content/steam.ts: T002 → T010 → T015.
- src/state/steam-selectors.ts: T004 → T016.
- tests/unit/steam/manual.test.ts: T007 → T011 → T012 → T017 → T018.
- tests/unit/steam/persistence.test.ts: T008 → T014 → T022.

### Parallel Opportunities

- T003 ∥ T004 ∥ T002 (different files: icon table, selector table, content table).
- T009, T021 (verify-only greps) standalone.
- T025 ∥ T026 (different concerns, no file conflict).
- Everything else is sequential — one implement worker, one coupled diff.

---

## Implementation Strategy

### MVP First

1. T001 design gate.
2. T002–T005 (data + icon + labels + Mine row) → **STOP and VALIDATE**: dig yields cobblestone, row/hint/announcement correct.
3. T010–T015 (cost + recipe) completes the P1 economy — note the three P1 stories ship as **one coherent diff**: US1 alone would strand the stone economy (stone-consuming recipes exist, stone's only source becomes smelting), so the MVP checkpoint is review order, not a shippable increment.
4. T018–T023 (tutorial reorder, quest texts, save-survival tests).
5. Polish → gates, playtest, ledger, final spec verification; commit + push handled by the after-implement `speckit.git.commit-push` hook.

### Notes

- Every task touching shipped code: **no code comments** (owner rule).
- Tests never run locally; CI is the test authority (`budget.test.ts` expectations stay untouched — R7).
- `mine-stone` keeps its source id everywhere (FR-002/R2); quest ids/targets untouched (FR-008) — only display text changes.
- Save schema untouched: steam v29 / coal v21 / vein v4 (FR-009).
- The `adjust` walkthrough member converts plain numbers with `d()` inside `applyWalkthroughStep` — it is not a `SteamCommand` (T013).