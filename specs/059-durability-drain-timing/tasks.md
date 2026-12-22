---
description: "Task list for feature 059 — Pickaxe Durability Drains on Mined-Out Blocks, Not Per Strike"
---

# Tasks: 059 — Pickaxe Durability Drains on Mined-Out Blocks, Not Per Strike

**Input**: Design documents from `specs/059-durability-drain-timing/`

**Prerequisites**: plan.md, spec.md (binding, commit `2e83130`), research.md (R1–R10 — all resolved, binding), data-model.md (§1–§6), contracts/durability-drain-timing.md (§1–§6 binding; supersedes 028 tool-economy §3 CALL TIMING only — §1/§2/§4/§5/§6 remain binding, §3/§5 field name updates per 059 contract §4), quickstart.md

**Tests**: Required by the spec's acceptance scenarios; TDD order (tests written before their implementation). **CI-only** (owner policy — Vitest never runs locally; CI is the counting authority, so the red phase of TDD is by construction not locally verifiable and tests are authored blind against the contract). Every task below is verified in CI only (`npm run typecheck`, `npm run lint`, `npm run test`).

**Organization**: One behavior slice. US1 (core timing, P1, MVP) = the flag seam + the store gate. US2 (P1) and US3 (P2) are regression coverage of the SAME slice (plan Constitution Check VI) — test-only phases, no separate implementation. The mechanical `wearPerSwing` → `wearPerBlock` rename (contract §4) is Foundational because it must land atomically (typecheck cannot be green mid-split) and the store gate reads the renamed field.

**Gates (binding)**:

- **No `/frontend-design` gate** (research R8 / FR-012): no React/CSS/layout file is touched; the durability readout keeps rendering live values. If any task is tempted to touch `src/ui/**`, STOP — that is a scope violation.
- **No numeric retune** (owner decision — binding): every authored value stays exactly as authored (`wearPerBlock: d(1)` × 7 tiers, `durabilityMax` untouched). A balance pass is its own future spec.
- **No save changes** (FR-009 / research R4): `src/engine/save/**` untouched, `CURRENT_SAVE_VERSION` stays 6, no migration ships.
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every code task (T002–T010)** — reuse the existing break branch, existing `applyWear`, existing ctx→result channel (036 precedent); zero new modules, deps, stages, or knobs. `/ponytail-debt` sweep is T013.
- **Determinism (FR-010 / research R5)**: zero new PRNG draws, `rng.counter` advances identically, no clock reads; the hitExtract draw table in the header doc is UNCHANGED.
- Owner rules: npm (NOT pnpm); tests CI-only; **NO PR without owner approval**. Git hygiene: never `git add -A` (untracked `.specify/extensions/.cache/` is junk — stage explicit paths only); verify every commit with `git show --stat`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 / US2 / US3 — which user story the task belongs to
- Exact file paths in every description

## Path Conventions

Single web project at repository root. This feature touches exactly (plan §Project Structure):

- `src/content/mining.ts` (modify — rename only), `src/engine/mining/extractable.ts` (widen), `src/engine/mining/stages/hitExtract.ts` (one field), `src/engine/mining/resolver.ts` (widen result), `src/engine/mining/toolWear.ts` (rename + doc), `src/engine/model.ts` (comment only), `src/state/store.ts` (the gate)
- Tests: NEW `tests/unit/mining/durability-timing.test.ts`; MODIFY `tests/unit/mining/hitExtract.test.ts`, `tests/unit/mining/toolWear.test.ts`, `tests/unit/content/mining-content.test.ts`, `tests/unit/ui/ToolPanel.test.tsx`
- Docs: `specs/028-tool-rework/contracts/tool-economy.md` (§3/§5 field-name references only — 059 contract preamble), `.specify/memory/roadmap.md` (Feature Ledger)
- NOT touched (research R2/R4/R6/R7): `src/engine/save/**`, `src/engine/mining/autoMiner.ts`, `src/engine/mining/economy.ts`, resolver fold + `actionStages`, every other stage, `src/ui/**`, migration tests v16–v19, `tests/unit/mining/resolver.test.ts` (additive field — verified no whole-object `toEqual` on a resolve result)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule. No code changes.

- [ ] T001 `git fetch --all --prune`; confirm branch `HOT5/059-pickaxe-durability-drain-timing` is up to date (plan tip `111ec41`, spec `2e83130`). Run `npm install` once if `node_modules` is absent (npm — never pnpm). Never stage `.specify/extensions/.cache/` or any untracked path outside this feature's list.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The content rename + the `blockBroken` signal seam (contract §1/§4, data-model §4). MUST complete before the store gate (T008) and the acceptance suite (T007) — the gate reads `result.blockBroken` and the renamed `wearPerBlock`.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

- [ ] T002 [P] Mechanical rename `PickaxeTier.wearPerSwing` → `wearPerBlock` across exactly the 6 files listed in contracts/durability-drain-timing.md §4: `src/content/mining.ts` (type field ~:214, 7 tier entries ~:737–878, validator check + message ~:1184–1185, comment ~:1145), `src/engine/mining/toolWear.ts` (~:4 doc, ~:25 read), `src/engine/model.ts` (~:157 doc comment only), `tests/unit/mining/toolWear.test.ts`, `tests/unit/content/mining-content.test.ts`, `tests/unit/ui/ToolPanel.test.tsx` (fixture ~:27/33/39). **Values unchanged** — every tier stays `d(1)`, `durabilityMax` untouched (owner: timing only, no retune); validator rule stays `wearPerBlock > 0` (data-model.md §1 `PickaxeTier.wearPerBlock`, §5). Atomic single commit — typecheck cannot be green mid-split. Verify zero `wearPerSwing` references remain in `src/` and `tests/` (grep; research R2 verified the list is complete — if any other reference appears, STOP and report, do not widen silently). CI-only: typecheck + `mining-content.test.ts` validator negative case + `toolWear.test.ts` semantics unchanged.
- [ ] T003 [P] Widen `ExtractionContext` in `src/engine/mining/extractable.ts`: add optional outcome accumulator `blockBroken?: boolean` — unset means "no block completed this swing"; +1 doc line per data-model.md §4 (`ExtractionContext.blockBroken`, runtime-only, never persisted). No other field touched; no stage changes here. CI-only: typecheck.
- [ ] T004 [P] Test-first flag assertions in `tests/unit/mining/hitExtract.test.ts` (stage-level, no store — contract §1): break branch (`hitsLanded >= threshold`) returns `blockBroken: true`; depleted guard (`Σeligible ≤ 0`), unknown-`oreId` guard, and partial-advance branches leave the flag UNSET (`ctx.blockBroken === undefined` — FR-002/FR-005); clamped-yield break still sets `true` (spec edge case: block was mined out). Existing assertions/draw-table tests unchanged. Depends on T003 (field must exist for typecheck). CI-only.
- [ ] T005 Implement the flag in `src/engine/mining/stages/hitExtract.ts`: the break branch (~:57–74) adds `blockBroken: true` to its returned context object — one field, nothing else; header doc gains one line for the outcome flag, **RNG draw table (~:17–22) UNCHANGED** (FR-010; data-model.md §4 invariants: set by the break branch ONLY; boolean not a counter — FR-003). Depends on T003, T004 (tests first). CI-only: `hitExtract.test.ts` green.
- [ ] T006 [P] Widen `ResolveResult` in `src/engine/mining/resolver.ts`: add required `blockBroken: boolean` (data-model.md §4 `ResolveResult.blockBroken`); the fold's return (~:176–181) adds `blockBroken: ctx.blockBroken ?? false`. Fold, `actionStages` registry, stage order, `resolve` signature, and worn-band computation (~:110–115) UNCHANGED — byte-identical fold (contract §1; v6 additive-widen precedent). Depends on T003. [P] with T005 (different files). CI-only: typecheck + `resolver.test.ts`/`resolver.thresholds.test.ts` green UNCHANGED (no edits to those files — research R7).

**Checkpoint**: Seam complete — `hitExtract` emits, `resolver` surfaces, content field renamed. CI typecheck green. Store gate and acceptance suite unblocked.

---

## Phase 3: User Story 1 — Durability drains when a block is mined out (Priority: P1) 🎯 MVP

**Goal**: FR-001/FR-002/FR-003/FR-005 — the equipped pickaxe loses exactly one `wearPerBlock` per mined-out block (the breaking swing), never for partial swings, and nothing at all for backpack-blocked or depleted swings.

**Independent Test** (spec US1): seeded coal-only fixture, iron pickaxe (2 hits/swing) on a 6-hit block → durability readout unchanged on swings 1–2, drops exactly `d(1)` on swing 3; N blocks → N wear amounts (SC-001).

### Tests for User Story 1 (TDD — write first, CI is the counting authority)

- [ ] T007 [US1] Create NEW `tests/unit/mining/durability-timing.test.ts` — the acceptance suite (SC-001; contracts §6 FR-001/002/003/005 mapping), following the 036 `tests/unit/mining/xp-accrual.test.ts` pattern exactly: store-level `reduceAction` on a pinned coal-only tier-1 fixture (the 026 V7 idiom `coalOnlySite`), seeded RNG, exact Decimal assertions, `withPickaxe` helper. Cover US1 acceptance scenarios 1–6: (s1) partial swings leave durability untouched; (s2) the breaking swing drops exactly one authored `wearPerBlock` (`d(1)`); (s3) single-swing break (plasma, 6 hits/swing) still drops exactly one — never more; (s4) N blocks → exactly N wear amounts, zero extra drops from intervening partials (SC-001 arithmetic); (s5) depleted site → no drop (depleted guard); (s6) zero-headroom backpack → blocked before resolve, no drop (023 guard). Assert absent-key-reads-full and clamp-at-0 only as they interact with the drain. CI-only. Depends on T002, T006.

### Implementation for User Story 1

- [ ] T008 [US1] Gate the wear call in `src/state/store.ts` `reduceSwing` tail (~:332–334): replace `return applyWear(next, content);` with `return result.blockBroken ? applyWear(next, content) : next;` and update the 028 comment to 059 timing (contract §2 — the ONLY call site; `applyWear` math untouched, contract §3). Player-only BY CONSTRUCTION (036 precedent — robots never route through `reduceSwing`; FR-006 zero new gating code); backpack-blocked swings already returned pre-resolve (~:289); backpack CUT / clamped-yield breaks still drain (flag set by the break branch regardless of yield magnitude). No other reducer, selector, or action kind changes. CI-only: T007 suite green + full suite green. Depends on T006, T007 (tests first).

**Checkpoint**: US1 complete — the core owner-requested behavior change. MVP shippable at this point.

---

## Phase 4: User Story 2 — Unfinished blocks are free (Priority: P1)

**Goal**: FR-002 regression coverage — no durability drop for work that never mined a block out (abandoned progress, reload mid-block, tool swap mid-block). Test-only phase: the behavior is delivered by T008's gate (plan VI — same slice).

**Independent Test** (spec US2): damage a block, switch shaft and back → durability never moved; break it → exactly one drop.

- [ ] T009 [US2] Extend `tests/unit/mining/durability-timing.test.ts` with US2 acceptance scenarios (contract §6 FR-002; data-model.md §2 "events that cause NO transition"): (s1) abandoned progress — land partial hits, switch shaft/site (or resurvey resetting `blockProgress`), confirm zero durability delta, then mine the block out and confirm exactly one wear from the resumed/restarted point; (s2) save round-trip mid-block — `serialize`/`deserialize` (schema.ts idiom from `xp-accrual.test.ts`) with partial `blockProgress` + a decremented durability map: both intact after reload, finishing the block drops exactly 1 (no double-drain, no skip; SC-004 — no migration, no warnings); (s3) tool swap — swap equipped pickaxe between partial swings on the same block; the break drains the tool equipped AT BREAK TIME (contract §1 tool-swap fidelity: wear follows the equipped tool at the gate call). Test-only — no production edits. Depends on T007 (same file), T008 (behavior under test). CI-only.

**Checkpoint**: US2 verified — "not from the number of strikes" holds across abandon/reload/swap.

---

## Phase 5: User Story 3 — Penalty, zero durability, repair, and robots are unchanged (Priority: P2)

**Goal**: FR-004/FR-006/FR-007 regression coverage — the 028 guarantees survive the timing change. Test-only phase, same slice.

**Independent Test** (spec US3): drive the pickaxe to 0 → swings still land worn-band hits and blocks still break/yield; repair restores max at flat cost; robot cycles → zero durability change everywhere.

- [ ] T010 [US3] Extend `tests/unit/mining/durability-timing.test.ts` with US3 regression scenarios (contract §6 FR-004/006/007; SC-003/SC-005): (s1) worn band — durability below `wornThresholdFraction × durabilityMax` lands `wornHitsFactor × hitsPerSwing` hits, identical to today (resolver.ts ~:110–115 untouched); a block broken by a worn tool still drops exactly one wear; (s2) zero durability — mining never hard-blocked (FR-006), clamp at 0 holds (no negatives), blocks still break and yield (SC-003); (s3) repair — `repairPickaxe` (economy.ts untouched) restores to max for the tier's flat cost, reject paths (unknown/unowned tier, already at max, insufficient materials) unchanged (FR-007); (s4) robots — `tickMiner`/`offlineCatchUpMiner` (autoMiner.ts untouched) over a multi-cycle run: zero durability change across ALL owned tools and hits never wear-adjusted (FR-006/SC-005 — structural exemption, research R6). Test-only — no production edits. Depends on T009 (same file), T008. CI-only.

**Checkpoint**: All three stories verified; full suite (baseline + new) green in CI.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [ ] T011 [P] Docs-only field-name update in `specs/028-tool-rework/contracts/tool-economy.md` §3/§5: `wearPerSwing` → `wearPerBlock` references per the 059 contract preamble ("field name in §3/§5 updates per §4"); 028 §1/§2/§4/§5/§6 remain binding as written. No code, no 028 history rewrite beyond the name.
- [ ] T012 [P] Verify the non-goals held (contract §5, FR-009/SC-004): `git diff` shows `src/engine/save/**`, `src/engine/mining/autoMiner.ts`, `src/engine/mining/economy.ts`, `src/ui/**`, `tests/unit/mining/resolver.test.ts`, and migration tests v16–v19 UNTOUCHED; `CURRENT_SAVE_VERSION` still 6; zero new PRNG draws (hitExtract draw table doc unchanged). Any deviation = scope violation — report, do not proceed.
- [ ] T013 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced by T002–T010 (Constitution X — must be cleared before the feature is "done").
- [ ] T014 Update the Feature Ledger (`.specify/memory/roadmap.md`): record the shipped timing change, the rename, and the decision-log entry (owner: timing only, no retune, no new UI). Then confirm CI green on the branch (`npm run typecheck`, `npm run lint`, `npm run test` — the PR pipeline is the validation run; do not run Vitest locally). **Do NOT open a PR — owner approval required first.**

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, start immediately.
- **Foundational (Phase 2)**: T002–T006 — after T001; BLOCKS all user stories. T003 gates T004/T005/T006; T004 gates T005 (tests first); T002 and T003 are [P] with each other.
- **US1 (Phase 3)**: T007 → T008 (tests first). Needs T002 + T006.
- **US2 (Phase 4)**: T009 — needs T008 (behavior under test) + T007 (same file as T009).
- **US3 (Phase 5)**: T010 — needs T009 (same file) + T008.
- **Polish (Phase 6)**: T011/T012 after Foundational; T013/T014 after all stories.

### Task Order (strict — one file-serial chain)

T001 → {T002 ∥ T003} → T004 → T005 ∥ T006 → T007 → T008 → T009 → T010 → {T011 ∥ T012} → T013 → T014

### Within Each User Story

- Tests written BEFORE their implementation (T007 before T008); red phase not locally verifiable per owner CI-only policy — CI is the counting authority.
- US2/US3 are test-only extensions of the SAME acceptance file (serial by file, not by behavior).

### Parallel Opportunities

- T002 ∥ T003 (content/engine-rename vs context widening — different files).
- T005 ∥ T006 (hitExtract stage vs resolver result — different files, both depend on T003).
- T011 ∥ T012 (docs vs verification).
- No cross-story parallelism: US2/US3 extend the file US1 creates.

---

## Parallel Example: Foundational

```bash
# After T003 (ExtractionContext widen) lands:
Task: "hitExtract break-branch flag in src/engine/mining/stages/hitExtract.ts"   # T005
Task: "ResolveResult widen in src/engine/mining/resolver.ts"                     # T006
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 Setup → 2. T002–T006 Foundational (seam + rename) → 3. T007–T008 US1 (acceptance suite + the gate) → 4. **STOP and VALIDATE**: SC-001 arithmetic holds in CI; the owner-requested behavior change is complete and demoable.

### Incremental Delivery

1. Foundational → seam exists, nothing changes for the player yet (store still calls `applyWear` unconditionally until T008).
2. US1 → the timing change ships (MVP).
3. US2 → "unfinished blocks are free" regression-locked.
4. US3 → 028 guarantees regression-locked (FR-004/006/007).
5. Polish → docs, ponytail sweep, ledger.

Each phase after US1 adds only test coverage — zero further production edits.

---

## Notes

- [P] tasks = different files, no dependencies on incomplete tasks.
- [Story] label maps task to user story for traceability (US1: T007–T008, US2: T009, US3: T010).
- CI-only verification everywhere: no local Vitest, no local typecheck requirement between tasks (the branch pushes once at the end; the PR pipeline is the run).
- Avoid: touching `src/ui/**`, save files, `economy.ts`, `autoMiner.ts`, the resolver fold, or any authored value — all binding non-goals (contract §5).
- Every task commits by explicit path; verify with `git show --stat`; never `git add -A`.