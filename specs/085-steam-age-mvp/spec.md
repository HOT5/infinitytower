# Feature Specification: Steam Age MVP (085)

**Feature Branch**: `HOT5/steam-age-t1-catalog` (T1 slice; the feature spans T1–T6)

**Created**: 2026-12-25

**Status**: Spec written from the owner-facing Steam Age MVP package (`damselfish/docs/superpowers/`); ready for implementation of task T1.

**Input**: Steam Age MVP package in the `damselfish` workspace — design (`../../damselfish/docs/superpowers/specs/2026-12-25-steam-age-mvp-design.md`, decisions D1–D8), catalog and acceptance fixture (`../../damselfish/docs/superpowers/specs/2026-12-25-steam-age-mvp-content.md`), implementation plan (`../../damselfish/docs/superpowers/plans/2026-12-25-steam-age-mvp.md`, tasks T1–T6). All quantities and play times in the catalog are playtest assumptions; IDs are exact inputs to tests. One tick is one second.

## Current state (verified on this branch, base `a370cb2` = latest `origin/main`)

The shipped game is the coal-era operation widened by 084: four ore channels (coal, iron, copper, gold), coal-only pricing, staffed generators/drills/labs, the research trio, village settlement, and save v21 keyed `infinity-tower/070-save`. There is no steam, no gathering-by-hand progression, no crafting stations, no furnace in the current build, and no second save slot. The Steam Age MVP adds a complete fresh-profile route — hand gathering → stone pick → smelting → bronze → boiler and steam processor → sustained steam output — beside the legacy build, with a lossless v21 compatibility path introduced in T4.

## User Scenarios & Testing

### User Story 1 — Hand-gathered start to sustained steam (Priority: P1)

A fresh profile starts with nothing: inventory zero, no tool, no machines. The player gathers wood and loose stone by hand, builds a workbench, crafts the permanent stone pick, builds a furnace, makes charcoal, smelts copper and tin, alloys bronze, installs the steam boiler and processor, and runs sustained steam production. The win is 30 consecutive productive one-second ticks on the same processor completing six five-tick batches and depositing 12 copper ingots (`q-steam-proven`, permanent, previews LV).

**Why this priority**: this is the whole feature arc — the MVP ends at sustained steam output (design D1/D3).

**Independent Test**: the catalog's full clean-profile fixture (times 0–118 s) replays deterministically to the authored stock figures, with the proof awarded exactly once at tick 117.

**Acceptance Scenarios**:

1. **Given** a fresh profile at `nowMs=0`, **when** the fixture schedule runs, **then** wood 8 / stone 14 accrue by hand, the workbench and furnace install at 22–24 s, and copper, tin and coal sources enable with the pick.
2. **Given** the fixture at 87 s, **when** the first steam batch completes, **then** `q-first-steam` is true, Repeat unlocks, and stocks match the catalog row (copper 6, water 30, charcoal 3, copper-ingot 2, burn remaining 5).
3. **Given** Repeat enabled at 87 s, **when** the 30-tick proof runs (online or save/reload replay), **then** at 117 s total copper-ingot is 14, water and charcoal are 0, paid fuel remaining is 5, and `q-steam-proven` is set exactly once.
4. **Given** the fixture at 118 s with no ingredients, **when** the engine ticks, **then** no fuel or water is consumed, proof is already earned, the processor reports missing input and the boiler reports no-order.

### User Story 2 — Legacy v21 compatibility without loss (Priority: P2, lands in T4)

An existing v21 save upgrades in place: old bytes are preserved untouched under `infinity-tower/070-save`, v22 writes to `infinity-tower/steam-save`, legacy machine counts move to a paused Legacy Plant group, coal/iron/copper/gold access seeds from the save, and no new tool, bronze, boiler or proof is granted. A migrated legacy group alone cannot win Steam.

**Why this priority**: player progress is sacred (Constitution IX), but the fresh route ships first and the compatibility path is a later task.

**Independent Test**: the T4 mixed fixture (v21 stocks coal 9 / copper 7, counts, science 5, lab share 50, research trio) migrates, pauses all machines, and on enable burns 1 coal for 3 coal + 2 copper per productive tick.

### User Story 3 — Recoverable scheduling and offline replay (Priority: P3, lands in T3–T4)

Every command or tick advances to its explicit `nowMs` first; one fixed one-second tick function runs online, on import and offline; partial milliseconds are preserved; an 8-hour wall gap is capped; a backward clock never reduces the cursor. A saved already-started batch is never refunded or silently replaced; interrupted proof batches finish but do not count toward a fresh attempt.

**Why this priority**: the replay/equivalence guarantees make the fixture reproducible; they are exercised by T3–T4 after the catalog (T1) and the reducer (T2) exist.

## Edge Cases

- Empty requirement (`all` with no terms) is always true; an empty `any` is invalid content.
- Legacy access (`coal`, `iron`, `copper`, `gold` aliases) is accepted only where the catalog lists it; a fresh profile never gains legacy equipment or access.
- `gold` and `science` are legacy-compatible resource IDs with no fresh-profile source or cost.
- Install recipes commit atomically and validate first; a manual furnace batch has one slot, reserves inputs up front, and cannot be canceled.
- Reserve restricts opening a new burn, not finishing a paid burn; fuel change applies at the next burn boundary.
- Clock rollback, dry/wet restart, missing input, disabled boiler, and same-timestamp commands must not double-credit or phantom-tick.
- Invalid catalog content (duplicate IDs, unknown references, negative/nonfinite amounts, bad durations, unreachable or circular gates, cyclic utility conversion) is rejected deterministically, naming the offending ID.

## Requirements

### Functional Requirements

- **FR-001**: The Steam catalog SHALL be declarative data in `src/content/steam.ts` exporting `steamContent: SteamContent` and `validateSteamContent(content: SteamContent): readonly string[]` (Constitution II; data-driven content).
- **FR-002**: The catalog SHALL encode exactly the catalog document's tables: 8 sources, 10 recipes, 4 machines (`workbench`, `furnace`, `steam-boiler`, `steam-processor`), the `steam` utility, and 12 goals `q-wood` … `q-steam-proven`, with the authored IDs, quantities, durations and gates.
- **FR-003**: Contract types SHALL follow design D4–D6: stable string IDs (`ResourceId`, `SourceId`, `StationId`, `RecipeId`, `MachineId`, `UtilityId`, `GoalId`), `AmountMap` of Decimals (Constitution III — `src/lib/decimal.ts` only), the `Requirement` union, `SourceDef`, `RecipeDef`, `MachineDef`, `GoalDef`, and `SteamContent`.
- **FR-004**: `validateSteamContent` SHALL reject: duplicate IDs in any catalog list; unknown resource/station/source/recipe/goal/utility references; negative or nonfinite amounts; zero-duration machine (timed) recipes; circular gate dependencies; and cyclic utility conversion. Each problem SHALL be a deterministic message naming the offending ID, computed in catalog order.
- **FR-005**: Legacy aliases SHALL be accepted only where listed: `legacy-access` requirement terms may name exactly `coal`, `iron`, `copper`, `gold`; no other alias exists.
- **FR-006**: From an empty profile with legacy access disabled, every goal prerequisite, every machine station and every non-legacy-only source/recipe SHALL be reachable; optional and legacy branches (e.g. `mine-gold`) SHALL be dispensable — removing them keeps the catalog valid.
- **FR-007**: T1 SHALL NOT touch persistence, the store, the engine reducer or the UI; save v21, `SAVE_KEY` and existing behavior are unchanged (T4 owns persistence; T2/T3 own the reducer).
- **FR-008**: `src/content/index.ts` SHALL re-export the steam catalog beside the mining content; `src/engine/model.ts` SHALL re-export the steam contract types for engine imports.
- **FR-009**: No code comments SHALL be added (dispatch rule, stricter than the ponytail marker convention).

### Key Entities

- **Resource** — stable ID; shared unbounded nonnegative Decimal inventory keyed by resource ID.
- **Source** — one accepted action grants its gain map (water grants 5); gated by a requirement.
- **Recipe** — runs on a station (`hand` virtual, `workbench`/`furnace` manual, machines); instant installs/crafts are 0 ticks, machine production recipes are positive; completion outputs resources, installs a machine, or emits fact IDs.
- **Machine** — behavior `manual`/`batch`/`supply`/`convert`/`continuous`; max one each in MVP; the boiler supplies `steam` (6/tick) burning fuel in 10-tick prepaid burns with 1 water per productive tick; the processor requests 4 steam/tick per paid batch.
- **Goal** — prerequisite requirement plus typed events (gather/install/recipe/proof); facts are recorded regardless of quest visibility; no claim gate, currency or material reward.
- **Utility** — `steam` in MVP; allocation is all-or-nothing in priority order; converters declare input/output utility rates and cycles are invalid.

## Success Criteria

### Measurable Outcomes

- **SC-001**: `npx vitest run tests/unit/content/steam-content.test.ts` passes: the default catalog validates to zero problems; every prerequisite and station is reachable from empty; legacy/optional branches are dispensable.
- **SC-002**: Each mutation fixture (duplicate ID, unknown ingredient/station/fact, negative amount, nonfinite amount, zero-duration timed recipe, circular gate, circular utility edge) returns a deterministic problem string naming the offending ID.
- **SC-003**: `npm run typecheck` and `npm run lint` pass; no existing test file changes behavior.
- **SC-004**: Legacy access in the catalog resolves to exactly the four supported ores (`coal`, `iron`, `copper`, `gold`).
- **SC-005**: T2–T6 acceptance (fixture replay figures, migration, UI, budget) is tracked in the Feature Ledger when those tasks ship.

## Assumptions

- The catalog document is the complete MVP data; numbers are playtest assumptions tuned by owner playtest, not by this slice.
- The damselfish package is owner-facing and frozen for execution; IDs in its tables are exact test inputs.
- Tests run per dispatch instruction for this slice; the standing owner policy is CI-only for the full suite.
- `hand` is a virtual station; `workbench` and `furnace` are installed manual machines sharing the manual-slot concept; `steam-boiler`/`steam-processor` are the steam machines.