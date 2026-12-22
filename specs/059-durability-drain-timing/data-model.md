# Phase 1 Data Model: Durability Drain Timing (059)

No persisted-state shape changes (FR-009 — research R4). This document covers
the content entity (one field rename), the two runtime-only seams (the
`blockBroken` signal), and the durability state machine (unchanged transitions,
new trigger).

## §1. PickaxeTier (content — `src/content/mining.ts`)

| Field | Type | Change | Notes |
|---|---|---|---|
| `id`, `displayName`, … | — | none | unchanged |
| `hitsPerSwing` | number | none | hits landed per swing (worn-band factor applies in resolver) |
| `durabilityMax` | Decimal | none | **owner: no retune** — values stay 200/400/600/800/1000/1200/1500/2000 |
| `wearPerSwing` → **`wearPerBlock`** | Decimal | **RENAME only** | meaning: durability lost per mined-out block. Values stay `d(1)` on all tiers. Validator: `wearPerBlock > 0` (message renamed) |
| `repairCost`, `recipe`, `prereqTierId`, caps | — | none | unchanged (FR-007 repair paths untouched) |

Relationships: one `PickaxeTier` per owned pickaxe id; the durability map keys
by `PickaxeTier.id` (unchanged).

## §2. Tool Durability (persisted — `MiningState.mine.pickaxeDurability`)

**UNCHANGED shape** (`Record<string, Decimal>`, optional map):

- Keys ⊆ owned ∪ {equipped} (invariant unchanged); absent key reads as FULL
  (`?? durabilityMax` idiom — unchanged).
- Values ∈ [0, durabilityMax]; clamp at 0 on decrement (unchanged).
- Serialization: unchanged (`schema.ts` untouched).

**State transitions** — only the *trigger* changes:

```
            OLD (028)                          NEW (059)
event:   every player swing                mined-out block (blockBroken)
effect:  d -= wearPerSwing, clamp 0        d -= wearPerBlock, clamp 0
at 0:    same-ref no-op; still minable     identical (FR-004/FR-006)
repair:  → durabilityMax, flat cost        identical (FR-007 — economy.ts untouched)
robots:  never wear (structural)           identical (structural — R6)
```

New events that cause NO transition (the behavioral core of the spec):
partial (non-breaking) swings, abandoned progress (shaft switch / resurvey),
depleted-site swings, backpack-blocked swings (pre-resolve return).

## §3. BlockProgress (persisted — `SiteState.blockProgress`)

**UNCHANGED**: `{ oreId: string; hitsLanded: number } | null`. `oreId` is
always an authored ore channel (research R9 — no non-ore blocks exist). The
moment it clears (`null` on the break branch) IS the durability-drop event;
the flag in §4 records that moment for the store.

## §4. The blockBroken signal seam (runtime-only — never persisted)

| Seam | Field | Type | Set by | Read by |
|---|---|---|---|---|
| `ExtractionContext` (`extractable.ts`) | `blockBroken?` | `boolean` (optional, default unset) | `hitExtract` break branch only | resolver fold exit |
| `ResolveResult` (`resolver.ts`) | `blockBroken` | `boolean` (required) | resolver return (`ctx.blockBroken ?? false`) | `reduceSwing` (store) |

Invariants:
- At most one break per `hitExtract` call → the flag can never over-drain
  (FR-003 — research R10; boolean, not a counter).
- Non-break branches (depleted guard, unknown-oreId guard, partial advance)
  leave the flag unset → `false` (FR-002, FR-005).
- The flag rides the same ctx→result channel 036 mining XP rides; the fold,
  stage order, and RNG draw table are unchanged (FR-010).

## §5. Validation rules (load-time, `validateMiningContent`)

- `wearPerBlock > 0` per tier (renamed from `wearPerSwing`; same check).
- No new validator rules — the spec adds no new authored quantities.

## §6. Save model impact

None. `SerializedMineState.pickaxeDurability?: Record<string, string>` and
`blockProgress` serialization are byte-identical; `CURRENT_SAVE_VERSION` stays
6; no migration ships (FR-009, SC-004). Deserialization warnings surface only
for genuinely malformed saves — unchanged code path.