# Phase 1 Data Model: Tier-Grouped Shafts + Mining Experience (feature 036)

Entities, fields, relationships, and validation rules for the reshape.
Decisions trace to [research.md](./research.md) (R1–R9); binding behavior
lives in `contracts/`. Line references verified on `6774e07`.

## 1. State deltas

### 1.1 `MineState` (`src/engine/model.ts`) — one optional field

```ts
miningXp?: Decimal;   // 036: total XP earned by PLAYER swings. OPTIONAL
                      // (bars/furnace/research precedent): absent = d(0);
                      // every runtime path seeds it — fresh state writes d(0),
                      // migrateV18toV19 writes "0", deserialize defaults d(0)
                      // with a console.warn. Reads use `?? ZERO`. NEVER
                      // decreased; never used by gameplay math (feedback-only,
                      // FR-012). Level is DERIVED (xp.ts) and never persisted.
```

Invariants: `miningXp ≥ 0` always (accrual adds only); no per-session or
per-level fields exist (derived at display time).

### 1.2 `SerializedMineState` (`src/engine/save/schema.ts`) — v19

```ts
miningXp?: string;    // Decimal → string (repo convention). Absent in
                      // pre-v19 saves and hand-edited envelopes → deserialize
                      // seeds d(0) + warn, never throws (Constitution V).
                      // migrateV18toV19 ALWAYS writes it.
```

`CURRENT_SAVE_VERSION`: 18 → **19**. Envelope shape otherwise unchanged.

### 1.3 `MiningTuning` (`src/content/mining.ts`) — one field

```ts
miningXpPerUnit: Decimal;   // 036 (R1): XP per extracted ore unit, player
                            // swings only. Authored d(1). Must be > 0
                            // (new validator check, Decimal-knob style).
```

`starterMineId`: `"copper"` → **`"tier-1"`**.

### 1.4 Relationship map

```
MiningTuning.miningXpPerUnit ──×── reduceSwing (state/store.ts)
                                        │  Σ result.yields (extracted units)
                                        ▼
MineState.miningXp (Decimal, persisted) ──► xp.ts: miningLevelFromXp / xpProgress
                                        │        (derived, display-only, cap 99)
                                        ▼
MineScreen: level stamp + XP bar + toast (R6/R8)
```

## 2. Consolidated shafts (content — replaces the 17 `MineDef`s)

Authored order = UI selector order = unlock ladder (3 steps). Full authoring
table in research R3; the three records:

| id | displayName | sites | unlockRule | summary.richnessTier | summary.dominantOreIds | tierBand | refreshPolicy | refreshPercent |
|---|---|---|---|---|---|---|---|---|
| `tier-1` | Surface Shafts | `tier-1-site` → `tier-1-veins` | — (starter) | Surface | copper, chalcopyrite, coal, lignite | {1,2} | free-unlimited | — |
| `tier-2` | Iron Shafts | `tier-2-site` → `tier-2-veins` | credits-earned 75 | Rich | magnetite, brown-limonite, banded-iron | {2,4} | percent-of-value | d(0.28) |
| `tier-5` | Gold Shafts | `tier-5-site` → `tier-5-veins` | credits-earned 2500 | Deep Rich | gold, redstone | {2,6} | percent-of-value | d(0.30) |

Unlock hints (selector meta): tier-2 "Earn 75 cr to unlock"; tier-5 "Earn 2500
cr to unlock". Unlock semantics unchanged: `isUnlockSatisfied` (store.ts:156)
reads `credits ≥ threshold`; `evaluateShaftUnlocks` re-derives after every
action; unlocked ids never re-lock (set is seeded from state).

Validator rules that must hold (existing checks, `mining.ts` 1241–1305):
non-starter mines declare an unlockRule; credits-earned threshold > 0;
tierBand min ≥ 1 and max ≥ min; refreshPercent ∈ [0.25, 0.30] when
percent-of-value; every site's nodeTypeId resolves. All three rows comply
(R3 rationale: bands = unions of former bands; percents = pool middles).

## 3. Pooled node types (content — replaces the 17 single-vein node types)

Each new `NodeTypeDef` hosts its tier's vein records MOVED VERBATIM from the
retired node type (id, displayName, materials — slots/bands/rareFreq
unchanged, FR-004). ONLY `spawnWeight` is re-authored (R2 ladder; min 1 > 0,
validator holds). Vein ids stay unique within the new node type (they were
globally unique before).

| nodeType id | displayName | Veins (old id kept) | spawnWeights |
|---|---|---|---|
| `tier-1-veins` | Surface Veins | copper-body, lignite-coal-body, coal-body, copper-tin-body | 4, 3, 2, 1 |
| `tier-2-veins` | Iron Veins | magnetite-body, iron-body, europa-body, mineral-sand-body, garnet-tin-body, kaolinite-zeolite-body, salts-body, soapstone-body, oil-sand-body, dolomite-body, mica-body | 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1 |
| `tier-5-veins` | Gold Veins | gold-body, redstone-body | 2, 1 |

Authored order inside a node type = the R2 ladder (common → rare); the draw
walks cumulative weights in array order (`selectVein`, veins.ts:26).

Preserved 026 semantics (FR-004/FR-006): band templates A/B/C per vein
unchanged; rareFreq rules unchanged (25 common bulk swaps Coal↔Lignite, 20
standard sporadic, 15 rare finds); tier-3 reachability unchanged — Vanadium
Magnetite stays sporadic inside magnetite-body, Ruby sporadic inside
redstone-body. 49 oreTypes untouched.

Engine consequences (no code change — R9): `veinMaterialIds` now returns the
pool union → `selectActiveMineOreRows` lists more rows (scrolling already
handled, `.mine-vein__right` overflow-y:auto); `expectedDeposit` computes the
pool mixture → Resurvey quotes (`computeMineStockValue`) and robot fill rates
(`robotFillRates`) shift to pool-weighted expectations — intended content
effect of FR-001/FR-003, engine untouched.

## 4. Save migration v18 → v19 (`migrateV18toV19`)

### 4.1 Shaft id remap table (17 → 3)

| Former shaft id | → consolidated |
|---|---|
| copper, lignite-coal, coal, copper-tin | `tier-1` |
| magnetite, iron, europa, mineral-sand, garnet-tin, kaolinite-zeolite, salts, soapstone, oil-sand, dolomite, mica | `tier-2` |
| gold, redstone | `tier-5` |

Unknown ids (hand-edited saves): dropped from `unlockedShaftIds`; starter is
re-added by `evaluateShaftUnlocks` on the next action (graceful degradation,
Constitution V).

### 4.2 Field-by-field transformation

| Field | Transformation |
|---|---|
| `mine.unlockedShaftIds` | map each id (table above), dedupe, output in authored content order (`migrateV6toV7` precedent, migrate.ts:217–226) |
| `mine.activeShaftId`, `mine.activeMineId` | map; if mapped id ∉ unlocked set → `tier-1` (starter fallback, same precedent) |
| `mine.sites` | REBUILD: drop all old entries; seed `tier-1-site`/`tier-2-site`/`tier-5-site` with `rollFreshRemaining(nodeType, rng)` (state.ts — the R6 single source of truth), threading the migrated `rng` ({seed, counter} shape-compatible with `RngState`); `regenCount: 0`, `blockProgress: null`. Deposits are regenerable content state, not player progress; per-site regenCount is unattributable after pooling (display-only counter) |
| `mine.lastRefreshCostByMine` | rebuild `{tier-1: "0", tier-2: "0", tier-5: "0"}` |
| `mine.ownedMiners[].assignedShaftId` | map via table (null when unknown) — an unmapped id would idle the robot forever (autoMiner.ts:151) |
| `mine.miningXp` | always write `"0"` (belt-and-braces seed, `migrateV17toV18` precedent) |
| everything else (credits, inventory, equippedPickaxeId, ownedPickaxeIds, pickaxeDurability, ownedMiners otherwise, backpackCapacity, furnace, bars, research, rng seed, market, lastTick, version→19) | rides the spread untouched (FR-008/SC-005) |

Determinism note: site seeding consumes RNG draws → post-migration
`rng.counter` differs from the saved value (engine-internal continuity, same
as `createInitialMiningState`). Full contract: `contracts/save-migration-v19.md`.

## 5. XP curve model (`src/engine/mining/xp.ts`)

- Formula (FR-010): `xpForLevel(L) = floor((1/4) × Σ_{l=1..L-1} floor(l + 300 × 2^(l/7)))`.
- Frozen module-load table `LEVEL_XP: number[]`, index = level, `LEVEL_XP[1] = 0`,
  `LEVEL_XP[2] = 83`, `LEVEL_XP[99] = 13_034_431` (exact IEEE doubles; pinned by
  unit tests). Display level caps at 99; XP accumulates beyond (virtual-level
  headroom — spec Assumptions).
- `miningLevelFromXp(xp: Decimal): number` — largest L with
  `xp.gte(LEVEL_XP[L])`, clamped [1, 99]. Decimal comparison; native result
  (bounded display value).
- `xpProgress(xp: Decimal): { level: number; intoLevel: Decimal; nextLevelXp: Decimal | null }`
  — `intoLevel = xp − xpForLevel(level)`; `nextLevelXp = null` at 99 → UI shows
  MAX (RS convention).
- Pure, no clock/random; deterministic by construction (R5).

## 6. Validation rules summary (load-time)

1. `validateMiningContent` (mining.ts) — all existing invariants must pass on
   the reshaped content (they do, §2–§3); ONE new check:
   `tuning.miningXpPerUnit > 0`. Runs at module load (dev: throws; prod:
   console.error) — unchanged mechanism.
2. Save deserialize — `miningXp` malformed/absent → seed `d(0)` + warn, never
   throw (§1.2). Unknown shaft ids in saves degrade per §4.1.
3. XP display — level derived per §5 at render time; never persisted, never
   mutated by gameplay (SC-004/SC-006).