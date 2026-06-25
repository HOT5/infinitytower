# Feature Specification: Individual Resource Selling

**Feature Branch**: `019-individual-resource-sell`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "add feature to individually sell mined resources"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sell a Single Ore Type (Priority: P1)

The player has multiple ore types in their stash and wants to sell only one of them — for instance, selling all their Copper while holding Iron Ore for later. They click a sell button on the Copper card in the market and receive credits for only that ore.

**Why this priority**: Core value of the feature. Without this, the feature doesn't exist. Every other story builds on this interaction.

**Independent Test**: Navigate to Market screen with at least two ore types in stash. Click sell on one ore type. Only that type's balance goes to zero; others are unchanged; credits increase by (quantity × current price).

**Acceptance Scenarios**:

1. **Given** the player has 50 Copper and 30 Iron Ore in stash, **When** they click "Sell" on the Copper card, **Then** their Copper balance drops to 0, Iron Ore balance stays at 30, and credits increase by `50 × copper_price`.
2. **Given** an ore card has zero stock, **When** the player views the market, **Then** the per-ore sell button for that ore is disabled (or hidden).
3. **Given** the player clicks "Sell" on a specific ore, **When** the sale completes, **Then** the payout is calculated at the current market price for that ore at the moment of the click.

---

### User Story 2 - Sell All Remains Available (Priority: P2)

The "Sell All" button continues to function as before, selling every ore type in the stash in one click. Individual sell buttons coexist with it.

**Why this priority**: Regression prevention. The fast-path workflow must not break.

**Independent Test**: With stash containing multiple ore types, click "Sell All". All balances drop to 0 and credits reflect the full combined payout.

**Acceptance Scenarios**:

1. **Given** stash has Copper, Iron Ore, and Silver, **When** the player clicks "Sell All", **Then** all three balances go to 0 and credits increase by the sum of all payouts.
2. **Given** some individual sells have already been made, **When** "Sell All" is clicked, **Then** only remaining stash items are sold.

---

### Edge Cases

- What happens when a player clicks sell on an ore whose stock becomes zero mid-animation? No credits awarded for zero quantity; button must re-disable immediately.
- What happens if market prices update while the player is looking at the screen? The displayed price and the sell price are always the current market price at click time — no stale price used.
- What if the stash has a very large Decimal quantity? Payout must use Decimal arithmetic throughout; no precision loss.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each ore card in the market grid MUST display a per-ore sell button when that ore's stash balance is greater than zero.
- **FR-002**: Clicking a per-ore sell button MUST sell the player's entire stash of that ore at the current market price, converting it to credits.
- **FR-003**: Per-ore sell buttons MUST be disabled (or absent) when the ore's stash balance is zero.
- **FR-004**: The "Sell All" button MUST remain functional and continue to sell all stash ores at their respective current prices in one action.
- **FR-005**: The per-ore sell payout MUST use the same Decimal arithmetic path as "Sell All" — no native number arithmetic for credits.
- **FR-006**: After a per-ore sell, the market display MUST reflect the updated stash balance and updated total credits without a full page reload.

### Key Entities

- **OreType**: The ore being sold; identified by `id`; has a current market price in `market.prices[id]`.
- **Inventory**: `Record<string, Decimal>` stash balances; mutated by sell actions.
- **Credits**: Player's currency (`Decimal`); increases by `quantity × price` per sell.
- **SellAction**: A new engine action `{ kind: "sell-ore"; oreId: string }` (or reuse of sell-all logic scoped to one ore).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player can sell a single ore type in one click from the market screen.
- **SC-002**: Selling one ore type does not affect any other ore type's stash balance.
- **SC-003**: Payout for a per-ore sell exactly equals `floor(quantity × price)` expressed in credits, matching the precision of the existing sell-all path.
- **SC-004**: The "Sell All" flow produces the same credit total whether done in one click or by clicking each ore individually in sequence (given prices do not change between clicks).
- **SC-005**: Buttons for zero-stock ores are disabled; no zero-value sells can be triggered.

## Assumptions

- The per-ore sell action sells the player's **full** quantity of that ore in one click; no partial-quantity input is in scope for this story.
- The feature is scoped to the existing Market screen; no new screens or panels are added.
- Market prices are not affected by the act of selling (no supply/demand simulation in this story).
- The existing `onSellAll` dispatch path in the store will inform the pattern for the new per-ore sell dispatch; the implementation can reuse that logic scoped to a single ore ID.
