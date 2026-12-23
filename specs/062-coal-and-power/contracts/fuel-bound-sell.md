# Contract: Fuel-Bound Coal Sell Safety (FR-015 / SC-008)

**Feature**: 062 · **Date**: 2026-12-23 · Owner requirement (binding, 2026-12-23): coal used
as generator fuel MUST NOT be sold by "Sell all", "Sell everything" or any auto-sell.
Mechanism (scope decision 6): ONE authored content flag enforced at the shared pure sell
helpers — no reservation bookkeeping, no hard-coded ore id in engine logic (Principle II).

## §1. The flag

`OreType.fuelBound?: boolean` (`src/content/mining.ts` OreType interface). Authored `true` on
the coal entry ONLY (mining.ts:433). Absent/`false` = sellable. Engine predicates read the
flag from `content.oreTypes` entries — the string `"coal"` appears in NO engine file. Every
sell surface routes through §2–§4, so channel exclusion is uniform: player stock AND
robot-carried coal are both protected (a superset of the requirement — no "earmarked subset"
tracking exists or is needed; the starter generator runs from the first second, so the
exclusion is unconditional on this branch).

## §2. `sellAll` (economy.ts:50) — player stock

- Total-gain loop SKIPS fuel-bound channels (their balance contributes no credits).
- Clear loop KEEPS fuel-bound balances (`clearedInventory[ore.id] = current balance`) and
  zeroes every sellable channel — the channel-key completeness invariant is preserved (coal's
  key stays present, balance unchanged).
- **Post-invariant NARROWS** (was: "every authored ore is d(0) after sellAll", economy.ts:59–63):
  *every authored SELLABLE channel is d(0); every fuel-bound channel keeps its exact
  pre-sell balance.* Contracts asserting the old invariant are historical records (012/013
  `economy.md`, `market.md`) — they stay as written; this contract supersedes them for the
  coal-era branch, and the code doc-comment updates at implement.
- Reject paths unchanged: `totalGain ≤ 0` → same reference. Consequence: an inventory holding
  ONLY fuel-bound coal → totalGain 0 → same-reference no-op (coal untouched — SC-008a edge).

## §3. `sellOre(state, content, oreId)` (economy.ts:88) — per-ore sell

After the known-ore check: fuel-bound `oreId` → return `state` (SAME reference, SC-008b
"same-reference no-op"). Sellable ores keep today's exact semantics (balance × settled price,
zero-to-zero reject).

## §4. Robot paths (autoMiner.ts) — retention, not emptying

The 024/056 robot sell family must RETAIN fuel-bound carried entries — today `sellMinerOre`
empties the whole backpack (`inventory: {}`, autoMiner.ts:330) and `maybeAutoSell` rebuilds
the miner with `inventory: {}` (:251), which would silently destroy carried coal on a mixed
sell (research R7 — the subtlety the spec only hints at):

1. `minerBackpackValue` (:293) — valuation loop SKIPS fuel-bound channels (drives the robot
   Sell-button preview AND `sellMinerOre`'s gain; SC-008c).
2. `sellMinerOre` (:320) — `gain ≤ 0` → same-reference no-op (covers the coal-only backpack:
   nothing sellable, nothing happens). Success: credits += gain (non-fuel value only); the
   miner's new inventory keeps fuel-bound entries as-is and drops every non-fuel entry (one
   shared retention filter — a 3-line loop over `content.oreTypes`, no new abstraction).
3. `maybeAutoSell` (:231) — if `sellMinerOre` returned the same state reference, return
   `{ state, miner }` UNCHANGED (no phantom emptying); otherwise the post-sell miner keeps
   its fuel-bound entries (the same retention filter).
4. **Accepted inert behavior** (scope decision 6, recorded in the spec revision): a robot
   backpack filled entirely with coal can never auto-sell — it stays full and the robot
   pauses. The per-tick same-reference no-op costs a few Decimal comparisons; no short-circuit
   caching this row (YAGNI).
5. The full-and-non-empty trigger checks (:241–242) are unchanged — the sellability decision
   lives in `minerBackpackValue`/`sellMinerOre`, one pricing path.

## §5. Paths that need NO change (verified against branch code)

- **Bars**: `sellBars`/`sellBar` (furnace.ts:174/:195) sell `BarDef` channels at flat prices;
  coal is never a bar (no BarDef references coal; no smelt recipe takes coal as input —
  grep-verified). "Sell everything" is safe by construction (the spec states this; recorded
  here because the owner named it).
- **Crafting**: pickaxe recipes consume coal as a material (mining.ts:750–774, qty 15/5/25/8)
  — `craftPickaxe`/`repairPickaxe` are spends, not sells; the exclusion does not touch them
  (Edge Cases; inert anyway on this branch per scope decision 1).
- **Market buying / price grid**: coal keeps rolling market prices and its `market.prices`
  key (channel completeness); only the SELLING side excludes it.
- **Store reducers**: the `sellAll`/`sellOre`/`sellMiner` action cases (store.ts:464–477,
  :576) are untouched — guards live in the engine helpers where every caller routes through
  (root-cause placement: one guard in the shared function beats a guard per caller).

## §6. Market UI exclusions (FR-015 / SC-008d; presentation = `/frontend-design` gate)

- `MarketScreen.tsx` payout preview (:24–29): the inline total SKIPS fuel-bound channels —
  a coal-holding inventory's preview shows only sellable value (SC-008d).
- Sellable rows: the `oreTypes` array handed to `MarketPanel` (:59) excludes fuel-bound
  channels. Hidden row vs disabled "fuel — not sold" copy is the gate's call (scope decision
  6 permits either); `MarketPanel.tsx` needs no prop change — the filter happens at the
  screen. `canSell`/payout disabling follows from the filtered total automatically.
- Inventory/ops displays of the coal channel are unaffected (the stock is shown everywhere —
  it is the era's currency and fuel; only conversion-to-credits is excluded).

## §7. Test contract (SC-008 — CI engine tests on seeded states; CI-only per owner policy)

New `tests/unit/mining/fuel-bound-sell.test.ts`:
- (a) `sellAll` with coal + other ores: non-fuel channels convert to credits at settled
  prices; coal balance is UNCHANGED (not zeroed, not sold); sellable channels land at d(0)
  (narrowed invariant).
- (b) `sellOre("coal")` → same-reference no-op (any balance).
- (c) auto-sell owned + robot backpack full and carrying coal: `maybeAutoSell` via
  `tickMiner` never sells coal — coal stays carried, valuation excludes it, credits unchanged
  for the coal portion; mixed backpack sells non-fuel only and keeps coal; coal-only backpack
  → same-reference no-op, robot stays full (inert pause).

Existing-suite updates (audit list, research R9): `economy.test.ts` :69–72 and
`economy.multi-channel.test.ts` :79–90 (all-channel-zero assertions → narrowed invariant);
`autoMiner.test.ts` :360–441 / :590+ (any coal-carrying backpack case expects retention).
UI: `tests/unit/ui/MarketScreen.test.tsx` gains the SC-008d preview-exclusion case.