# Contract: Save Migration (v5 → v6)

**Module**: `src/engine/save/{schema,migrate,storage}.ts` + `src/engine/market.ts`
**Consumed by**: `src/engine/save/storage.ts` (`loadGame`, `importSave`)
**Constitution**: Principles IV, V, X

This contract defines the v6 envelope shape, the v5→v6 lift (a **preserving**
migration — Principle V applies fully; v6 is NOT a hard reset like v4→v5
was), the seeded-market-at-migration algorithm, the chain-walker preservation
that lets a pre-v5 save still reach v6 in one walker pass, and the graceful-
degradation contract for corrupt / unknown saves.

## 1. Version bump

```ts
export const CURRENT_SAVE_VERSION = 6;   // was 5
```

## 2. Envelope shape (UNCHANGED from spec 001)

```ts
export interface SaveEnvelope {
  version: number;                      // = 6 for live saves
  savedAt: number;                      // epoch ms (informational; used as fresh-state seed)
  state: SerializedV6State;
}
```

The envelope shape itself does not change; only the inner `state` is
rewritten for v6. `validateEnvelope`'s existing structural check is
preserved verbatim.

## 3. Serialized v6 state shape

```ts
export interface SerializedV6State {
  rng: { seed: string; counter: number };                       // UNCHANGED
  mine: {
    activeMineId: string;                                       // UNCHANGED
    sites: Record<string, {
      remaining: Record<string, string>;                        // EDITED: keyed per oreTypeId (Decimal → string)
      regenCount: number;                                       // NEW
    }>;
    equippedPickaxeId: string;                                  // UNCHANGED
    inventory: Record<string, string>;                          // EDITED: keyed per oreTypeId (Decimal → string)
    credits: string;                                            // UNCHANGED
  };
  market: {                                                     // NEW top-level field
    prices: Record<string, string>;                             // keyed per oreTypeId (Decimal → string)
    lastTickMs: number;
    tickCount: number;
  };
  lastTick: number;                                             // UNCHANGED
}
```

The `version` field lives on the envelope (not in `state`), matching the
existing convention. `(de)serialize` walks `Decimal ↔ string` field-by-field;
the new per-channel maps use the existing `parseDecimal` helper for
malformed-input safety (a malformed Decimal in ANY channel throws and is
caught by the load boundary → fresh state).

### Channel-key completeness invariant (binding)

For every authored `content.oreTypes[i].id`, the **`inventory` map AND
every `market.prices` map MUST contain that key**. Zero balances are
explicit `"0"` strings, never absent. (The `sites[*].remaining` map is
keyed per `nodeType.regenMix` only — a channel absent from a node's
regenMix is absent from that site's `remaining`.)

This invariant simplifies the deserializer (iterate `content.oreTypes`,
expect every key to be present), the UI (one render row per oreType, never
"missing"), and `economy.sellAll` (the clearing loop iterates
`content.oreTypes` — see `contracts/economy.md` §3). The migration enforces
this invariant on lifted state; the deserializer re-asserts it on load.

## 4. Migration chain

```ts
const MIGRATIONS: Record<number, (env: RawEnvelope) => RawEnvelope> = {
  1: discardAndSeed,                  // UNCHANGED — collapses to v5 first…
  2: discardAndSeed,                  // …
  3: discardAndSeed,                  // …
  4: discardAndSeed,                  // …then the walker runs migrateV5toV6 next step.
  5: migrateV5toV6,                   // NEW — the preserving lift
};

export const migrateV5toV6: (env: RawEnvelope) => RawEnvelope;   // exported for test reference
```

**Chain-walker semantics** (`migrate(env)` in `src/engine/save/migrate.ts`,
UNCHANGED from v5):

```ts
while (current.version < CURRENT_SAVE_VERSION) {
  const step = MIGRATIONS[current.version];
  if (!step) throw new Error(`No migration step from version ${current.version}`);
  current = step(current);
}
```

A v1/v2/v3/v4 save walks **two** steps: first `discardAndSeed` (→ v5),
then `migrateV5toV6` (→ v6). A v5 save walks one step. A v6 save walks
zero (loop condition false on entry). A future v7 hop adds one entry to
`MIGRATIONS`; no walker edit. (R7 — chain-walker preserved.)

## 5. `migrateV5toV6` — the preserving lift (binding algorithm)

```ts
export function migrateV5toV6(env: RawEnvelope): RawEnvelope {
  const v5 = env.state as SerializedV5State;
  const firstOreId = miningContent.oreTypes[0].id;          // "copper" in MVP authored content

  // (a) Lift per-site remaining: the single v5 Decimal lands in the FIRST
  //     authored OreType.id slot; every other channel zero-inits. regenCount
  //     starts at 0 (the legacy vein has not yet been re-surveyed).
  const sites: Record<string, SerializedV6State["mine"]["sites"][string]> = {};
  for (const [id, site] of Object.entries(v5.mine.sites)) {
    const remaining: Record<string, string> = { [firstOreId]: site.remaining };
    for (const ore of miningContent.oreTypes.slice(1)) remaining[ore.id] = "0";
    sites[id] = { remaining, regenCount: 0 };
  }

  // (b) Lift inventory: same first-channel-lift rule. Player's accumulated
  //     v5 ore balance becomes their copper balance in v6.
  const inventory: Record<string, string> = { [firstOreId]: v5.mine.inventory.ore };
  for (const ore of miningContent.oreTypes.slice(1)) inventory[ore.id] = "0";

  // (c) Seed the market: produce a MarketState as if one synthetic tick had
  //     run from (lastTickMs = savedAt, tickCount = 0) → (lastTickMs = savedAt
  //     + tickIntervalMs, tickCount = 1) using the SAME reseed protocol as
  //     settleMarket. See §6 below for the helper algorithm.
  const market = seedMarketAtMigration(v5.rng.seed, env.savedAt, miningContent);

  return {
    version: 6,
    savedAt: env.savedAt,
    state: {
      rng: v5.rng,                                          // preserved
      mine: {
        activeMineId: v5.mine.activeMineId,                 // preserved
        sites,                                              // lifted (a)
        equippedPickaxeId: v5.mine.equippedPickaxeId,       // preserved
        inventory,                                          // lifted (b)
        credits: v5.mine.credits,                           // preserved
      },
      market,                                               // seeded (c)
      lastTick: v5.lastTick,                                // preserved
    } satisfies SerializedV6State as unknown as Record<string, unknown>,
  };
}
```

### Preservation table (binding for SC-009 / Principle V)

| v5 field                              | v6 outcome                                                                      |
|---------------------------------------|----------------------------------------------------------------------------------|
| `rng.seed`, `rng.counter`             | **Preserved verbatim** (so next swing is byte-identical to "would have been").  |
| `mine.activeMineId`                   | **Preserved verbatim**.                                                          |
| `mine.equippedPickaxeId`              | **Preserved verbatim** (player keeps their pickaxe).                             |
| `mine.credits`                        | **Preserved verbatim** (player keeps their credits).                             |
| `mine.inventory.ore` (single Decimal) | **Lifted to `inventory[firstOreId]`** (= "copper" in MVP); other channels = "0". |
| `mine.sites[*].remaining` (single)    | **Lifted to `site.remaining[firstOreId]`**; other channels = "0".                |
| `mine.sites[*].regenCount`            | **Initialized to 0** (new field; legacy vein has not regenerated).               |
| `lastTick`                            | **Preserved verbatim** (forward-compat anchor; v6 does not consume it yet).      |
| `tuning.sellPrice` (v5 content only)  | **Dropped** (replaced by per-channel `OreType.sellPriceMin/Max` + dynamic market). |
| **NEW: `market.prices`**              | Seeded by `seedMarketAtMigration` (one synthetic tick from `savedAt`).           |
| **NEW: `market.lastTickMs`**          | Set to `savedAt + tickIntervalMs` (the synthetic tick advances the grid by one). |
| **NEW: `market.tickCount`**           | Set to `1` (one synthetic tick has run).                                         |

### Why "first authored ore = lift target" (R7 binding)

The first entry of `content.oreTypes` is the **conventional default
channel** for v5-era saves. MVP authors `copper` first, so a returning v5
player finds their accumulated ore balance under "Copper" in the v6 panel.
If a future content rebalance reorders `content.oreTypes` (e.g. demoting
copper), this contract still applies — the LIFT TARGET FOLLOWS THE
AUTHORED ORDER. (Rebalancing the lift target is a content concern, not a
migration concern.)

The other channels (`tin`, `iron-ore`) initialize to zero; the next swing
on the legacy vein triggers `ensureRegen` (the lifted single-channel
`remaining` will deplete once the player swings against it, at which point
`Σremaining = 0` and the full multi-channel mix regenerates from
`regenMix`). The v5 vein's "single channel of copper" experience extends
until the legacy ore is mined out; from there forward, the player is in
full v6 multi-channel mode.

### Reach for v1/v2/v3/v4 → v6

These pre-v5 saves walk `discardAndSeed` first (chain-collapses to a fresh
v5 starter), then `migrateV5toV6` (lifts the fresh v5 starter into a fresh
v6 state). The end result is **byte-identical** to calling
`createInitialMiningState(content, env.savedAt)` and `serialize`-ing it
(modulo the synthetic-tick market seeding, which a fresh game also runs
on first `loadGame`). No per-version v1→v6 shortcut needed (FR-019 from
spec 012 preserved; FR-018 of spec 013 binds the no-corruption guarantee).

## 6. `seedMarketAtMigration` helper (binding algorithm)

```ts
function seedMarketAtMigration(
  rngSeed: string,
  savedAt: number,
  content: MiningContent,
): SerializedV6State["market"] {
  // Equivalent semantically to:
  //   start = { prices: <empty>, lastTickMs: savedAt, tickCount: 0 }
  //   settleMarket(start, content, savedAt + tickIntervalMs)
  //
  // Inlined here so the migration can run without depending on engine/state.ts's
  // helpers (the migration MUST work in a context where the live state factory
  // is not yet available — e.g. inside the chain walker before deserialize).
  const tickInterval = content.marketTuning.tickIntervalMs;
  const finalTickCount = 1;
  const prices: Record<string, string> = {};
  for (const ore of content.oreTypes) {
    const seedStr = `${rngSeed}|market|${finalTickCount}|${ore.id}|${content.marketTuning.seedSalt}`;
    const ephRng = createRng(seedStr);
    const draw = rollDecimal(ephRng, ore.sellPriceMin, ore.sellPriceMax);
    prices[ore.id] = draw.value.toString();          // Decimal → string for serialized shape
  }
  return {
    prices,
    lastTickMs: savedAt + tickInterval,
    tickCount: finalTickCount,
  };
}
```

**Key properties** (binding):
- The seed string format **MUST be identical to `settleMarket`'s** (see
  `contracts/market.md` §2.2). The migration and the live settlement
  agree on byte-identical prices for the same `(rngSeed, tickCount, oreId,
  seedSalt)` tuple.
- The synthetic tick runs at `tickCount = 1` (not `0`) so the produced
  prices are deterministic and reproducible from the same `rngSeed + savedAt`
  inputs. A v5 player at saved-at `T` who migrates twice (e.g.
  importSave round-trip) sees the same prices both times.
- `lastTickMs = savedAt + tickInterval` (NOT `savedAt`) so the next live
  settlement after migration fires `tickInterval` later from the migration
  anchor, not immediately — this avoids a "tick fires the instant the
  player loads" surprise on the very first post-migration load.
- The function reads ONLY its arguments + `content` (no clock, no module
  globals). Same `(rngSeed, savedAt, content)` → byte-identical output.

## 7. Graceful degradation (FR-018 / FR-019 from spec 012 — UNCHANGED)

The `loadGame` try/catch boundary in `src/engine/save/storage.ts` is
**reused unchanged**. v6 adds NO new failure modes; the existing fallback
behavior covers every new path:

| Failure                                  | Where it throws    | Outcome                                                |
|------------------------------------------|--------------------|--------------------------------------------------------|
| `localStorage.getItem` returns `null`    | n/a (early return) | fresh state via `createInitialMiningState`             |
| `JSON.parse` throws (corrupt JSON)       | parse              | caught → fresh state                                   |
| `validateEnvelope` returns `{ok:false}`  | n/a (returns result)| early return → fresh state                            |
| `migrate` throws (`version > 6`)         | migrate            | caught → fresh state                                   |
| `migrateV5toV6` throws (corrupt v5)      | migrate step       | caught → fresh state                                   |
| `deserialize` throws (malformed Decimal in any channel) | deserialize | caught → fresh state                          |
| Channel-key completeness violated (missing key in inventory / prices) | deserialize | caught → fresh state                  |

No error propagates past the load boundary to the UI. `console.warn` is
called for diagnostic visibility. **A valid save is never silently
discarded** — the only saves that produce a fresh state are saves that
fail structural / semantic validation; valid saves migrate and load.

## 8. Determinism guarantees (SC-010 from spec 012; SC-013 of spec 013)

- For any `t`, `createInitialMiningState(content, t)` → `serialize` → JSON
  round-trip → `deserialize` → `settleMarket(state, content, t)` is
  **byte-identical** to the original state's post-initial-settlement form.
- For any v5 envelope `env`, `migrate(env)` produces an envelope whose
  state preserves all v5 fields and seeds `market` deterministically from
  `(v5.rng.seed, env.savedAt, content)` — two saves with the same
  `(rngSeed, savedAt)` migrate to the same state.
- For a mid-game v6 state with non-zero RNG counter, partial multi-channel
  inventory, mid-credits, mid-tier pickaxe, partially-depleted vein, and
  non-zero `market.tickCount`: round-trip (`toEnvelope → JSON → loadGame`)
  preserves every field exactly (modulo the `loadGame`-side settle, which
  is itself a pure function of `nowMs`).

## 9. Required tests (`tests/unit/mining/migrate.v5tov6.test.ts` — NEW)

- **v5 → v6 preserves rng/credits/equippedPickaxeId/activeMineId/lastTick**:
  build a v5 envelope with non-trivial values for all five fields; run
  `migrate`; assert every field deep-equals the v5 source.
- **v5 → v6 lifts single-channel inventory to first ore**: v5
  `inventory.ore = "42"` → v6 `inventory.copper = "42"`, `inventory.tin =
  "0"`, `inventory["iron-ore"] = "0"`.
- **v5 → v6 lifts single-channel site remaining to first ore**: v5
  `sites["depleted-ore-vein"].remaining = "100"` → v6
  `sites["depleted-ore-vein"].remaining = {copper: "100", tin: "0",
  "iron-ore": "0"}` AND `sites["depleted-ore-vein"].regenCount === 0`.
- **v5 → v6 seeds market deterministically**: pick a fixed
  `(rngSeed, savedAt)` pair; run `migrate` twice on two independent
  envelopes with the same `(rngSeed, savedAt)`; assert the two
  `market.prices` maps are byte-identical AND `market.lastTickMs ===
  savedAt + tickIntervalMs` AND `market.tickCount === 1`.
- **v5 → v6 seeded prices respect authored bounds**: for every authored
  `oreType`, `migrated.market.prices[oreType.id]` is in
  `[oreType.sellPriceMin, oreType.sellPriceMax]`.
- **v4 → v6 chain**: build a v4 envelope; run `migrate`; assert
  `result.version === 6` and the result equals what a fresh-v6 game with
  the same `savedAt` would produce (since v4 collapses to v5 then lifts
  to v6).
- **v1/v2/v3 → v6 chain**: same as v4 → v6, repeated for each pre-v5
  version.
- **Unknown future version → fresh** (FR-018): seed an envelope with
  `version: 99`; `loadGame` returns a fresh state and `console.warn` fires
  (no throw past the boundary).
- **Corrupt JSON → fresh**: seed `localStorage` with `"{not json"`;
  same fallback.
- **Malformed Decimal in v6 inventory → fresh**: seed a v6 envelope where
  `inventory.copper = "not-a-number"`; `loadGame` returns a fresh state
  (deserializer throws → caught).
- **v6 round-trip byte-identical**: build a non-trivial mid-game v6
  state; `toEnvelope → JSON.stringify → JSON.parse → migrate →
  deserialize`; assert deep equality (including every channel's
  inventory, every site's per-channel remaining and regenCount, and the
  market's prices/tickCount/lastTickMs).
- **`migrateV5toV6` is pure**: same `(env)` input → byte-identical output
  across two independent calls (sanity check).
- **`seedMarketAtMigration` matches `settleMarket`**: build a synthetic
  empty v6 state with `lastTickMs = savedAt, tickCount = 0`; run
  `settleMarket(empty, content, savedAt + tickInterval)`; compare its
  `market` slice to `seedMarketAtMigration(rngSeed, savedAt, content)`
  output. Assert deep equality (this is the binding promise of §6).

## 10. What v5 → v6 explicitly does NOT do (FR-019)

Unlike v4 → v5 (which was a deliberate hard reset per the v2.0.0
constitution ADR), v5 → v6 is a **preserving** migration. The following
are **NOT** discarded:

- The player's `mine.credits` balance (kept verbatim).
- The player's `equippedPickaxeId` (kept verbatim — they don't lose their
  iron/steel pickaxe upgrade investment).
- The player's `mine.inventory.ore` balance (lifted into the first
  channel slot).
- The site's `remaining` value (lifted into the first channel slot).
- The seeded RNG state (`rng.seed`, `rng.counter`) — preserved verbatim
  so the next swing's outcome is byte-identical to "what it would have
  been without the migration".

The v6 spec's "no save corruption" guarantee (FR-018) explicitly forbids a
hard reset; Principle V's strong-form binding (preserve player progress)
applies. A future spec that needs to break this rule MUST follow the
constitutional amendment process (the 012 hard-reset was the documented
one-time pivot exception).

## 11. Out of scope for this contract

- Carrying any future v6→v7 fields backwards (an as-yet-unwritten v7 spec
  will define its own lift).
- Validating that legacy v4-or-earlier saves are *structurally* valid v4 —
  the `discardAndSeed` step accepts any `state: Record<string, unknown>`
  shape because it throws the input away.
- Migrating server-side or cross-device saves (the v6 save shape is
  localStorage-only; cloud save is a far-future feature).
- Per-channel currency migration (multi-channel `credits` is Tier 2+
  prestige scope; v6 keeps `credits` flat).
