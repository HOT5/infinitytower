# Tasks: Steam Age MVP (085)

**Input**: Design documents from `/specs/085-steam-age-mvp/` and the owner package (`damselfish/docs/superpowers/`)

**Prerequisites**: plan.md, spec.md; the owner package design D1–D8, catalog tables and plan T1–T6.

**Scope of this branch**: **T3** (steam tick, rate allocation, replay and extension) on `HOT5/steam-age-t3-utilities`, continuing feature 085 after merged T2. T4–T6 are listed as follow-on phases and are NOT actionable here.

**Tests**: INCLUDED — SC-001/SC-002 (T1, merged), the T2 manual.test module and the T3 production.test module. This dispatch runs `npx vitest run tests/unit/steam/production.test.ts tests/unit/steam/manual.test.ts`; local gates are `typecheck` + `lint`.

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)

## Phase 1: T1 · Catalog and reachable gates

**Purpose**: declarative Steam content + deterministic validation, no behavior change.

- [x] T001 [P] Create `src/content/steam.ts`: contract types per plan decisions D1–D7 (`ResourceId`…`GoalId` aliases, `AmountMap`, `Requirement`, `SourceDef`, `RecipeDef`, `MachineDef`, `GoalDef`, `UtilityConversion`, `FuelAlternative`, `SteamContent`); authored `steamContent` exactly per the catalog tables (8 sources with tabs Forest/Mine/Power, 10 recipes, 4 machines, utilities `["steam"]`, 12 goals); `validateSteamContent(content): readonly string[]` implementing FR-004/FR-005/FR-006 and plan D3–D6, deterministic in catalog order, no code comments (FR-009).
- [x] T002 [P] Create `tests/unit/content/steam-content.test.ts` (red-first): default catalog validates to `[]`; every prerequisite and station reachable from empty (test-local fixpoint, legacy disabled); optional/legacy branches dispensable (drop `mine-gold`, strip `legacy-access` terms → still valid); legacy aliases resolve to exactly `coal`/`iron`/`copper`/`gold`; mutation fixtures — duplicate ID, unknown ingredient, unknown station, unknown fact, negative amount, nonfinite amount, zero-duration timed recipe, circular gate, circular utility edge — each returns a deterministic problem naming the offending ID (SC-001/SC-002/SC-004).
- [x] T003 Update `src/content/index.ts` to re-export `steamContent` and `type SteamContent` beside the mining content (FR-008).
- [x] T004 Update `src/engine/model.ts` to re-export the steam contract types for engine imports (FR-008, plan D7).
- [x] T005 Run `npx vitest run tests/unit/content/steam-content.test.ts` — every fixture and the default catalog pass; then `npm run typecheck` and `npm run lint` (SC-003). No storage writes, no save-version change (FR-007).

**Checkpoint**: T1 exit check per the owner plan — catalog reachability without legacy access, aliases resolve to exactly the four supported ores, every invalid-catalog fixture fails with its ID; existing starter, v21 codec, save keys and game UI untouched.

## Phase 2: T2 · Hand gathering, manual crafting and proof facts

**Purpose**: pure timestamp-driven Steam simulation behind tests — empty starter, gather, atomic installs, permanent pick, the shared manual furnace slot, and typed completed facts. No utilities or steam machines yet (T3), no persistence (T4), no UI (T5).

- [x] T006 Extend `src/engine/model.ts` with the steam engine contract types: `BlockReason` (stable union per design), `SteamState` (zero inventory across catalog resources, machines keyed by station with an installed flag, one shared manual batch slot, facts plus per-event counters keyed by goal, wall cursor and remainder ms), `SteamCommand` (gather source / start manual recipe / tick; every command carries integer `nowMs`), `Transition` (next state, stable block reason when denied, newly completed fact IDs), `ReplayResult` with `ReplaySummary` (`elapsedMs`, `simulatedTicks`, `inventoryDelta`, `completedRecipeCounts`, `wonDuringReplay`). No code comments (FR-009).
- [x] T007 [P] Create `tests/unit/steam/manual.test.ts` (red-first against T006/T008 contracts): fresh stock zero; `mine-copper` denied `locked` before the pick; the fixture schedule (eight wood gathers 0–7 s, fourteen stone gathers 8–21 s, install workbench 22 s, craft pick 23 s, install furnace 24 s) yields the catalog figures at 24 s — wood 4, stone 4, `q-bench`/`q-pick` facts, workbench and furnace installed, copper/tin/coal gates open; repeated `build-workbench` returns `already-installed` with unchanged stock; a second `smelt-copper` while a batch is pending returns `busy` with unchanged stock; `make-charcoal` from an empty fuel stack yields exactly two charcoal after three ticks (still pending at two).
- [x] T008 Create `src/engine/steam.ts` exporting `createInitialSteamState(nowMs, content)`, `applySteamCommand(state, command, content): Transition` (settles to the command `nowMs` first, then applies by catalog ID: gather with requirement gate and per-event counters; instant installs/crafts validate first and commit atomically; timed manual recipes reserve all inputs up front into the single shared slot) and `advanceSteam(state, nowMs, content): ReplayResult` (fixed 1000 ms tick, partial ms preserved across calls, backward clock leaves cursor and remainder unchanged, a reserved manual batch finishes after exactly the catalog duration). Denial paths return the SAME state reference (store convention). Decimal only via `src/lib/decimal.ts`; no `Math.random()`/`Date.now()` under the engine (Constitution III/IV).
- [x] T009 Run `npx vitest run tests/unit/steam/manual.test.ts` — exact stone/wood/charcoal results and all denial reasons pass; then `npm run typecheck` and `npm run lint`. Save version stays 21, no storage writes (persistence is T4).

**Checkpoint**: T2 exit check per the owner plan — every T2 test asserts the exact catalog figures and denial reasons; existing starter, v21 codec, save keys and game UI untouched; no behavior change to the shipped coal-era game.

## Phase 3: T3 · Steam tick, rate allocation, replay and extension

**Purpose**: pure tick simulation for the steam machines behind tests — readiness/reservation planning, all-or-nothing utility allocation in priority order, paid fuel burns, batch production, proof accounting with interruption, replay equivalence and the LV/MV data-only extension. No persistence (T4), no UI (T5).

- [x] T010 Extend `src/engine/model.ts` with the steam tick contract: `SteamRunMode`, machine run fields (`runMode`, `batchRecipeId`, `batchTicksRemaining`, `batchCounted`, `paidBurnTicks`, `selectedFuel`, `reserve`, `priority`, `placement`), `SteamProofState` on `SteamState`, the run/stop/toggle/fuel/reserve command variants, `UtilityReservation`/`UtilityRateView`/`UtilityAllocation` and `ReplaySummary.machineBlockers`. Manual-batch shape unchanged (T2 `toEqual` tests keep passing). No code comments (FR-009).
- [x] T011 Create `src/engine/utility.ts` exporting `allocateUtilities(state, content): UtilityAllocation` — a pure one-tick readiness/reservation plan: priority-ordered machines (priority desc, placement asc, id), converter engagement fixpoint (converters engage only on ready downstream demand so idle machines cause no upstream burn), topological utility passes, all-or-nothing supply grants, source reservations in machine order (prepaid fuel on a new burn with the whole-unit reserve floor, per-tick inputs, batch inputs reserved once at batch start) and stable per-machine blocker reasons (`disabled`, `no-order`, `no-water`, `no-fuel`, `fuel-reserved`, `locked`, `missing-input`, `insufficient-utility`).
- [x] T012 Extend `src/engine/steam.ts`: per-tick `settleMachineTick` inside `advanceSteam` in the D8 order (resolve readiness → reserve inputs → allocate supplies → advance → commit outputs → record facts; production credited at tick end powers new work only next tick), supply paid-burn cycles (1 fuel per 10 productive ticks, paused burns spend nothing), batch start/progress/commit, proof accounting (counted batches only, completion tick counts, interruption = active attempt without a productive counted tick → counters reset and the in-flight batch uncounted), `evaluateProof` after output commit with the win fact permanent, and the five machine command handlers gated by install. `machineBlockers` summary = first non-null blocker per machine observed during replay. Same-timestamp commands settle zero ticks (no phantom ticks).
- [x] T013 Create `tests/unit/steam/fixtures.ts`: the full timed clean-profile `steamWalkthrough` exactly per the catalog schedule (gathers, installs, charcoal, copper/tin, smelts, alloy, machine installs, water, boiler toggle + one-batch order at 82 s, Repeat at 87 s), the LV/MV data-only extension catalog (`steamLvMvContent` with converter/batch machines and a circular-utility fixture), and the recovery setups (dry restart, missing input, disabled boiler, reserve).
- [x] T014 Create `tests/unit/steam/production.test.ts`: catalog figures at 24/37/51/68/73/74/81 s; the 87 s row (copper 6, water 30, charcoal 3, ingot 2, burn remaining 5, `q-first-steam`, proof zero, Repeat on); proof at 117 only with the end figures (copper 0, ingot 14, water 0, charcoal 0, paid remaining 5, six repeat batches in the replay summary, win once); idle at 118 burns nothing and reports `missing-input`/`no-order`; the 82 s reservation plan and 6/4/4/2 steam rates; save-state equivalence at 116 across per-tick/irregular/bulk replay; clock rollback keeps the cursor; a large gap drops time after the 8 h cap; same-timestamp commands without phantom ticks; the recovery fixtures; the LV/MV extension (converter demand propagation, competing-supply priority loss, conversion-cycle rejection, MV batch output); engine contract guards.
- [x] T015 Run `npx vitest run tests/unit/steam/production.test.ts tests/unit/steam/manual.test.ts` — all pass; then `npm run typecheck` and `npm run lint`. Save version stays 21, no storage writes (persistence is T4).

**Checkpoint**: T3 exit check per the owner plan — the clean-profile walkthrough reproduces every catalog figure and the win at 117 s; replay equivalence holds across per-tick/irregular/bulk; idle machines burn nothing; the LV/MV extension is data-only; existing starter, v21 codec, save keys and game UI untouched.

## Phase 4+: Follow-on slices (NOT actionable on this branch)

T4 versioned persistence and v21 compatibility · T5 player-facing selectors and shell (frontend-design gate) · T6 end-to-end and budget checks. Each ships through the SDD flow on its own branch per the owner package plan.

## Dependencies & Execution Order

- T001 → T002 (tests assert the validator's messages) — T002 may be written red-first against T001's contract.
- T003/T004 are one-line re-exports; no dependencies.
- T005 runs after T001–T004.
- T006 → T007 (tests assert the engine contract types) — T007 may be written red-first against T006/T008 contracts.
- T008 runs after T006; T009 runs after T007–T008.
- T010 → T011/T012 (tick contract types first); T013 after T011/T012; T014 red-first against T013; T015 after T014.

## Notes

- No code comments anywhere in this slice (dispatch rule; 084 precedent).
- Persistence is explicitly out of T2 (leave for T4); `CURRENT_SAVE_VERSION` stays 21.