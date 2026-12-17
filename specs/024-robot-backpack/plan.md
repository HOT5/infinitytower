# Implementation Plan: Robot Backpack

**Branch**: `HOT5/feat-robot-backpack` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/024-robot-backpack/spec.md`

## Summary

Give every owned auto-miner robot **its own ore backpack**, separate from the player backpack (023), plus a **purchasable backpack upgrade per robot**. Owner decision: **manual Collect** — a robot fills its own backpack, blocks (no swing, no vein spend, no RNG) when full, and the player empties a robot's backpack into theirs with a Collect button clamped by player headroom; excess stays in the robot backpack.

Technical approach: reuse the existing 023 pure helpers (`backpackUsed`, `backpackHeadroom`, `depositUpToCapacity` in `src/engine/mining/backpack.ts`) for both the robot fill and the Collect transfer. `OwnedMinerState` gains `inventory: Record<string, Decimal>` (per-ore-type carried amounts). Effective capacity is **derived, never stored**: tier base `baseBackpackCapacity: Decimal` + per-level bonus from a new `upgradeType: "backpack"` entry in the tier's existing `AutoMinerUpgradeDef[]` list (generic `buyMinerUpgrade` already handles cost/levels/max — no new purchase code path). `tickMiner`/`offlineCatchUpMiner` swap their deposit target from player inventory to the miner's backpack and their zero-headroom guard from player capacity to miner capacity, keeping the exact 023 block semantics (`lastSwingMs` advances only by swings actually taken; offline early-return leaves `lastSwingMs` put). Collect is one new pure function in `autoMiner.ts` using `depositUpToCapacity(playerInv, minerInv, playerCapacity)` then subtracting the per-channel delta from the miner inventory — conservation is exact by construction. Save bumps **v12 → v13**: `SerializedOwnedMinerState.inventory` added (optional on read, defaulted `{}`), migration `migrateV12toV13` seeds `{}` per owned miner, `deserializeOwnedMiner` never throws. UI: `AutoMinerCard` gains a fill readout + Collect button (Principle XII gate runs before implementation).

## Technical Context

**Language/Version**: TypeScript (strict), React 18

**Primary Dependencies**: `break_infinity.js` (via `src/lib/decimal.ts` wrapper only), React 18 + `useSyncExternalStore`, Vite

**Storage**: Versioned save in `localStorage` (`SAVE_KEY = "infinity-tower/save"`), schema v12 → v13

**Testing**: Vitest — **CI only** per owner policy (typecheck/build/lint locally)

**Target Platform**: Browser, fixed 1280×720 landscape viewport with fit-to-window scaling

**Project Type**: Web game (idle/incremental mining), four-layer architecture

**Performance Goals**: Deterministic pure engine; offline catch-up stays O(1); no new time anchors

**Constraints**:
- No `Math.random()` / `Date.now()` under `src/engine/` (Constitution IV).
- Decimal everywhere for carried ore/capacity/costs (Constitution III).
- `loadGame()` never throws to the UI (Constitution V); old saves default robot backpack to `{}`.
- No combat vocabulary anywhere (combat-regex smoke gate).
- Frontend-design gate before any UI surface change (Constitution XII).
- Ponytail minimalism: no new modules except where unavoidable; reuse `backpack.ts` helpers and the generic miner-upgrade purchase path (Principle X).
- Keep diff minimal; touch no unrelated files (task constraint).

**Scale/Scope**: ~7 source files touched, 0 new modules (all helpers exist), 1 new content field + 1 new upgrade def per tier, 1 migration step, 1 UI surface. Tests in CI.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Verdict | Notes |
|---|-----------|---------|-------|
| I | Spec-Driven Development | ✅ | This plan is the spec pipeline output for `specs/024-robot-backpack/`. |
| II | Data-Driven Content | ✅ | `baseBackpackCapacity` per tier + one `backpack`-type `AutoMinerUpgradeDef` per tier are authored data in `src/content/mining.ts`; the engine interprets them generically. No per-tier hardcoded logic. |
| III | Decimal Everywhere | ✅ | Carried ore, capacity, per-level capacity bonus, costs all `Decimal` via `src/lib/decimal.ts`. Level counts may be native `number` (bounded by `maxLevel`, same as existing `upgradeLevels`). |
| IV | Deterministic Engine | ✅ | Fill/block/collect are pure functions of state; blocked swings consume no RNG; no clock reads. Offline math stays the existing O(1) formula, just clamped to miner headroom. |
| V | Save Versioning | ✅ | v12→v13 forward migration; `inventory` optional on deserialize with `{}` default + console.warn on malformed; never throws; no data loss (robot backpacks start empty — nothing to lose). |
| VI | Incremental, Independently-Shippable Slices | ✅ | US1 (fill+block) and US2 (collect) are P1; US3 (upgrade) P2. P1 alone is viable. |
| VII | Player-Respecting Design | ✅ | Manual Collect is the owner's explicit choice; fill level is visible; no dark patterns. Behavior change (robots no longer fill player backpack directly) is honest and documented in the spec. |
| VIII | claude-mem Capture | ✅ | Plan-stage and implement-stage memories added after implementation (worker reports; coordinator/owner updates KB if MCP unavailable). |
| IX | Model-Tiered Delegation | ✅ | Single dispatched worker implements per task brief; no tier escalation. |
| X | Ponytail Minimalism | ✅ | Zero new modules: reuse `backpack.ts` helpers, generic `buyMinerUpgrade`, existing upgrade-row rendering in `AutoMinerCard`. Capacity derived, not stored. One new store action, one new pure function. `/ponytail-debt` runs post-implementation. |
| XI | Composable Extraction | ✅ | `resolve()` untouched and byte-identical. The robot backpack is a deposit-target swap outside the pipeline, mirroring 023's accepted pattern. No combat code. |
| XII | Frontend-Design Skill Gate | ✅ | `/frontend-design` invoked before any `AutoMinerCard`/UI edit. `contracts/ui-states.md` is states/data only. |

**Result**: PASS — no violations, Complexity Tracking empty.

## Project Structure

### Documentation (this feature)

```text
specs/024-robot-backpack/
├── spec.md                      # Feature specification (done)
├── research.md                  # Phase 0 (done)
├── data-model.md                # Phase 1 (done)
├── quickstart.md                # Phase 1 (done)
├── plan.md                      # This file
├── contracts/
│   ├── save-migration.md        # v12→v13 binding contract (done)
│   └── ui-states.md             # UI state contract (done)
├── checklists/
│   └── requirements.md          # Quality checklist (done)
└── tasks.md                     # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                # EDIT: AutoMinerTier.baseBackpackCapacity: Decimal;
│                                #       upgradeType union += "backpack" + capacityPerLevel;
│                                #       one backpack upgrade def per tier; load-time validation
├── engine/
│   ├── model.ts                 # EDIT: OwnedMinerState.inventory: Record<string, Decimal>
│   ├── mining/
│   │   ├── backpack.ts          # UNTOUCHED — helpers reused as-is
│   │   └── resolver.ts          # UNTOUCHED
│   ├── autoMiner.ts             # EDIT: effectiveBackpackCapacity(miner, tier);
│   │                            #       tickMiner/offlineCatchUpMiner → miner backpack;
│   │                            #       NEW pure collectMinerOre(state, minerTierId)
│   └── save/
│       ├── schema.ts            # EDIT: CURRENT_SAVE_VERSION 12→13; SerializedOwnedMinerState.inventory
│       ├── migrate.ts           # EDIT: migrateV12toV13 + register MIGRATIONS[12]
│       └── storage.ts           # verify serialize path covers miner inventory (likely no edit)
├── state/
│   └── store.ts                 # EDIT: Action += collectMiner; buyAutoMiner seeds inventory {};
│                                #       tick passes miner capacity context
└── ui/
    └── components/
        └── AutoMinerCard.tsx    # EDIT: fill readout + Collect button (after /frontend-design gate)

tests/
├── unit/
│   ├── autoMiner.test.ts        # EDIT: robot-backpack semantics (miner inventory, block, resume)
│   └── mining/
│       ├── save-migration-v13.test.ts  # NEW: v12→v12→13 fixture cases
│       └── save-migration-v12.test.ts   # EDIT: version pin 12→13
│       (save-migration-v9.test.ts:177 version pin 12→13 — CI-green requirement)
```

**Structure Decision**: Single-project web app (existing four-layer layout). No new top-level directory or module; robot backpack rides inside the existing `OwnedMinerState` / `autoMiner.ts` / `content` shape, reusing 023's `backpack.ts` helpers.

## Complexity Tracking

> No Constitution Check violations — table intentionally empty.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |

## Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Existing `autoMiner.test.ts` pins 023 player-backpack semantics for robots; CI red if not rewritten | 🔴 High | Task explicitly rewrites the robot-facing tests to miner-backpack semantics; player-side 023 tests (manual swing clamp) stay untouched. |
| Version pins in `save-migration-v12.test.ts:33` and `save-migration-v9.test.ts:177` assert `toBe(12)`; CI red after bump | 🔴 High | Updated to 13 as part of the save-bump task. |
| Collect conservation bug (duplication/destruction) | 🟡 Med | `collectMinerOre` derives per-channel transfer from `depositUpToCapacity` delta; SC-002 conservation test asserts player-gain + robot-remainder == pre-collect load. |
| Offline catch-up discards excess silently, confusing player | 🟡 Med | Mirrors 023 owner-approved semantics (excess cut); `lastSwingMs` only advances for credited work, so backlog continues after Collect. Documented in spec edge cases. |
| Player backpack no longer gates robot mining — behavior change vs 023 | 🟡 Med | Intentional per spec FR-006 (owner decision); noted in spec + roadmap decision log. |
| UI computes capacity arithmetic itself | 🟡 Med | UI renders derived values + dispatches `collectMiner` only; no gameplay math in components. |
| Frontend-design gate skipped | 🟡 Med | Constitution XII: `/frontend-design` runs before `AutoMinerCard` edit; task ordering enforces it. |