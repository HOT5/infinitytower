# Contract: Tool economy — craft, repair, wear, penalty (M-004.1)

**Binding** for the new pure reducers in `src/engine/economy.ts`, the wear
helper, the resolver seam, and the content validator additions. Constitution
IV (pure, deterministic, no clock/random) + III (Decimal gameplay values;
native number only for bounded tuning ratios).

## §1. Craft reducer — `craftPickaxe(state, content, tierId)`

Location: `src/engine/economy.ts` (same reject-path convention as
`buyBackpackUpgrade`: failures return the SAME state reference).

Succeeds only when ALL hold:
1. `tierId` references a `PickaxeTier` with a `recipe`.
2. The tier is NOT already owned (`ownedPickaxeIds ?? [equipped]`).
3. The prerequisite tier (`prereqTierId`) IS owned.
4. Live inventory covers every recipe entry:
   `(inventory[oreId] ?? ZERO).gte(qty)` for all entries.

Success: subtract every recipe entry from `mine.inventory`; append `tierId`
to `ownedPickaxeIds`. **No auto-equip** (US2 scenario 1: "becomes owned… and
can be equipped" — the existing Equip flow equips). Credits are NOT touched.

## §2. Repair reducer — `repairPickaxe(state, content, tierId)`

Succeeds only when ALL hold:
1. `tierId` references an owned tier with `repairCost`.
2. Current durability (`pickaxeDurability[tierId] ?? durabilityMax`) is
   `< durabilityMax` (FR-007: unavailable at full — US3 scenario 4).
3. Live inventory covers every `repairCost` entry.

Success: subtract every repair entry; set durability to `durabilityMax`
(flat cost per attempt — research R7; partial durability costs the same).

Failed attempts consume NOTHING and change NOTHING (FR-007, US3 scenario 5,
SC-004). Material checks read live stock at action time (spec edge case:
selling is always allowed).

## §3. Wear — `applyWear(state, content)`

Pure helper (new small module `src/engine/mining/toolWear.ts`, or colocated
with the reducers — implementer's choice, one file max):

- Decrements the EQUIPPED tool's durability by its `wearPerSwing`, clamped
  at 0 (never negative; spec edge case: durability ≤ 0 stays minable).
- Already-at-0 → returns the SAME state reference (no-op re-render skip).
- Called ONLY from the store's player-swing reducer after `resolve` —
  auto-miners never route through it (FR-010; robots ignore durability).
- Backpack-full swings are already blocked BEFORE `resolve` (023
  `reduceSwing` headroom guard) → no wear on a blocked swing; the durability
  penalty never interacts with the backpack stop (spec edge case).

## §4. Penalty seam (resolver, Principle XI — additive, no resolver fork)

- `MiningAction` gains `toolDurability?: Decimal` (the equipped tool's
  current durability; `undefined` = no durability context → full hits).
- `buildExtractable` computes, purely:
  `effectiveHitsPerSwing = durability < wornThresholdFraction × durabilityMax
   ? hitsPerSwing × wornHitsFactor : hitsPerSwing`
  and carries it on `Extractable` (new field).
- `hitExtract` uses `ctx.extractable.effectiveHitsPerSwing` in place of
  `pickaxe.hitsPerSwing` (one-line change; `hitsLanded` stays a native
  number — the factor is a bounded ratio, research R6).
- NO new RNG draws; the pipeline fold, stage order, and `resolve` signature
  semantics are unchanged (the action gains an optional field).
- At ANY durability (including 0) the swing still lands hits and yields ore
  (FR-006, SC-003): the factor is > 0, validated.

## §5. Content validator additions (FR-012; replaces §8 items 5/7)

See [data-model.md §4](../data-model.md). Load-time rejection list: starter
with a recipe; non-starter without a recipe; recipe/repairCost entries with
unknown ore channels or `qty ≤ 0`; `durabilityMax ≤ 0`; `wearPerSwing ≤ 0`;
`tuning.wornThresholdFraction` / `wornHitsFactor` outside (0, 1]. Dev builds
throw, prod logs (existing pattern).

## §6. UI contract (Constitution XII gate applies — research R11)

- `ToolPanel` / `EquipmentScreen`: NO credit-purchase control for tool tiers
  anywhere (SC-002). The next-tier action becomes **Craft**: enabled iff the
  prerequisite is owned AND live stock covers the recipe; when unavailable it
  shows what is missing (FR-004, US2 scenario 2).
- Every owned tool row shows durability `current / max` (FR-008, SC-006) and
  a **Repair** button: enabled iff durability < max AND stock covers the
  flat repair cost; a worn tool (< threshold band) shows a visible worn
  indicator (player-respecting feedback, Principle VII).
- Legacy-owned tiers (bought with credits before this feature) render as
  owned with full durability — no re-craft prompt (US2 scenario 4).