# Tasks: Steam Age MVP (085)

**Input**: Design documents from `/specs/085-steam-age-mvp/` and the owner package (`damselfish/docs/superpowers/`)

**Prerequisites**: plan.md, spec.md; the owner package design D1–D8, catalog tables and plan T1–T6.

**Scope of this branch**: **T1 only** (catalog and reachable gates). T2–T6 are listed as follow-on phases and are NOT actionable here.

**Tests**: INCLUDED — SC-001/SC-002 require the catalog test module. This dispatch runs `npx vitest run tests/unit/content/steam-content.test.ts`; local gates are `typecheck` + `lint`.

## Format: `[ID] [P?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)

## Phase 1: T1 · Catalog and reachable gates

**Purpose**: declarative Steam content + deterministic validation, no behavior change.

- [ ] T001 [P] Create `src/content/steam.ts`: contract types per plan decisions D1–D7 (`ResourceId`…`GoalId` aliases, `AmountMap`, `Requirement`, `SourceDef`, `RecipeDef`, `MachineDef`, `GoalDef`, `UtilityConversion`, `FuelAlternative`, `SteamContent`); authored `steamContent` exactly per the catalog tables (8 sources with tabs Forest/Mine/Power, 10 recipes, 4 machines, utilities `["steam"]`, 12 goals); `validateSteamContent(content): readonly string[]` implementing FR-004/FR-005/FR-006 and plan D3–D6, deterministic in catalog order, no code comments (FR-009).
- [ ] T002 [P] Create `tests/unit/content/steam-content.test.ts` (red-first): default catalog validates to `[]`; every prerequisite and station reachable from empty (test-local fixpoint, legacy disabled); optional/legacy branches dispensable (drop `mine-gold`, strip `legacy-access` terms → still valid); legacy aliases resolve to exactly `coal`/`iron`/`copper`/`gold`; mutation fixtures — duplicate ID, unknown ingredient, unknown station, unknown fact, negative amount, nonfinite amount, zero-duration timed recipe, circular gate, circular utility edge — each returns a deterministic problem naming the offending ID (SC-001/SC-002/SC-004).
- [ ] T003 Update `src/content/index.ts` to re-export `steamContent` and `type SteamContent` beside the mining content (FR-008).
- [ ] T004 Update `src/engine/model.ts` to re-export the steam contract types for engine imports (FR-008, plan D7).
- [ ] T005 Run `npx vitest run tests/unit/content/steam-content.test.ts` — every fixture and the default catalog pass; then `npm run typecheck` and `npm run lint` (SC-003). No storage writes, no save-version change (FR-007).

**Checkpoint**: T1 exit check per the owner plan — catalog reachability without legacy access, aliases resolve to exactly the four supported ores, every invalid-catalog fixture fails with its ID; existing starter, v21 codec, save keys and game UI untouched.

## Phase 2+: Follow-on slices (NOT actionable on this branch)

T2 hand gathering/manual crafting/proof facts · T3 steam tick/allocation/replay · T4 versioned persistence and v21 compatibility · T5 player-facing selectors and shell (frontend-design gate) · T6 end-to-end and budget checks. Each ships through the SDD flow on its own branch per the owner package plan.

## Dependencies & Execution Order

- T001 → T002 (tests assert the validator's messages) — T002 may be written red-first against T001's contract.
- T003/T004 are one-line re-exports; no dependencies.
- T005 runs after T001–T004.

## Notes

- No code comments anywhere in this slice (dispatch rule; 084 precedent).
- Persistence is explicitly out of T1 (leave for T4); `CURRENT_SAVE_VERSION` stays 21.