# Tasks: Gathering Screen "Hand" Tab — Friendly Animal Units

**Input**: Design documents from `/specs/238-hand-tab/`

**Prerequisites**: plan.md, spec.md, research.md (R1–R9), data-model.md (exact drop tables, save delta, copy table, test-ledger anchors), contracts/content-schema.md, quickstart.md.

**Tests**: FR-013 explicitly requests new coverage and a stale-test sweep — test tasks ARE included. They run in **CI only** per owner policy: never invoke the test runner locally (`npm run test` / `npx vitest` are banned in the implement step). Local gates are `npm run typecheck` + `npm run lint` + `npm run build`; in-game verification uses `/web-game-playtest`.

**Organization**: One tightly-coupled content/engine/save/UI diff across four user stories. Phases follow plan.md's work order (content+engine+save diff → selectors → UI → test sweep → gates → chores) grouped by story priority. Cross-story same-file edits (steam-selectors.ts, stockPixels.ts, SteamMvpScreen.test.tsx) are strictly sequential — noted in Dependencies.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths in every description

## Global Constraints (apply to every implementation task)

- **NO code comments anywhere** in shipped code (owner rule — FR-014; this overrides the ponytail `ponytail:` comment marker — any deliberate shortcut is recorded in plan.md/research.md instead, never in code).
- **npm only** (never pnpm); `npm install` first if `node_modules` is missing.
- **Tests run in CI only** — the implement step never runs the test runner; report the sweep as "pending CI" (FR-014, SC-006).
- **No new dependencies or abstractions**: reuse `createRng`/`nextRng`/`rollDecimal` (`src/engine/rng.ts`), the `SourceDef`/gather seam, `CompactAction`/`PixelIcon`/`ResourceIcon`/`stockPixels`, the `LOCATIONS`/tab plumbing, `d()`/Decimal via `src/lib/decimal.ts`.
- **No combat vocabulary anywhere** in rendered copy (CI combat-regex smoke gate stays green; data-model.md copy table; toughness values are never rendered).
- **Save scope is exactly one new field**: `SteamState.rng`, version 29 → 30. Coal v21 (`CURRENT_SAVE_VERSION`) and vein v4 (`VEIN_SAVE_VERSION`) untouched.
- **No quest changes**: `src/content/quest-book.ts` untouched; `field-scavenge` ids/targets/events stay (FR-011). No new quest ships.
- Ponytail skill active for all code tasks; `/ponytail-debt` runs after (Constitution X).
- The implement step does **not** commit — the after-implement `speckit.git.commit-push` hook owns commit + push.

## Path Conventions

Single Vite project at repo root: `src/`, `tests/`. Layer order `content/ → engine/ → state/ → ui/`; this feature touches `src/content/`, `src/engine/`, `src/state/`, `src/ui/`, and `tests/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No project initialization needed — existing TypeScript + React project on branch `HOT5/238-specify`. All SDD artifacts are already on disk (uncommitted until the after-implement hook). No setup tasks.

---

## Phase 2: Foundational — Design Gate (BLOCKS all component code)

**Purpose**: Constitution XII mandates the frontend-design gate before any visual/interactive change.

- [X] T001 [P] Invoke the `/frontend-design` skill (MANDATORY Constitution XII gate) BEFORE touching any component code: it owns the final pixel strings for the six animal icons, the seven resource icons, and the `hand` rail mask (8-char rows, existing 15-char palette per data-model.md), the `div.scene-surface` strip styling, and the copy polish (row measures, nothing-lines, group heading — defaults tabled in data-model.md → "Hand-panel copy"; gate may polish wording, nothing-line must never be empty and must pass the combat regex). Also confirm the ponytail skill is active for all code tasks (Constitution X). No `/pixelfx`, `/pixelorama`, or `/game-sfx` work in this item (no animated scene, no new sound design). No file changes.

**Checkpoint**: Design brief recorded — US1 UI work may begin.

---

## Phase 3: User Story 1 — Find the animals and hit one for drops (Priority: P1) 🎯 MVP

**Goal**: The Gathering screen gains a third location tab **Hand** listing the six friendly animals (cow, pig, sheep, chicken, slime, bat); each is a regular ungated gather source whose authored `drops` table resolves per hit through one pure branch in `applyGather`, using a seeded `RngState` threaded through `SteamState`.

**Independent Test**: Fresh profile → Gathering rail shows Forest, Mine, Hand; selecting Hand lists six rows with pixel icons and a working Hit button each; hitting a cow gains raw beef/leather within researched ranges; hitting the bat announces a clear nothing-result. (CI: steam-content source list + SteamMvpScreen Hand-row + smoke combat-gate tests.)

### Implementation for User Story 1

- [X] T002 [US1] Content data in `src/content/steam.ts` per plan.md step 2 and data-model.md: add the `DropEntry` interface (`resource: ResourceId; min: Decimal; max: Decimal; chance: number` — data-model.md → "DropEntry"; `min`/`max` are authored Decimals per FR-006, `chance` a bounded ratio constant per data-model.md → "DropEntry"); extend `SourceDef` with `drops?: readonly DropEntry[]` (presence — not length — selects the probabilistic path; `drops: []` = hittable, zero-yield) and `toughness?: number` (recorded research-note HP, data only, never rendered); append the seven resources (`rawBeef`, `rawPorkchop`, `rawMutton`, `rawChicken`, `feathers`, `egg`, `slimeball`) after `"wool"` per data-model.md → "New resources"; append the six `hand-cow`…`hand-bat` sources after `"spring-water"` per data-model.md → "Hand sources" table (all `tab: "Hand"`, `gain: {}`, `requirement: EMPTY`; drops + toughness exactly per the table; `hand-chicken` rawChicken 0–1 @0.75 stays the flagged note approximation; `hand-bat` gets `drops: []`). (FR-001–FR-004, R1.)
- [X] T003 [US1] Validator in `src/content/validate.ts` per plan.md step 3 and data-model.md → "Validation rules": in the source loop, when `drops !== undefined` — `source.gain` must be empty; every entry's `resource` ∈ `resources`; `DropEntry.min`/`DropEntry.max` finite and ≥ 0 with `min.lte(max)`; `DropEntry.chance` a finite number in `(0, 1]`; `SourceDef.toughness` (when present) integer ≥ 1. `validateSteamContent(steamContent)` must still return `[]`. (Constitution II; existing generic checks unchanged.)
- [X] T004 [US1] Engine in `src/engine/model.ts` + `src/engine/steam.ts` per plan.md step 4: `SteamState` += `rng: RngState` (data-model.md → "`SteamState.rng`"); `createInitialSteamState` += `rng: createRng(\`steam-${nowMs}\`)` (house pattern: `vein-${nowMs}`, `mine-${nowMs}`); `applyGather` gains one branch — when `source.drops !== undefined`, roll one pure helper in `steam.ts` reusing `nextRng` + `rollDecimal` from `./rng`: per entry a chance roll (`value < chance`), then `rollDecimal(rng, min, max)`; accumulate one `AmountMap` in table order; write the advanced rng back; gains land via the existing `addOutputs`. Fixed-gain path, `bumpCounters` (gather events by source id), and `settleFacts` unchanged. No `Math.random()`, no clock reads under `src/engine/`; the roll is a pure function of `(state.rng, source.drops)`. (FR-005, FR-006, Constitution III/IV/XI, R2.)
- [X] T005 [US1] Selectors in `src/state/steam-selectors.ts` per plan.md step 6 and data-model.md → "UI strings": `SteamTabId` += `"hand"`; `STEAM_TAB_LABELS` += `hand: "Hand"`; `SOURCE_LABELS` += the six `"Hit the …"` labels (table rows in data-model.md). No other selector change (`sourceVerb`, `RECIPE_LABELS`, `STATION_ROW_NAMES`, `steamInputJumpTarget` stay — empty gain maps never match; R1/R4). `RESOURCE_NAMES` is added in US3 (T016) — same file, sequential.
- [X] T006 [P] [US1] Rail entry in `src/ui/screens/steam/shared.ts`: `LOCATIONS` += `{ id: "hand", label: "Hand" }` after Mine (R4). The `LOCATIONS.map` render and its ARIA tablist pattern need no change.
- [X] T007 [P] [US1] Animal icons in `src/ui/components/stockPixels.ts`: add six entries — `cow`, `pig`, `sheep`, `chicken`, `slime`, `bat` — 8-char rows in the existing 15-char palette per the T001 brief and research R7 (slime → g/f/v greens, bat → a/b/s darks, pig → r/o pinks, chicken → y/o/h with r comb). Gate-owned strings. (FR-008; same file as T017 — sequential.)
- [X] T008 [P] [US1] Rail mask in `src/ui/components/PixelIcon.tsx`: add `pixelMasks.hand` (12-row hand/paw silhouette rail icon, gate-owned per T001) — required, not optional: without it the rail plate silently falls back to the stone mask (R7).
- [X] T009 [P] [US1] CSS rule in `src/ui/styles` (`production.css` next to the other `.scene-surface` rules per plan.md step 7): one small rule for the hand strip inside `.scene-surface` (flex, centered, icon size, `image-rendering: pixelated`) per the T001 brief; existing `.scene-surface` chrome reused, no layout drift.
- [X] T010 [US1] New `src/ui/screens/steam/HandPanel.tsx` per plan.md step 7, research R5/R6, and the T001 brief: `section#hand` (tabpanel, `aria-labelledby="tab-hand"`, `hidden={tab !== "hand"}`, `data-requirements="M01 M02"` like Forest) → `h2.screen-title` "Hand" → active-only `div.scene-surface` icon strip (six `PixelIcon pixels={stockPixels[animalId]}`) → `div#hand-actions.panel.compact-actions` with group "Friendly animals": six `CompactAction` rows built from `steamContent.sources.filter((s) => s.tab === "Hand")` — row/button id `gather-${source.id}`, animal noun derived from the id (`"hand-cow"` → "Cow", `stationLabel()` precedent), icon `PixelIcon name={animalId} pixels={stockPixels[animalId]}`, measure = drop ranges joined " · " (bat row: "No drops" — valid, never broken-looking), button text "Hit" + `aria-label` = `steamSourceLabel(source.id)`; click → `store.dispatchSteam({ kind: "gather", sourceId })`; announcement from `transition.gain` (gains " · "-joined with lowercase resource names, or the data-model.md nothing-line — never empty-on-success); `detail` renders `result(row.id)` like ForestPanel. Props mirror the Forest/Mine minimal set `{ tab, announce, result, message }`. Depends on T001, T006–T009. (FR-001, FR-007, FR-008, FR-010.)
- [X] T011 [US1] Wiring in `src/ui/screens/SteamMvpScreen.tsx` per plan.md step 7 and research R4: `SOURCE_TABS` += `"hand"`; `setTab`'s location branch becomes a `LOCATIONS` membership test; import + render `<HandPanel tab announce result message />` in ForestPanel's children slot (next to `MinePanel`). Depends on T006, T010.
- [X] T012 [P] [US1] Stale sweep in `tests/unit/content/steam-content.test.ts` per data-model.md → "Test ledger": source-id list (lines 124-141) += the six `hand-*` ids appended after `"spring-water"`; add drops-shape assertions (`hand-cow` entries match the data-model.md table; `hand-bat` empty); validator-equality (221-223) and goals-length tests stay green untouched. (CI-only.)
- [X] T013 [US1] New Hand-row coverage in `tests/unit/ui/SteamMvpScreen.test.tsx` per data-model.md → "Test ledger": select the Hand tab → six Hit buttons render; hit → announcement + inventory gain within researched ranges; zero-drop hit (bat) → clear nothing-line, row not broken; inventory name filter finds "Raw beef". The existing rail-keyboard test (45-62) is NOT touched here — it is updated in US4 (T023) when the rail nav changes; same file, strictly sequential after this task. (CI-only.)
- [X] T014 [P] [US1] Combat gate in `tests/smoke/app.test.tsx` per data-model.md → "Test ledger": `VEIN_PANEL_IDS` (lines 11-12) += `"hand"` (FR-010); verify the Hand panel's renderable copy stays combat-clean per the data-model.md copy table. (CI-only.)

**Checkpoint**: US1 complete — the Hand tab exists, every animal is hittable, drops land within researched bounds; MVP slice of the feature.

---

## Phase 4: User Story 2 — Drops honour the researched table, deterministically (Priority: P1)

**Goal**: The determinism/bounds contract as executable coverage: same seed + same hit sequence → identical results; every gain stays inside its entry's authored min–max; the bat and the chicken egg resolve cleanly. The engine implementation (seeded `RngState`, pure roll helper) landed in US1 T004 — this story is its verification.

**Independent Test**: Replay the same hit sequence from the same seed twice and compare inventories for equality; run a long simulated hit sequence and assert every drop stays within its entry's min–max. (CI: new `hand-drops.test.ts`.)

### Tests for User Story 2 (CI-only — do NOT run locally; written after the engine diff they assert)

- [X] T015 [US2] New `tests/unit/steam/hand-drops.test.ts` per plan.md step 8 and data-model.md → "Test ledger" (FR-005, FR-006, FR-013, SC-001, SC-002): (a) bounds — ≥1000 hits per animal, every per-hit per-resource gain within its entry's authored [min, max] and ≤ the summed ranges per hit; (b) determinism — `createInitialSteamState(0, steamContent)` twice (fixed `nowMs` → identical seed) + the same `applySteamCommand({ kind: "gather", sourceId: "hand-…" })` sequence → identical inventories and identical `rng` (`toEqual`); (c) bat resolves to zero gains cleanly; (d) chicken egg chance bounded (1/64 roll never guarantees a drop); (e) fixed-gain sources (forest-*/mine-*/field-scavenge) unaffected by the drops branch; (f) purity — no unseeded randomness or wall-clock input affects outcomes. Save round-trips live in US4 (T022) to keep this file independent of the save schema.

**Checkpoint**: US2 complete — the bounds/determinism contract is covered.

---

## Phase 5: User Story 3 — New resources behave like every other resource (Priority: P2)

**Goal**: The seven new items are legible: display names in the inventory/name filter/admin catalog/export (all derive from the lists — registration shipped in US1 T002) and pixel icons in the stockPixels style.

**Independent Test**: Gain each new item from a hit, find it in the inventory by name, and confirm its icon renders in rows and inventory. (CI: resource-names extension + SteamMvpScreen filter coverage from T013.)

### Implementation for User Story 3

- [X] T016 [US3] Display names in `src/state/steam-selectors.ts` per data-model.md → "New resources": `RESOURCE_NAMES` += the seven display names ("Raw beef", "Raw porkchop", "Raw mutton", "Raw chicken", "Feathers", "Egg", "Slimeball") inserted next to the `cotton`/`leather`/`string`/`wool` block. Same file as T005 — strictly sequential after it. (FR-003, SC-004.)
- [X] T017 [US3] Resource icons in `src/ui/components/stockPixels.ts`: add seven entries — `rawBeef`, `rawPorkchop`, `rawMutton`, `rawChicken`, `feathers`, `egg`, `slimeball` — 8-char rows, existing palette, gate-owned strings per the T001 brief and research R7 (meats → w/t/o/r family, egg → h/y/o, feathers → l/h/s). Rendered via the existing `ResourceIcon` fallback chain — no other icon file touched. Same file as T007 — strictly sequential after it. (FR-008.)
- [X] T018 [US3] Extend `tests/unit/steam/resource-names.test.ts` per data-model.md → "Test ledger": every `steamContent.resources` id resolves to a display name (`steamResourceName(id) !== id`) — covers the seven new names. (CI-only.)

**Checkpoint**: US3 complete — all seven items named, searchable, and iconified.

---

## Phase 6: User Story 4 — Old saves survive; the tab is keyboard-reachable (Priority: P2)

**Goal**: v29 steam saves load unchanged through the v30 bump (the migration is the cheapest shape in the repo: accepted-version chain + defaulting read — R3); the locations rail gains index-based wrap-around keyboard navigation over three locations.

**Independent Test**: Load a pre-change v29 save, confirm zero console errors and unchanged inventory/quest state; select the Hand tab via keyboard (arrows, Home, End) and hit an animal. (CI: persistence tests + SteamMvpScreen rail test.)

### Implementation for User Story 4

- [X] T019 [US4] Save schema in `src/engine/save/schema.ts` per plan.md step 5, data-model.md → "Save schema delta", and contracts §3: `STEAM_SAVE_VERSION` = 30; `SerializedSteamState` += `rng: SerializedRngState`; `serializeSteam` += `rng: { ...state.rng }`. Coal v21 / vein v4 untouched. (FR-012, Principle V.)
- [X] T020 [US4] Save migration in `src/engine/save/migrate.ts` per plan.md step 5, research R3, and contracts §3: `resumeSteamSave` accepted chain becomes `STEAM_SAVE_VERSION || 29 || 28 || 27`; `deserializeSteamState`: `rng` absent → keep the base default (`createInitialSteamState(0, …)` → seed `"steam-0"`, counter 0 — lossless, cosmetic; migrated profiles share the seed and diverge as hits accumulate); present → `parseRng` strict (malformed throws route to the existing slot-protected recovery). Everything else byte-identical; `loadSteamGame` never throws to the UI. (`seedCatalogResources` already seeds the seven new resources at ZERO on old saves — no work needed.) (FR-012, SC-003.)
- [X] T021 [US4] Rail keyboard nav in `src/ui/screens/steam/ForestPanel.tsx` per plan.md step 7 and research R4: the rail `onKeyDown` (currently lines 163-174, Forest/Mine toggle) becomes index-based over `LOCATIONS` with wrap-around — Home → first, End → last, arrows cycle (matches the top rail's wrap behavior); fixes the two-location dead-end (spec edge case "Rail keyboard wrap"). The `LOCATIONS.map` render needs no change. (FR-009.)

### Tests for User Story 4 (CI-only — do NOT run locally)

- [X] T022 [US4] Stale sweep + new cases in `tests/unit/steam/persistence.test.ts` per data-model.md → "Test ledger": line 315 `expect(STEAM_SAVE_VERSION).toBe(29)` → `toBe(30)`; rework the ~552 "loads a v29 save written before cobblestone existed" test into the true FR-012 case (explicit `version: 29`, no `rng` field → loads with defaulted rng, inventory/machines/facts/counters preserved); add a v30 rng round-trip (serialize → deserialize keeps seed/counter) and the export/import round-trip (moved here from `hand-drops.test.ts` so that file stays independent of the save schema); lines 154-165 / 500-506 future-version tests auto-adapt (`STEAM_SAVE_VERSION + 1` = 31 still rejected). (SC-003.)
- [X] T023 [US4] Rail keyboard sweep in `tests/unit/ui/SteamMvpScreen.test.tsx` per data-model.md → "Test ledger": rail test (45-62) — `End` from Forest now selects **Hand** (`tab-hand` focused); `ArrowRight` Forest→Mine unchanged; add Mine→Hand, wrap-around (End→Hand→ArrowRight→Forest, Home→Forest); focus follows selection. Line 111-129 five-top-tab list unchanged (top rail untouched). Same file as T013 — strictly sequential after it. (FR-009, SC-005.)

**Checkpoint**: US4 complete — v29 saves survive the bump; all three rail locations are keyboard-reachable.

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T024 Stale-test grep sweep per plan.md step 8 and research R9 across `tests/`: full-`SteamState` literal-equality assertions (the new `rng` field breaks them) and any remaining two-location rail / `End` / location assumptions; files verified during planning as expected-adapt (derive from content or spread state — update only if an anchor actually exists): `tests/unit/steam/admin-grant.test.ts`, `tests/unit/steam/fixtures.ts`, `budget.test.ts`, `manual.test.ts`, `production.test.ts`, `quest-book.test.ts`, `legacy.test.ts`, `tests/unit/ui/export-import-roundtrip.test.tsx`, `tests/smoke/steam-mvp.test.tsx`. (FR-013 — recurring CI breakage class; every anchor verified in data-model.md → "Test ledger".)
- [X] T025 Run local gates in order: `npm run typecheck`, then `npm run lint`, then `npm run build` (build re-runs typecheck and verifies the bundle) — all must be green (local authority). Do **not** run `npm run test` / `npx vitest` locally (CI-only owner policy); the swept/added tests are the CI authority — report the sweep as "pending CI". npm only.
- [X] T026 [P] Run `/ponytail-debt` to resolve any `ponytail:` comments introduced (none expected — owner rule forbids code comments; the whole diff is rung-2 reuse per research R1–R7 and the plan's Constitution Check X).
- [X] T027 [P] Update the Feature Ledger in `.specify/memory/roadmap.md` with the shipped feature row per the SDD workflow.
- [X] T028 Validate with `/web-game-playtest` against `npm run dev` per quickstart.md §3 (all 7 scenarios: tab exists with six ungated rows → drops land within researched ranges (cow ~20 hits, bat nothing-result) → rapid-hit spam stays in sync → inventory lists/icons/name-filter → keyboard rail over three locations with wrap → save compat: export envelope `version` 30, import round-trips, stripped v29 (no `rng`, `version: 29`) imports cleanly with progress preserved → combat vocabulary absent from Hand copy) — console clean.
- [X] T029 FINAL — Verify the implementation matches spec.md: FR-001–FR-014 and every acceptance scenario (US1–US4, edge cases: zero-drop outcomes, bat, fractional chances vs Decimal quantities, inventory growth, rail keyboard wrap, quest counters, rapid repeated hits) against the built app; walk every data-model.md row (drop tables, save delta, copy table) against the shipped diff; fix any mismatch.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: nothing to do.
- **Phase 2 (Foundational)**: T001 design gate blocks T007–T011 and all component work.
- **Phase 3 (US1)**: after T001 (for UI tasks). Within it: T002 → T003/T004/T005; T005 → T016 (later phase); T006–T009 parallel after T001; T010 after T006–T009; T011 after T010; tests T012–T014 after their asserted data lands.
- **Phase 4 (US2)**: after US1's engine diff (T004) — T015 only.
- **Phase 5 (US3)**: after US1 (resource ids must exist — T002); T016 after T005 (same file), T017 after T007 (same file); T018 independent.
- **Phase 6 (US4)**: after US1 (the Hand tab must exist for the rail/keyboard and v29-load coverage); T019 → T020 (save pair, review order); T022 after T019/T020; T023 after T013 (same file).
- **Phase 7 (Polish)**: after all stories. T024 after the sweeps land; T025 before T028; T029 last. T026 ∥ T027.

### User Story Dependencies

- **US1 (P1)**: Foundational gate only — the MVP slice.
- **US2 (P1)**: US1's engine diff (seeded rng + pure roll branch) — tests only.
- **US3 (P2)**: US1's content diff (resource ids); display/icon layer on top.
- **US4 (P2)**: US1's tab + rail entry; save schema + keyboard nav. Independent of US2/US3 otherwise.

### Same-file sequencing (strictly sequential — no parallelism)

- `src/state/steam-selectors.ts`: T005 → T016.
- `src/ui/components/stockPixels.ts`: T007 → T017.
- `tests/unit/ui/SteamMvpScreen.test.tsx`: T013 → T023.
- `src/engine/save/`: T019 → T020 (schema then migration; different files, review order kept).

### Parallel Opportunities

- T006 ∥ T007 ∥ T008 ∥ T009 (different files: shared.ts, stockPixels.ts, PixelIcon.tsx, CSS) after T001.
- T012 ∥ T014 (different test files); T018 standalone; T021 standalone within US4.
- T026 ∥ T027 (different concerns, no file conflict).
- Everything else is sequential — one implement worker, one coupled diff.

---

## Implementation Strategy

### MVP First

1. T001 design gate.
2. T002–T005 (content + validator + engine + selectors) → the drop mechanic exists and validates.
3. T006–T011 (rail entry, icons, mask, CSS, HandPanel, wiring) → **STOP and VALIDATE**: the Hand tab plays — six rows, hits drop within researched ranges. This is the MVP checkpoint (review order).
4. T012–T023 (test sweeps + new coverage; save bump + keyboard rail) — note all four stories ship as **one coherent diff**: the engine's new `rng` field and the save bump must land together or loaded saves lose/ignore rng, so the MVP checkpoint is review order, not a shippable increment.
5. Polish → sweep, gates, playtest, ledger, final spec verification; commit + push handled by the after-implement `speckit.git.commit-push` hook.

### Notes

- Every task touching shipped code: **no code comments** (owner rule — FR-014).
- Tests never run locally; CI is the verification authority (SC-006); `budget.test.ts`-style ledger snapshots must stay untouched unless T024's sweep finds a real anchor.
- `SteamState.rng` is the ONLY new persisted state; steam save 29 → 30; coal v21 / vein v4 untouched (FR-012, R3).
- Quest ids/targets/events untouched; no new quest ships (FR-011).
- `hand-chicken` rawChicken 0–1 @0.75 is the flagged approximation of the note's range-less "~0.75" — an owner-rejectable data edit (data-model.md → "Hand sources").
- The static icon strip is the recorded ponytail ceiling (research R6): an animated meadow scene is a future item under `/pixelorama` + `/pixelfx`, not this diff.