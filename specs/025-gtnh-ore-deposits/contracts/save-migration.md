# Contract: Save Migration v13 → v14 (deposit re-seed)

**Feature**: 025-gtnh-ore-deposits · **Binding for**: `src/engine/save/migrate.ts`
(`migrateV13toV14` + `MIGRATIONS[13]`), `src/engine/save/schema.ts`
(`CURRENT_SAVE_VERSION = 14`), `src/engine/state.ts` (`VERSION = 14`).

Constitution V: forward-only, never crashes on load, never loses player
progress. Follows the established per-step walker pattern (`migrateV8toV9`
site-patch precedent; `migrateV5toV6` RNG-draw precedent).

---

## 1. Why a version bump when the serialized shape is unchanged

The `SiteState` serialized shape is identical before/after (keyed Decimal
map + `regenCount` + nullable `blockProgress`). The bump exists because the
**content model** behind `remaining` changes: a v13 save's `remaining` may
carry channels that are not in any authored vein of that shaft anymore
(ghost ore — never mineable), and its composition came from no vein model.
The spec edge case + SC-004 require deposits to **re-seed** on load while
progress is preserved 1:1.

## 2. Binding algorithm — `migrateV13toV14(env: RawEnvelope): RawEnvelope`

1. Guard: `env.version !== 13` → throw (walker pattern).
2. Read `rng = env.state.rng` (`{ seed, counter }`) — thread the save's own
   seeded PRNG (deterministic per save; advances as draws happen).
3. For each `siteId` in `env.state.mine.sites`:
   a. Resolve the site's node type: find `mine.sites[]` entry with
      `id === siteId` across `content.mines`, take `nodeTypeId` →
      `content.nodeTypes`.
   b. **Site found in content** → re-seed:
      - `remaining` = fresh vein-model draw for that node type
        (`selectVein` + `rollDeposit`, contract vein-generation.md §1–2),
        keyed per the selected vein's hit materials; values serialized as
        Decimal strings.
      - `blockProgress = null` (the targeted block's ore may not exist in
        the new vein set).
      - `regenCount` **preserved** (lifetime counter, not transient).
   c. **Site not found in content** (deleted content) → keep the site's
      old map verbatim (dead state; `deserializeSites` accepts any keys;
      it can never surface in a live shaft).
   d. Malformed site value (not an object) → replace with
      `{ remaining: {}, regenCount: 0, blockProgress: null }` + `console.warn`.
      Never throws.
4. Everything else — `credits`, `inventory`, `equippedPickaxeId`,
   `ownedPickaxeIds`, `unlockedShaftIds`, `activeShaftId`, `ownedMiners`
   (incl. robot `inventory`), `backpackCapacity`, `market`, `lastTick`,
   `lastRefreshCostByMine` — **preserved 1:1, byte-identical values**.
5. Write back `env.state.rng = { seed, counter: advanced }`; set
   `version = 14`.

## 3. Preservation table (SC-004 test assertions)

| Field | Migration behavior |
|---|---|
| `mine.credits` | 1:1 |
| `mine.inventory` | 1:1 (all 15 channels) |
| `mine.ownedPickaxeIds` / `equippedPickaxeId` | 1:1 |
| `mine.unlockedShaftIds` / `activeShaftId` / `activeMineId` | 1:1 |
| `mine.ownedMiners[]` (incl. `inventory`) | 1:1 |
| `mine.backpackCapacity` | 1:1 |
| `mine.lastRefreshCostByMine` | 1:1 |
| `market` (prices/lastTickMs/tickCount) | 1:1 |
| `rng` | seed preserved; counter advanced by re-seed draws |
| `mine.sites[*].remaining` | **re-seeded** from the vein model (transient) |
| `mine.sites[*].regenCount` | preserved |
| `mine.sites[*].blockProgress` | reset to `null` |
| `lastTick` | 1:1 |

## 4. Failure policy

- Never throws on malformed input inside a site (warn + graceful reset, §3d).
- A throw from the walker (unknown version) is the existing "start fresh"
  boundary behavior — unchanged.
- `deserialize` is untouched: the v14 serialized shape === the v13 shape.

## 5. Test contract (CI only — owner policy)

`tests/unit/mining/save-migration-v14.test.ts`:
1. v13 fixture → migrate: credits/inventory/upgrades/unlocks/miners/
   backpack/market 1:1 (table §3).
2. `remaining` keys ⊆ selected vein's materials; values within authored
   bands; `blockProgress === null`; `regenCount` preserved.
3. Determinism: same input envelope → byte-identical output (SC-003).
4. Unknown site id → old map kept, no throw.
5. Malformed site → graceful reset + no throw (Constitution V).
6. Idempotence: `migrate` on a v14 envelope is a no-op (walker exit).