# Contract: Shaft Consolidation (feature 036, US1)

Binding content-reshape contract. The engine draw path is UNCHANGED
(FR-001) — only authored content in `src/content/mining.ts` is reshaped, plus
one tuning knob. Authoring tables: research R2/R3; entity model:
data-model §2–§3.

## 1. Shaft ladder (exactly 3 `MineDef`s, authored order = selector order)

| # | id | unlock | Rule semantics |
|---|---|---|---|
| 1 | `tier-1` | none | starter — `tuning.starterMineId = "tier-1"`; always unlocked |
| 2 | `tier-2` | credits-earned | `credits ≥ d(75)`; hint "Earn 75 cr to unlock" |
| 3 | `tier-5` | credits-earned | `credits ≥ d(2500)`; hint "Earn 2500 cr to unlock" |

- The former Redstone `pickaxe-tier: diamond` gate is REMOVED from the shaft
  rule (FR-005, owner decision Item 46). Extraction feasibility is unchanged:
  hardness-6 ores (Gold, Redstone) still require a hardness/density-6 pickaxe
  via `eligibleOreIds` in `resolver.ts` — a shaft unlock never grants mining
  ability, and a locked shaft is never selectable (`setActiveShaft` guard,
  store.ts:488).
- Unlock evaluation is untouched: `evaluateShaftUnlocks` runs after every
  action; once in `unlockedShaftIds` a shaft never re-locks.

## 2. Pools and draws (FR-002/FR-003/FR-004)

- Each shaft has exactly ONE site referencing ONE pooled node type hosting
  its tier's veins (tier-1: 4, tier-2: 11, tier-5: 2 — data-model §3).
- Every fresh deposit (initial seeding via `createInitialMiningState`,
  auto-regen via `ensureRegen`, paid Resurvey via `refreshMineRuntimeState`)
  draws EXACTLY ONE vein by `spawnWeight` through the existing seeded
  `selectVein` walk (1 draw), then rolls its materials via `rollDeposit`.
  Draw accounting is unchanged (contracts/vein-generation.md §1–§4).
- Vein records (id, displayName, materials: slots/bands/rareFreq) move
  VERBATIM from the retired single-vein node types. ONLY `spawnWeight` is
  re-authored: descending ladder by former unlock-cost rank
  (R2 table: tier-1 4/3/2/1; tier-2 11…1; tier-5 2/1). All weights > 0;
  every body in every pool stays reachable.
- Tier-3 reachability (FR-006): Vanadium Magnetite stays sporadic inside
  magnetite-body (rareFreq 15), Ruby sporadic inside redstone-body — 026
  content untouched. 49 ore channels remain (validator check).

## 3. Shaft fields (validator-bound)

- `tierBand`: tier-1 {1,2}; tier-2 {2,4}; tier-5 {2,6} (unions of former
  bands — data-model §2). Validator: min ≥ 1, max ≥ min.
- `refreshPolicy`: tier-1 `free-unlimited` (starter convention preserved —
  `allowAutoRegen` in resolver.ts); tier-2/`tier-5` `percent-of-value` with
  `refreshPercent` d(0.28) / d(0.30) ∈ [0.25, 0.30] (validator).
- `summary`: richnessTier Surface/Rich/Deep Rich; dominantOreIds per
  data-model §2 (validator: ≥ 1 known ore id each).
- Refresh cost semantics unchanged: `computeRefreshCost` = expected pool
  deposit value × percent (`economy.ts`) — the pool mixture is the intended
  content effect, no code change.

## 4. Invariants that must keep holding after the reshape (FR-007)

1. `validateMiningContent` returns [] on the reshaped content (module-load
   gate: dev throw / prod console.error).
2. Exactly 49 oreTypes; every vein material id resolves; ≥ 1 primary per
   vein; rareFreq sporadic-only ∈ (0,100].
3. `selectVein`/`rollDeposit`/`expectedDeposit`/`veinMaterialIds` byte-
   identical (no edit to `engine/mining/veins.ts`).
4. Resolver, stages, RNG draw accounting, economy/autoMiner/market consumers:
   untouched.
5. SC-002: with the R2 weights, observed draw frequency of each deeper/rarer
   body is below bulk bodies (test: seeded exact-draw assertions).
6. SC-006: at identical state+seed, extraction yields/prices/unlocks are
   bit-identical to pre-036 for the same CONTENT — pooling changes which body
   is drawn, never how a drawn body resolves.

## 5. New validator check (one line, Decimal-knob style)

`tuning.miningXpPerUnit` must be > 0 (worn-knobs precedent, mining.ts
1351–1357). No other validator changes.