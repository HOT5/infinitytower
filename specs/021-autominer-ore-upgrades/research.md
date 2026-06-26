# Research: Auto Miner Redesign (021)

**Produced by**: `/speckit-plan` Phase 0
**Date**: 2026-06-26

---

## R1 — Current auto-miner architecture

**Decision**: Fully replace `creditsPerSecond` / `autoMinerTierId` model.

**Findings**:
- `MineState.autoMinerTierId?: string` — owns at most one tier at a time.
- `store.ts tick` handler: `tier.creditsPerSecond.mul(deltaMs/1000)` → adds credits, capped at 60 s delta.
- `content/mining.ts AutoMinerTier`: `{ id, displayName, creditsPerSecond, cost, prereqTierId? }`.
- `ShopScreen.tsx` automation tab: linear buy-one-at-a-time, `buyAutoMiner` action only.
- No shaft assignment, no per-miner upgrades, no ore yield.

**Rationale for full replacement**: Credits-per-second bypasses the ore economy (market, sell buttons, vein depletion). The spec mandates ores-via-resolver. A forward migration v10→v11 converts the old scalar field to the new collection.

---

## R2 — Resolver reuse for auto-miner swings

**Decision**: Auto-miner swings call the same `resolve(action, site, content, rng)` function. No new stage needed for P1/P2.

**Findings**:
- `resolve()` pipeline: `[ensureRegen, hitExtract]` already handles hit-progress, vein regen, keyed ore yields.
- `MiningAction` shape: `{ kind: "swing", equippedPickaxeId, siteNodeTypeId, mineId }`.
- The auto-miner needs to supply its own "pickaxe analog". Decision: each `AutoMinerTier` gets a `pickaxeId` reference — the miner uses a content-authored pickaxe tier as its tool, so it can be reused without any resolver change. This is the purest laziest solution (Principle X + XI).
- Alternative: give `AutoMinerTier` its own `yieldMin/Max/hardnessTier/densityTier` fields and a synthetic PickaxeTier at runtime. Rejected — more code; the pickaxe table already has everything needed.

**Upgrade yield-bonus application**: Multiply the resolver's output `yields` map after `resolve()` returns, in the tick handler. This keeps the resolver pure and avoids a new stage for a simple multiplier. Labeled with a `ponytail:` comment; promote to a stage if a second yield-modifier mechanic is added.

---

## R3 — Offline catch-up strategy

**Decision**: Online tick fires resolver calls in a bounded loop (≤ N swings); offline catch-up uses an O(1) aggregate formula.

**Findings**:
- Online tick (rAF at ~1 s): `floor(elapsed / effectiveIntervalMs)` swings per miner, capped at `maxLiveSwings = 10` per tick invocation to prevent blocking the main thread.
- Offline catch-up on `loadGame`: elapsed may be hours or days. Running thousands of `resolve()` calls is impractical.
- O(1) approach: `completedBreaks = floor(elapsed / effectiveIntervalMs / avgHitsRequired)`, where `avgHitsRequired` is computed from the miner's assigned shaft's `regenMix` (weighted average densityTier × hitsPerDensityTier). Then deposit average yield per break × completedBreaks directly into inventory using the channel-weighted average from `regenMix`.
- Slight undercount at boundaries is acceptable (player-respecting, conservative, Constitution VII). Documented with `ponytail:` comment.
- Cap offline catch-up at 8 h per miner regardless (28 800 s) to prevent exponential number blowup on very long idles.

---

## R4 — Per-miner state and multi-ownership model

**Decision**: `ownedMiners: OwnedMinerState[]` replaces `autoMinerTierId?: string`.

**Findings**:
- Each owned miner is a **separate instance** with its own state.
- `OwnedMinerState`: `{ tierId: string; assignedShaftId: string | null; upgradeLevels: Record<upgradeId, number>; lastSwingMs: number }`.
- `lastSwingMs` (epoch ms) enables O(1) offline catch-up: `elapsed = now - lastSwingMs`. Native `number` (same rationale as `lastTickMs` — time anchor, not gameplay quantity).
- Player can own at most one instance per tier (buying a tier you already own is a no-op — same as buying a max pickaxe). The Shop tab shows "Owned" for already-owned tiers.

---

## R5 — Upgrade effect model

**Decision**: Swing-speed and yield-bonus upgrades; effects applied at tick time, not in resolver.

**Findings**:
- **Swing-speed**: `effectiveIntervalMs = swingIntervalMs × (1 - speedBonus)^level`, where `speedBonus` is authored per upgrade (e.g., 0.15 = 15% faster per level). Cap: halving the interval (can't go below `swingIntervalMs / 2` regardless of level).
- **Yield-bonus**: multiply output yields by `(1 + yieldBonus)^level`. Applied after `resolve()` returns in the tick handler.
- Cost scaling: `cost(L) = baseCost × costGrowth^L`, using integer level (same geometric curve as pickaxe upgrades — cost-curve invariant already enforced for pickaxes).

---

## R6 — Save version

**Decision**: Bump `CURRENT_SAVE_VERSION` from **10 → 11**.

**Migration**: `migrateV10toV11` — if `mine.autoMinerTierId` exists in the raw save, produce a single `OwnedMinerState` with that `tierId`, `assignedShaftId: null`, `upgradeLevels: {}`, `lastSwingMs: savedAt`. If absent, produce `ownedMiners: []`.

---

## R7 — Content authored pickaxe reference on AutoMinerTier

**Decision**: Add `pickaxeId: string` to `AutoMinerTier` referencing an existing `PickaxeTier.id`.

**Rationale**: Reuses the existing pickaxe content schema for hardness/density/yield min-max without duplicating fields. Crawler Drone ↔ rusty pickaxe stats; Mining Bot ↔ iron; Industrial Rig ↔ steel; Quantum Array ↔ highest tier. Validated at content-load time (invariant added: `pickaxeId` must reference a known pickaxe).

---

## R8 — Equipment screen automation section

**Decision**: Add an `AutoMinerSection` to `EquipmentScreen` as a conditional block below the pickaxe section.

**Findings**: No new screen needed. The existing Equipment screen layout accepts additional sections. The automation section is hidden when `ownedMiners.length === 0`. Each miner card: name, shaft-assignment `<select>`, effective interval, upgrade rows.

**Frontend-design gate**: Required before any UI code (Principle XII). Gate must run before P3/P4 implementation tasks.
