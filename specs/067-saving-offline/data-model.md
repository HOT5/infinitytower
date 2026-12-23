# Phase 1 Data Model: Saving & Offline (MVP Step 6 — coal era)

**Feature**: 067 · **Branch**: `coal-era` · **Date**: 2026-12-23
**Spec**: [spec.md](./spec.md) · **Research**: [research.md](./research.md) (R1–R9)

This row adds **ZERO new persisted state** (SD5 / FR-006 / SC-006). The data model is therefore a
record of EXISTING state the settlement reads and writes, the DERIVED quantities it produces (never
persisted), and the save-completeness audit (field → serialize/parse mapping → proving test) that
FR-001 requires. `PowerState` (`model.ts:153-162`) is unchanged; `CURRENT_SAVE_VERSION` stays 20.

---

## §1 — Persisted state touched by the row (all EXISTING, zero new fields)

### §1.1 The power slice — `MineState.power?: PowerState` (`model.ts:153-162`, `:217`)

The slice the settlement READS (counts, split, researched ids) and the labs WRITE (science). Every
field already exists and already round-trips; the row adds NO field.

| Field | Type | Persisted? | Serialized (`schema.ts`) | Parsed (`parsePower`) | Read by settlement | Read by this row |
|-------|------|-----------|--------------------------|-----------------------|--------------------|------------------|
| `generatorCount` | `number` (bounded native, R9) | yes | `:738` (explicit) | `:510-516` (negative/non-finite → seeded starter + warn) | `generatorCount` (`power.ts:28-30`) → burn demand + capacity | audit (FR-001) |
| `drillCount` | `number?` (bounded native) | yes | `:739` (default-fill) | `:517-528` (malformed → starter + warn) | `drillCount` (`power.ts:161-163`) → running count | audit |
| `labCount` | `number?` (bounded native) | yes | `:740` (default-fill) | `:529-540` (malformed → starter + warn) | `labCount` (`power.ts:267-269`) → running count | audit |
| `science` | `Decimal?` | yes | `:741` (`.toString()`, no Decimal leak) | `:541-550` (malformed → `d(0)` + warn) | `settleLabs` writes `science.add(gain)` (`power.ts:309-313`) | audit + settlement WRITE |
| `labSharePercent` | `number?` (bounded native, 0–100) | yes | `:742-743` (default-fill) | `:551-562` (clamp 0–100, trunc) | `labSharePercent` (`power.ts:271-273`) → `labPower`/`drillPower` split | audit + settlement (the 064 split applies offline) |
| `researchedIds` | `string[]?` | yes | `:744` (copy) | `:563-581` (unknown/non-string entries dropped + warn) | `rateOverrideValue` (`power.ts:392-404`) → effective dig/power rates | audit + settlement (the 065 rate seam applies offline) |

**No new field.** The settlement reads `generatorCount`/`drillCount`/`labCount`/`labSharePercent`/
`researchedIds` and writes `science` — all existing. Starvation, stopped counts and the split are
DERIVED (`power.ts:89-95`, `:192-215`, `:271-295`), never persisted.

### §1.2 The producer clock — `MiningState.lastTick: number` (`model.ts:241`)

| Aspect | Fact |
|--------|------|
| Type | `number` (epoch ms) — bounded native, NOT a gameplay quantity |
| Persisted | yes — `serialize` `schema.ts:753`; `deserialize` `:764` (`asInt`) |
| Owner | the live producer fan-out (`store.ts:478` computes `elapsedMs = nowMs − lastTick`; `:479` advances it to `nowMs`) |
| This row | the load chain DERIVES the away window `nowMs − lastTick` and CONSUMES the clock (advances `lastTick` to `nowMs` after settling — R3). The field is already persisted; NO new clock, NO new anchor |
| Separates from | the furnace/miner/market clocks (`market.lastTickMs`, `miner.lastSwingMs`, furnace batch `startMs`) — those are the legacy producers' business, untouched (SD2/FR-007) |

### §1.3 The fuel + currency channels (read/written by the settlement, all EXISTING)

| Channel | Where | Settlement interaction |
|---------|-------|------------------------|
| `coal` (the generator's `fuelOreId` == the drill's `digsOreId` — `mining.ts:1168/1180`) | `MineState.inventory` (`Record<string, Decimal>`, `model.ts:185`); per-channel completeness invariant `schema.ts:223-229` | `settleGenerators` SUBTRACTS burn (clamped to balance, never negative — `power.ts:55-59`); `settleDrills` ADDS dug coal (`power.ts:178-188`). Fuel-bound, never sold (owner decision; `fuel-bound-sell.test.ts`) — no sell interaction to model |
| `science` (the lab output) | `MineState.power.science` (§1.1) | `settleLabs` ADDS the gain (`power.ts:309-313`) |
| every other inventory channel | `MineState.inventory` | untouched by the settlement (the producers touch only `coal` + `science`); survives the round-trip via the v6 completeness invariant |
| `credits` | `MineState.credits: Decimal` (`model.ts:188`) | untouched by the settlement; survives the round-trip (`schema.ts:690`) |
| `rng` | `MiningState.rng: RngState` (`model.ts:234`) | NOT advanced by any settle (`settleMarket` reads `rng.seed` only — `market.ts:60`; producer settles are pure arithmetic — R8); survives byte-identical (`schema.ts:676`) |

---

## §2 — Derived quantities (computed by the settlement, NEVER persisted)

| Quantity | Definition | Where derived | Persisted? |
|----------|-----------|---------------|-----------|
| Away window | `nowMs − lastTick` (elapsed between the persisted anchor and the load moment) | `storage.ts` load pass (R3) | NO — derived per load |
| Production window | `min(elapsedMs, PRODUCER_OFFLINE_CAP_MS)` | `settleProducers` (R2, `power.ts`) | NO — derived per settle |
| Burned coal | `min(count × burnPerSec × window/1000, balance)` | `settleGenerators` (`power.ts:55-59`) | NO — a flow |
| Dug coal | `running × digPerSec × window/1000` | `settleDrills` (`power.ts:178-188`) | NO — a flow |
| Science gain | `running × sciencePerSec × window/1000` | `settleLabs` (`power.ts:309-313`) | NO — a flow (lands in the persisted `science`) |
| Starved | `count > 0 && coal balance ≤ 0` | `isGeneratorStarved` (`power.ts:89-95`) | NO — DERIVED, queryable |
| Running/stopped drills & labs | from `powerMadePerSec` vs draw | `drillsRunning`/`labsRunning` (`power.ts:192-200`, `:317-324`) | NO — DERIVED |

Power MADE and USED are FLOWS — nothing cumulative is stored (062 data-model §2.5; the spec's
Background confirms "power made/used are flows by design and nothing new is stored"). The settlement
changes only the persisted `coal` balance, the persisted `science`, and the consumed `lastTick`.

---

## §3 — The new non-persisted constant

| Constant | Value | Home | Persisted? | Notes |
|----------|-------|------|-----------|-------|
| `PRODUCER_OFFLINE_CAP_MS` | `8 * 3600 * 1000` (8 h, ms) | `src/engine/power.ts` (R1) | NO — a module constant | Mirrors the legacy `OFFLINE_CAP_MS` (`autoMiner.ts:23`) value-for-value; SEPARATE definition (do-not-touch list is absolute — SD3). Upgrade path: hoist to a shared module at merge time. No code comment (FR-012); documented in research R1 + contracts/cap-guard.md |

This is the ONLY new symbol the row introduces into persisted-adjacent code, and it is NOT persisted
— it is a compile-time constant read by `settleProducers` at settle time.

---

## §4 — State transitions (close → reopen → live)

```text
CLOSE (autosave on visibilitychange/pagehide — storage.ts:108-117, EXISTING, untouched)
  saveGame(getState(), Date.now())  →  toEnvelope(state, nowMs)  →  serialize (schema.ts:666-755)
  persists: power slice (§1.1), coal + channels, credits, rng, lastTick (§1.2) — ALL existing fields

REOPEN (loadGame(content, nowMs) — storage.ts:38-75)
  deserialize  →  restore every field (§1.1–§1.3), parsePower degrades malformed slices (§1.1)
  settleMarket (EXISTING)  →  per-miner offlineCatchUpMiner (EXISTING, robot cap — autoMiner.ts)
  settleFurnace (EXISTING)
  + NEW: settleProducers(furnaceDone, content, nowMs − lastTick)   ← the away pass (R3), capped inside
  + NEW: lastTick = nowMs                                          ← consume the clock (no double credit)
  →  coal burned/dug, science gained over min(away, 8 h); every other field restored exactly

LIVE TICK (store.ts:475-504 — the rAF fan-out)
  elapsedMs = nowMs − lastTick;  lastTick = nowMs (full consumption — EXISTING, :479)
  + CHANGED: settleProducers(furnaceSettled, content, elapsedMs)   ← caps the production window (R4)
  →  a hidden-tab gap > 8 h credits exactly 8 h; a normal tick is byte-identical to before
```

The transition adds NO new persisted state at any step: the close writes existing fields, the reopen
restores them and consumes the existing `lastTick`, the live tick caps a window. `PowerState`, the
schema version (20), and `migrate.ts` are untouched throughout.

---

## §5 — Save-completeness audit (FR-001: field → mapping → proving test)

The branch ships every field mapped and individually proven; the row ADDS the consolidated
`loadGame` cycle. Verified against `coal-era` @ `4007143` / `b2e26f0`:

| Field | Serialize | Parse | Per-field proof (existing, stays green) |
|-------|-----------|-------|------------------------------------------|
| `generatorCount` | `schema.ts:738` | `parsePower:510-516` | `power.test.ts:245-268` (round-trip + malformed degradation) |
| `drillCount` | `schema.ts:739` | `parsePower:517-528` | `drills.test.ts:247-290` (SC-005 — round-trip + every degradation branch) |
| `labCount` | `schema.ts:740` | `parsePower:529-540` | `labs.test.ts:232` (SC-005 — all five fields survive) |
| `labSharePercent` | `schema.ts:742-743` | `parsePower:551-562` | `labs.test.ts:232` (SC-005) |
| `science` (Decimal→string) | `schema.ts:741` | `parsePower:541-550` | `labs.test.ts:232` (SC-005 — "no Decimal leak") |
| `researchedIds` | `schema.ts:744` | `parsePower:563-581` | `coal-research.test.ts:317-368` (SC-004 — round-trip + every degradation + never-throws) |
| coal + every inventory channel | `serializeDecimalMap` `schema.ts:689` | `deserializeInventory:254-258` + completeness invariant `:223-229` | the inventory/economy suites + `fuel-bound-sell.test.ts` (coal fuel-bound, never sold) |
| `credits` | `schema.ts:690` | `parseDecimal:614` | the economy suites |
| `rng` | `schema.ts:676` (`{...state.rng}`) | `deserializeRng:200-205` | the rng/save suites; NOT advanced by any settle (R8) |
| `lastTick` | `schema.ts:753` | `deserialize:764` (`asInt`) | consumed at load (R3); the field round-trips through the envelope |

**MISSING coverage this row ADDS as requirements** (the audit's gap):
- (a) ONE integrated `save`/`loadGame` cycle exercising the WHOLE new slice set together (US1
  scenarios 1–2; [contracts/save-roundtrip.md](./contracts/save-roundtrip.md)) — the per-field
  proofs above are fragmented across four suites.
- (b) offline settlement proofs per producer (US2;
  [contracts/offline-settlement.md](./contracts/offline-settlement.md)).
- (c) the cap + no-double-credit proofs (US3 / FR-004-005;
  [contracts/cap-guard.md](./contracts/cap-guard.md)).

No schema bump, no migration, no serializer/parser diffs expected — the mappings shipped with
062–065 (SC-006).