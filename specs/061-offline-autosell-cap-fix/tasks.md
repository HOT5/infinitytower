---
description: "Task list for feature 061 — Offline Auto-Sell Absence Pays Beyond the 8-Hour Cap: one uniform guard at the shared pass-through"
---

# Tasks: 061 — Offline Auto-Sell Absence Pays Beyond the 8-Hour Cap

**Input**: Design documents from `specs/061-offline-autosell-cap-fix/`

**Prerequisites**: plan.md (binding), spec.md (binding, revision 1 @ `b4426ba`), research.md (R1–R11 — all resolved, binding), data-model.md (§1–§8), contracts/offline-cap-guard.md (§1–§5 binding), quickstart.md (CI table + manual playtest)

**Tests**: Required by the spec (SC-007 — one test each for the three resume modes plus the normal-ticks check). **TDD order** (tests authored before the implementation they cover). **CI-only** (owner policy — Vitest never runs locally; the red phase of TDD is by construction not locally verifiable, so tests are authored blind against contract §2/§5). Local gates are `npm run typecheck` + `npm run lint` only; CI is the counting authority for every test task, including "existing blocks stay green unmodified".

**Organization**: One cohesive engine change — the guard, the `:280` cap-line deletion, and the `offlineCatchUpMiner` delegation MUST land atomically in `src/engine/autoMiner.ts` (keeping the entry cap while adding the core guard double-pays — research R5; the guard without the deletion leaves the online path uncapped). US1 (P1, MVP) IS the implementation (T002–T004). US2 (P1) and US3 (P2) are preservation/regression coverage of the SAME slice (plan Constitution Check VI) — test-only phases, no separate implementation. Setup/Foundational are minimal (T001; no scaffolding — the test helpers land with the first test task that uses them, avoiding unused-code lint friction between tasks).

**Gates (binding)**:

- **No `/frontend-design` gate** (FR-011 / research R10): engine/state-only — `src/ui/**` untouched; the transient over-capacity backpack never renders. If any task is tempted to touch `src/ui/**`, STOP — scope violation.
- **No save changes** (FR-006 / research R6): `src/engine/save/**` untouched; `CURRENT_SAVE_VERSION` stays 6; no migration; no new persisted fields — `lastSwingMs` keeps its shape, only its consumption RULE changes; the transient over-capacity backpack exists only inside one synchronous call chain and never serializes (data-model §4/§7).
- **Cap value unchanged** (FR-012): `OFFLINE_CAP_MS` (`src/engine/autoMiner.ts:23`) stays exactly as authored — this feature changes no balance numbers.
- **Sell step + rate model byte-identical** (contract §1, FR-010): `maybeAutoSell` (`:231-252`), `sellMinerOre` (`:320-339`), `minerBackpackValue` (`:293-307`), `robotFillRates` (`:113-157`) get ZERO diff; the guard changes window length and clock consumption only — one rate formula, no fork.
- **Determinism** (FR-007 / research R7): zero new `Math.random()`/`Date.now()` under `src/engine/`; time remains an input (`nowMs`); the core stays pure (no vein, no RNG draws).
- **Ponytail skill (Constitution X, full intensity) is ACTIVE for every code task (T002–T004)** (research R11): reuse the existing core, `OFFLINE_CAP_MS`, the existing idle paths, the unchanged sell step, and the existing test fixtures/helpers; deletion over addition (the `:280` cap line is DELETED; `offlineCatchUpMiner` converges to a one-line delegation); zero new state, files under `src/`, or dependencies. `/ponytail-debt` sweep is T009 (expect 0 new `ponytail:` markers — the guard is the feature, not a shortcut).
- **Owner-accepted trade-offs — implement per the plan, do NOT re-litigate**: (1) per-pass residual risk — repeated sub-cap gaps (e.g. two 7 h hidden absences) sum past 8 h, bounded by real elapsed, each individual absence still ≤ 8 h (research R2); (2) mid-fill composition — window-edge credits land as load-settled credits rather than backpack ore; totals identical, FR-009 forbids per-cycle simulation (research R4).
- Owner rules: npm (NOT pnpm); tests CI-only; **NO PR without owner approval**. Git hygiene: never `git add -A` (untracked `.specify/extensions/.cache/` is junk — stage explicit paths only); verify every commit with `git show --stat`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: US1 / US2 / US3 — which user story the task belongs to
- Exact file paths in every description; line anchors are from the 2026-12-23 reading of `3a77dd4` — locate by symbol name where numbers drift

## Path Conventions

Single web project at repository root. This feature touches exactly (plan §Project Structure):

- `src/engine/autoMiner.ts` (modify — THE whole fix: core guard + cap-line deletion + delegation + doc comments)
- `src/engine/model.ts` (comment-only — `lastSwingMs` doc `:84-89`)
- `tests/unit/autoMiner.test.ts` (extend — one new describe block + helpers; existing blocks untouched)
- Docs: `.specify/memory/roadmap.md` (Feature Ledger)

NOT touched (verified — research R4/R5/R6/R9/R10): `src/engine/save/schema.ts`, `save/migrate.ts`, `save/storage.ts` (`loadGame` miner loop `:54-66` and `importSave` `:151-160` unchanged — signatures stable), `src/state/store.ts`, `src/ui/**`, `src/content/mining.ts`, `src/engine/mining/backpack.ts` (`backpackHeadroom`'s zero-clamp is RELIED UPON, not modified), `mining/resolver.ts` + stages (no resolver fork), `market.ts`/`furnace.ts`, and every existing test block (verified green unmodified — research R8).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Repo state per the owner freshness rule. No code changes.

- [X] T001 `git fetch --all --prune`; confirm branch `HOT5/061-offline-autosell-cap-fix` is at `3a77dd4` (plan tip) or later, clean tree, up to date with origin. Run `npm install` once if `node_modules` is absent (npm — never pnpm). Never stage `.specify/extensions/.cache/` or any untracked path outside this feature's list.

---

## Phase 2: Foundational (Blocking Prerequisites)

None — there is no seam prerequisite: the fix is one atomic engine diff inside `src/engine/autoMiner.ts` plus its test block. The shared test helpers (Auto-Sell state, `totalValue`, the 8-h reference run) land inside T002 with the first tests that use them (060 precedent — empty foundational beats scaffolding that lints as dead code between tasks).

---

## Phase 3: User Story 1 — An absence longer than 8 h never pays more than 8 h with Auto-Sell on (Priority: P1) 🎯 MVP

**Goal**: FR-001/FR-002/FR-009 — the uniform guard at the shared pass-through: per pass-through credit at most `min(E, 8 h)` of production and consume the FULL real elapsed against the miner clock; Auto-Sell on credits the window closed-form (`rate × W`, sold by the byte-unchanged `maybeAutoSell`); the payout plateaus at the cap for every absence > 8 h, in all three resume modes (reload, save import via first tick, hidden-tab/sleep resume).

**Independent Test** (spec US1 / SC-001): seeded pure-engine repro — Auto-Sell owned, `offlineCatchUpMiner` 20 h into the past, then `tickMiner` at load + frames: total credited value == the 8-h reference; first tick adds zero (same references); a 72 h run plateaus identically.

### Tests for User Story 1 (TDD — write first, CI is the counting authority)

- [X] T002 [US1] Extend `tests/unit/autoMiner.test.ts` with the new describe block `061 uniform cap guard (offline Auto-Sell fix)` (appended after the 056 block `:577-604`) plus its local helpers, then the US1 acceptance tests (contract §5; research R8): **(a) reload** — Auto-Sell-owned state, miner clock `NOW`; `offlineCatchUpMiner` at `NOW + 20 h`; then `tickMiner` at the load timestamp and several ~16 ms frames. Assert: total credited value == the 8-h reference (plateau); clock == `NOW + 20 h` (full consumption); backpack empty + credits gained (cycling sold through the existing pricing path); the first online tick returns the SAME references (`nowMs <= lastSwingMs` guard — zero beyond the catch-up); **plateau** — a 72 h run totals identically to 20 h (SC-004). **(b) save import via first tick** — models `importSave` purely (it runs no miner catch-up — `storage.ts:151-160`; engine-level only, no localStorage/atob): Auto-Sell-owned state whose miner clock is 20 h stale; the FIRST `tickMiner` applies the same cap — total == 8-h reference, clock consumes the full gap; a repeat tick at the same timestamp is a same-reference no-op; following frames add only genuine elapsed. **(c) hidden-tab / sleep resume** — page stayed open (no load); first `tickMiner` sees 9 h: total == 8-h reference (window binds at 8 h); clock == `NOW + 9 h`; subsequent ticks add nothing beyond genuine elapsed. Helpers: promote the inline prestige shape at `:597` into a local Auto-Sell-owned state helper; a `totalValue` helper (credits delta + `minerBackpackValue` of the robot backpack — reuses the exported pricing preview); the 8-h reference run (`offlineCatchUpMiner` at exactly `NOW + 8 * ONE_HOUR` with Auto-Sell on = maximum legitimate payment). Structural assertions per the file's convention ("never exact fractional amounts") where rates are involved; exact Decimal scaling where permitted. Existing fixtures (`:50-100`) and existing describe blocks UNTOUCHED. Depends on T001. CI-only.

### Implementation for User Story 1

- [X] T003 [US1] Implement the uniform guard + entry convergence in `src/engine/autoMiner.ts` (research R1/R5; contract §1–§3), ONE atomic edit: **(1)** in `advanceRobotMiner` (`:179-220`), after the unchanged idle early-returns (`idle()` `:188` already consumes the full elapsed — no idle-path change), add `windowMs = Math.min(elapsedMs, OFFLINE_CAP_MS)`; **Auto-Sell on** → per channel `adds[oreId] = rate.mul(d(windowMs))` (no ceil, no clamp) and deposit UNCLAMPED (transient over-capacity — data-model §4; the caller's byte-unchanged `maybeAutoSell` sells the whole backpack at settled prices in the same synchronous call); **Auto-Sell off** → `creditedMs = fullMs >= windowMs ? windowMs : Math.ceil(fullMs)` (the `W` term also caps the slow-robot edge — fill time > 8 h) with the existing `depositUpToCapacity` clamp (excess cut, 023 semantics unchanged); producing path returns `lastSwingMs: miner.lastSwingMs + elapsedMs` — FULL real elapsed consumed (replaces `+ creditedMs` at `:218`, the bug's engine half). **(2)** DELETE the offline entry's cap line `const elapsed = Math.min(nowMs - miner.lastSwingMs, OFFLINE_CAP_MS)` (`:280`) — keeping it double-pays (R5: 20 h absence → 16 h paid). **(3)** `offlineCatchUpMiner` (`:273-284`) converges to a one-line delegation `return tickMiner(state, miner, nowMs, content);` with an updated doc comment — public names stable (`storage.ts:56`, `store.ts:530` imports unchanged; one implementation; the 8-h cap lives in exactly ONE place). **(4)** Doc comments updated: core header (`:159-177`), `tickMiner` (`:222-228`), `offlineCatchUpMiner` — the uniform window rule, full clock consumption, and the closed-form Auto-Sell credit. `maybeAutoSell`/`sellMinerOre`/`minerBackpackValue`/`robotFillRates`/`OFFLINE_CAP_MS` byte-identical (gate above). Depends on T002 (tests first). CI-only: T002 suite green + full suite green.
- [X] T004 [P] [US1] Comment-only update in `src/engine/model.ts`: the `lastSwingMs` doc (`:84-89`) — "advanced by the FULL real elapsed per pass-through (061)" replaces "Advanced by credited work time OR by idle time"; blocked-time-never-banked wording stays; field shape UNTOUCHED (still `number`, persisted, no migration — data-model §1). [P] with T003 (different file). Depends on T002. CI-only: typecheck.

**Checkpoint**: US1 complete — the done-when fix (SC-001): every absence > 8 h pays exactly the 8-h window in all three resume modes; normal frames bit-identical (proven by T006). MVP shippable at this point.

---

## Phase 4: User Story 2 — Absences within the cap pay exactly what they pay today (Priority: P1)

**Goal**: FR-003/SC-002 preservation — a fix that nerfed legitimate ≤ 8 h earnings would trade one economy bug for another. Test-only phase: the behavior is delivered by T003 (plan VI — same slice).

**Independent Test** (spec US2): seeded 4 h absence, Auto-Sell on and off: total credited production equals the pre-fix total for the same inputs; online ticks after load add nothing.

- [X] T005 [US2] Extend the 061 describe block in `tests/unit/autoMiner.test.ts` with the within-cap preservation cases (contract §5 "Within-cap preservation"; research R8; US2 scenarios 1–3): **(1)** 4 h absence, Auto-Sell ON — total credited value == 8-h reference ÷ 2 (exact Decimal scaling, same load-settled prices; FR-003 parity `rate × R`); **(2)** 4 h absence, Auto-Sell OFF — single-fill saturation with excess cut (backpack at capacity), clock consumes the full absence, online ticks after load add nothing (SC-003); **(3)** sub-fill-time absence (e.g. `ONE_MINUTE`), Auto-Sell ON — backpack never fills, no sale occurs, the proportional partial fill stays in the backpack (existing saturation semantics). Test-only — no production edits. Depends on T003 (behavior under test), T002 (same file, serial). CI-only.

**Checkpoint**: US2 verified — legitimate within-cap earnings unchanged (0% regression, SC-002).

---

## Phase 5: User Story 3 — Auto-Sell-off semantics and multi-miner loads are unchanged (Priority: P2)

**Goal**: FR-004/FR-005 regression coverage — normal frame-by-frame ticks are bit-identical, and every interaction invariant the owner did not ask to change survives. Test-only phase, same slice.

**Independent Test** (spec US3): a 200 × 16 ms tick sequence with Auto-Sell on and off produces identical inventories and an exact clock; the fill/manual-sell cycle works mid-sequence; interaction guards hold.

- [X] T006 [US3] Extend the 061 describe block in `tests/unit/autoMiner.test.ts` with the normal-ticks test and the interaction guards (contract §5; research R8; FR-005/R3; US3): **(d) normal frame-by-frame ticks unchanged** — 200 × 16 ms ticks, Auto-Sell ON and OFF: clock == `NOW + 3200` exactly after the sequence; Auto-Sell-off inventory grows monotonically and stays sub-capacity; the on-run's inventory is IDENTICAL to the off-run (Auto-Sell does not touch the fill rate) and credits stay unchanged (no premature sale — `rate × E ≤ headroom` per frame, R3). Mid-sequence fill + sell cycle: Auto-Sell off, 2-min ticks to saturation (~17 ticks, mirroring the `:214` fixture), manual `sellMinerOre`, gradual resumption, clock == `NOW + Σelapsed` exactly throughout; Auto-Sell on, the fill-crossing tick sells through `maybeAutoSell` (credits gained, backpack empty, clock consumed the full tick). **Interaction guards**: full backpack at absence start with Auto-Sell ON — no new production, the pre-existing backpack is still sold by the unchanged `maybeAutoSell`, clock consumed (R9); two owned robots at one timestamp (e.g. two crawlers, or a second tier if available in `content.autoMiners`) — each capped independently (each ≤ its own 8 h production); unassigned / clock-regression / zero-elapsed are covered by the EXISTING blocks staying green (T008 — not re-tested here). Test-only — no production edits. Depends on T005 (same file, serial), T003. CI-only.

**Checkpoint**: All three stories verified — full suite (baseline + new) green in CI.

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T007 [P] Verify the non-goals held (contract §4, plan §Project Structure): `git diff --stat` shows exactly `src/engine/autoMiner.ts`, `src/engine/model.ts` (comment lines ONLY), `tests/unit/autoMiner.test.ts` (+ this feature's docs); ZERO diff under `src/engine/save/**`, `src/engine/mining/**`, `src/state/**`, `src/ui/**`, `src/content/mining.ts`; `CURRENT_SAVE_VERSION` still 6; `maybeAutoSell`/`sellMinerOre`/`minerBackpackValue`/`robotFillRates`/`OFFLINE_CAP_MS` byte-identical; zero new `Math.random()`/`Date.now()` under `src/engine/`. Any deviation = scope violation — report, do not proceed.
- [X] T008 Local quality gates + CI obligation: `npm run typecheck` and `npm run lint` must be green (both allowed locally; **NEVER run Vitest locally** — CI owns the suite). CI must prove: all new 061 tests green AND every existing `tests/unit/autoMiner.test.ts` block green UNMODIFIED (research R8 — their clock assertions sit on idle paths or `E < fullMs` ticks, which R1/R3 leave bit-identical; the `:346` "caps at 8 hours" test asserts production only and still passes — both runs saturate identically), plus the smoke combat-regex gate.
- [X] T009 Run `/ponytail-debt` and resolve every `ponytail:` comment introduced by T002–T004 (Constitution X — must be cleared before the feature is "done"; expect 0 new markers per R11).
- [X] T010 Update the Feature Ledger (`.specify/memory/roadmap.md`): record the shipped uniform guard, the `:280` cap-line deletion + delegation convergence, and the decision-log entry (owner-accepted residuals: per-pass repeated sub-cap gaps sum past 8 h bounded by real elapsed — R2; mid-fill window-edge credits land load-settled rather than as backpack ore — R4; both FYI, not re-litigated). Then confirm CI green on the branch. **Do NOT open a PR — owner approval required first** (SC-006 merge is the coordinator/owner's move).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 — no dependencies, start immediately.
- **Foundational (Phase 2)**: empty — nothing to scaffold.
- **US1 (Phase 3)**: T002 → {T003 ∥ T004} (tests first; implementation atomic).
- **US2 (Phase 4)**: T005 — needs T003 (behavior) + T002 (same file).
- **US3 (Phase 5)**: T006 — needs T005 (same file) + T003.
- **Polish (Phase 6)**: T007 ∥ T008 after all code/test tasks; T009 → T010 strictly sequential (T010 gates the forced commit hook).

### Task Order (strict — the test file is a serial chain)

T001 → T002 → {T003 ∥ T004} → T005 → T006 → {T007 ∥ T008} → T009 → T010

### Within Each User Story

- Tests written BEFORE their implementation (T002 before T003); red phase not locally verifiable per the owner CI-only policy — CI is the counting authority, tests authored blind against contract §2/§5.
- US2/US3 are test-only extensions of the SAME acceptance file (serial by file, not by behavior).

### Parallel Opportunities

- T003 ∥ T004 (autoMiner.ts implementation vs model.ts comment-only doc — different files, both after T002).
- T007 ∥ T008 (diff-boundary review vs local gates — independent).
- No cross-story parallelism: US2/US3 extend the file US1 creates.

---

## Parallel Example: US1 implementation

```bash
# After T002 (tests written) lands:
Task: "Uniform guard + cap-line deletion + delegation in src/engine/autoMiner.ts"  # T003
Task: "lastSwingMs doc comment in src/engine/model.ts"                             # T004
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001 Setup → 2. T002 US1 tests (a/b/c + plateau) → 3. T003–T004 the atomic engine diff → 4. **STOP and VALIDATE**: SC-001 holds in CI — the live economy bug is fixed and demoable.

### Incremental Delivery

1. US1 → the cap fix ships (MVP; the done-when of item 62).
2. US2 → within-cap preservation regression-locked (SC-002).
3. US3 → normal-frames + interaction guards regression-locked (FR-004/FR-005).
4. Polish → boundary proof, gates, ponytail sweep, ledger.

Each phase after US1 adds only test coverage — zero further production edits.

---

## Notes

- [Story] labels map tasks to user stories for traceability (US1: T002–T004, US2: T005, US3: T006).
- Line anchors (`:23`, `:179-220`, `:280`, `:297-357`, `:577-604`, `model.ts:84-89`) are from the 2026-12-23 reading of `3a77dd4` — locate by symbol name (`advanceRobotMiner`, `offlineCatchUpMiner`, `lastSwingMs`) if numbers drift.
- The guard semantics are binding from contract §2: window `W = min(E, OFFLINE_CAP_MS)`; Auto-Sell on = closed-form `rate × W` deposited unclamped, sold by the unchanged `maybeAutoSell`; Auto-Sell off = `min(W, ceil(fullMs))` with excess cut; clock consumes the FULL `E` on every path.
- Owner rules recap: npm (NOT pnpm); tests CI-only; NO PR without owner approval; clean tree before the forced commit; never `git add -A`.
- After T010, the mandatory `speckit.git.commit-push` hook commits + pushes automatically (extensions.yml, `forced: true`); the coordinator marks the item and routes the PR decision to the owner.