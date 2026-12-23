# Research: Coal and Power (MVP Step 1 — coal era)

**Feature**: 062 · **Branch**: `coal-era` (sandbox — artifacts commit directly, no per-feature branch) · **Date**: 2026-12-23
**Spec**: [spec.md](./spec.md) (final revision `a34127f` — Q1–Q4 resolved, FR-015 binding)

Every unknown below was resolved against the branch code (verified at `a34127f`; the spec's
`file:line` anchors were re-checked, not trusted blindly). No NEEDS CLARIFICATION remains —
the spec closed all owner questions before this step.

## R1. Generator system lives in one new pure engine module: `src/engine/power.ts`

**Decision**: a new `src/engine/power.ts` beside `furnace.ts` holds settlement, tap, price,
purchase and the derived display helpers. The resolver (`src/engine/mining/resolver.ts`) and
the existing settlement modules are not edited; `economy.ts` keeps its ore-economy role and
gains only the FR-015 sell guards.

**Rationale**: the furnace is the established precedent for a time-anchored pure settlement
module riding the rAF `tick` (store.ts:545 — "ONE line" addition); the spec's Constitution
Check row XI names exactly this ("a new pure module beside the existing settlement modules
(furnace precedent), not an edit to `resolve`"). One module = one seam for the whole generator
system, so rows 063–065 (drills/labs/research consumers) extend a file, not scatter edits.

**Alternatives considered**: (a) fold into `economy.ts` — rejected: economy is the ore→credits
surface; mixing the power system in blurs the seam and grows a 270-line file further; (b) a
new resolver stage/action kind — rejected: the flat tap must not touch vein/RNG machinery at
all (FR-001), and settlement is not an extraction action.

## R2. Tap path: `applyTap(state, content)` — flat deposit, resolver bypassed entirely

**Decision**: `reduceSwing` (store.ts:288) becomes a one-line delegation to
`applyTap(state, content)` in `power.ts`: `inventory[tapYield.oreId] += tapYield.qty`. No
resolver call, no RNG consumption (`state.rng` untouched — counter unchanged), no backpack
headroom clamp (FR-012), no XP accrual, no durability wear, no vein spend, no
`evaluateShaftUnlocks` call. The `swing` action type and `SwingButton` dispatch stay as-is.

**Rationale**: FR-001 is binding — exactly 1 coal per tap, no RNG draw, no hit counting, no
pickaxe/durability/research modifiers. Scope decision 1 (owner-confirmed): the legacy mine
machinery "stays in code but goes inert for tap output". Every one of those interactions
lives inside the current `reduceSwing` body (resolve → yields → XP → clamp → wear → unlocks),
so the only honest flattening is to stop routing the tap through it.

**Shaft-unlock note**: `evaluateShaftUnlocks` also runs on the sell/craft/robot-sell reducers
(store.ts:468–477, :576), so credit-based unlock rules keep evaluating on this branch; only
the `lifetime-extracted` rule (swing-driven) stalls — accepted legacy stall (scope decision
1, owner acceptance recorded). The tap adds no credits and extracts no lifetime units, so
skipping the call on the tap path changes no outcome.

**Alternatives considered**: (a) keep the resolver and add a "flat" stage — rejected: the
pipeline still needs a site, a vein, `ensureRegen` and an RNG draw to run stages; a flat tap
must consume none of them, and forking the pipeline for one branch violates Principle XI's
spirit (the seam is for extraction mechanics — tapping is no longer extraction on this
branch); (b) new action type `tapCoal` — rejected: pure churn, `SwingButton` and its dispatch
stay byte-identical.

**Resolver fate**: `resolve`, its stages and their unit tests remain in the tree (robots never
routed through `resolve` either — autoMiner.ts is rate-based); the tap simply no longer calls
it. Removal/repurposing belongs to later coal-era rows (scope decision 1).

## R3. Generator content: `content.generators: GeneratorDef[]` + three tuning knobs

**Decision** (all FR-011 knobs declarative — data edits never touch the engine):

```ts
export interface GeneratorDef {
  id: string;            // "coal-generator" (lowercase kebab, validated)
  displayName: string;   // "Generator"
  fuelOreId: string;     // references content.oreTypes[*].id — validated
  priceOreId: string;    // purchase currency channel — validated (coal this era)
  burnPerSec: Decimal;   // d(1)   — owner number, unchanged
  powerPerSec: Decimal;  // d(2)   — owner number, unchanged
  basePrice: Decimal;    // d(15)  — owner number, unchanged
  priceGrowth: number;   // 1.15   — bounded native ratio (costGrowth precedent)
}
```

plus `MiningTuning` additions: `tapYield: { oreId: string; qty: Decimal }` (`{ "coal", d(1) }`),
`starterCoalGrant: { oreId: string; qty: Decimal }` (`{ "coal", d(20) }`),
`starterGenerators: number` (integer ≥ 1 — `1`). Validator blocks: generators ≥ 1, unique
kebab ids, both ore refs known, `burnPerSec > 0`, `powerPerSec > 0`, `basePrice > 0`,
`priceGrowth > 1`; tuning knobs: known `oreId`s, `qty > 0`, `starterGenerators` integer ≥ 1.
The pinned "exactly 49 oreTypes" validator (validator 9) is untouched — coal keeps its entry,
only gains a flag.

**Rationale**: the spec's Key Entities name the Generator as authored content with the four
parameters as "the tuning knobs"; fuel/price channel refs keep the engine id-agnostic
(Principle II — no hard-coded `"coal"` anywhere in `power.ts`/`economy.ts` logic). Separate
`fuelOreId` / `priceOreId` instead of one field: they are different concepts (what burns vs
what pays) and both are needed the moment a future generator prices in credits while burning
coal — two validated string refs cost nothing today and delete a future engine edit.

**Alternatives considered**: constants-in-tuning only — rejected: Key Entities put generator
parameters in a content entry, and tuning would mix one entity's params with global knobs.

## R4. Price curve: Decimal pow through the wrapper, native bounded exponent

**Decision**: `generatorPrice(content, count) = gen.basePrice.mul(d(gen.priceGrowth).pow(k))`
with `k = Math.max(0, count − tuning.starterGenerators)` — native bounded counter as the
exponent input (R9 bounded-count precedent), the power computation itself in `Decimal`
(`break_infinity.js` `.pow()`, reached via the `src/lib/decimal.ts` wrapper — the sole
importer). Seed `count === starterGenerators` ⇒ first purchase `k = 0` ⇒ exactly 15 coal
(FR-005 owner-confirmed reading); second 17.25; third 15 × 1.15² = 19.8375 (SC-003's
"≈ 19.84" is display rounding — tests assert the exact Decimal).

**Precedent divergence, deliberate**: `backpackUpgradeCost` (economy.ts:208) and
`buyMinerUpgrade` (autoMiner.ts:357) use native `Math.pow` wrapped in `d()`. The spec's Edge
Cases bind the generator curve to "Decimal computation through the project wrapper" at large
counts, so `.pow()` is used here; the legacy helpers keep their pattern (bounded small levels,
out of scope for this row).

## R5. Settlement anchor: `state.lastTick` — no new anchor field, no elapsed cap

**Decision**: `settleGenerators(state, content, elapsedMs)` takes elapsed as an input. The
tick reducer (store.ts:527) computes `elapsedMs = action.nowMs − state.lastTick` BEFORE the
existing `{ ...state, lastTick: action.nowMs }` spread, fans out miners, settles the furnace,
then settles generators with that elapsed. `MiningState.lastTick` (model.ts:214–215,
"reserved for Tier 1 automation") is the anchor; the power slice stores no time field.

**Rationale**: the spec's Background names `lastTick` the natural anchor; it is already
advanced exactly once per `tick` dispatch and read nowhere else as a gameplay input, so a
second anchor in the slice would be redundant state that can desync. Elapsed ≤ 0, zero
generators, or nothing burned ⇒ same-reference no-op (store convention). No cap on elapsed:
FR-013 forbids offline settlement, and the Edge Cases explicitly accept "the first settle
after a gap burns the whole stock at once" (row 067 owns offline rules; the branch also lacks
main's 061 fix — merge-time reconciliation noted in the spec).

**Ordering**: generators settle AFTER the furnace — the two touch disjoint state (no smelt
recipe consumes coal; verified: coal appears in content only at the oreTypes entry :433, the
surface shaft summary :498, the coal/lignite veins :549–562, and pickaxe recipes :750–774),
so order is immaterial; append-only keeps the tick diff minimal.

## R6. Power slice: `mine.power?: { generatorCount: number }` — optional, scalar, no bump

**Decision**: new OPTIONAL slice on `MineState` (prestige/furnace/research precedent):
`PowerState { generatorCount: number }` — bounded native counter (FR-010; R9 precedent:
`regenCount`, prestige points). Fresh seed `{ generatorCount: tuning.starterGenerators }` in
`createInitialMiningState` (state.ts:49) plus `inventory[starterCoalGrant.oreId] = qty` (20
coal — FR-002). Deserialize: `parsePower` — absent/malformed/negative/non-finite → seeded
default + `console.warn`, never throws (Constitution V; the 029–056 parse-fn pattern).
Serialize: explicit field-by-field mapping (024 lesson — never spread). `CURRENT_SAVE_VERSION`
stays 20; `migrate.ts` untouched (FR-009 — fresh `SAVE_KEY` means no old-shape save exists
under this key; the graceful default covers hand-edited/imported envelopes).

**No power stock, no cumulative fields**: the spec's Assumptions fix power as a FLOW this row
(rates displayed, nothing stored); cumulative "total power" first gets a consumer in row 066.
**Starvation is derived, never persisted** (Key Entities): `isGeneratorStarved(state,
content)` = generators > 0 ∧ fuel balance ≤ 0 — after any settle that could not cover demand,
the stock sits at exactly 0, so the derived predicate is exact (partial-burn settles consume
down to 0 by construction; a stock between 0 and one second's demand still shows the full
rate until the next settle empties it — continuous, no cliff, per Edge Cases).

**ponytail ceiling** (for `/ponytail-debt` at implement): scalar `generatorCount` assumes one
generator type; upgrade path = keyed `Record<generatorId, number>` if a second generator type
is ever authored. Not promoted to a map now — YAGNI (rung 1), and the spec's Key Entities say
"generators owned (bounded native count)", singular.

## R7. Fuel-bound flag: one authored boolean, enforced at the five shared sell functions

**Decision**: `OreType.fuelBound?: boolean` (content/mining.ts:79 interface); the coal entry
(:433) gets `fuelBound: true`. Engine logic reads the flag from content — no hard-coded ore id
(Principle II). Enforcement points (every sell surface routes through these):

1. `sellAll` (economy.ts:50) — totalGain loop skips fuel-bound channels; the clear loop
   KEEPS fuel-bound balances (copy through) and zeroes the rest. Post-invariant narrows:
   "every authored SELLABLE channel is d(0); fuel-bound channels keep their balance" — the
   channel-key completeness invariant is preserved (coal's key stays present).
2. `sellOre` (economy.ts:88) — fuel-bound `oreId` → same-reference no-op (after the
   known-ore check).
3. `minerBackpackValue` (autoMiner.ts:293) — valuation skips fuel-bound channels (drives the
   robot Sell-button preview, SC-008c).
4. `sellMinerOre` (autoMiner.ts:320) — gain ≤ 0 → same-reference no-op (covers the coal-only
   backpack); success path empties NON-fuel channels only — fuel-bound carried entries are
   kept as-is.
5. `maybeAutoSell` (autoMiner.ts:231) — the 056 auto-sell: currently rebuilds the miner with
   `inventory: {}` unconditionally after selling. Fix: if `sellMinerOre` returned the same
   reference (nothing sellable — coal-only backpack), return `{ state, miner }` unchanged;
   otherwise the post-sell miner keeps its fuel-bound entries (the same retention rule as
   sellMinerOre, one shared 3-line filter — no new abstraction). A coal-only full backpack
   stays full and the robot pauses (inert, owner-accepted per scope decision 6).

**The subtlety the spec only hints at**: points 4–5 must RETAIN, not empty — today both
destroy the whole backpack, which would silently delete carried coal on a mixed sell and
violate FR-015. A per-tick same-reference no-op for a coal-only backpack is negligible cost
(few Decimal comparisons per robot per frame).

**Unaffected paths, verified**: bars (`sellBars`/`sellBar` — coal is never a bar; no BarDef
or smelt recipe references coal — grep-verified) need no change ("Sell everything" is safe by
construction, as the spec states); crafting (pickaxe recipes at :750–774 take coal 15/5/25/8)
is a spend, not a sell — stays unchanged (Edge Cases). Market BUYING stays credit-priced
(scope decision 2).

## R8. UI surface: the plan names components and data; presentation is the gate's

**Decision** (FR-014 — `/frontend-design` runs at the START of the implement step; this plan
fixes the information content, not the pixels):

- **New `src/ui/components/PowerPanel.tsx`** on the Mine screen: coal stock, coal flow per
  second (tap income vs generator burn), power made per second, power used per second
  (honest 0 — no consumers this row), the starved state with the fix communicated ("tap the
  mine button"), and the generator buy control (price, disabled while coal < price — FR-005/
  FR-006/FR-007/US3). All values read `power.ts` derived helpers + `format.ts`; the UI
  computes no gameplay (Technical Standards).
- **MineScreen.tsx**: renders PowerPanel; `SwingButton` stays the tap surface (its
  `depleted`/`full` props derive from vein/backpack state that no longer gates the tap —
  disposition is the gate's call). The first-run hint copy ("Swing to break blocks — each
  block needs N hits", MineScreen.tsx:185) describes mechanics the tap no longer performs —
  the gate must update or retire it. Legacy panels (VeinPanel, shaft selector, Resurvey,
  OpsColumn): disposition is the gate's call per scope decision 1; they keep working.
- **MarketScreen.tsx**: the inline payout preview (:24–29) skips fuel-bound channels (SC-008d);
  the sellable rows handed to `MarketPanel` (`oreTypes` prop, :59) exclude coal — hidden vs
  disabled "fuel — not sold" copy is the gate's call (scope decision 6 permits either).
  MarketPanel.tsx itself needs no prop change (filter happens at the screen).
- Combat-regex smoke gate: coal/power copy must not introduce combat vocabulary (standing).

## R9. Test strategy: CI-only; new suites + a precise audit list of existing tests

**Decision** (owner policy — the suite never runs locally; CI carries it):

New files:
- `tests/unit/mining/power.test.ts` — settlement (SC-001: 20 s drain to 0, starved, resume;
  partial-burn proportionality; never negative; SC-004: 3 generators starve 20 coal in ≤ 7 s),
  `applyTap` (exactly +1 coal, no clamp at full backpack, `rng.counter` unchanged, vein
  untouched), price curve (15 / 17.25 / exact 19.8375), purchase (exact-deduct, count+1,
  same-reference reject below price, affordable at equality), save round-trip (SC-005: slice
  survives serialize→deserialize; absent/malformed → seeded default + warn via console.warn
  spy, never throws), determinism (seeded replay, SC-006).
- `tests/unit/mining/fuel-bound-sell.test.ts` — SC-008 (a) sellAll with coal + other ores:
  non-fuel → credits, coal balance UNCHANGED (not zeroed); (b) `sellOre("coal")` same-
  reference no-op; (c) auto-sell/`sellMinerOre` with a coal-carrying backpack: coal kept,
  valuation excludes it, coal-only backpack = same-reference no-op.

Existing suites — audit/update at implement (the spec's "contracts/tests update at implement"
work, enumerated so the tasks step can scope it):
- `economy.test.ts` :69–72 (all-channel-zero loop — passes as-is with zero coal, but the
  documented invariant narrows; make the narrowed assertion explicit) and
  `economy.multi-channel.test.ts` :79–90 ("EVERY channel MUST be d(0)" + coal mine fixture).
- `autoMiner.test.ts` :360–441 (sellMinerOre) and :590+ (auto-sell via tickMiner) — any case
  whose backpack carries coal must expect retention, not emptying.
- Swing-path legacy tests, reworked to flat semantics (they dispatch through the store and
  assert vein/XP/durability/backpack behaviour the tap no longer performs):
  `backpack.test.ts` :100–130 (stop-on-full swing), `durability-timing.test.ts` (wear on
  block break), `xp-accrual.test.ts`, `xp-no-drift.test.ts`, `MineLevelFeedback.test.tsx`
  (level toast). Direction: assert the new flat behavior + inertness where the mechanism is
  now dead on this branch (tap adds no XP/wear/vein spend); engine-level tests that call
  `resolve`/`applyWear` directly stay valid.
- Unaffected (verified): resolver tests (call `resolve` directly), `tests/smoke/app.test.tsx`
  (no swing dispatch; must simply render the new UI clean), market tests (price grid still
  includes coal — only selling excludes it).
- `mining-content.test.ts` — new validator branches (R3) get authored-clean + corrupted-copy
  cases per the file's established pattern.

**Rationale**: the row changes a store-level path (swing) that five legacy suites exercise
through `reduceAction`/`dispatch` — leaving them unlisted would surface as mysterious CI
failures at implement time. Engine-level suites that bypass the store are untouched.