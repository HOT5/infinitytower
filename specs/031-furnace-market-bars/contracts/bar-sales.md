# Contract: Bar Sales (engine + store)

Extends the 029 bar-sales seam (`specs/029-smelting/contracts/furnace-engine.md`
§4). Pure reducers in `src/engine/furnace.ts`; dispatch in `src/state/store.ts`.

## §1. `sellBar(state, content, barId): MiningState` — NEW

Convert ONE bar type's entire holding to credits at its flat price.

- **Signature**: `(state: MiningState, content: MiningContent, barId: string) => MiningState`
- **Price**: `content.bars.find(b => b.id === barId).sellPrice` — flat Decimal;
  `state.market` is NEVER read; no settle step (clock-free, like all furnace
  reducers).
- **Success**: `credits' = credits + held × sellPrice`; `bars'[barId] = d(0)`;
  every other bar entry, `inventory`, `market`, `furnace` carried through
  unchanged (shallow-spread per the existing convention).
- **Rejects — return the SAME state reference** (store no-op convention):
  1. `barId` not in `content.bars`.
  2. `held(barId) = bars[barId] ?? d(0)` is `≤ d(0)`.
- **Scope guarantee (FR-005)**: no other bar type's holding changes; the ore
  inventory never changes.
- **Purity (Constitution IV)**: no `Date.now()`, no `Math.random()`, no I/O;
  same `(state, content, barId)` → identical output.

## §2. `sellBars(state, content): MiningState` — UNCHANGED

Kept exactly as in 029 §4 (sell everything; all authored ids cleared to
`d(0)`). The Market Bars tab's "Sell everything" dispatches the existing
`{ type: "sellBars" }` action — no new action for it.

## §3. Store actions (`src/state/store.ts`)

- **NEW**: `{ type: "sellBar"; barId: string }` → `sellBar(state, content, action.barId)`.
  No `settleMarket` call (flat prices — contrast the ore sells' settle-then-sell
  ordering, which exists only because ore prices are dynamic).
- **KEPT**: `{ type: "sellBars" }` → unchanged.
- **KEPT**: `{ type: "sellOre"; oreId }`, `{ type: "sellAll" }` → unchanged
  (SC-006: ore behavior identical).
- Same-reference reject propagates: UI re-render skip works as before.

## §4. Tests (CI-only; `tests/unit/mining/sell-bars.test.ts` extended)

1. Per-type sell: held 3 × price 45 → credits +135, that type `d(0)`, all
   other types and `inventory` reference-equal to before.
2. Unknown `barId` → `next === state`.
3. Zero holding → `next === state`.
4. Existing `sellBars` cases remain green (regression).