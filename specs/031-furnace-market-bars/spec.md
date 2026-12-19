# Feature Specification: Furnace Bars in Inventory + Market Bars Tab

**Feature Branch**: `031-furnace-market-bars`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "031 Furnace bars (HOT-15): bars produced by the furnace must be visible to the player and sellable from the market. Owner-approved design: (1) bars appear in the Inventory alongside ores — keep the separate bars balance, no save migration, no backpack capacity; (2) the Market gets two tabs — Ores (current list untouched) and Bars (rows: held, price, per-bar Sell, Sell everything); (3) bar prices stay flat (fixed per-bar price); (4) the Furnace screen loses its sell-all button."

## User Scenarios & Testing

### User Story 1 - Sell bars from the Market (Priority: P1)

After smelting ore into bars, the player opens the Market and sells bars — either every held bar of one bar type, or all held bars at once — at the fixed price shown for each type.

**Why this priority**: Selling is the economic payoff of smelting. Consolidating it in the Market gives the player one place to turn production into credits, and flat bar prices keep the payoff predictable (no market walk on bars).

**Independent Test**: Smelt one batch to completion, open Market → Bars tab, sell that bar type, and verify credits rose by held × fixed price and the held amount dropped to zero. Works without the inventory display or furnace changes.

**Acceptance Scenarios**:

1. **Given** held bars of one type, **When** the player uses that row's Sell, **Then** every held bar of that type converts to credits at the fixed price, that type's held amount becomes zero, and all other bar types and the ore inventory are untouched.
2. **Given** held bars of several types, **When** the player uses Sell everything, **Then** all held bars of every type convert to credits at their fixed prices and every bar holding becomes zero.
3. **Given** no bars held anywhere, **When** the player opens the Bars tab, **Then** every Sell control is disabled and no sale can occur.
4. **Given** flat bar prices, **When** market price ticks elapse, **Then** bar prices do not change.

---

### User Story 2 - Bars visible in the Inventory (Priority: P2)

Bars produced by the furnace appear in the player's inventory alongside ores, so the player can see what they hold without opening the Furnace or the Market.

**Why this priority**: Bars were previously visible only on the Furnace screen. The Inventory is where the player checks holdings; bars must not consume backpack capacity (owner-approved).

**Independent Test**: Complete a smelt batch, open the Inventory screen, and verify a bar entry with the correct held amount appears while the backpack used/capacity figures stay unchanged.

**Acceptance Scenarios**:

1. **Given** completed smelts that produced bars, **When** the player opens the Inventory, **Then** every bar type with held > 0 is listed alongside ores with its name and held amount.
2. **Given** bars held, **When** the Inventory shows backpack usage, **Then** bars contribute nothing to the used/capacity figures (ore-only accounting).
3. **Given** no bars held, **When** the player opens the Inventory, **Then** no bar entries appear and the ore listing is unchanged.

---

### User Story 3 - Furnace stops selling (Priority: P3)

The Furnace screen loses its sell-all-bars control and becomes a pure production view (queue, recipes, passive held-bars display).

**Why this priority**: With selling consolidated in the Market (US1), a second selling path on the Furnace is redundant. This story requires US1 to exist first — removing the furnace control before Market selling exists would take selling away.

**Independent Test**: With US1 shipped, open the Furnace screen and verify no sell-all-bars control remains while queue, recipe list, and the held-bars display still behave as before.

**Acceptance Scenarios**:

1. **Given** the Furnace screen, **When** it renders, **Then** no bar-selling control exists anywhere on it.
2. **Given** queued or running batches, **When** the Furnace screen renders, **Then** queue progress, the recipe list, and the held-bars display are unchanged.

---

### Edge Cases

- **Zero held for a type**: its per-type Sell is disabled; Sell everything is disabled when nothing is held anywhere.
- **Research-gated bar types** (gold, redstone): listed with held = 0 until their recipe is researched and smelted — consistent with the Ores tab listing every ore regardless of discovery.
- **Existing saves with bar holdings**: load unchanged; holdings preserved exactly (no migration).
- **Bars and ores sold in the same session**: selling bars never touches the ore inventory, ore prices, or market settlement state.
- **Offline / clock regression**: bar holdings do not change over time; selling is instant at fixed prices, so no settlement ordering is involved.
- **Tab switching**: switching between Ores and Bars changes nothing about ore prices, ore holdings, or the Ores tab behavior.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Inventory screen MUST list every bar type with held > 0 alongside ores, showing its display name and held amount.
- **FR-002**: Bar holdings MUST NOT count toward backpack capacity (used/capacity stay ore-only), and the save schema MUST NOT change for bars.
- **FR-003**: The Market screen MUST offer two tabs — Ores and Bars — with the Ores tab behaving exactly as before this feature.
- **FR-004**: The Bars tab MUST list every bar type defined in content; each row shows the held amount, the fixed price per bar, and a per-type Sell action, plus one Sell-everything action for the tab.
- **FR-005**: A per-type Sell MUST convert every held bar of that type to credits at its fixed price and zero that type's holding; it MUST NOT touch other bar types or the ore inventory.
- **FR-006**: Sell everything MUST convert every held bar of every type to credits at fixed prices and zero all bar holdings.
- **FR-007**: Bar prices MUST be the fixed per-bar price defined for the bar type; they MUST NOT vary with market ticks or any market settlement.
- **FR-008**: The Furnace screen MUST NOT offer any bar-selling control; its queue, recipe list, and held-bars display remain.
- **FR-009**: Any bar-selling action with nothing held MUST be a no-op (no credit change) and its control MUST be disabled.
- **FR-010**: Existing player saves MUST load without migration, preserving bar holdings exactly.

### Key Entities

- **Bar type**: a defined bar with a stable id, a display name, and a fixed sell price per bar (owner-approved flat pricing).
- **Bar holdings**: per-bar-type balances produced by completed smelts; kept separate from the ore inventory; not subject to backpack capacity.
- **Market tab**: one of the two selling surfaces — Ores (dynamic market prices, unchanged) or Bars (flat prices).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player with completed smelts can sell their bars from the Market in at most three interactions (open Market, switch to the Bars tab, press Sell / Sell everything).
- **SC-002**: After any bar sale, credits increase by exactly Σ(held × fixed price) over the sold scope, and the sold holdings read zero.
- **SC-003**: Within one Inventory-screen visit after a batch completes, every bar type with held > 0 is visible with its correct amount.
- **SC-004**: The Furnace screen offers zero bar-selling controls while its queue, recipe list, and held-bars display behave as before.
- **SC-005**: 100% of existing saves load without migration errors, with bar holdings preserved exactly.
- **SC-006**: Ore market behavior is unchanged: ore prices, per-ore selling, and ore sell-all produce identical results to before this feature.

## Assumptions

- The owner-approved design says the Bars tab has "8 rows", while content currently defines 9 bar types; the row count is treated as content-driven (one row per defined bar type — currently 9), never hardcoded.
- "Per-bar Sell" sells the entire held balance of that bar type (mirroring the Ores tab's per-ore Sell); selling a quantity of 1 is out of scope.
- Research-gated bar types (gold, redstone) appear in the Bars tab with held = 0 until smelted, mirroring the Ores tab listing every ore regardless of discovery.
- The Furnace screen's passive held-bars display stays; the design removes only its sell-all control. Removing the display later is a separate decision.
- No save migration and no backpack-capacity accounting for bars — both explicitly owner-approved in the HOT-15 design.
- Bar prices stay flat (the fixed per-bar price); dynamic bar pricing is out of scope.