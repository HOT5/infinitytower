# Implementation Plan: Auto Miner Redesign — Ore Output, Shaft Assignment & Per-Unit Upgrades

**Branch**: `021-look-current-implementation` | **Date**: 2026-06-26 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/021-autominer-ore-upgrades/spec.md`

---

## Summary

Redesign the auto-miner system to produce **ores** via the existing `resolve()` pipeline (not credits directly), allow each purchased miner to be **assigned to a specific unlocked shaft**, surface owned miners on the **Equipment screen**, and give each miner **independent per-unit upgrades** (swing speed, yield bonus). Replaces `autoMinerTierId: string | null` with `ownedMiners: OwnedMinerState[]`. Save bumps v10 → v11 with a preserving migration.

---

## Technical Context

**Language/Version**: TypeScript (strict) + React 18 + Vite 5

**Primary Dependencies**: break_infinity.js (`Decimal`), Vitest, React `useSyncExternalStore`

**Storage**: localStorage via `src/engine/save/storage.ts` — versioned JSON envelope, save schema bumps v10 → v11

**Testing**: Vitest; new unit tests for `autoMiner.ts` engine functions + migration + store actions

**Target Platform**: Browser (single-player, local-first)

**Performance Goals**: 60 fps UI; offline catch-up O(1) per owned miner; online tick at most 10 resolver calls per miner per rAF tick

**Constraints**: No new npm packages. Engine stays pure (no Date.now() or Math.random() inside engine). All ore quantities use `Decimal`. Seeded RNG threaded through live swings.

**Scale/Scope**: 4 auto-miner tiers, 2 upgrade types per tier, 1–4 owned miners per save.

---

## Constitution Check

| Principle | Status | Notes |
|-----------|--------|-------|
| I. Spec-Driven Development | PASS | spec.md written and approved before this plan |
| II. Data-Driven Content | PASS | `AutoMinerTier` and `AutoMinerUpgradeDef` are declarative data; `autoMiner.ts` engine is generic handler |
| III. Decimal Everywhere | PASS | All ore yields, costs, multipliers use `Decimal`; `lastSwingMs` and upgrade levels are native `number` (timestamps/counters per R9 exemption) |
| IV. Deterministic Engine | PASS | Live swings call `resolve()` with seeded RNG; offline catch-up uses deterministic O(1) formula; no `Math.random()` or `Date.now()` in engine functions |
| V. Save Compatibility | PASS | v10→v11 migration preserves any owned miner; `loadGame` never throws; forward-only |
| VI. Incremental Slices | PASS | P1 (ore output) ships independently; P2 (shaft assignment) adds to it; P3/P4 layer on top |
| VII. Player-Respecting | PASS | Offline catch-up is conservative (slight undercount); 8h cap prevents blowup |
| VIII. claude-mem | PASS | Update claude-mem after each completed user story (non-negotiable gate) |
| IX. Model-Tiered Agents | PASS | Orchestrator owns plan/review; Sonnet handles implementation; Haiku runs tests/lint |
| X. Ponytail Minimalism | PASS | Ponytail active throughout; yield-bonus applied outside resolver (simpler, labeled ponytail:); offline O(1) formula labeled ponytail:; /ponytail-debt run after implementation |
| XI. Composable Extraction | PASS | Auto-miner swings reuse `resolve()` unchanged; no resolver edit; `pickaxeId` reference reuses existing PickaxeTier schema; `autoMiner.ts` is a consumer of the pipeline, not a change to it |
| XII. Frontend-Design Gate | REQUIRED | P3 (Equipment automation section) and P4 (upgrade cards) touch visual surface — `/frontend-design` MUST be invoked before any React/CSS work |

**Constitution Check result**: PASS. XII gate is mandatory before Phase 3.

---

## Project Structure

### Documentation (this feature)

```text
specs/021-autominer-ore-upgrades/
├── plan.md              (this file)
├── research.md          (Phase 0 findings)
├── data-model.md        (Phase 1 data model)
├── quickstart.md        (Phase 1 validation guide)
├── checklists/
│   └── requirements.md
└── tasks.md             (Phase 2 output — /speckit-tasks, not yet created)
```

### Source Code Changes

```text
src/
├── content/
│   └── mining.ts              modify: AutoMinerTier (+ swingIntervalMs, pickaxeId, upgrades; - creditsPerSecond)
│                                       AutoMinerUpgradeDef (new interface)
│                                       validateMiningContent (+ 4 new invariants)
│
├── engine/
│   ├── model.ts               modify: OwnedMinerState (new); MineState (ownedMiners[] replaces autoMinerTierId)
│   ├── autoMiner.ts           NEW: effectiveSwingIntervalMs, effectiveYieldMultiplier,
│   │                               tickMiner, offlineCatchUpMiner,
│   │                               buyMinerUpgrade, assignMinerShaft
│   └── save/
│       ├── schema.ts          modify: CURRENT_SAVE_VERSION 10→11; SerializedOwnedMinerState (new);
│       │                               SerializedMineState (ownedMiners[] replaces autoMinerTierId);
│       │                               serialize / deserializeMine
│       └── migrate.ts         modify: migrateV10toV11 (new); MIGRATIONS[10] entry
│
├── state/
│   └── store.ts               modify: Action union (+ buyMinerUpgrade, assignMinerShaft);
│                                       tick handler (tickMiner per owned miner);
│                                       buyAutoMiner handler (push to ownedMiners[]);
│                                       reset handler (ownedMiners: [])
│
└── ui/
    ├── screens/
    │   ├── EquipmentScreen.tsx  modify: add Automation section (P3, after /frontend-design gate)
    │   └── ShopScreen.tsx       modify: multi-ownership display (Owned badge, prereq chain)
    └── components/
        └── AutoMinerCard.tsx    NEW: miner card — shaft selector + upgrade rows (P3/P4)

tests/
└── unit/
    ├── autoMiner.test.ts      NEW: tickMiner, offlineCatchUpMiner, buyMinerUpgrade, assignMinerShaft
    └── save/
        └── migration.test.ts  modify: v10→v11 migration test cases
```

---

## Implementation Phases

### Phase 1 — Engine + Content (P1: ore output, no UI changes)

Goal: Auto miners produce ores via `resolve()`. Store tick fires them. All tests green.

1. `src/content/mining.ts` — Add `AutoMinerUpgradeDef` interface. Modify `AutoMinerTier` (swap `creditsPerSecond` → `swingIntervalMs`, `pickaxeId`, `upgrades`). Update authored `autoMiners` array. Add 4 validation invariants.

2. `src/engine/model.ts` — Add `OwnedMinerState` interface. Modify `MineState`: replace `autoMinerTierId?: string` with `ownedMiners: OwnedMinerState[]`.

3. `src/engine/autoMiner.ts` (new) — Implement 6 pure functions per `data-model.md §5`: `effectiveSwingIntervalMs`, `effectiveYieldMultiplier`, `tickMiner`, `offlineCatchUpMiner`, `buyMinerUpgrade`, `assignMinerShaft`.

4. `src/engine/save/schema.ts` — Bump `CURRENT_SAVE_VERSION` 10→11. Add `SerializedOwnedMinerState`. Update `SerializedMineState`, `serialize`, `deserializeMine`.

5. `src/engine/save/migrate.ts` — Add `migrateV10toV11`. Register at `MIGRATIONS[10]`.

6. `src/state/store.ts` — Add `buyMinerUpgrade`/`assignMinerShaft` actions. Update `buyAutoMiner` (push to `ownedMiners[]`). Update `tick` (call `tickMiner` per miner). Update `reset` (`ownedMiners: []`).

7. `tests/unit/autoMiner.test.ts` (new) + `migration.test.ts` updates — Cover: seeded single swing, offline catch-up, upgrade purchase, max-level guard, shaft assignment validation, v10→v11 migration with/without prior miner.

---

### Phase 2 — Shop UI (P1 completion: multi-ownership display)

Goal: Shop automation tab reflects multi-ownership correctly.

1. `/frontend-design` gate for Shop automation tab visual changes.
2. `ShopScreen.tsx` automation tab: show "Owned" badge for each owned tier, "Buy" for the next purchasable tiers in the prereq chain (multiple tiers can now be purchasable simultaneously), "Locked" only for tiers whose prereq is not yet owned.

---

### Phase 3 — Equipment screen (P3: owned miners visible)

Goal: Owned miners appear in Equipment with shaft selector.

1. `/frontend-design` gate for Equipment automation section (MANDATORY before any code).
2. `src/ui/components/AutoMinerCard.tsx` (new) — Props: `miner`, `tier`, `unlockedShafts`, `credits`. Renders name, shaft `<select>`, effective interval, upgrade rows (buy buttons disabled in P3 if P4 not yet shipped).
3. `EquipmentScreen.tsx` — Add Automation section below pickaxe section; conditional on `ownedMiners.length > 0`; map each owned miner to `AutoMinerCard`.

---

### Phase 4 — Per-miner upgrades (P4)

Goal: Upgrade purchase working end-to-end.

1. Wire upgrade rows in `AutoMinerCard.tsx`: cost, current level, Buy button.
2. Dispatch `{ type: "buyMinerUpgrade"; minerTierId; upgradeId }` on click.
3. Verify effective interval + yield multiplier update on card after purchase.

---

## Complexity Tracking

> No Constitution violations. Two deliberate simplifications documented below.

| Simplification | Why chosen | Ceiling + upgrade path |
|----------------|-----------|------------------------|
| Offline O(1) formula (no RNG, average yield) | Prevents main-thread block on 8h catch-up; deterministic | Upgrade to bounded `resolve()` loop if yield accuracy matters for prestige layers |
| Yield-bonus applied outside resolver (not as a stage) | Single multiplier; no stage overhead | Promote to a stage if a second post-extract yield modifier is added (Principle XI seam already open) |
