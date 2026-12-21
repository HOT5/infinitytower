# Tasks: Shaft Vein Hit / Drop Chances — Two-Stage Presence (Variant B)

**Input**: Design documents from `/specs/058-vein-chance-rework/` — `plan.md`, `spec.md`.

**Prerequisites**: plan.md (required), spec.md (required for user stories).

**Tests**: CI-only (owner policy — tests authored here, never run locally in workers; CI runs typecheck/lint/test). No screenshots, no UI work. Tests are written first in each phase and must FAIL before implementation.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story, in dependency order: content schema + validation (US2) → deposit generation (US1) → expectations (US3) → authored retune (US4) → contract amendment → final gate. The content schema must land first because `rollDeposit` and `expectedDeposit` read `presenceChance`; the retune is data only and can land once the field exists. US1 is independently testable once US2's schema lands; US3 depends on the schema, not on US1.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Path Conventions

- **Single project**: `src/`, `tests/` at repository root
- Paths shown below assume single project

## Dependency order

1. Phase 1 (US2) — content schema: `presenceChance` replaces `rareFreq` on `VeinMaterialDef`, validation rules.
2. Phase 2 (US1) — `rollDeposit` two-stage presence rolls (primary guaranteed, non-primary gated).
3. Phase 3 (US3) — `expectedDeposit` presence-aware formula.
4. Phase 4 (US4) — authored retune of all 41 non-primary entries (secondary 90, in-between 70, sporadic carried over).
5. Phase 5 — contract amendment for `specs/025-gtnh-ore-deposits/contracts/vein-generation.md`.
6. Phase 6 (Final gate) — full CI quality gates, diff-scope guard, Feature Ledger.

No change to extraction (`hitExtract`, `pickChannel`, `extract`), pickaxes, XP, research, market, save format/version, or UI. No save migration.

---

## Phase 1: User Story 2 — Presence chance is one unified field (Priority: P1)

**Goal**: `VeinMaterialDef` carries a single `presenceChance?: number` (percent, `(0, 100]`), required on every non-primary material (`secondary`, `in-between`, `sporadic`), forbidden on `primary`. `rareFreq` is removed from the type entirely. `validateMiningContent` enforces the new rules, preserving all existing invariants.

**Independent Test**: Inspect authored content: every non-primary material has exactly one `presenceChance` in `(0, 100]`; no primary has one; no `rareFreq` remains anywhere. Validation rejects a non-primary missing `presenceChance`, a value of 0 or above 100, and a primary carrying `presenceChance`.

### Tests for User Story 2

- [ ] T001 [P] [US2] Write failing unit tests in `tests/unit/content/mining-content.test.ts` for `validateMiningContent`: non-primary material missing `presenceChance` rejected; `presenceChance` of 0 or above 100 rejected; primary carrying `presenceChance` rejected; existing invariants still enforced (`spawnWeight > 0`, ≥ 1 material, ≥ 1 primary, `oreId` resolves, `startMin > 0`, `startMin ≤ startMax`)
- [ ] T002 [P] [US2] Write failing unit tests in `tests/unit/content/mining-content.test.ts` asserting authored content has no `rareFreq` anywhere and every non-primary material declares exactly one `presenceChance` in `(0, 100]` while no primary declares one

### Implementation for User Story 2

- [ ] T003 [US2] In `src/content/mining.ts`, replace `rareFreq` on `VeinMaterialDef` with `presenceChance?: number` (percent, native bounded tuning ratio, same convention as the retired `rareFreq`); remove `rareFreq` from the type entirely. Acceptance check: typecheck fails on any remaining `rareFreq` use in authored content until T004's retune lands (expected — see T004).
- [ ] T004 [US2] In `src/content/mining.ts`, replace the current sporadic-only `rareFreq` validation in `validateMiningContent` with the FR-008 rules: non-primary material requires `presenceChance` present and within `(0, 100]`; primary material must not carry `presenceChance`; preserve all existing invariants (`spawnWeight > 0`, ≥ 1 material, ≥ 1 primary, `oreId` resolves, `startMin > 0`, `startMin ≤ startMax`). Acceptance check: T001/T002 validation tests pass once the retune in Phase 4 lands; until then authored content intentionally fails validation, which is the expected intermediate state.

**Checkpoint**: Schema and validation in place — the unified `presenceChance` field is the only probabilistic field on a material, and the validator enforces it.

---

## Phase 2: User Story 1 — Non-primary ores can be absent (Priority: P1) 🎯 MVP

**Goal**: `rollDeposit` processes materials in authored order. Primary: exactly 1 draw — a Decimal band draw (`rollDecimal` from `startMin` to `startMax`), always present, no presence draw. Non-primary: exactly 1 presence draw first (`nextRng`); hit iff `value × 100 < presenceChance` (strict `<`). On hit, exactly 1 band draw (total 2 draws); on miss, no band draw (total 1 draw) and the material is ABSENT from `remaining` (no key, not zero). `selectVein` is unchanged: exactly 1 draw, cumulative-weight walk in authored array order.

**Independent Test**: Seed the RNG, roll deposits for a vein with non-primary materials, and verify: every deposit contains the primary; each non-primary appears at approximately its authored `presenceChance` (±10 pp over 100+ rolls); a miss produces no entry for that ore (not a zero); same seed → identical compositions.

### Tests for User Story 1

- [ ] T005 [P] [US1] Write failing unit tests in `tests/unit/mining/veins.test.ts` for presence hit/miss: over 100+ seeded rolls of a fixture vein with secondary/in-between/sporadic materials, primary present in 100% of deposits; each non-primary present at approximately its authored `presenceChance` (±10 pp); a miss produces no key in `remaining`, not a zero
- [ ] T006 [P] [US1] Write failing unit tests in `tests/unit/mining/veins.test.ts` for draw accounting: exact `rng.counter` deltas — primary 1 (band only), non-primary miss 1, non-primary hit 2; `selectVein` still exactly 1 draw
- [ ] T007 [P] [US1] Write failing unit tests in `tests/unit/mining/veins.test.ts` for determinism: same seed, same vein → identical `remaining` maps on two `rollDeposit` runs (SC-002)

### Implementation for User Story 1

- [ ] T008 [US1] In `src/engine/mining/veins.ts`, rewrite `rollDeposit` per FR-004 / plan draw accounting: iterate `vein.materials` in authored order; primary → 1 band draw only (always present); non-primary → 1 presence draw first (`nextRng`), hit iff `value × 100 < presenceChance` (strict `<`), on hit 1 band draw, on miss no band draw and no key in `remaining`. Return shape unchanged: `{ remaining: Record<string, Decimal>, rng: RngState }`. Leave `selectVein` untouched (1 draw, cumulative-weight walk, last vein as boundary fallback). Acceptance check: T005/T006/T007 pass; no `Math.random()`/`Date.now()` added.
- [ ] T009 [US1] Update existing `tests/unit/mining/veins.test.ts` fixtures that use `rareFreq` to the new `presenceChance` model (sporadic fixtures keep their carried-over values). Acceptance check: no fixture in the file references `rareFreq`.

**Checkpoint**: US1 fully working — deposits vary in which non-primary ores they contain, primary always present, determinism preserved. Independently testable once Phase 1 lands.

---

## Phase 3: User Story 3 — Expectations reflect presence (Priority: P1)

**Goal**: `expectedDeposit` uses presence probability `q` = 1 for primary, `presenceChance / 100` for every non-primary slot (not only sporadic). Per material: contribution = `spawnWeightShare × q × midpoint`, merged per `oreId` across veins. Zero PRNG draws, as today. This keeps `computeMineStockValue` and `robotFillRates` consistent with actual deposit generation — both call sites unchanged.

**Independent Test**: Compute `expectedDeposit` for a node type with known presence chances and verify each material's contribution equals `spawnWeightShare × (presenceChance / 100) × midpoint` (primary: presence probability 1).

### Tests for User Story 3

- [ ] T010 [P] [US3] Write failing unit tests in `tests/unit/mining/veins.test.ts` for the FR-007 formula: secondary at 90 contributes `p × 0.9 × midpoint`, sporadic at 20 contributes `p × 0.2 × midpoint`, primary contributes `p × 1 × midpoint`; merged per `oreId` across veins; `expectedDeposit` consumes 0 PRNG draws

### Implementation for User Story 3

- [ ] T011 [US3] In `src/engine/mining/veins.ts`, update `expectedDeposit` so `q` = 1 for primary and `presenceChance / 100` for every non-primary slot (previously presence 1 for secondary/in-between). Keep the `spawnWeightShare × q × midpoint` merge per `oreId` across veins and zero PRNG draws. Acceptance check: T010 passes; `computeMineStockValue` and `robotFillRates` call sites unchanged.

**Checkpoint**: US3 fully working — stock quotes and robot fill rates reflect actual presence probabilities.

---

## Phase 4: User Story 4 — Authored presence chances are balanced per slot (Priority: P2)

**Goal**: Retune all 41 non-primary entries in `src/content/mining.ts` by slot: secondary → `presenceChance: 90` (11 entries), in-between → `presenceChance: 70` (14 entries), sporadic → each existing `rareFreq` value carried over unchanged (15: 3 entries — `gold` in `gold-body`, `vanadium-magnetite` in `magnetite-body`, `pollucite` in `mica-body`; 20: 11 entries; 25: 2 entries). No exceptions beyond the carried-over sporadic values. `spawnWeight` values and `startMin`/`startMax` bands unchanged; no vein added, removed, or renamed.

**Independent Test**: Inspect authored content against the retune table: every secondary is 90, every in-between is 70, every sporadic equals its pre-existing `rareFreq` (15, 20, or 25); all 17 authored veins (4 tier-1 + 11 tier-2 + 2 tier-5) pass validation.

### Tests for User Story 4

- [ ] T012 [P] [US4] Write failing unit tests in `tests/unit/content/mining-content.test.ts` for the authored retune: every secondary is 90, every in-between is 70, every sporadic equals its pre-existing `rareFreq` value (15/20/25), and all 17 authored veins pass `validateMiningContent`

### Implementation for User Story 4

- [ ] T013 [US4] In `src/content/mining.ts`, retune all 41 non-primary entries: secondary → `presenceChance: 90`, in-between → `presenceChance: 70`, sporadic → each existing `rareFreq` value carried over unchanged (15/20/25, including `gold` in `gold-body`, `vanadium-magnetite` in `magnetite-body`, and `pollucite` in `mica-body` at 15). Acceptance check: T012 passes; `spawnWeight` and `startMin`/`startMax` bands unchanged; no vein added, removed, or renamed; all 17 authored veins pass validation.

**Checkpoint**: US4 fully working — authored content fully retuned and validated; Phase 1's intermediate validation failure is resolved.

---

## Phase 5: Contract amendment

**Purpose**: Keep the binding contract for `veins.ts` aligned with the new model.

- [ ] T014 [P] Amend `specs/025-gtnh-ore-deposits/contracts/vein-generation.md` §2–§5 to the unified `presenceChance` model: presence rolls for every non-primary material, primary always present, strict `<` hit test, draw accounting (primary 1, non-primary miss 1 / hit 2), and `expectedDeposit` `q = presenceChance / 100` for all non-primary slots. Leave the `rareFreq` wording in `docs/gtnh-2.9.3-ore-reference.md` §5 as historical provenance (no code reads it). Acceptance check: no remaining statement in the contract that sporadic is the only probabilistic slot.

---

## Phase 6: Final Gate — Full-suite verification

**Purpose**: Full quality gates and regression guard. CI-only — no local test runs in workers.

- [ ] T015 Run the CI quality gates: `npm run typecheck`, `npm run lint`, and `npm run test` (full suite, including `tests/unit/mining/veins.test.ts` and `tests/unit/content/mining-content.test.ts`) — all green
- [ ] T016 Diff-scope verification (FR-010 / FR-011 regression guard): `git diff --stat` shows changes confined to `src/content/mining.ts`, `src/engine/mining/veins.ts`, the two test files above, and `specs/025-gtnh-ore-deposits/contracts/vein-generation.md`. Zero changes under `src/state/`, `src/ui/`, save schema/version (no version bump, no migration), extraction (`hitExtract`, `pickChannel`, `extract`), pickaxes, XP, research, or market. Any drift = over-correction — revert it.
- [ ] T017 Confirm the Feature Ledger entry for 058 in `.specify/memory/roadmap.md` is updated (current state + decision log) before the implement step is handed off
- [ ] T018 Run `/ponytail-debt` over all code changed by this feature (Constitution X): resolve/remove every `ponytail:` comment introduced by T003–T013, or promote genuinely-deferred ones to tracked TODOs

**Checkpoint**: All stories verified by CI; quality gates green; diff scope clean; ready for `/speckit-implement`.

---

## Dependencies & Delivery Order

- **US2 (Phase 1)** — no dependencies. The schema must land before the engine work, because `rollDeposit` and `expectedDeposit` read `presenceChance`.
- **US1 (Phase 2)** — depends on Phase 1 (schema + validation). Tests first, then `rollDeposit`.
- **US3 (Phase 3)** — depends on Phase 1 (schema). Independent of US1.
- **US4 (Phase 4)** — depends on Phase 1 (field exists). Data only; resolves Phase 1's intermediate validation failure.
- **Phase 5 (contract)** — depends on Phases 1–4; can run in parallel with Phase 6 once code lands.
- **Final Gate (Phase 6)** — depends on all stories.

## Parallel execution examples

- **US2 tests**: T001 and T002 are independent files/sections and can run in parallel; T003 (type change) and T004 (validation) are sequential — T004's validation is only meaningful once the field exists.
- **US1 tests**: T005, T006, and T007 are independent; implementation (T008) follows after tests fail.
- **US3 tests**: T010 is independent of US1's tests.
- **US4 tests**: T012 runs once Phase 1 lands; T013 (data retune) follows.

## Implementation strategy

- **Schema first**: US2 (Phase 1) lands first because the engine reads the new field; the retune (Phase 4) completes the content side once the field exists.
- **Incremental delivery**: US1 (presence rolls) and US3 (expectations) are separable engine edits gated by their own tests; US4 is data-only.
- **Verification**: CI-only unit tests, no local test runs, no screenshots (SC-006).

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- Tests are CI-only (owner policy); local gates are typecheck + lint. Never run Vitest in the worker.
- Ponytail skill ACTIVE for every code task (Constitution X); `/ponytail-debt` sweep is T018.
- No save version bump, no migration — deposits are runtime-generated state (`remaining` maps hold already-rolled amounts, not presence-chance state).
- No new dependencies; no new files. The sporadic-only branch becomes the general non-primary branch — no new helper, no new module.
