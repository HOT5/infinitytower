---

description: "Task list for feature 117 — Vein Loop Tuning"
---

# Tasks: Vein Loop Tuning (117)

**Input**: Design documents from `specs/117-vein-loop-tuning/` — spec.md, plan.md (D1–D7, coordinator-approved), research.md (R1–R4), data-model.md, contracts/save-migration.md, quickstart.md, checklists/requirements.md.

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅ — all settled on branch `HOT5/117-vein-loop-tuning` (tip 99731db, the plan commit).

**Tests**: INCLUDED (TDD-friendly) — updates to `tests/unit/vein/content.test.ts`, `tests/unit/vein/engine.test.ts`, `tests/unit/mining/vein-save.test.ts`; `tests/smoke/steam-mvp.test.tsx` and `tests/smoke/app.test.tsx` are verify-only (must stay green unmodified). **Tests run in CI only (owner policy)** — never run the suite locally; targeted throwaway engine sims are allowed for verification and are deleted before commit (plan Testing). npm only — never pnpm.

**Standing rules for every task** (recorded from plan.md + owner rules):

- NO code comments anywhere (owner rule) — the implement step reads tests, not code.
- NO `src/ui/` edits (FR-009 — 116's visual contract frozen); `/frontend-design` gate is **N/A** for this feature. Residual UI-honesty items (exhausted/tier-0 and tool-gap announcement text, optional X/10 progress readout) are recorded as follow-ups for a future UI spec that runs the gate (T019).
- No combat vocabulary in any rendered string (the smoke combat-regex gate in `tests/smoke/app.test.tsx` fails the build); the min-2 wording stays engine-internal.
- Unbounded quantities are `Decimal` via `src/lib/decimal.ts`; bounded counters (size, level, progress 0–10, cell index, tier) stay native numbers (Constitution III).
- Determinism (Constitution IV): placement is pure formula — `generateVeinField` consumes **no** rng; extraction draws and the respawn lottery keep the seeded `RngState`; no `Math.random()`/`Date.now()` under the engine.
- Frozen, never touched: the 10-block identification threshold, the 15×8 = 120-cell grid and cap, the min-2-per-mix respawn floor, the 4-layer compression of GTNH's 9-layer bands (115 owner decision), the 21-mix weights/densities/roles (FR-005), the coal v21 / steam v22 save envelopes, `src/engine/model.ts`, `src/state/store.ts`, `src/engine/rng.ts`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3 from spec.md)
- Include exact file paths in descriptions

## User Story → Phase Mapping

| Story | Delivered by |
|---|---|
| US1 — The discover loop reaches many veins (P1) | Phase 4 |
| US2 — Vein fill matches GTNH quantities (P1) | Phase 3 |
| US3 — Even grid distribution by formula (P2) | Phase 5 |
| (Cross-cutting) Save envelope v1→v2, FR-008 | Phase 6 |

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: workspace readiness. No new dependencies (plan Technical Context — ponytail rung 4: nothing here needs one).

- [X] T001 Verify branch `HOT5/117-vein-loop-tuning` is checked out at tip 99731db (the plan commit); abort and report to the coordinator if the tip differs. Run `npm install` if `node_modules` is missing (npm only, never pnpm). Confirm `npm run typecheck` is green on the untouched tree before any edit.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: core infrastructure that MUST be complete before ANY user story can be implemented.

**This phase is empty by design**: the feature adds no new modules and no new dependencies; `src/engine/model.ts` (VeinState/VeinCell shapes), `src/state/store.ts` (veinRuntime), and `src/engine/rng.ts` are unchanged (plan Project Structure); the `/frontend-design` gate is N/A (FR-009 — zero UI edits). The story phases below are dependency-ordered instead: US2's fill formula blocks US3's lattice cells and gives US1's stall/economy numbers their semantics; the save migration (Phase 6) blocks on US2 + US3. See Dependencies & Execution Order.

---

## Phase 3: User Story 2 — Vein fill matches GTNH quantities (Priority: P1) 🎯 MVP

**Goal**: each vein holds a block quantity derived from its GTNH table row — per-layer budget `ceil(size/8) + density`, totals running 12 (Diamond) → 44 (Lignite Coal) in GTNH order; every vein can be fully identified before it depletes, at any tier that can walk to it (FR-004/FR-005/FR-006).

**Independent Test**: content validation plus a full-field simulation: every mix's per-layer budget equals `ceil(size/8) + density`, totals run 12–44 in GTNH order, and no vein depletes before its 10th successful block (spec US2).

**Why first despite the P1 tie**: US2's budgets are the blocking prerequisite — US3's lattice cells carry them via `freshCell`, and US1's stall-parking (8/10) and click-economy numbers are new-budget semantics. Precedent: 115's "Story Completion Order (as delivered)" records the same dependency-driven ordering.

### Tests for User Story 2 (TDD — write FIRST, ensure they FAIL before implementation)

> **NOTE**: CI-only execution; red verified via a targeted throwaway sim (allowed, deleted before commit) — never run the suite locally.

- [X] T002 [P] [US2] Update `tests/unit/vein/content.test.ts` red-first (quickstart Scenario 1): every mix authors its GTNH `size` per data-model.md §VeinMixDef — `VeinMixDef.size` (Coal/LigniteCoal/Magnetite/Gold 32; Iron/Cassiterite/Copper/Salts/Redstone/CopperTin/MineralSand/GarnetTin/Dolomite 24; Soapstone/Diamond/Apatite/Lapis/Manganese/OilSand/KaoliniteZeolite/Mica 16); each mix's per-layer budget equals `layerBlockBudget` = `ceil(size/8) + density` (data-model.md §Fill formula — `layerBlockBudget(mix)`); totals monotone in both GTNH parameters and every total ≥ 12 (SC-003): Lignite Coal 44 > Coal 36 > {Cassiterite, OilSand, Dolomite} 28 > … > Soapstone/Apatite/Manganese/Mica 16 > Diamond 12; weights, densities and role materials still match the vault table verbatim (FR-005); the tuning fixture drops `blocksPerLayerBase` (line 147); the validator rejects a mutated non-positive/non-integer `size`, a per-layer budget < 3, and an infeasible lattice share `floor(gridCells / mixes.length) < guaranteedPerMix` (data-model.md §Validator rule changes).
- [X] T003 [P] [US2] Add the identification-safety simulation to `tests/unit/vein/engine.test.ts` red-first (quickstart Scenario 4, SC-004): full-field simulation at every walkable tier — the 10th successful block always precedes the final block (no vein depletes before identification); the descend branch keeps the `identified` flag; depletion after identification still respawns through the min-2 floor + weighted lottery with the 120 cap (FR-007; R2.4 — the loss edge needs a per-layer budget of 2.5, impossible for integer budgets ≥ 3).

### Implementation for User Story 2

- [X] T004 Update `src/content/veins.ts`: `VeinMixDef` gains `size: number` — author the 21 GTNH sizes per data-model.md §VeinMixDef — `VeinMixDef.size` (per-mix values and vault citation in T002; research R2.3 table); export the one-liner `layerBlockBudget(mix: VeinMixDef): number` = `Math.ceil(mix.size / 8) + mix.density` — the single generic home of the fill formula, used by the engine's `freshCell` and the validator so the formula exists exactly once (data-model.md §Fill formula — `layerBlockBudget(mix)`; plan D5); **remove `blocksPerLayerBase`** from `VeinTuning` (line 49) and the `veinContent` catalog (line 178) — dead data after the helper lands (data-model.md §VeinTuning — `VeinTuning.blocksPerLayerBase` removed; plan D4; `guaranteedPerMix: 2` survives as the respawn floor only, `identificationThreshold: 10` / `gridCells: 120` / `gridCols: 15` unchanged per FR-007); `validateVeinContent` updates: new `size` positive-integer check inside the per-mix loop; old rule 7 ("minable budget at the lowest reachable band ≥ threshold") replaced by `layerBlockBudget(mix) ≥ 3`; old rule 6 (`mixes × guaranteedPerMix ≤ gridCells`) replaced by the lattice-share guard `floor(gridCells / mixes.length) ≥ guaranteedPerMix` (min share 5 ≥ 2); the "unmineable at every tier" rule stays (Redstone passes via cinnabar) (data-model.md §Validator rule changes). No code comments.
- [X] T005 Update `src/engine/vein.ts` `freshCell` (line 24): per-layer remainders via `layerBlockBudget(mix)` — was `blocksPerLayerBase + density`; Decimal via `src/lib/decimal.ts` (Constitution III; data-model.md §Engine surface changes — `freshCell`). Update the `tests/unit/vein/engine.test.ts` `mkCell` fixture budget (lines 22, 144, 442) to `layerBlockBudget` — the fixture mirrors production. No code comments.

**Checkpoint**: US2 acceptance scenarios 1–4 — budget table + safety simulation red→green (targeted); `npm run typecheck` + `npm run lint` green; zero `src/ui/` edits.

---

## Phase 4: User Story 1 — The discover loop reaches many veins (Priority: P1)

**Goal**: the player clicks "Discover a new vein"; the miner always walks to a different cell that holds a vein workable at their pickaxe tier, and every cell walked to identifies within a small number of Mine-block clicks — rows accumulate past two instead of stalling (the owner's complaint resolved; FR-001/FR-002).

**Independent Test**: with a tier-1 pickaxe on a fresh field, run repeated discover → Mine-block cycles; every cycle must end in a new discovered-vein row within ≤ 25 clicks, and the Discover button must never be silent (spec US1).

**Depends on**: Phase 3 (US2) — the stall-parking (8/10) and click-economy numbers are new-budget semantics. Code-independent of Phase 5 (US3), but both touch `vein.ts` / `engine.test.ts`, so they run sequentially.

### Tests for User Story 1 (TDD — write FIRST, ensure they FAIL before implementation)

- [X] T006 [US1] Add the discover-loop tests to `tests/unit/vein/engine.test.ts` red-first (quickstart Scenario 3, SC-001/SC-006): **always-move** — standing on a walkable unknown cell, the next discover walks to a *different* walkable unknown cell; the silent no-op is gone (FR-001, US1 scenario 2); **tier 0** — bare hands: `blockReason: "exhausted"`, no movement (US1 scenario 3); **tier ladder** — 14 walkable mixes at tier 1, 19 at tier 2, 20 at tier 3; Redstone inert at every tier (primary level 4 > max tier 3; FR-002, US1 scenario 4); the tier-1 scan never walks to a sporadic-only 1/8-grind cell (R1.2 C3); **economy** — targeted sim across seeds × tiers 1/2/3: every discover → mine-block cycle identifies a new vein row within ≤ 25 clicks (SC-001); **stall parking** — Manganese/Soapstone park at 8/10 at tier 1 with progress persisting on the cell, the scan skips the stalled cell (no wasted walk), tier 2 resumes and completes (R1.4, spec edge case).

### Implementation for User Story 1

- [X] T007 Update `src/engine/vein.ts`: `nextUnknownCell(cells, equipped, content, skipIndex)` — the fourth parameter is the occupied cell and is **required** (plan D2 — "never the current cell" is unconditional, FR-001; data-model.md §Engine surface changes — `nextUnknownCell`); the row-major scan skips `identified`, non-walkable, and `skipIndex` cells. Walkable predicate inside the scan: `cellMinable(cell, equipped, content)` **unchanged** (any-role current-layer check, also keeps the tier ≥ 1 floor) **and** primary-role material level ≤ equipped (plan D1 — reachability lives in the scan, not in `cellMinable`; FR-002; data-model.md §Engine surface changes). `cellMinable` itself is NOT touched — extraction gating and the row mine buttons keep the shipped any-role semantics verbatim. `applyVeinCommand` discover becomes: `null` → `blockReason: "exhausted"` with no movement; else `characterCell = target` — the `target === characterCell` silent no-op branch (vein.ts:226) is **deleted**. Tier 0 needs no special case: `cellMinable` already returns false at equipped ≤ 0 → the scan finds nothing → honest exhaustion. No code comments.

**Checkpoint**: US1 acceptance scenarios 1–4; SC-001 ≤ 25 clicks worst walkable case (R4.3: ≈ 17 expected); the dead Discover button is gone engine-side (SC-006).

---

## Phase 5: User Story 3 — Even grid distribution by formula (Priority: P2)

**Goal**: the 120 grid cells are dealt to the 21 mixes in equal shares by a deterministic formula — the GTNH EQUAL_SPACING idea adapted to the grid: 15 mixes own 6 cells, 6 mixes own 5, same-mix cells never clump or touch, and every fresh profile gets the identical, learnable layout (FR-003).

**Independent Test**: generate a fresh field and count: every mix owns exactly 5 or 6 cells; no two same-mix cells share a grid edge; two fresh profiles (any seeds) produce identical layouts (spec US3).

**Depends on**: Phase 3 (US2) — lattice cells carry the new budgets via `freshCell`.

### Tests for User Story 3 (TDD — write FIRST, ensure they FAIL before implementation)

- [X] T008 [US3] Add the lattice tests to `tests/unit/vein/engine.test.ts` red-first (quickstart Scenario 2, SC-002): the mix at content index m owns the cells ≡ m (mod 21) — indexes 0–14 own 6 cells, 15–20 own 5 (120 = 21×5 + 15); every one of the 120 indices is owned exactly once (US3 scenario 1); no two same-mix cells are edge-adjacent on the 15×8 grid (step 21 = +1 row / +6 cols; US3 scenario 2); two fresh profiles with different seeds produce identical layouts — placement consumes no randomness (US3 scenario 3); walkable cell reach at tier 1 = 80 lattice cells (R4.2); FR-007 regression — threshold 10, grid 15×8/120 cap, and the min-2 floor + weighted lottery unchanged after simulated depletion (US3 scenario 4, documented drift).

### Implementation for User Story 3

- [X] T009 Update `src/engine/vein.ts`: `generateVeinField(content): VeinCell[]` — the signature drops `rng` and returns a plain array, not `RollResult<VeinCell[]>` (plan D3 — an rng parameter that provably consumes nothing is a lie at the type level; data-model.md §Engine surface changes — `generateVeinField`); cell index `i` (row-major, `index = row × 15 + col`) is owned by `content.mixes[i % mixes.length]`, `freshCell` for each — an arithmetic progression with common difference 21 and phase m (data-model.md §Lattice formula). `createInitialVeinState` keeps seeding `createRng("vein-" + nowMs)` for `state.rng` directly — placement consumes nothing, so the carried stream starts at counter 0 and feeds the first extraction draw / lottery (R3.3; Constitution IV stays threaded; data-model.md §Lattice formula). Update the in-repo callers (createInitialVeinState; the UI does not call `generateVeinField` or `nextUnknownCell` — verified in plan §2, signature change touches tests only). No code comments.

**Checkpoint**: US3 acceptance scenarios 1–4; SC-002 identical layout for every seed; the initial-field feasibility rule now reads off the lattice.

---

## Phase 6: Save Envelope v1 → v2 (Cross-Cutting, FR-008)

**Goal**: a v1 vein save migrates forward losslessly — earned stock, pickaxes and the rng state carry over; the field regenerates from the lattice + new budgets; `characterCell` resets to 0; the lenient load never throws to the UI (contracts/save-migration.md; Constitution V/IX).

**Independent Test**: a real-shaped v1 envelope loads into v2 playable within one interaction; a v2 re-save round-trips losslessly; malformed garbage starts fresh with exactly one console warning (contract §5).

**Depends on**: Phase 3 + Phase 5 — `migrateVeinV1ToV2` regenerates cells via `generateVeinField(content)` (US3 signature) with the new budgets (US2). No story label: FR-008 is a cross-cutting requirement, not a spec user story.

- [X] T010 [P] Update `tests/unit/mining/vein-save.test.ts` red-first per contract §5 (quickstart Scenario 5, all 5 items): (1) a real-shaped **v1** envelope (built from the live v1 serializer shape) loads into v2 — stock amounts identical, `pickaxesOwned` identical, `rng` state identical, `cells` equal the lattice layout with the new per-layer budgets, `characterCell` 0, no thrown error, playable within one interaction; (2) **v2 round-trip**: re-save after migration → reload is lossless (cells, stock, pickaxes, rng, characterCell byte-equal on the serialized shape); (3) **malformed garbage** (non-JSON, version 3, missing slices, a v1 envelope with a corrupt cell) starts fresh with exactly one console warning and no UI error; (4) **fresh profiles**: two fresh states (different seeds) produce identical lattice layouts with budgets matching the content table; the min-2 respawn floor still holds after simulated depletion; (5) **legacy envelopes untouched**: a coal v21 / steam v22 save beside a migrated vein save is not modified; the 115 carry-over does not re-fire. Cite data-model.md §Save envelope v2 and contracts/save-migration.md §3/§5. CI-only.
- [X] T011 [P] Update `src/engine/save/schema.ts`: `VEIN_SAVE_VERSION` 1 → **2** (line 22); the `SerializedVeinState` wire shape is unchanged (contract §2); `deserializeVein` stays strict — it keeps rejecting `version !== VEIN_SAVE_VERSION`, so the loader dispatch (T013) is what prevents a v1 envelope from throwing (data-model.md §Save envelope v2). Coal `SAVE_KEY`/`CURRENT_SAVE_VERSION = 21` and steam `STEAM_SAVE_KEY`/`STEAM_SAVE_VERSION = 22` constants and codecs stay byte-identical. No code comments.
- [X] T012 Update `src/engine/save/migrate.ts`: new pure `migrateVeinV1ToV2(raw: unknown, content: VeinContent): VeinState` — lenient-parse `stock` (via the existing `parseDecimalMap`, line 44), `pickaxesOwned` and `rng` (via `parseRng`, line 55); `cells = generateVeinField(content)` (lattice layout + new budgets; old per-cell remainders, progress and identified flags discarded — the layout changed underneath them); `characterCell: 0`; `version: 2`; any malformed slice throws → the loader treats it as fresh (contract §3/§4; data-model.md §Save envelope v2 — `SerializedVeinState` slice dispositions). The 115 legacy coal/steam carry-over does **not** re-fire here (contract §3 — the migrating save already owns its stockpile). Plan D6: migrate.ts owns the pure transform; storage.ts owns the version routing. No code comments. Depends on T011 + T009.
- [X] T013 Update `src/engine/save/storage.ts`: `loadVeinGame` (line 204) dispatches on the parsed envelope's `version` — `1` → `migrateVeinV1ToV2`, `2` → `deserializeVein`, anything else / unparseable → fresh state with exactly one `console.warn`, never throws to the UI (existing catch structure stays; contract §4; Constitution V — the `loadGame` never-throws invariant). Depends on T012. No code comments.

**Checkpoint**: contract §5 items 1–5 green in CI; SC-005; legacy envelopes byte-identical after load; export/import keep working on the vein envelope.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: the stale-test sweep, the end-to-end gate and the merge checklist. No new engine/content behavior in this phase.

- [X] T014 **Stale-test sweep (mandatory before push — recurring CI class)**: grep `tests/` for old semantics and confirm zero residue — `blocksPerLayerBase` references (content.test.ts:147 fixture, :238 mutation; engine.test.ts:22/144/442 budgets), old `generateVeinField(createRng(...), veinContent)` calls and `.value` RollResult access (engine.test.ts:43/53-54/190/203/212/217), old three-arg `nextUnknownCell(cells, equipped, content)` calls (engine.test.ts:192/198-199/207-208/213/219), and v1 envelope fixtures in vein-save.test.ts — every one updated to the new budgets/placement/discover semantics from Phases 3–6 before push.
- [X] T015 [P] Smoke verify-only: `tests/smoke/steam-mvp.test.tsx` unmodified and green as-is (the discover/mine-block loop test identifies within its 200-round budget — plan §4); `tests/smoke/app.test.tsx` combat-regex gate green (zero new rendered strings — zero UI edits). Local check: `git diff --stat` shows no smoke-file edits; CI runs the files.
- [ ] T016 Run the quickstart Scenario 6 playable session: `npm run dev`, fresh profile → Workshop: craft the Flint pickaxe → Mine tab: Discover (the miner always walks to a different cell) → Mine block ×~10–17 → the vein row appears; repeat — rows accumulate past two without a dead Discover button (SC-006, the verbatim complaint resolved). Use the `web-game-playtest` skill (real inputs, console errors); delegate screenshot verdicts to a subagent (text-only verdict; never read images in the coordinating context). Confirm Power/Tower/Overview and the forest scene render exactly as before; `git status` shows zero `src/ui/` edits.
- [ ] T017 Run local gates in order: `npm run typecheck`, then `npm run lint` (owner policy: do NOT run the test suite locally; npm only).
- [ ] T018 Run `/ponytail-debt` and resolve all `ponytail:` comments introduced (none expected — plan Constitution Check row X: deletion and data, no new modules; no `ponytail:` markers authored).
- [ ] T019 [P] Update the Feature Ledger (`.specify/memory/roadmap.md`): the 117 row + decision-log entries (fill formula `ceil(size/8) + density`, lattice `i % 21`, always-move discover, primary-role reachability, save v1→v2); record the follow-up UI spec items (exhausted/tier-0 and tool-gap announcement text, optional X/10 progress readout — FR-009; that spec MUST run the `/frontend-design` gate).
- [ ] T020 Commit + push to `origin/HOT5/117-vein-loop-tuning` — verify with `git show --stat` that only intended files landed (PS 5.1 git-wrapper gotcha); the mandatory `speckit.git.commit-push` hook fires after implement (extensions.yml, forced).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies — start immediately.
- **Foundational (Phase 2)**: empty by design — no blocking shared work; see the phase note.
- **US2 (Phase 3)**: after Setup — BLOCKS Phase 5 (lattice cells carry the new budgets via `freshCell`) and Phase 4's stall/economy numbers (new-budget semantics).
- **US1 (Phase 4)**: after Phase 3 — engine scan/discover changes; code-independent of Phase 5, but both touch `vein.ts` / `engine.test.ts`, so they run sequentially.
- **US3 (Phase 5)**: after Phase 3 — `generateVeinField` uses `freshCell` budgets; independent of Phase 4's code.
- **Save migration (Phase 6)**: after Phases 3 + 5 — `migrateVeinV1ToV2` regenerates cells via `generateVeinField(content)` with the new budgets.
- **Polish (Phase 7)**: after all phases — the sweep (T014) needs every test edit landed.

### User Story Dependencies

- **US2 (P1)**: first of the three — its fill formula is the blocking prerequisite (US3 lattice, US1 economy/stall semantics).
- **US1 (P1)**: after US2; independent of US3.
- **US3 (P2)**: after US2; independent of US1.
- **Priority tie-break**: US1 and US2 are both P1; US2 is ordered first by dependency — US1's stall-park (8/10) and ≤25-click numbers only hold under the new budgets. Precedent: 115 records the same dependency-driven deviation ("Story Completion Order (as delivered)").

### Within Each Story Phase

- TDD: test tasks (T002/T003, T006, T008, T010) are written and FAIL before the implementation tasks; red is verified via a targeted throwaway sim (allowed, deleted before commit) — the committed suite never runs locally.
- Content before the engine consumer that reads it (T004 before T005; T011 before T012 before T013).
- Commit after each task or logical group.

### Parallel Opportunities

- T002 ∥ T003 (different test files, both red-first).
- T010 ∥ T011 (test file vs the schema constant).
- Within Polish: T015 ∥ T016 ∥ T019.

### Story Completion Order (as delivered)

US2 fill (Phase 3) → US1 discover loop (Phase 4) → US3 lattice (Phase 5) → save v1→v2 (Phase 6) → Polish (Phase 7). US2's scenarios 1/3/4 close in Phase 3; US1's scenarios 1–4 in Phase 4; US3's scenarios 1–4 in Phase 5; FR-008's contract §5 in Phase 6.

## Implementation Strategy

### MVP First

1. T001 → Phase 3 (US2) → **STOP and VALIDATE**: budget table + safety simulation green; typecheck + lint green.
2. Phase 4 (US1) → the discover loop — the owner's dead-button complaint fixed engine-side.
3. Phase 5 (US3) → the equal-share lattice.
4. Phase 6 → save migration (existing profiles survive).
5. Phase 7 → stale sweep, playtest (SC-006), local gates, ponytail-debt, ledger, push.

### Incremental Delivery

Each phase leaves `npm run typecheck` + `npm run lint` green and zero `src/ui/` edits; stop at any checkpoint to validate the delivered phase independently. The steam/coal slices stay untouched throughout.

## Notes

- No code comments anywhere (owner rule); the implement step reads tests, not code.
- Tests run in CI only — do NOT run the suite locally; targeted throwaway engine sims are allowed and are deleted before commit. npm only, never pnpm.
- `/frontend-design` gate N/A (FR-009 — zero UI edits); the residual UI-honesty items belong to a future UI spec that runs the gate (recorded in T019).
- The stale-test sweep (T014) is mandatory before push: the existing vein tests encode the old `3 + density` budgets, the old `generateVeinField(rng, content)` signature, and the old scan/discover semantics — a recurring CI class per owner memory.
- Redstone is never walkable at tiers 1–3 (primary level 4 > max tier 3) — accepted as GTNH-faithful, flagged for the owner in the spec assumptions; its 6 lattice cells stay inert.
- The word "floor" stays engine-internal (the smoke combat-regex gate); player-facing strings are untouched by this feature anyway.
- PS 5.1 git-wrapper gotcha: verify every commit with `git show --stat` that only intended files landed.