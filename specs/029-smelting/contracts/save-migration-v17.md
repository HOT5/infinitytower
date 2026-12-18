# Contract — save migration v16 → v17 (M-012 Smelting)

**Binding**: the implementation in `src/engine/save/{migrate,schema}.ts` MUST
match this algorithm; tests in `tests/unit/mining/save-migration-v17.test.ts`
MUST cover §4.

## §1. Scope

`CURRENT_SAVE_VERSION` 16 → 17. One new migration function
`migrateV16toV17` registered as `MIGRATIONS[16]`. The walker in `migrate()`
chains every older save through its own steps to v16, then through this step —
so ALL pre-v16 saves (v1–v15) receive the seeded fields automatically; no
existing migration function is edited.

## §2. `migrateV16toV17(env: RawEnvelope): RawEnvelope` — algorithm

1. Guard: `env.version !== 16` → throw (walker precedent).
2. Read `env.state.mine` (object; missing → `{}`).
3. **furnace seed**: if `mine.furnace` is NOT a plain object → write
   `{ level: 0, queue: [] }` (a save reaching this step never has it; the
   guard is belt-and-braces for hand-edited envelopes). If it IS an object,
   keep it as-is (the deserialize layer validates its shape).
4. **bars seed**: if `mine.bars` is NOT a plain object → write `{}`.
5. Everything else (credits, inventory, sites, unlocks, miners, pickaxes,
   durability, backpack, rng, market, lastTick) rides the spreads 1:1 —
   zero transformation (SC-004: no delta to existing progress).
6. Return `{ version: 17, savedAt: env.savedAt, state: { ...env.state, mine: {...} } }`.

## §3. Deserialize (schema.ts) — graceful degradation (FR-009)

Mirrors the 028 `parsePickaxeDurability` / v13 robot-backpack precedents —
**never throws, never wipes the rest of the save**:

- `mine.furnace` missing/malformed (non-object, or `level`/`queue` missing or
  wrong types) → seed `{ level: 0, queue: [] }` + `console.warn`.
- `queue` entries: keep well-formed entries (`uid` string, `recipeId` string,
  `startMs`/`durationMs` finite numbers); a malformed entry is DROPPED with a
  warn (dead state degrades gracefully — a corrupt batch must not brick the
  save). A `recipeId` that is not in `smeltRecipes` is dropped with a warn at
  load (content desync).
- `level` out of `[0, furnaceLevels.length − 1]` → clamp to 0 + warn.
- `mine.bars` missing/malformed → `{}` + warn. Well-formed → parsed
  entry-by-entry; a non-finite value drops that key + warn; keys that are not
  in `content.bars` are dropped (dead state).
- Serialize writes `furnace` and `bars` explicitly (Decimals → strings via
  `serializeDecimalMap`; never spread raw state into JSON — the 024
  ownedMiners lesson).

## §4. Test scenarios (`save-migration-v17.test.ts`)

1. **v16 fixture → v17**: credits/inventory/sites/ownedMiners/pickaxes/
   durability/backpack/rng/market preserved byte-equal; `furnace` =
   `{ level: 0, queue: [] }`; `bars` = `{}` (SC-004, US1 sc.4 edge).
2. **v15 fixture** (chains v15→v16→v17): rusty→wood remap still happens,
   furnace/bars seeded, no error (older-save survival).
3. **Corrupt `mine.furnace`** (e.g. `queue: "x"`, `level: -3`, unknown
   `recipeId` entry) → deserialize seeds/clamps/drops with warns, the rest of
   the save intact, no throw (FR-009 edge case).
4. **Corrupt `mine.bars`** (non-object, malformed Decimal value, unknown
   bar key) → `{}`/dropped keys with warns, save intact (FR-009).
5. **Round-trip**: v17 save with a running batch + bars → serialize →
   deserialize → identical state; Decimal bar values with huge exponents
   round-trip losslessly (edge case: huge Decimal quantities).
6. **Idempotence**: `migrate` on an already-v17 envelope returns it unchanged
   (walker precedent).