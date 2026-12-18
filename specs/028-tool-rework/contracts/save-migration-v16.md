# Contract: Save migration v15 → v16 (M-004.1 tool rework)

**Binding** for `migrateV15toV16` in `src/engine/save/migrate.ts` + the v16
deserialize defaults in `schema.ts`. Constitution V: a v15 save MUST load
without error or progress loss. Never throws on malformed input (the
version-guard throw is the walker's existing "start fresh" boundary).

## §1. Purpose

The 028 content switch: the `rusty` pickaxe tier is REMOVED and replaced by
`wood` (same tier-1 stats); tool tiers gain durability. The serialized shape
gains one optional field. Everything else rides the spreads 1:1.

## §2. Binding algorithm — `migrateV15toV16(env)`

Throws unless `env.version === 15` (walker contract, unchanged).

### §2.1 Pickaxe id remap (rusty → wood)

1. Collect `ownedIds`: every string in `mine.ownedPickaxeIds` (non-strings
   dropped silently) PLUS `mine.equippedPickaxeId` when it is a string
   (v7→v8 / v14→v15 precedent: equipped always counts as owned).
2. Remap `"rusty"` → `"wood"` in both collections; dedupe.
3. Order the result by the authored ladder:
   `miningContent.pickaxes.map(p => p.id).filter(id => owned.has(id))`
   (v7→v8 precedent — authored order, no ghost ids survive).
4. `equippedPickaxeId`: remap rusty → wood; if the result is not an authored
   pickaxe id, fall back to `tuning.starterPickaxeId` with a `console.warn`
   (malformed equipped must not brick the save).

### §2.2 Durability seeding

For every id in the FINAL owned set (§2.1), seed
`pickaxeDurability[id] = durabilityMax` of that tier, serialized as a string.
Owned-but-unknown ids cannot exist after §2.1 (authored-order filter).

### §2.3 Preservation table

| Field | Treatment |
|---|---|
| `mine.credits`, `mine.inventory`, `mine.sites`, `mine.unlockedShaftIds`, `mine.activeMineId`, `mine.activeShaftId`, `mine.ownedMiners` (incl. robot backpacks), `mine.backpackCapacity`, `mine.lastRefreshCostByMine` | 1:1 via spread — untouched |
| `mine.equippedPickaxeId`, `mine.ownedPickaxeIds` | §2.1 remap only |
| `mine.pickaxeDurability` | §2.2 seed (new field) |
| `rng`, `market`, `lastTick`, `savedAt` | 1:1 |

No value-preserved credits, no remap of ore channels (the 026 universe is
unchanged by 028), no site re-seed, no unlock re-derivation.

## §3. Deserialize defaults (v16 shape, `schema.ts`)

`pickaxeDurability` is OPTIONAL in the serialized shape (like
`ownedPickaxeIds`):

- Absent → seed full durability for owned ∪ equipped ids, `console.warn`
  (hand-edited saves hit this path; the migration always writes it).
- Present but malformed (non-object / non-string values) → same seeding +
  warn. Never throws.
- Present and well-formed → parsed entry-by-entry (`parseDecimal`); an
  individual malformed VALUE falls back to full for that id with a warn.
  Keys not owned are kept as-is (dead state degrades gracefully — absent-key
  reads are the only semantics that matter).

## §4. Test scenarios (`tests/unit/mining/save-migration-v16.test.ts`)

1. v15 save, rusty equipped AND owned → wood equipped + owned, no duplication
   (spec edge case 1; US1 scenario 2).
2. v15 save with iron…quantum owned → all preserved, every owned tool seeded
   at full durability (spec edge case 2).
3. v15 save, nothing rusty anywhere → owned/equipped unchanged, durability
   seeded for owned ids (SC-005: no other progress delta).
4. Preservation spot-checks: credits, inventory, sites, unlockedShaftIds,
   ownedMiners, backpackCapacity, rng, market byte-equal pre/post.
5. Malformed inputs (equipped non-string, ownedPickaxeIds non-array,
   pickaxeDurability garbage on a hand-edited v16) → graceful, no throw
   (Constitution V).
6. Idempotence: migrating a v16 envelope is a no-op (walker exits).
7. Full-chain smoke: v14 fixture → v15 → v16 loads, equipped references
   resolve against the wood ladder (research R8 convergence).