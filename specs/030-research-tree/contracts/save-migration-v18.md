# Contract — save migration v17 → v18 (M-013 Research tree)

**Binding**: the implementation in `src/engine/save/{migrate,schema}.ts` MUST
match this algorithm; tests in `tests/unit/mining/save-migration-v18.test.ts`
MUST cover §4.

## §1. Scope

`CURRENT_SAVE_VERSION` 17 → 18. One new migration function
`migrateV17toV18` registered as `MIGRATIONS[17]`. The walker in `migrate()`
chains every older save through its own steps to v17, then through this step —
so ALL pre-v17 saves (v1–v16) receive the seeded research slice automatically;
no existing migration function is edited.

## §2. `migrateV17toV18(env: RawEnvelope): RawEnvelope` — algorithm

1. Guard: `env.version !== 17` → throw (walker precedent).
2. Read `env.state.mine` (object; missing → `{}`).
3. **research seed**: if `mine.research` is NOT a plain object → write
   `{ points: 0, researchedNodeIds: [] }` (a save reaching this step never
   has it; the guard is belt-and-braces for hand-edited envelopes). If it IS
   an object, keep it as-is (the deserialize layer validates its shape).
4. Everything else (credits, inventory, sites, unlocks, miners, pickaxes,
   durability, backpack, furnace, bars, rng, market, lastTick) rides the
   spreads 1:1 — zero transformation (SC-002: no delta to existing progress).
5. Return `{ version: 18, savedAt: env.savedAt, state: { ...env.state, mine: {...} } }`.

## §3. Deserialize (schema.ts) — graceful degradation (FR-008 edge cases)

Mirrors the 029 `parseFurnace` / `parseBars` precedents — **never throws,
never wipes the rest of the save**:

- `mine.research` missing/malformed (non-object, or `points`/
  `researchedNodeIds` missing or wrong types) → seed `{ points: ZERO,
  researchedNodeIds: [] }` + `console.warn`.
- `points`: parsed through the existing decimal-string form; a non-finite or
  malformed value → ZERO + warn (a corrupt balance must not brick the save).
- `researchedNodeIds`: keep well-formed entries (strings); non-string entries
  are DROPPED with a warn; ids that are NOT in `content.researchNodes` are
  dropped with a warn (content desync — same rule as 029's unknown `recipeId`
  queue entries). Duplicates collapse (FR-005: at most once each).
- Serialize writes `research` explicitly (Decimal → the existing decimal
  string form; never spread raw state into JSON — the 024 ownedMiners lesson).

## §4. Test scenarios (`save-migration-v18.test.ts`)

1. **v17 fixture → v18**: credits/inventory/sites/ownedMiners/pickaxes/
   durability/backpack/furnace/bars/rng/market preserved byte-equal;
   `research` = `{ points: 0, researchedNodeIds: [] }` (SC-002, US1 edge).
2. **v16 fixture** (chains v16→v17→v18): furnace/bars still seeded by their
   own step, research seeded by this step, no error (older-save survival,
   SC-006).
3. **Corrupt `mine.research`** (e.g. `points: "abc"`, `researchedNodeIds:
   "x"`, unknown node id, duplicate id, non-string entry) → deserialize
   seeds/clamps/drops/collapses with warns, the rest of the save intact, no
   throw (FR-008 edge case).
4. **Round-trip**: v18 save with a nonzero balance + researched ids →
   serialize → deserialize → identical state; Decimal `points` with huge
   exponents round-trip losslessly (edge case: very large balances, FR-001).
5. **Idempotence**: `migrate` on an already-v18 envelope returns it unchanged
   (walker precedent).
6. **Fresh load**: `loadGame` on an empty/corrupt envelope → initial state
   with research seeded (existing storage.ts behavior, unchanged).