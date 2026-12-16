# Implementation Plan: Backpack Capacity

**Branch**: `HOT5/speckit-backpack-inventory` | **Date**: 2026-12-16 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/023-backpack-capacity/spec.md`

## Summary

Introduce a **backpack carry capacity** that bounds total carried ore. With partial headroom, only the **headroom is deposited and the excess is cut** (owner decision 2026-12-16); at **zero headroom** mining is **blocked** — no vein spend, no RNG, Mine control disabled with a "sell ore" hint (owner revision, PR #30 review 2026-12-16). The player frees space by selling (`018`); capacity is raised by a **credit upgrade** purchased in Inventory. Save schema bumps **v11 → v12** with a forward migration.

Technical approach (**revised per owner decisions — deposit-side clamp + narrow block at zero headroom**): one shared pure helper `depositUpToCapacity(inventory, adds, capacity)` in `src/engine/mining/backpack.ts`, applied at all three deposit points (store `reduceSwing`, `tickMiner`, `offlineCatchUpMiner`). The resolver is **not** modified at all — `resolve(action, site, content, rng)` keeps its constitution-locked signature, and `tickMiner` applies the yield multiplier to the `adds` record *before* depositing so the clamp sees the final number (research §R4 leak closed structurally). Zero headroom is checked **before** resolve at each deposit point: `reduceSwing` returns the same state reference, `tickMiner` breaks before resolving (advancing `lastSwingMs` only for swings actually taken, so it auto-resumes once space frees), and `offlineCatchUpMiner` early-returns unchanged. Capacity is a single `MineState.backpackCapacity: Decimal`; used-volume is derived.

## Technical Context

**Language/Version**: TypeScript (strict), React 18

**Primary Dependencies**: `break_infinity.js` (via `src/lib/decimal.ts` wrapper only), React 18 + `useSyncExternalStore`, Vite

**Storage**: Versioned save in `localStorage` (`SAVE_KEY = "infinity-tower/save"`), schema v11 → v12

**Testing**: Vitest — **CI only** per owner policy (no local runs during this work)

**Target Platform**: Browser, fixed 1280×720 landscape viewport with fit-to-window scaling

**Project Type**: Web game (idle/incremental mining), four-layer architecture

**Performance Goals**: Deterministic pure engine; no new time anchors; no per-frame work beyond existing render

**Constraints**:
- No `Math.random()` / `Date.now()` under `src/engine/` (Constitution IV).
- Decimal everywhere for ore/credits/costs/yields (Constitution III).
- `loadGame()` never throws to the UI (Constitution V).
- No combat vocabulary anywhere (combat-regex smoke gate).
- Frontend-design gate before any UI surface change (Constitution XII).
- Ponytail minimalism: single persisted field, no new slice, no new abstraction (Principle X).

**Scale/Scope**: ~8 source files touched, 1 new helper module (`backpack.ts`), 1 new content interface, 1 migration step, 2 UI surfaces. Tests in CI.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| # | Principle | Verdict | Notes |
|---|-----------|---------|-------|
| I | Spec-Driven Development | ✅ | This plan is the spec pipeline output for `specs/023-backpack-capacity/`. |
| II | Data-Driven Content | ✅ | Starter capacity + `BackpackUpgradeDef[]` are authored in `src/content/mining.ts`. No engine special-case for content. |
| III | Decimal Everywhere | ✅ | `backpackCapacity`, `capacityDelta`, `used`, costs all `Decimal` via `src/lib/decimal.ts`. Never native `number`. |
| IV | Deterministic Engine | ✅ | `depositUpToCapacity` is pure; no `Math.random()`/`Date.now()`. Resolver byte-identical — no RNG/behaviour change on any swing path. |
| V | Save Versioning | ✅ | v11→v12 forward migration; `loadGame()` never throws; legacy over-capacity inventory preserved, not truncated. |
| VI | Composable Extraction Resolver | ✅ | Resolver and fold untouched — the clamp lives outside the pipeline at deposit sites. No combat code. |
| VII | No Combat | ✅ | No HP/attack/defence/enemy introduced; smoke gate still passes. |
| VIII | *(per constitution)* | ✅ | No violation identified. |
| IX | *(per constitution)* | ✅ | No violation identified. |
| X | Ponytail Minimalism | ✅ | Single `MineState.backpackCapacity` field (research §R5); no new slice/object/interface. Derived `used`/`headroom`/`isFull` are one-liners. |
| XI | Composable Extraction Resolver | ✅ | ~~Two stage handlers~~ **Revised**: no resolver stages at all — one pure deposit helper outside the pipeline. `resolve()` signature and fold stay byte-identical. |
| XII | Frontend-Design Skill Gate | ✅ | `contracts/ui-states.md` specifies states/data only; `/frontend-design` must run before UI implementation. |

**Result**: PASS. One flagged item (XI) is justified in Complexity Tracking below.

## Project Structure

### Documentation (this feature)

```text
specs/023-backpack-capacity/
├── spec.md                      # Feature specification (done)
├── research.md                  # Phase 0 (done)
├── data-model.md                # Phase 1 (done)
├── quickstart.md                # Phase 1 (done)
├── plan.md                      # This file
├── contracts/
│   ├── save-migration.md        # v11→v12 binding contract (done)
│   └── ui-states.md             # UI state contract (done)
├── checklists/
│   └── requirements.md          # Quality checklist (done)
└── tasks.md                     # Phase 2 (/speckit-tasks — NOT created here)
```

### Source Code (repository root)

```text
src/
├── content/
│   └── mining.ts                # EDIT: backpackStarterCapacity, BackpackUpgradeDef, MiningContent.backpackUpgrades, load-time validation
├── engine/
│   ├── model.ts                 # EDIT: MineState.backpackCapacity: Decimal
│   ├── mining/
│   │   ├── backpack.ts          # NEW: backpackUsed + depositUpToCapacity (pure, deposit-side)
│   │   ├── resolver.ts          # UNTOUCHED (owner decision)
│   │   └── extractable.ts       # UNTOUCHED (owner decision)
│   ├── autoMiner.ts             # EDIT: multiply adds before deposit; route both deposit paths through depositUpToCapacity
│   └── save/
│       ├── schema.ts            # EDIT: CURRENT_SAVE_VERSION 11→12; SerializedMineState.backpackCapacity
│       ├── migrate.ts           # EDIT: migrateV11toV12 + register 11
│       └── storage.ts           # EDIT (if needed): seed/round-trip backpackCapacity
├── state/
│   └── store.ts                 # EDIT: Action += buyBackpackUpgrade; reduceSwing feeds backpack ctx; derived helpers
└── ui/
    ├── screens/
    │   ├── InventoryScreen.tsx  # EDIT: pass used/capacity; upgrade entry
    │   └── ShopScreen.tsx       # EDIT: backpack upgrade rows
    └── components/
        └── Inventory.tsx        # EDIT: capacity meter + full/near-full/over states

tests/
├── unit/
│   └── mining/
│       ├── backpack.test.ts         # NEW: depositUpToCapacity clamp cases + buyBackpackUpgrade
│       └── save-migration-v12.test.ts # NEW: v11→v12 fixture cases
└── (save-migration-v9.test.ts version assertion updated to 12)
```

**Structure Decision**: Single-project web app (existing four-layer layout). No new top-level directory; the backpack rides inside the existing `MineState` / `content` / `engine/mining/stages` / `ui` shape.

## Complexity Tracking

> **Fill ONLY if Constitution Check has violations that must be justified**

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| ~~Constitution XI: two stage handlers~~ | **Resolved by owner decision (2026-12-16).** No resolver stages ship at all: swings are never blocked, so the pure-no-op requirement that forced the two-stage split is gone. The clamp is one pure helper applied at the three deposit sites — the resolver stays byte-identical and the XI concern disappears. | Resolver-stage design rejected: `resolve(action, site, content, rng)` is signature-locked by the constitution, a context widen cannot see `tickMiner`'s outside-resolver multiplier, and clamping partial fills requires refunding the vein — which the owner explicitly overrode ("excess отрезается"). |

## Risks

| Risk | Severity | Mitigation |
|------|----------|------------|
| Auto-miner yield multiplier applied **after** `resolve()` re-inflates a clamped yield past capacity | 🔴 High | Closed structurally by the deposit-side design (owner decision): `tickMiner` multiplies the `adds` record before `depositUpToCapacity`, so the clamp sees the final number. SC-005 verifies with a yield-bonus upgrade active. |
| Offline catch-up (`offlineCatchUpMiner`) never calls `resolve()` and bypasses the cap | 🔴 High | FR-018: bound the O(1) formula by remaining headroom. SC-006 verifies an 8-hour offline period. |
| Legacy save with inventory above the new starter capacity loads **over** capacity | 🟡 Med | FR-025 + `contracts/ui-states.md` §1 `over` state: preserved, not truncated; UI states it. |
| Unwinnable state: top pickaxe `yieldMax` > max achievable capacity ⇒ player stuck full forever | 🟡 Med | FR-011: content-load assertion. |
| UI computes capacity/economy arithmetic itself, desyncing from state | 🟡 Med | FR-014: UI renders + dispatches only; `isBackpackFull` derived, never stored in component state. |
| Save regression: v11 fixture loses fields during migration | 🟡 Med | SC-007/SC-008: fixture tests assert zero field loss; `loadGame()` never throws. |
| Frontend-design gate skipped for UI changes | 🟡 Med | Constitution XII: `/frontend-design` runs before UI implementation; `contracts/ui-states.md` is states/data only. |

## Open Question Handoff

The **[OPEN QUESTION]** in `spec.md` (per-tap vs per-session/per-tick limit unit) is **not** resolved by this plan. FR-029/FR-030 are marked `[DEFERRED]`. If the owner picks Option A or B, the affected requirements are added to `tasks.md` as a conditional phase; the capacity-only work below ships regardless.