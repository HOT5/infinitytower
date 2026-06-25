# Feature Specification: Equipment UI Polish

**Feature Branch**: `019-equipment-ui`

**Created**: 2026-06-24

**Status**: Draft

**Input**: User description: "Polish the existing Equipment screen (pickaxe upgrade panel) — visual/informational only. No new mechanics, no new equipment categories, no save schema change."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Read tier rank at a glance (Priority: P1)

A returning player opens the Equipment screen and instantly sees where the equipped pickaxe sits on the ladder and how many tiers remain, without parsing tier names or thresholds.

**Why this priority**: This is the everyday reason the screen is opened. Without an at-a-glance rank, every visit costs a moment of re-orientation.

**Independent Test**: Open Equipment screen with any save; the equipped row is visually distinguished and every row carries a tier-rank indicator (number badge, star count, or coloured accent reflecting its position from starter to max). Pass = a new player can identify the equipped tier and the next tier in under 2 seconds without reading names.

**Acceptance Scenarios**:

1. **Given** the player has the starter pickaxe equipped, **When** they open the Equipment screen, **Then** the starter row shows the lowest-rank indicator and every higher tier shows a strictly higher rank indicator.
2. **Given** the player has an upgraded pickaxe equipped, **When** they open the Equipment screen, **Then** the equipped row is visibly highlighted and the rank indicator matches its tier ordinal.

---

### User Story 2 — See what the next upgrade actually changes (Priority: P1)

Before spending credits, the player wants to know what improves: how much more yield per swing, and which new hardness/density tiers unlock.

**Why this priority**: Upgrades are the primary economic decision on this screen. Showing the delta turns an abstract cost into an informed choice.

**Independent Test**: With the player one tier below max and unable-or-able to afford the next, the buyable next-tier row displays the yield-range delta and threshold delta against the currently equipped tier. Locked tiers (further than next-up) show no delta. Pass = the displayed deltas equal `next - current` from authored content.

**Acceptance Scenarios**:

1. **Given** the equipped tier yields 1–3/swing and the next yields 3–6/swing, **When** the player views the next-tier row, **Then** the row shows a yield delta of `+2–+3/swing` (or equivalent unambiguous format).
2. **Given** the equipped tier caps at H1/D1 and the next caps at H2/D1, **When** the player views the next-tier row, **Then** the row shows a threshold change for hardness (e.g. `H1 → H2`) and no change for density.
3. **Given** a tier two steps ahead of the equipped tier, **When** the player views that row, **Then** no delta is shown (it is not the immediate next-up).

---

### User Story 3 — Read thresholds in plain language (Priority: P2)

Players who don't remember the H/D coding system can still understand what each pickaxe can mine.

**Why this priority**: Lowers the learning curve for new and returning players. The current `H1/D1` shorthand is opaque to anyone who hasn't memorised the coding.

**Independent Test**: Every tier row shows a human-readable label for its hardness and density caps (e.g. "Soft / Loose", "Hard / Dense"). The raw code may remain visible as a smaller secondary label, but the primary label is words. Pass = labels match a single authored mapping in content; no per-component magic strings.

**Acceptance Scenarios**:

1. **Given** a pickaxe with `maxHardnessTier=1` and `maxDensityTier=1`, **When** its row renders, **Then** the threshold area shows the human label for tier 1 hardness and tier 1 density.
2. **Given** the content file changes the human label for a tier, **When** the screen re-renders, **Then** the new label appears everywhere with no other code changes.

---

### User Story 4 — Track progress toward affording the next tier (Priority: P2)

When the player can't yet afford the next upgrade, they want to see how close they are without doing the math.

**Why this priority**: Turns the "Buy" button from a binary affordance into a goal post, reinforcing the core loop. Secondary because the existing disabled state already communicates affordability, just less motivationally.

**Independent Test**: When the player's credits are below the next-tier cost, the next-tier row shows a progress indicator (bar or fraction) of `currentCredits / cost`. When credits meet or exceed cost, the indicator is replaced by the active Buy affordance. Pass = the indicator value equals `min(1, credits/cost)`.

**Acceptance Scenarios**:

1. **Given** the next-tier cost is 100 credits and the player holds 60, **When** the row renders, **Then** the progress indicator reflects ~60% and the Buy button remains disabled.
2. **Given** the player holds enough credits, **When** the row renders, **Then** the progress indicator is hidden (or full) and the Buy button is enabled.

---

### User Story 5 — Distinguish "locked" from "can't afford" (Priority: P3)

A tier the player hasn't reached in the upgrade chain looks visibly different from a tier they could buy if they had more credits.

**Why this priority**: The current UI treats both as a generic "disabled" state. Distinguishing them avoids the frustration of saving credits for a tier that wouldn't actually be the next purchase.

**Independent Test**: Two non-equipped rows: one with `prereqTierId !== equipped` (locked by chain), one with `prereqTierId === equipped` but insufficient credits (unaffordable). Each gets a visually distinct treatment. Pass = a screenshot review can tell them apart without reading text.

**Acceptance Scenarios**:

1. **Given** the player has the starter pickaxe equipped, **When** they view the third-tier row, **Then** it is rendered in a clearly "locked" style with no Buy button or progress indicator and a lock affordance.
2. **Given** the next-up tier is unaffordable, **When** that row renders, **Then** it shows the progress indicator and a disabled-but-tappable-looking Buy button — not the locked treatment.

---

### Edge Cases

- Player at the highest tier (no next-up): the equipped row shows "Max tier" and no further rows show buy/progress affordances.
- A content update adds a new tier between two existing ones: the rank indicator and "next tier" wiring derive from the chain, not from index, so the indicator order remains correct.
- Zero credits: progress indicator reads 0% and the disabled Buy is visible; no error or empty state needed.
- A tier with identical caps to the current equipped (no threshold change): the threshold delta area is omitted on that row; the yield delta still renders.
- Viewport is fixed 1280×720 — the polished row must not exceed the existing row height envelope, so the screen still shows the full ladder without scroll for the current shipped tier count.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Each pickaxe row MUST display a tier-rank indicator whose visual ordering matches the upgrade chain order (starter is lowest, terminal tier is highest).
- **FR-002**: The currently equipped row MUST be visually distinguishable from all other rows on the screen.
- **FR-003**: The row representing the immediate next-up tier MUST display the yield-range delta against the equipped tier when that delta is non-zero.
- **FR-004**: The row representing the immediate next-up tier MUST display the threshold delta (hardness and/or density) against the equipped tier when at least one threshold changes.
- **FR-005**: Rows that are NOT the immediate next-up tier MUST NOT display delta information.
- **FR-006**: Every row MUST display human-readable labels for its hardness and density caps as the primary threshold text.
- **FR-007**: The human-readable threshold labels MUST be authored in `src/content/mining.ts` (or sibling content file) as a single source of truth — no per-component string literals for these labels.
- **FR-008**: When the player's credit balance is below the immediate next-up tier's cost, that row MUST display a progress indicator representing `min(1, credits / cost)`.
- **FR-009**: When the player's credit balance is at or above the immediate next-up tier's cost, the progress indicator MUST NOT compete visually with the active Buy affordance.
- **FR-010**: Rows that are locked by the upgrade chain (their prereq is not the currently equipped tier) MUST be rendered in a treatment visually distinct from "next-up but unaffordable" rows, and MUST NOT show Buy or progress affordances.
- **FR-011**: The screen MUST continue to fit within the 1280×720 fixed viewport with no horizontal or vertical scrollbar at the current shipped tier count.
- **FR-012**: All existing Equipment-screen behaviours (Buy dispatches the existing `buyUpgrade` action; the equipped tag remains; the active-mine band remains) MUST be preserved.
- **FR-013**: The engine, store, and save schema MUST NOT change as part of this feature.

### Key Entities

- **Pickaxe tier**: An authored entry in `src/content/mining.ts` describing a pickaxe — display name, prereq tier id, upgrade cost, yield range, and hardness/density caps. Already exists; extended only by *labels* keyed by cap tier (no per-pickaxe new fields required if a shared lookup is used).
- **Threshold label set**: A new authored mapping from `hardnessTier → human label` and `densityTier → human label`, scoped large enough to cover every shipped tier value.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A returning player can identify the equipped tier and the next available tier within 2 seconds of opening the Equipment screen, measured by informal usability check on the dev build.
- **SC-002**: 100% of the rendered threshold labels on the Equipment screen are human-readable words sourced from authored content (no `H1`/`D1`-style codes as primary text).
- **SC-003**: For the immediate next-up tier, the displayed yield delta and threshold delta exactly match the arithmetic difference between the next and equipped authored values in every reachable game state.
- **SC-004**: The Equipment screen renders without scrollbars at 1280×720 for every reachable combination of equipped tier and credit balance in the current shipped content.
- **SC-005**: Existing automated test suite remains green (75/75 tests) after the change; any new assertion is additive, not replacing existing coverage.

## Assumptions

- The polish is purely presentational: no new player actions, no new save fields, no new content categories beyond label strings.
- The existing `buyUpgrade` engine action and the existing pickaxe content schema are sufficient — the screen will derive everything it shows from current `MiningState` and content.
- The threshold label set covers every hardness/density tier value used by shipped content as of save schema v6; future tiers will require extending the same authored map.
- The fixed 1280×720 viewport remains the design target; no responsive breakpoints are introduced.
- "Visual tier indicator" can be any single-glance cue (number badge, star count, ramp colour) — the spec does not pick one; the design step does.
