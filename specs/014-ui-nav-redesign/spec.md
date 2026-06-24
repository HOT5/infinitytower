# Feature Specification: UI Navigation Redesign

**Feature Branch**: `014-ui-nav-redesign`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "UI Navigation Redesign — left sidebar nav with Mine, Inventory, Equipment, Market screens; fix Depleted button overflow"

## Overview

The current game renders all panels on a single screen — vein, pickaxes, inventory, market, and swing button — in a multi-row grid that overflows the fixed 1280×720 stage. This causes the Mine/Depleted button to be cut off below the visible area, making the game unplayable once a vein depletes. 

This spec replaces the single-screen layout with a **sidebar-navigated multi-screen shell**: a persistent left sidebar lets the player switch between four dedicated screens (Mine, Inventory, Equipment, Market). Each screen shows only the content relevant to it, eliminating the overflow and giving every panel the room it needs.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Sidebar Navigation Shell (Priority: P1)

The player opens the game and sees a persistent vertical navigation sidebar on the left side of the stage. The sidebar contains four labelled entries: **Mine**, **Inventory**, **Equipment**, and **Market**. The Mine screen is active by default. The active entry is visually distinguished from the others. Tapping any entry immediately switches the main content area to that screen. Only one screen is visible at a time.

**Why this priority**: The sidebar is the structural change that makes all other screens reachable. Without it, no other story can be tested. It is the backbone of the redesign.

**Independent Test**: Load the game. Verify the sidebar is present with four entries. Tap each entry in turn and confirm the main content area changes to show only that screen's content, with the tapped entry highlighted as active.

**Acceptance Scenarios**:

1. **Given** the game loads, **When** the player views the stage, **Then** a vertical sidebar with four labelled entries (Mine, Inventory, Equipment, Market) is visible on the left, and the Mine entry is highlighted as active.
2. **Given** the sidebar is visible, **When** the player taps "Inventory", **Then** the main content area displays the Inventory screen and the Inventory sidebar entry becomes active.
3. **Given** the player is on the Market screen, **When** the player taps "Mine", **Then** the Mine screen is displayed and the Mine entry becomes active.
4. **Given** any screen is active, **When** the player taps the currently-active sidebar entry, **Then** nothing changes (the current screen remains visible).

---

### User Story 2 — Mine Screen with Visible Depleted State (Priority: P1)

The Mine screen shows the active ore vein (with its per-channel progress display and resource counts) and a large, prominent **Mine** button. When the vein is depleted, the Mine button is replaced or visually replaced by a **Depleted** indicator that is fully within the visible stage bounds — not cut off or hidden below the fold. Returning to this screen after the vein regenerates shows the Mine button again.

**Why this priority**: The depleted-button overflow is a gameplay-breaking bug. A player who hits a depleted vein cannot see the state indicator and cannot understand what to do. Fixing this is equally critical to adding the sidebar, and the two stories together constitute the minimum releasable state.

**Independent Test**: Mine until the vein depletes. Verify the Depleted indicator is fully visible within the game window, with no scrolling or clipping required to see it. Swing (triggering regen) and verify the Mine button reappears.

**Acceptance Scenarios**:

1. **Given** the Mine screen is active and the vein has ore remaining, **When** the player views it, **Then** a prominent Mine button is visible and enabled within the stage bounds.
2. **Given** the vein is depleted, **When** the Mine screen is visible, **Then** the Mine button is replaced by a Depleted state indicator that is fully within the stage bounds (no overflow, no scrolling required).
3. **Given** the Depleted indicator is showing, **When** the player taps it (triggering a regen swing), **Then** the vein regenerates and the Mine button reappears as active.
4. **Given** the Mine screen is active, **When** the player taps Mine, **Then** the swing executes, the vein progress updates, and the yield float-pop appears as before.

---

### User Story 3 — Inventory Screen (Priority: P2)

The Inventory screen is a dedicated view showing the player's current ore holdings — one row per ore type (copper, tin, iron ore) with the current quantity for each. The player navigates to it via the sidebar.

**Why this priority**: Inventory information is useful but not urgent during normal gameplay. The player can mine and sell without needing it constantly visible. It earns P2 — valuable, but the game is playable without it in its own screen as long as the top-bar tally still shows aggregate counts.

**Independent Test**: Mine several swings, then tap "Inventory" in the sidebar. Verify per-channel ore counts match what was collected. Sell all ore, return to Inventory, and verify counts are now zero.

**Acceptance Scenarios**:

1. **Given** the player has collected ore, **When** they navigate to the Inventory screen, **Then** each ore type is listed with its current quantity.
2. **Given** all ore has been sold, **When** the player views the Inventory screen, **Then** all counts display as zero.
3. **Given** the Inventory screen is open, **When** a swing is performed on the Mine screen and the player returns to Inventory, **Then** the relevant channel's count has increased by the yield amount.

---

### User Story 4 — Equipment Screen (Priority: P2)

The Equipment screen (formerly "Pickaxes") is a dedicated view listing all pickaxe tiers. For each tier the player can see: the tier name, its yield range, whether it is currently equipped, and a buy button (if the next upgrade is affordable). The screen title is "Equipment" (the sidebar label and the screen heading both read "Equipment").

**Why this priority**: Pickaxe upgrades are a progression mechanic but are purchased infrequently. They do not need to share the Mine screen's limited space. P2 alongside Inventory — both are informational/transactional panels that the player visits deliberately.

**Independent Test**: Navigate to the Equipment screen. Verify all pickaxe tiers are listed and the equipped tier is marked. Earn enough credits, return to Equipment, and verify the Buy button is now enabled. Tap Buy and verify the next tier becomes equipped.

**Acceptance Scenarios**:

1. **Given** the Equipment screen is open, **When** the player views it, **Then** all pickaxe tiers are listed, the equipped tier is visually distinguished, and locked (unaffordable) tiers are shown as unavailable.
2. **Given** the player has enough credits for the next tier, **When** they tap Buy on the Equipment screen, **Then** the next tier becomes equipped and the buy button updates accordingly.
3. **Given** the player cannot afford the next tier, **When** they view the Equipment screen, **Then** the Buy button is visible but disabled (not hidden).

---

### User Story 5 — Market Screen (Priority: P2)

The Market screen is a dedicated view showing current ore prices per channel, the countdown timer to the next price update, and a **Sell All** button that converts all held ore to credits at current prices. When no ore is held, the Sell All button is disabled.

**Why this priority**: The Market is visited deliberately — after accumulating ore — not constantly. Separating it from the Mine screen removes clutter during active mining and gives the market panel enough space to display clearly.

**Independent Test**: Accumulate ore, navigate to Market, verify prices and countdown are displayed. Tap Sell All, verify credits increase by the correct amount and ore counts drop to zero. Return immediately — verify the Sell All button is now disabled.

**Acceptance Scenarios**:

1. **Given** the player navigates to the Market screen, **When** they view it, **Then** per-channel current prices and the countdown to the next price update are visible.
2. **Given** the player holds ore, **When** they tap Sell All, **Then** credits increase by the sum of (quantity × price) for each channel, and all ore counts drop to zero.
3. **Given** the player holds no ore, **When** they view the Market screen, **Then** the Sell All button is visible but disabled.
4. **Given** the player is on the Market screen, **When** the countdown reaches zero, **Then** prices update and the countdown resets as it does today (existing market tick behaviour is unchanged).

---

### Edge Cases

- What happens when the player is on the Market screen and the vein depletes on an automatic (future auto-swing) swing? The Mine screen's Depleted indicator is irrelevant — the player is not on the Mine screen. When they navigate back to Mine, the Depleted state is shown correctly.
- What happens when the player navigates away from the Market screen mid-countdown? The countdown continues running in the background; prices update at the correct time regardless of which screen is visible.
- What happens if a player has zero ore and taps "Sell All"? The button is disabled; no action fires.
- What happens when the stage is viewed in portrait orientation on a narrow device? The existing landscape-only hint is shown (feature 008 behaviour preserved); no sidebar-specific layout change is needed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The game shell MUST display a persistent vertical sidebar navigation on the left side of the stage at all times, regardless of which screen is active.
- **FR-002**: The sidebar MUST contain exactly four navigation entries: Mine, Inventory, Equipment, and Market — in that order, top to bottom.
- **FR-003**: Each sidebar entry MUST display a label; an accompanying icon is strongly recommended but not mandatory.
- **FR-004**: The sidebar MUST visually distinguish the currently active screen's entry from the inactive entries.
- **FR-005**: Tapping a sidebar entry MUST switch the main content area to the corresponding screen immediately, with no animation delay blocking interaction.
- **FR-006**: The Mine screen MUST display the active ore vein's per-channel progress and resource counts, and a prominent Mine action button.
- **FR-007**: The Mine screen MUST display the Depleted state indicator fully within the visible stage bounds when the vein is depleted; the indicator MUST NOT overflow, clip, or require scrolling to see.
- **FR-008**: The Depleted state MUST replace or disable the Mine button — both cannot be simultaneously active. When the vein is depleted, only the Depleted indicator is interactive (triggering regen); when ore remains, only the Mine button is active.
- **FR-009**: The Inventory screen MUST display the player's current quantity of each ore type.
- **FR-010**: The Equipment screen MUST display all pickaxe tiers with their names, yield ranges, equipped status, and a Buy button (enabled when affordable, disabled when not, absent for the starter tier with no cost).
- **FR-011**: The Equipment screen heading and the sidebar label for this screen MUST both read "Equipment" (not "Pickaxes").
- **FR-012**: The Market screen MUST display current per-channel ore prices, the countdown to the next market price update, and a Sell All button.
- **FR-013**: The Sell All button on the Market screen MUST be disabled when the player holds no ore.
- **FR-014**: Only one screen MUST be visible in the main content area at any given time.
- **FR-015**: The existing top-bar (mine name, credit/ore tally, settings gear) MUST remain visible across all screens.
- **FR-016**: The existing market tick behaviour (prices update when the countdown reaches zero, offline-inclusive settlement) MUST be preserved unchanged.
- **FR-017**: The default screen on game load MUST be the Mine screen.

### Key Entities

- **Navigation State**: Which of the four screens (Mine, Inventory, Equipment, Market) is currently active. This is ephemeral UI state — it does not need to be persisted to the save file.
- **Screen**: A self-contained view (Mine, Inventory, Equipment, Market) rendered in the main content area. Each screen renders only the content relevant to it.
- **Sidebar**: Persistent left-side navigation strip containing the four screen entries.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The Mine button and Depleted indicator are fully within the stage bounds at all times — no clipping, overflow, or scroll required to interact with either.
- **SC-002**: A player can navigate from any screen to any other screen in a single tap.
- **SC-003**: All four gameplay actions — mine a swing, view inventory, buy a pickaxe upgrade, sell all ore — remain reachable and functional after the redesign.
- **SC-004**: The Mine screen contains only vein information and the mine/depleted action — no pickaxe list, no inventory rows, no market prices visible on the Mine screen.
- **SC-005**: The Equipment screen is labelled "Equipment" in both the sidebar and the screen heading (the word "Pickaxes" is removed from player-facing text).
- **SC-006**: The existing save data, market countdown, and all gameplay logic (swing resolver, sell calculation, pickaxe chain) continue to work correctly after the layout change — no regression in functionality.

## Assumptions

- The fixed 1280×720 stage (feature 008) is preserved unchanged. The sidebar occupies a fixed-width column within the stage; the main content area takes the remaining width.
- The sidebar is purely UI navigation state — it does not need to be saved to the player's save file. On reload, the game always opens to the Mine screen.
- The top-bar (mine name, per-channel tally chips, settings gear) remains in place above both the sidebar and the main content area, as it is today.
- The per-channel ore tally chips in the top-bar (cr · cu · tn · fe) remain present as a persistent glanceable summary — the player does not need to navigate to Inventory just to see their current ore totals.
- Icons in the sidebar are desirable for scannability but may be deferred to a follow-up polish pass if they add significant implementation effort; labels alone are sufficient to satisfy this spec.
- The landscape-rotation hint (feature 008 FR-025) is preserved on narrow portrait viewports; no sidebar-specific responsive behaviour is introduced.
- The market countdown continues running in the background regardless of which screen is currently visible; the timer does not pause when the player navigates away from the Market screen.
