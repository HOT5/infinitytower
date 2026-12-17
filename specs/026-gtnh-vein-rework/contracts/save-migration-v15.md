# Contract: Save Migration v14 → v15 (universe switch: re-seed + ore remap)

**Feature**: 026-gtnh-vein-rework · **Binding for**: `src/engine/save/migrate.ts`
(`migrateV14toV15` + `MIGRATIONS[14]`), `src/engine/save/schema.ts`
(`CURRENT_SAVE_VERSION = 15`).

Constitution V: forward-only, never throws on load, never loses player
progress. Precedents: `migrateV13toV14` (deposit re-seed threading the save's
RNG) and `migrateV6toV7` (shaft-unlock re-evaluation from retained progress).

---

## 1. Why the version bump

The serialized shape is unchanged, but the **content universe** behind it is
not: v14 saves carry the 4 old shaft ids / 15 old ore channels; v15 content
authors 17 shafts / 49 GTNH channels. Deposits are transient (re-seeded),
carried ore must be remapped or value-preserved (FR-008), shaft unlock state
must be re-derived against the new rules (SC-005).

## 2. Binding algorithm — `migrateV14toV15(env: RawEnvelope): RawEnvelope`

1. Guard: `env.version !== 14` → throw (walker pattern — the walker's
   "start fresh" boundary is unchanged).
2. `rng = env.state.rng` (`{ seed, counter }`) — thread the save's own
   seeded PRNG through the re-seed draws (deterministic per save).
3. **Sites** — replace wholesale (all 17 new sites are new content; old site
   ids are deleted content and are dropped, not carried):
   for each `siteId` in the **new** `content.mines[*].sites[*]`:
   - resolve the site's `NodeTypeDef` (single-vein), re-seed via
     `selectVein` + `rollDeposit` (contracts of 025, unchanged) →
     `remaining` keyed per the vein's hit materials, Decimal strings;
   - `blockProgress = null`; `regenCount = 0` (new sites have no history).
   Old `env.state.mine.sites` entries are discarded entirely — no old site
   can surface in a live shaft (unlike v13→v14 §3c, where deleted sites were
   kept verbatim; here **every** site is new, so keeping dead state would
   only resurrect ghost keys).
4. **Ore remap** — player `inventory` and each `OwnedMinerState.inventory`:
   for every carried key, apply the data-model §3 table:
   - remapped ids (`copper→copper`, `gold→gold`, `iron-ore→iron`,
     `tin→cassiterite`): amounts merge into the target channel (sum);
   - value-preserved ids (the 11 legacy channels with no counterpart):
     `credits += amount × legacyMidpoint[id]` (one-shot constant table,
     `ponytail:` comment naming the ceiling: legacy prices are frozen at the
     v14 content's `sellPriceMin/Max` midpoints; upgrade path = none — the
     old channels no longer exist to price against);
   - unknown/malformed keys or amounts: dropped with `console.warn`
     (a key that is neither in the remap nor the legacy table has no value
     to preserve); malformed inventory container → `{}` + warn (024
     precedent). Over-capacity results are preserved, never truncated
     (023 FR-025 precedent).
5. **Credits**: retained balance **+** value-preserved gains from step 4.
6. **Shaft state** (migrateV6toV7 precedent, corrected):
   - `unlockedShaftIds` = starter + every new shaft whose rule is satisfied
     by retained progress: `credits-earned` → retained credits ≥ threshold;
     `pickaxe-tier` → threshold ∈ **owned** pickaxe ids (`ownedPickaxeIds`,
     matching `store.ts::isUnlockSatisfied` — the v6→v7 check against the
     equipped id alone is not repeated here).
   - `activeShaftId`/`activeMineId` = retained value when still authored
     AND unlocked, else the starter shaft.
7. **Market**: `prices` = retained entries whose ids exist in the new
   universe (copper, gold) + `sellPriceMin` for every other new channel;
   dead keys dropped. `settleMarket` rewrites the whole map from
   `content.oreTypes` on the next tick (it iterates oreTypes), so this is a
   deterministic seed until then. `tickCount`/`lastTickMs` preserved 1:1.
8. `lastRefreshCostByMine` **dropped** (keyed by deleted mine ids;
   Resurvey recomputes it).
9. Everything else — `equippedPickaxeId`, `ownedPickaxeIds`,
   `backpackCapacity`, backpack-upgrade levels, `ownedMiners` (instances,
   upgrades, `lastSwingMs`), `lastTick`, `rng.seed` — **preserved 1:1,
   byte-identical**. Write back `rng = { seed, counter: advanced }`;
   `version = 15`.

## 3. Preservation table (SC-005 test assertions)

| Field | Migration behavior |
|---|---|
| `mine.credits` | retained + legacy value-preserve gains (§2.5) |
| `mine.inventory` | remapped / value-preserved (§2.4); nothing silently lost |
| `mine.ownedPickaxeIds` / `equippedPickaxeId` | 1:1 |
| `mine.unlockedShaftIds` / `activeShaftId` / `activeMineId` | re-derived (§2.6) |
| `mine.ownedMiners[]` (incl. `inventory`) | instances/upgrades 1:1; inventories remapped (§2.4) |
| `mine.backpackCapacity` + upgrade levels | 1:1 |
| `mine.lastRefreshCostByMine` | dropped (transient, dead keys) |
| `market.prices` | seeded per §2.7; `tickCount`/`lastTickMs` 1:1 |
| `rng` | seed preserved; counter advanced by re-seed draws |
| `mine.sites[*]` | **all 17 re-seeded fresh**; old sites dropped |
| `lastTick` | 1:1 |

## 4. Failure policy

- Never throws inside the step: malformed inventory/site/market values →
  graceful default + `console.warn` (§2.3–2.4, §2.7).
- A throw from the walker (unknown version) remains the existing
  "start fresh" boundary — unchanged.
- `deserialize`/`serialize` untouched: the v15 serialized shape === the v14
  shape (only `version` differs).

## 5. Test contract (CI only — owner policy)

`tests/unit/mining/save-migration-v15.test.ts`:
1. v14 fixture with built inventory across **all 15** old ids, credits,
   owned pickaxes, robots with inventories → migrate: preservation table §3
   holds; remapped channels carry merged amounts; value-preserved channels
   convert at the legacy midpoints (exact credit delta asserted).
2. All 17 sites re-seeded: `remaining` keys ⊆ the site's single vein's
   materials; values within authored bands; `blockProgress === null`;
   `regenCount === 0`; old site ids absent.
3. Unlock re-derivation: credits/pickaxes satisfying a rule unlock that
   shaft; `activeShaftId` falls back to the starter when the retained value
   is not authored/unlocked.
4. Determinism: same input envelope → byte-identical output (SC-004).
5. Malformed inventory/site → graceful reset + warn, no throw
   (Constitution V).
6. Idempotence: `migrate` on a v15 envelope is a no-op (walker exit).