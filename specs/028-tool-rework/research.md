# Phase 0 Research — M-004.1 Tool rework

**Feature**: `028-tool-rework` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

No NEEDS CLARIFICATION markers remained in the Technical Context — every
unknown was resolved by reading the current codebase (`src/content/mining.ts`,
`src/engine/economy.ts`, `src/engine/mining/*`, `src/engine/save/*`,
`src/state/store.ts`, `src/ui/components/ToolPanel.tsx`,
`src/ui/screens/EquipmentScreen.tsx`). Owner decisions (item 25 / HOT-10) are
baked into the spec; the auto-miner assumption is adopted as written.

## R1. Starter swap: wood replaces rusty in content

**Decision**: Replace the `rusty` PickaxeTier entry with `wood`
("Wooden Pickaxe", tier 1, identical stats: H2/D2, yield 1–2, hits/swing 1);
set `tuning.starterPickaxeId: "wood"`; retarget the Crawler Drone auto-miner
`pickaxeId` rusty → wood (FR-010). No "wood" ore channel exists — the starter
is a free authored tier, not crafted (spec Assumption).

**Rationale**: The ladder, validator chain rule (exactly one starter),
`createInitialMiningState`, and the v5→v6 / v7→v8 migrations all key off
`tuning.starterPickaxeId`, so one content edit + one auto-miner retarget
covers the whole engine side. Save-side references migrate in v15→v16 (R8).

**Alternatives considered**: Keeping rusty as an alias — rejected: FR-002
forbids any reference after migration, and an alias keeps dead UI/content
surface alive.

## R2. Credit purchase removed entirely

**Decision**: Delete `upgradeCost` from `PickaxeTier`; delete `buyUpgrade`
(`src/engine/economy.ts`), the `buyUpgrade` store action/reducer
(`src/state/store.ts`), and both Buy surfaces (`ToolPanel.tsx` Buy button,
`EquipmentScreen.tsx` "Buy & equip" next-up card). Ownership arises from
crafting (plus preserved legacy ownership). Auto-miner and backpack-upgrade
credit purchases are untouched (spec Assumption).

**Rationale**: FR-003/SC-002 demand zero credit-purchase controls for tool
tiers in content, engine, and UI. Deletion over addition (Constitution X) —
the reject-path pattern of the deleted reducer is reused for the new
craft/repair reducers instead of adapting it.

**Alternatives considered**: Hiding the Buy button but keeping the reducer —
rejected: dead code paths that still mutate credits are exactly what
FR-003 removes; keeping them invites regression.

## R3. Recipe shape: ordered `OreCost[]`

**Decision**: `interface OreCost { oreId: string; qty: Decimal }`, used for
`PickaxeTier.recipe` and `PickaxeTier.repairCost`. Entries are validated
against `oreTypes` at content load (FR-012). Material checks read live
`mine.inventory[oreId]` at action time (spec edge case: selling is always
allowed; craft/repair checks live stock).

**Rationale**: An ordered array renders recipes in the UI deterministically
and matches the codebase's keyed-channel inventory pattern
(`Record<oreId, Decimal>`). Decimal qty satisfies FR-013.

**Alternatives considered**: `Record<string, Decimal>` — rejected: object key
order is not authored-display order and the codebase never relies on it for
presentation.

## R4. Durability representation: Decimal map keyed by pickaxe id

**Decision**: `MineState.pickaxeDurability?: Record<string, Decimal>` —
absent key means FULL durability. Serialized as `Record<string, string>`
(Decimal → string, existing pattern). Deserialize/migration seeds missing or
malformed entries to full for owned+equipped ids with a `console.warn`,
never throwing (v12 `backpackCapacity` / v13 robot-inventory precedent).

**Rationale**: FR-013 requires Decimal where existing tool stats use it
(yieldMin/Max, upgradeCost were Decimal). A keyed map (not a parallel array
over `ownedPickaxeIds`) is the codebase's state pattern and degrades
gracefully per Constitution V.

**Alternatives considered**: Native-number durability (bounded counter,
R9-style precedent `hitsLanded`/`regenCount`) — rejected: FR-013 explicitly
routes gameplay quantities to Decimal when tool stats are Decimal, and the
arithmetic cost is identical.

## R5. Wear application: store-side pure helper (backpack precedent)

**Decision**: A small pure `applyWear(state, content) → MiningState`
decrements the EQUIPPED tool's durability by its authored `wearPerSwing`,
clamped at 0; returns the same reference when already at 0 (no-op re-render
skip, existing reducer convention). Called from the store's swing reducer
after `resolve`. Auto-miners never touch it — `robotFillRates` reads the
pickaxe tier directly and never routes through the player swing path, so
FR-010 (robots ignore durability) holds with zero auto-miner code changes
beyond the R1 id retarget.

**Rationale**: Durability wear is tool-state maintenance, not a yield
effect. The codebase already keeps the analogous state clamp outside the
resolver stages (`depositUpToCapacity` backpack logic in the store/swing
path), so this follows an existing seam instead of widening `ExtractionContext`
with persisted state.

**Alternatives considered**: A `toolWear` resolver stage writing wear into
`ExtractionContext` — rejected: stages fold an immutable per-swing context;
threading persisted tool state through it for one subtraction is more surface
than the store-side helper, and the resolver contract
(`contracts/mining-resolver.md`) stays untouched.

## R6. Penalty shape: global threshold fraction + hits factor

**Decision**: Two global `MiningTuning` knobs: `wornThresholdFraction`
(penalty active when `durability < fraction × durabilityMax`) and
`wornHitsFactor` (effective hits per swing = `hitsPerSwing × factor` while
worn). Both native `number` in (0, 1] — bounded tuning ratios, existing
precedent (`rareFreq`, `effectPerLevel`, `spawnWeight`). Application point:
`MiningAction` gains `toolDurability?: Decimal`; `buildExtractable` computes
a pure `effectiveHitsPerSwing` onto `Extractable`; `hitExtract` uses it in
place of `pickaxe.hitsPerSwing`.

**Rationale**: FR-006/SC-003 need a MEASURABLE throughput drop that never
blocks mining. Scaling hits per swing is a one-line change in `hitExtract`,
deterministic (no new RNG draws — Constitution IV), and the same knob tunes
both the threshold and the depth. `hitsLanded` stays a native number
(bounded counter, R9 precedent) since the factor is a ratio.

**Alternatives considered**: Yield-multiplier penalty (touches the yield
roll — more invasive, interacts with the RNG draw); per-tier thresholds
(more content surface for zero gameplay value today). Global knobs are
retunable by editing two numbers (FR-013).

## R7. Repair cost: flat per attempt; starter IS repairable

**Decision**: `repairCost: OreCost[]` is a FLAT cost per repair attempt
(the spec edge case sanctions "authored as a flat cost — tuning decided in
plan"). Every tier including wood carries durability + repair cost; only
`recipe` (craft) is starter-absent. FR-012's "a starter tier with a recipe
or cost" is read as CRAFT/PURCHASE cost: the validator rejects a starter
`recipe` (and, trivially, any `upgradeCost` — the field no longer exists).

**Rationale**: Flat cost = one content entry per tier, no per-point
arithmetic or rounding rules, predictable material sink. If wood could not
be repaired, a new player who mines past the threshold would sit in a
permanent throughput penalty with no escape until crafting tier 2 —
contradicting FR-006/FR-007 intent (mining never blocked, repair always
available with materials).

**Alternatives considered**: Proportional cost (`missing/max × recipe`) —
rejected: extra formula + rounding content for a marginal anti-abuse benefit;
flat cost is the simpler authored tuning the spec explicitly allows.

## R8. v15 → v16 migration: single convergence point

**Decision**: One `MIGRATIONS[15] = migrateV15toV16` step: (a) remap
`rusty → wood` in `ownedPickaxeIds` and `equippedPickaxeId` (deduped, ordered
by the authored ladder — v7→v8 precedent); (b) seed
`pickaxeDurability` = full `durabilityMax` for every owned id; (c) everything
else spreads 1:1. Never throws on malformed input (warn + graceful,
Constitution V); the version-guard throw remains the walker's "start fresh"
boundary.

**Rationale**: Every load path converges on v15 before v16 (the walker steps
version by version), and older steps pass `equippedPickaxeId` through
UNFILTERED (v5→v6, v14→v15 spreads), so a "rusty" reference can reach v15 —
v16 is the single place that must remap. `migrateV7toV8` already filters owned
ids to authored ids, so owned-side ghosts die earlier; equipped-side needs
the v16 remap. One step, one test file.

**Alternatives considered**: Remapping in every older step — rejected: four
extra edits for zero behavior gain; the convergence-point rule is already how
v14→v15 handles universe switches.

## R9. Validator changes (contracts/mining-content.md §8 lineage)

**Decision**: REMOVE invariant (5) `upgradeCost > 0 when present` and
(7) credit-cost monotonicity/ratio ≥ 4 (SC-007 legacy — credit purchase is
gone). ADD (FR-012): starter tier has no `recipe`; every non-starter tier has
`recipe` with ≥ 1 entry; every `recipe`/`repairCost` entry references a known
`oreType.id` with `qty > 0`; `durabilityMax > 0`; `wearPerSwing > 0`;
`wornThresholdFraction ∈ (0, 1]`; `wornHitsFactor ∈ (0, 1]`. Chain rule (6,
exactly one starter) and FR-011 capacity rule (17) stay as-is.

**Rationale**: The spec demands load-time rejection of exactly these content
errors; deleting the credit-cost invariants prevents false failures after
`upgradeCost` removal.

## R10. Testing policy: CI-only

**Decision**: Owner policy — tests are NEVER run locally in workers. Local
gates: `npm run typecheck`, `npm run lint`. `npm test` runs in GitHub Actions
on the PR push; the implement step watches CI and reports. New/updated unit
tests mirror the existing layout: `tests/unit/mining/economy*.test.ts`
(craft/repair/wear), `tests/unit/mining/hitExtract.test.ts` (penalty),
`tests/unit/mining/save-migration-v16.test.ts` (migration),
`tests/unit/ui/ToolPanel.test.tsx` (craft/repair/durability rendering).

**Rationale**: Constitution quality gate #2 (typecheck/lint/test green) is
satisfied via CI; the owner's no-local-tests rule takes precedence over local
test execution.

## R11. UI surface → Constitution XII gate

**Decision**: `ToolPanel.tsx`, `EquipmentScreen.tsx`, and `styles.css` change
(Craft button + missing-materials display, durability readout, Repair
button, removal of Buy surfaces). The `/frontend-design` skill MUST be
invoked before any UI task is implemented; the tasks step marks UI tasks with
this gate. Engine/content/store tasks are data-only and skip the gate.

**Rationale**: Constitution XII is non-negotiable for visual/interactive
surface changes; recording it here keeps the tasks step honest.