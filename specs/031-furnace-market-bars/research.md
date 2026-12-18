# Phase 0 Research: Furnace Bars in Inventory + Market Bars Tab

No `NEEDS CLARIFICATION` markers remained in the spec (all owner decisions were
folded in at specify time). This phase verified the code touchpoints and
consolidated the design decisions.

## R1. Per-type bar sell — where does the reducer live?

- **Decision**: add `sellBar(state, content, barId)` to `src/engine/furnace.ts`,
  directly mirroring `economy.sellOre` (same-reference rejects, single-channel
  scope, Decimal math).
- **Rationale**: bar economics already live in `furnace.ts` (`sellBars`,
  `settleFurnace`); `economy.ts` owns ore-channel math. Keeping the two bar
  reducers together is the smallest, most discoverable diff.
- **Alternatives considered**: extending `economy.sellOre` with an optional
  channel union (rejected — mixes ore/market pricing with flat bar pricing in
  one function); a generic `sellChannel` abstraction (rejected — YAGNI, one
  implementation, Principle X rung 1).

## R2. Pricing source for bars

- **Decision**: flat `BarDef.sellPrice` from content (verified: 9 bar types at
  `src/content/mining.ts:1126` — copper/iron/magnetite/cassiterite 30–45,
  cinnabar/sulfur 70, ruby 130, redstone 850, gold 1700). No `state.market`
  read, no settle step.
- **Rationale**: FR-007 (fixed prices, immune to market ticks) and owner design
  decision 3. `settleMarket` remains ore-only.
- **Alternatives considered**: routing bars through `state.market.prices`
  (rejected — would make bar prices walk with ticks, contradicting FR-007 and
  the owner-approved flat-price design).

## R3. Market tabs — component shape

- **Decision**: tab state (`"ores" | "bars"`, `useState`) lives in
  `MarketScreen.tsx`; the Ores branch renders the existing `MarketPanel`
  **completely untouched**; the Bars branch renders inline JSX reusing the
  `mkt-row` / `mkt-row__sell` / `mkt-sellall` classes. No new component file.
- **Rationale**: FR-003 demands the Ores tab behave exactly as before — the
  strongest guarantee is not editing `MarketPanel.tsx` at all. A separate
  `BarsPanel.tsx` would add prop plumbing for ~30 lines of JSX used once
  (Principle X: fewest files, shortest diff).
- **Alternatives considered**: tabs inside `MarketPanel` (rejected — forces
  editing the untouched-Ores guarantee and its rAF countdown logic, which is
  ore-market-specific); a shared tab component (rejected — YAGNI).
- **Note**: exact tab-strip placement/styling is decided by the `/frontend-design`
  gate (Principle XII) before UI implementation; the gate runs in the implement
  step, not here.

## R4. Inventory visibility — how bars join the ore listing

- **Decision**: `InventoryScreen.tsx` derives a held-bars view
  (`content.bars` filtered to `held > 0`, mapped to `{ id, displayName, amount }`)
  and passes it as a new optional prop to `Inventory.tsx`, which renders a small
  "Bars" strip (chips reusing the `inv-robot__chip` idiom: name + amount) after
  the ore grid. No `OreIcon` for bars (bars have no ore iconography); no
  change to `backpackUsed`/capacity math — it reads `inventory` only, so bars
  are already excluded from capacity (FR-002 satisfied by omission).
- **Rationale**: FR-001 (name + held amount alongside ores), owner decision 1
  (no backpack capacity), Principle X (reuse existing chip styles, one optional
  prop).
- **Alternatives considered**: bar cards identical to ore `inv-card`s
  (rejected — implies rarity/price semantics bars don't have; the gate may
  refine, but the chip strip is the lazy default); folding bars into the ore
  grid (rejected — conflates two balance pools with different accounting).

## R5. Furnace cleanup

- **Decision**: delete the sell-all footer button (`FurnaceScreen.tsx:226-234`)
  and the `sellTotal` computation (lines 52-59 — `heldRows` stays for the
  passive Bars display); delete the now-dead `.furn-sellall` CSS rules
  (`styles.css:2667-2686`). The engine `sellBars` reducer and the store
  `sellBars` action REMAIN — the Market Bars tab's "Sell everything" uses them.
- **Rationale**: FR-008 + owner design decision 4; deletion-over-addition
  (Principle X). US3 ordering: ships only after US1 (Market selling exists).
- **Alternatives considered**: hiding the button via CSS (rejected — dead UI +
  dead CSS left behind); removing the `sellBars` action (rejected — still used
  by Sell everything).

## R6. Save compatibility

- **Decision**: nothing to do. `state.mine.bars` ships in the v17 migration
  (029) and is optional-typed for graceful degradation (`model.ts:171-176`);
  reads use `bars ?? {}`. FR-010 is satisfied by not touching the schema.
- **Rationale**: owner decision 1 (no save migration). Verified in
  `engine/model.ts`, `engine/save/migrate.ts`, `engine/save/schema.ts`.

## R7. Testing

- **Decision**: extend `tests/unit/mining/sell-bars.test.ts` with per-type
  `sellBar` cases: (a) sells held × sellPrice to credits and zeroes ONLY that
  type; (b) other bar types + ore inventory untouched; (c) unknown barId →
  same-reference no-op; (d) zero holding → same-reference no-op; (e) existing
  `sellBars` sell-everything cases stay green. UI behavior is verified via the
  CI smoke/e2e surface already in the pipeline; no local test runs (owner
  policy) — local gates are `typecheck` + `lint`.
- **Rationale**: Constitution IV/X mandate the smallest runnable check for a
  money path; the file already exists (reuse, rung 2).