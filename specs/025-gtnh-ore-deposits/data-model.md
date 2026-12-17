# Phase 1 Data Model: GTNH-Style Ore Deposit Generation

**Feature**: 025-gtnh-ore-deposits · **Date**: 2026-12-17

Entities below follow the shipped v6 conventions (`src/content/mining.ts`
schema style, `src/engine/model.ts` state style). Decimal = `src/lib/decimal.ts`
wrapper (Constitution III). Native `number` only for bounded counters/tuning
ratios (research §R9 precedent).

---

## 1. Content entities (authored data — `src/content/mining.ts`)

### 1.1 `SlotCategory` (NEW type alias)

```ts
type SlotCategory = "primary" | "secondary" | "in-between" | "sporadic";
```

GTNH 4-slot mix semantics, adapted (research R1):

| Slot | Presence | Share semantics |
|---|---|---|
| `primary` | always in every deposit of the vein | dominant body — largest authored band; ≥ 1 per vein (validated) |
| `secondary` | always | smaller authored share |
| `in-between` | always | smaller authored share (middle band) |
| `sporadic` | only when its rare roll hits | rare find; authored `rareFreq` percent, ≤ 25 unless explicitly higher (SC-002) |

### 1.2 `VeinMaterialDef` (NEW)

| Field | Type | Rules |
|---|---|---|
| `oreId` | `string` | must reference `content.oreTypes[*].id` (validated) |
| `slot` | `SlotCategory` | one of the four |
| `startMin` | `Decimal` | > 0; ≤ `startMax` |
| `startMax` | `Decimal` | ≥ `startMin` |
| `rareFreq` | `number` (optional) | **sporadic only**; 0 < rareFreq ≤ 100 (validated). Absent/ignored for other slots |

Authoring guidance (not validated): the vein's deposit total (Σ midpoints of
always-present materials) stays within the shaft's current depletion band
(~125 ore for the starter shaft) so FR-006 pacing does not regress; primary
band ≈ 55–75% of the total, secondary/in-between smaller, sporadic small.

### 1.3 `VeinDef` (NEW)

| Field | Type | Rules |
|---|---|---|
| `id` | `string` | unique within its node type; lowercase kebab |
| `displayName` | `string` | **internal only — never rendered** (FR-011: vein identity hidden) |
| `spawnWeight` | `number` | > 0 (validated); relative weight for the vein-pick draw; scaled from GTNH per-vein `weight` |
| `materials` | `VeinMaterialDef[]` | ≥ 1 entry, ≥ 1 `primary` (validated); non-empty (validated — empty vein set rejected, spec edge case) |

### 1.4 `NodeTypeDef` (MODIFIED)

```ts
interface NodeTypeDef {
  id: string;
  displayName: string;
  // REMOVED: regenMix
  veins: VeinDef[]; // NEW — ≥ 1 (validated); authored ≥ 2 per shaft (US3 test)
}
```

`regenMix` is **replaced**, not extended (research R3 — single source of
truth; channel-keyed shape cannot express per-vein slots). Every existing
consumer of `regenMix` switches to the vein model (plan.md call-site table).

### 1.5 `MiningContent` (unchanged surface)

`tuning`, `oreTypes` (15, unchanged — FR-006), `mines`, `pickaxes`,
`marketTuning`, `autoMiners`, `backpackUpgrades` all keep their shipped
shapes. Only `nodeTypes[*]` changes shape.

## 2. Engine state entities (persisted — `src/engine/model.ts`)

### 2.1 `SiteState` — **UNCHANGED**

`remaining: Record<string, Decimal>`, `regenCount: number`,
`blockProgress: { oreId, hitsLanded } | null`. The vein model produces the
same keyed map; keys are now the union of the site's vein material ids
(subset of authored ore ids, as before). Serialized shape identical →
`schema.ts` (de)serialization for sites is untouched.

### 2.2 `MineState`, `MarketState`, `OwnedMinerState`, `MiningState` — unchanged

No player-progress field changes. Deposit contents remain transient vein
state (re-seeded on migration — contracts/save-migration.md).

## 3. Runtime helper entities (`src/engine/mining/veins.ts` — NEW, pure)

| Export | Signature | RNG draws | Purpose |
|---|---|---|---|
| `selectVein` | `(veins: VeinDef[], rng: RngState) => { vein: VeinDef; rng: RngState }` | 1 (`nextRng`, cumulative-weight pick) | FR-003: vein by spawn weight |
| `rollDeposit` | `(vein: VeinDef, rng: RngState) => { remaining: Record<string, Decimal>; rng: RngState }` | per-material, per contract §4 | FR-001/FR-002: slot semantics |
| `expectedDeposit` | `(veins: VeinDef[]) => Record<string, Decimal>` | 0 | stock quote + robot rates (R5) — expected composition, deterministic |
| `veinMaterialIds` | `(veins: VeinDef[]) => string[]` | 0 | union of material ids in authored order — resolver allowed set, UI row list |

All pure: no `Math.random`, no `Date.now`, no module state (Constitution IV).

## 4. State transitions (deposit lifecycle)

```
fresh game / migration / Resurvey
        │  selectVein (1 draw) + rollDeposit (material draws)
        ▼
   DEPOSIT (SiteState.remaining keyed map)
        │  hitExtract: block pick → hits → yield → decrement
        ▼
   DEPLETED (Σ eligible remaining = 0)
        │  starter shaft: ensureRegen (free-unlimited) → back to DEPOSIT,
        │                 regenCount + 1, composition independent of the
        │                 previous deposit (spec edge case)
        │  deeper shafts: paid Resurvey (refreshMineRuntimeState,
        │                 percent-of-value) → same vein model, regenCount + 1
        ▼
   (cycle repeats)
```

## 5. Validation rules (load time — replaces invariants 12/13)

Dev builds throw, prod logs (existing pattern):

1. every `VeinMaterialDef.oreId` ∈ `oreTypes[*].id`
2. every vein: ≥ 1 material; ≥ 1 `primary`
3. every vein: `spawnWeight > 0`; no zero-weight material (spec edge case)
4. every sporadic material: `rareFreq` present, 0 < rareFreq ≤ 100
5. every non-sporadic material: `rareFreq` absent
6. bands well-formed: `startMin > 0`, `startMin ≤ startMax`
7. every node type: `veins` non-empty (spec edge case: empty vein set rejected)
8. vein `id`s unique within a node type
9. inherited: `SiteDef.nodeTypeId` references exist (validator 3); ore count
   still exactly 15 (validator: unchanged)

## 6. Reference document (deliverable — not code)

`docs/gtnh-2.9.3-ore-reference.md` (research R6): stamped GTNH 2.9.3 +
upstream commit 98f5fee + extraction date; tables for veins (weighted
material lists + slot categories), 55 small surface ores, smelting routes,
alloys, elements/isotopes; **adaptation-notes** section — every game-authored
weight/share/frequency traces here or carries an explicit note (FR-010,
SC-005).