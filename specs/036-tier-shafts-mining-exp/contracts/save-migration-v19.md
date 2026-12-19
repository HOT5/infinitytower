# Contract: Save Migration v18 → v19 (feature 036)

Binding migration contract (Constitution V; lineage: v15 contract in 026,
v16–v18 contracts in 028–030). Model: data-model §1/§4.

## 1. Version bump

- `CURRENT_SAVE_VERSION`: 18 → **19** (`src/engine/save/schema.ts`).
- New step `migrateV18toV19(env: RawEnvelope): RawEnvelope` in
  `src/engine/save/migrate.ts`, registered as `MIGRATIONS[18]`. The walker
  chains EVERY pre-v19 save through automatically (030 R9 precedent) — no
  earlier step is edited. Throws on `env.version !== 18` (step contract).

## 2. Transformations (§2 of the envelope's `state.mine`)

1. **Shaft ids** — remap by the 17→3 table (data-model §4.1):
   `unlockedShaftIds` mapped → deduped → filtered to authored content order;
   `activeShaftId`/`activeMineId` mapped, starter (`tier-1`) fallback when the
   mapped id is not unlocked (`migrateV6toV7` precedent). Unknown ids: dropped
   (graceful; `evaluateShaftUnlocks` re-adds the starter next action).
2. **Sites** — rebuild: old entries dropped; `tier-1-site`, `tier-2-site`,
   `tier-5-site` seeded with fresh deposits via `rollFreshRemaining`
   (`engine/state.ts` — the single source of truth), threading the envelope's
   `rng` ({seed, counter} — shape-compatible with `RngState`); each
   `{ remaining, regenCount: 0, blockProgress: null }`. Rationale: deposits
   are regenerable content state, not player progress; per-site regenCount is
   unattributable after pooling (display-only).
3. **Miners** — `ownedMiners[].assignedShaftId` remapped via the same table
   (null when unknown); everything else on the instance rides the spread
   (tierId, upgradeLevels, lastSwingMs, inventory — 024/026 precedents).
4. **Refresh cache** — `lastRefreshCostByMine` rebuilt
   `{tier-1: "0", tier-2: "0", tier-5: "0"}`.
5. **XP seed** — `miningXp: "0"` ALWAYS written (belt-and-braces;
   `migrateV17toV18` precedent).
6. **Preserved untouched** (SC-005): credits, inventory, equippedPickaxeId,
   ownedPickaxeIds, pickaxeDurability, backpackCapacity, furnace, bars,
   research, market slice, rng.seed, lastTick. `version` → 19; `savedAt`
   preserved.

## 3. Graceful degradation (never throws to the UI)

- Deserialize (`schema.ts`): `miningXp` absent/malformed → seed `d(0)` +
  `console.warn` (bars/furnace/research precedent — OPTIONAL field pattern).
- Hand-edited envelopes with unknown shaft ids: §2.1 drop rule; no crash.
- Any step failure inside `loadGame`'s try/catch → fresh state + warn
  (existing boundary, storage.ts:71 — unchanged).
- Determinism: site seeding consumes RNG draws → post-migration
  `rng.counter` differs from the saved value (engine-internal continuity;
  same as `createInitialMiningState`). Same input envelope → byte-identical
  output (pure step; no clock).

## 4. Tests (CI-only; seeded/fixed fixtures, exact assertions)

1. v18 fixture with all 17 old shaft ids unlocked + active = "mica" → v19:
   `unlockedShaftIds = [tier-1, tier-2]` (authored order), active = `tier-2`,
   sites = exactly the 3 new ids with well-formed keyed `remaining`,
   `miningXp = "0"`, credits/inventory/furnace/research bit-identical.
2. v18 fixture with a miner assigned "redstone" → assignedShaftId "tier-5";
   unknown id "bogus" → null.
3. Pre-v18 fixtures (v15/v17 chains) reach v19 through the walker without
   error (existing chain tests keep passing — no earlier step edited).
4. Hand-edited v19 envelope missing `miningXp` → loads with d(0) + warn, no
   throw.
5. Idempotence: migrating a v19 envelope is a no-op (walker exits
   immediately — existing property).