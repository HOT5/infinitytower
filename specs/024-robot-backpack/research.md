# Phase 0 Research: Robot Backpack

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17

Purpose: settle the technical unknowns *before* implementation, and record what was rejected and why. The plan (`plan.md`) was drafted in the cancelled 2026-12-17 run; this research documents the decisions behind its design. No code was written for this research.

---

## R1 — Where does the robot backpack live in state?

**Question.** Per-robot carried ore needs a home. New top-level slice? A field on `MineState`? A field on `OwnedMinerState`?

**Finding.** The owned-miner model (021) is one `OwnedMinerState` per purchased tier (`tierId`, `assignedShaftId`, `upgradeLevels`, `lastSwingMs`). A robot backpack is per-robot-instance by definition (spec FR-001, Assumptions). `MineState.inventory` is the *player's* backpack (023) and must stay separate (FR-006).

| Placement | Verdict |
|---|---|
| **`OwnedMinerState.inventory: Record<string, Decimal>`** | ✅ Chosen. Rides inside the existing per-miner shape; serialization extends one nested interface; no new slice, no new array to keep in sync with `ownedMiners`. |
| New top-level `robotBackpacks` slice keyed by tierId | ❌ Rejected. A second structure that must stay in lockstep with `ownedMiners` (purchase, unassign, migration) — pure sync risk for zero benefit (rung 1 of the ponytail ladder: does this need to exist?). |
| Array parallel to `ownedMiners` inside `MineState` | ❌ Rejected. Same sync risk, worse indexing. |

**Decision.** `OwnedMinerState.inventory` — a per-ore-type carried-amount map, same shape as the player's `MineState.inventory` (subset of authored ore keys is fine; `depositUpToCapacity` / `backpackUsed` treat absent keys as zero).

**Consequence.** Every `OwnedMinerState` construction site must seed the field: `store.ts::buyAutoMiner` seeds `{}` (FR-013 — new robots start empty); `schema.ts::deserializeOwnedMiner` defaults `{}`; `migrateV10toV11` raw output is completed by the v12→v13 step.

---

## R2 — Is capacity stored or derived?

**Question.** Does each robot carry a `backpackCapacity` field, or is capacity computed?

**Finding.** 023 established the pattern for the player: capacity is one authored, upgrade-raised value. For robots, FR-002 defines capacity as *tier base + Σ purchased backpack-upgrade levels × per-level gain*. The levels are already persisted (`upgradeLevels`); the base is authored content. Storing capacity would create a second source of truth that desyncs the moment a level is bought (023's data-model.md §1 rejected exactly this for derived `used`/`headroom`).

**Decision.** **Derived, never stored**: `effectiveBackpackCapacity(miner, tier) = tier.baseBackpackCapacity + Σ backpack-upgrade level × capacityPerLevel`, a pure function in `autoMiner.ts` beside the existing `effectiveSwingIntervalMs` / `effectiveExtraHits` / `effectiveYieldMultiplier`. Capacity arithmetic uses `Decimal` for the gains (Constitution III); levels stay native `number` (bounded by `maxLevel`, same as existing `upgradeLevels`).

---

## R3 — How does the backpack upgrade purchase work?

**Question.** New purchase action/code path, or reuse the generic miner-upgrade path?

**Finding.** `buyMinerUpgrade` (`autoMiner.ts`) is fully generic: it looks up the upgrade def in the tier's `upgrades[]`, checks `maxLevel`, computes `baseCost × costGrowth^level`, deducts credits, bumps the level. It never inspects `upgradeType` — the *effects* of types are read by the `effective*` helpers. The UI upgrade-row renderer in `AutoMinerCard` is likewise generic over `tier.upgrades`.

**Decision.** Add one `AutoMinerUpgradeDef` per tier with `upgradeType: "backpack"` (union widened) and a new `capacityPerLevel: Decimal` field (the effect is a gameplay quantity → Decimal, so it cannot ride the native `effectPerLevel: number`; `effectPerLevel` stays required and is authored `0`/ignored for backpack rows — validation ignores it for this type). Zero new purchase code, zero new UI row code; the def just appears in `tier.upgrades` and FR-009/FR-011 fall out for free.

**Alternatives rejected:** a parallel `robotBackpackUpgrades` content array + bespoke purchase action (duplicate of `buyMinerUpgrade` — violates rung 2 of the ladder); reusing `BackpackUpgradeDef` (023's player-backpack upgrade type — wrong shape: it targets `MineState.backpackCapacity`, not a tier).

---

## R4 — Collect transfer: exact conservation by construction

**Question.** How does `collectMinerOre` move ore without duplication or destruction (FR-007, SC-002)?

**Finding.** `depositUpToCapacity(inventory, adds, capacity)` (023, `backpack.ts`) already implements "add `adds` to `inventory` clamped to headroom, excess cut, new record returned". Feeding the *robot's* inventory as `adds` into the *player's* inventory yields the player side for free — including the clamp and the per-channel insertion-order determinism.

**Decision.** One new pure function `collectMinerOre(state, content, minerTierId)` in `autoMiner.ts`:

1. Unknown miner / unknown tier / empty robot backpack / zero player headroom → return `state` unchanged (FR-008, no-op by reference).
2. `playerInv' = depositUpToCapacity(state.mine.inventory, miner.inventory, state.mine.backpackCapacity)`.
3. Per-channel transferred = `playerInv'[c] − state.mine.inventory[c]`; robot remainder = `miner.inventory[c] − transferred[c]`.

Conservation is exact by construction: for every channel, `newPlayer[c] + newRobot[c] = oldPlayer[c] + oldRobot[c]`. Excess stays in the robot backpack (never destroyed) because `depositUpToCapacity` only cuts what it did not take.

**Alternatives rejected:** min-per-channel transfer math written by hand (reinvents the clamp; two sources of truth for allocation order); auto-transfer on robot fill (owner decision: MANUAL COLLECT).

---

## R5 — Block semantics: which guard moves where?

**Question.** 023 blocks robot mining on the *player* backpack (`tickMiner` loop guard + `offlineCatchUpMiner` early return both read `state.mine.backpackCapacity/inventory`). FR-006 inverts that: robots must not be gated by the player backpack at all.

**Finding.** The 023 block structure is exactly right — it just targets the wrong backpack once robot backpacks exist. `tickMiner`'s contract (`{ state, miner }`, `lastSwingMs` advances only by `taken` swings, same-`state`-reference on a fully blocked tick) already encodes the owner-approved resume semantics (FR-019 of 023, PR #30 review).

**Decision.** Swap the deposit target and the guard, keep the structure:

- `tickMiner`: per-iteration guard becomes `backpackHeadroom(minerCapacity, minerInventory)`; deposits route into a local `minerInventory`; the returned `miner` carries `{ ...miner, inventory: minerInventory, lastSwingMs: miner.lastSwingMs + taken × intervalMs }`. The store's existing tick reducer already maps `result.miner` back into `ownedMiners` by `tierId` — no store change. `state.mine.inventory` is never touched by robot mining (FR-006).
- `offlineCatchUpMiner`: full robot backpack → early return with `lastSwingMs` put (backlog survives, US1 scenario 4). Partial space → `depositUpToCapacity` clamps to the robot's remaining headroom, excess cut, `lastSwingMs` advances by the existing formula (mirrors 023 player-backpack semantics exactly — spec edge case "matching the player-backpack semantics of spec 023").
- Blocked = no `resolve()` call: no vein spend, no RNG consumed, no `blockProgress` mutation (FR-005) — identical to the 023 gate, which the loop structure already guarantees by breaking *before* resolve.

**Note.** `evaluateShaftUnlocks` is not re-run on robot ticks or Collect — precedent: the 023 tick path never re-ran it either, and no authored shaft uses a `lifetime-extracted` rule keyed off `mine.inventory` (rules in content are `credits-earned` / `pickaxe-tier`). Revisit if a lifetime-extracted shaft ships.

---

## R6 — Serialization: the `{ ...m }` spread is a trap

**Question.** `serialize()` currently writes `ownedMiners: state.mine.ownedMiners.map((m) => ({ ...m }))`. What happens when miners carry `Decimal` values?

**Finding.** The spread is only safe because today's `OwnedMinerState` holds exclusively JSON-native fields. Adding `inventory: Record<string, Decimal>` would leak `Decimal` *objects* into `JSON.stringify` — not the lossless string form the schema uses everywhere else (Constitution V: Decimals serialize as strings).

**Decision.** `serialize` maps owned miners explicitly: `{ tierId, assignedShaftId, upgradeLevels, lastSwingMs, inventory: serializeDecimalMap(m.inventory) }`. `SerializedOwnedMinerState` gains `inventory?: Record<string, string>` (required-on-write via the explicit map, optional-on-read). `deserializeOwnedMiner` parses it through the existing `deserializeDecimalMap` inside a try/catch: malformed → `{}` + `console.warn`, never throws (US4 scenario 2, FR-012); missing → `{}` silently (the v12→v13 migration seeds it, so the missing case is only hand-edited saves).

---

## R7 — Migration shape (v12 → v13)

**Question.** What does the step look like, given the walker?

**Finding.** Same shape as 023's v11→v12: an ordered `MIGRATIONS` entry keyed by the version it upgrades *from*; v1–v4 still chain-collapse via `discardAndSeed` and walk the full chain to the current version. The v10→v11 step seeds raw miners without `inventory` — the v12→v13 step is what completes them, so no earlier step is touched.

**Decision.** `migrateV12toV13`: for each entry in `mine.ownedMiners[]`, seed `inventory: {}` unless a plain-object `inventory` is already present (hand-edited v12 envelopes keep whatever valid map they carry — lossless per Constitution V). Register `12: migrateV12toV13`. Bump `CURRENT_SAVE_VERSION` 12 → 13 **and** the `VERSION` constant in `src/engine/state.ts` (the "kept in sync" fresh-state marker). Forward-only, lossless, never throws.

---

## R8 — Content authoring + validation

**Question.** What numbers, and what load-time checks?

**Finding.** Existing per-tier upgrade costs give the pricing band (crawler: 25/50/75 … quantum: 30K/60K/90K, growth 2.5–3). Crawler swings every 10 s at ~1.5 avg yield; a 50-ore backpack fills in ≈ 33 swings ≈ 5.5 min — a reasonable first session (spec Assumptions). Validation pattern to extend: `autoMiners[${tier.id}]` checks in `validateMiningContent`.

**Decision.** Per tier: `baseBackpackCapacity` (crawler 50, mining-bot 150, industrial 400, quantum 1 000) + one `backpack` upgrade def (capacityPerLevel 25/75/200/500; baseCost 40/250/3 000/45 000; costGrowth 2.5/2.5/2.5/3; maxLevel 10). Load-time validation: `baseBackpackCapacity > 0`; every `backpack`-type upgrade must carry `capacityPerLevel > 0`. Exact numbers are tuning data (spec Assumptions), not spec-level decisions.

---

## R9 — UI surface

**Question.** Where do the fill readout and Collect button live?

**Finding.** `AutoMinerCard` (Equipment screen, Automation section) already renders per-miner stats, the shaft selector, and the generic upgrade rows. The backpack upgrade def appears there automatically (R3). FR-010 requires fill + Collect on the card; spec Assumptions forbid a new screen.

**Decision.** `AutoMinerCard` gains: a fill readout (`carried / capacity` via `formatInt`, `role="progressbar"` with aria values, non-colour-only per the 023 ui-states contract idiom) and a Collect button dispatching `{ type: "collectMiner"; minerTierId }`, disabled when Collect would be a no-op (robot empty OR player headroom zero). **Principle XII gate: `/frontend-design` runs before any pixel-level work**; `contracts/ui-states.md` binds states/data only.

---

## R10 — Testing policy

**Finding.** Owner policy: tests run in **CI only**, not locally (023 research §R8, reaffirmed in this task's brief). Typecheck/lint/build may run locally.

**Decision.** `tasks.md` includes test tasks (rewritten robot-backpack semantics in `tests/unit/autoMiner.test.ts`, new `tests/unit/mining/save-migration-v13.test.ts`, version pins 12→13 in `save-migration-v12.test.ts:33` and `save-migration-v9.test.ts:177`); no task instructs a local test run. Local verification = typecheck + lint (+ build).