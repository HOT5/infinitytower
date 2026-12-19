# Feature Specification: Pickaxe Repair Discoverability UX Fix

**Feature Branch**: `037-pickaxe-repair-ux`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "Pickaxe repair discoverability UX fix — Item 47. Owner reported 'It doesn't seem that I can repair my pickaxe'. Investigation (Item 47 findings) confirmed the repair feature exists and works correctly; this is a discoverability/feedback gap. Minimal scope: (1) show equipped-pickaxe wear on the Mine screen next to the pickaxe name; (2) on the Equipment screen keep the Repair control always visible for owned tools (disabled when durability is full or materials are short) and show the material requirement (have/need) beside it, mirroring the Craft card pattern. No engine/economy changes."

## Problem Statement

The player reported: "It doesn't seem that I can repair my pickaxe." Investigation established that repair works end to end, but is effectively invisible:

1. The Mine screen — where the player actually plays — shows the equipped pickaxe's name but no durability or repair signal at all.
2. The Repair control on the Equipment screen only appears after durability drops below maximum (first player swing with the starter pickaxe: 1 point worn per swing out of 200), and nothing warns the player until the worn band (below 25% durability) already penalizes yield. A player who idles on auto-miners — which deliberately do not wear tools — never sees the control at all.
3. When repair materials are short (e.g. the Wooden Pickaxe needs 5 lignite), the control is greyed out with no stated reason — unlike the Craft card, which shows the have/need materials. A click that silently does nothing reads as "I can't repair it".

This feature closes those three gaps with presentation-only changes. Wear mechanics, repair costs, the repair outcome rules, and persistence are already correct and MUST NOT change.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See pickaxe wear where I play (Priority: P1)

As a player swinging my pickaxe at a vein, I want to see the equipped pickaxe's durability state right on the Mine screen, next to the pickaxe name, so I know when my tool is wearing down without hunting through menus.

**Why this priority**: This is the gap that directly produced the owner's report — the main play screen carries zero wear signal, so the player never learns the pickaxe can wear or be repaired.

**Independent Test**: Equip a pickaxe, swing at a vein, and confirm the Mine screen shows the pickaxe's durability state changing with wear; delivering just this story already tells the player "my tool wears" while they play.

**Acceptance Scenarios**:

1. **Given** a pickaxe is equipped and the Mine screen is open, **When** the screen renders, **Then** a compact durability state for the equipped pickaxe is visible next to the pickaxe name (visible even at full durability, so the player learns the tool has durability).
2. **Given** the equipped pickaxe has taken wear (durability below its maximum), **When** the Mine screen renders, **Then** the durability state visibly indicates the worn condition (distinct from the full state).
3. **Given** the equipped pickaxe is at full durability, **When** the Mine screen renders, **Then** the durability state shows the full condition and raises no warning.
4. **Given** the player swings at a vein, **When** the swing resolves, **Then** the displayed durability reflects the wear just applied (1 point per player swing for the starter tier) without a page reload.
5. **Given** only auto-miners are operating, **When** ore is produced, **Then** the displayed equipped-pickaxe durability does not change (auto-miners deliberately do not wear tools).

---

### User Story 2 - Understand and use repair on the Equipment screen (Priority: P2)

As a player with a worn pickaxe, I want the Equipment screen to always show me a Repair control for each owned pickaxe, with the exact material requirement visible, so I can tell at a glance whether I can repair it and what I need to gather.

**Why this priority**: The repair action itself already works; this story fixes its discoverability (control hidden until first wear) and its silent failure (disabled with no stated reason), turning "I can't repair it" into "I know exactly what repair needs".

**Independent Test**: Own a pickaxe, open the Equipment screen, and confirm the Repair control is visible in every durability/material state, with the material have/need requirement shown and the disabled reason legible; delivering just this story already makes repair fully discoverable and self-explanatory.

**Acceptance Scenarios**:

1. **Given** I own one or more pickaxes, **When** the Equipment screen renders, **Then** every owned pickaxe shows its durability state and a Repair control — regardless of whether durability is full or worn.
2. **Given** an owned pickaxe is at full durability, **When** the Equipment screen renders, **Then** its Repair control is visible but disabled, and the durability state communicates that there is nothing to repair.
3. **Given** an owned pickaxe is worn and I hold enough repair materials, **When** the Equipment screen renders, **Then** its Repair control is enabled and the material requirement (have/need, e.g. "lignite 5/5") is shown beside it.
4. **Given** an owned pickaxe is worn and I hold fewer materials than required, **When** the Equipment screen renders, **Then** its Repair control is visible but disabled, and the material row shows the have/need counts so the shortfall is explicit — the player can see what is missing without clicking.
5. **Given** an owned worn pickaxe with enough materials, **When** I activate its Repair control, **Then** durability is restored to maximum and the repair cost is consumed exactly as it works today (unchanged repair rules: full restore, flat cost, reject paths consume nothing).
6. **Given** I own several pickaxes at different durability levels, **When** the Equipment screen renders, **Then** each owned pickaxe's card shows its own durability state, repair requirement, and control state independently.

---

### Edge Cases

- **Durability at maximum**: no wear warning anywhere; Repair control visible but disabled with a "nothing to repair" state (US2 scenario 2).
- **Materials short**: Repair control disabled but the have/need row still renders; clicking does nothing and consumes nothing (existing reject behavior, unchanged).
- **Very low durability (below the 25% worn band)**: the existing yield penalty applies exactly as today; the new displays must not change penalty behavior, and the Mine-screen wear indication should at minimum reflect the worn state (escalated styling is a design decision for the plan step's frontend-design gate).
- **Auto-miner-only sessions**: durability never changes; the Mine-screen display stays at its current value (no false wear signal).
- **Save/load**: durability values persist across sessions (save v19); displays must reflect the persisted value on load, including a partially worn pickaxe carried over from a previous session.
- **Starter pickaxe before any swing**: US1 scenario 1 requires the durability state to be visible at full durability, so a brand-new player learns the mechanic before the first swing.
- **Tools not owned**: no repair surface for pickaxes the player does not own (unchanged — owned tools only).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Mine screen MUST display the equipped pickaxe's durability state next to the equipped pickaxe name, visible at both full and worn durability.
- **FR-002**: The Mine-screen durability display MUST distinguish the worn condition (durability below maximum) from the full condition, and MUST update as player swings apply wear.
- **FR-003**: Auto-miner production MUST NOT change the equipped pickaxe's displayed durability (no wear without a player swing — existing design, unchanged).
- **FR-004**: The Equipment screen MUST render a Repair control for every owned pickaxe at all times, including at full durability (the control becomes always-visible instead of appearing only after first wear).
- **FR-005**: The Repair control MUST be disabled — never hidden — when durability is at maximum or when repair materials are insufficient, and the surrounding card MUST communicate why (full state and/or material shortfall) without requiring a click.
- **FR-006**: The Equipment screen MUST show the repair material requirement as have/need counts for each owned pickaxe (mirroring the have/need materials display already used on the Craft card), so the exact shortfall is legible.
- **FR-007**: Repair behavior MUST remain exactly as it is today: full restore to maximum durability, flat material cost, and reject paths (not owned / already full / short materials) consume nothing. No engine, economy, or persistence changes are in scope.
- **FR-008**: All new presentation MUST reuse the game's existing visual language for tool state (durability bar, worn indicator, have/need materials row) rather than introducing new patterns; the implementation MUST pass the `/frontend-design` skill gate per Constitution Principle XII before any UI code is written (plan/implement step).
- **FR-009**: Wear values, durability maxima, repair costs, and the worn-band yield penalty MUST NOT change (presentation-only feature; regression guard).

### Key Entities

- **Pickaxe tier**: a tool the player can own — displayName, tier, durability maximum, wear per player swing, repair cost (list of material + quantity), worn-band threshold. Seven tiers exist today (Wooden starter: 200 durability, 5 lignite; up to 2000 durability at the top tier); this feature adds no tiers and changes no values.
- **Equipped pickaxe**: the owned pickaxe currently in use; the only tool that accrues wear from player swings; the subject of the Mine-screen display.
- **Owned pickaxes**: the ladder of pickaxes the player has acquired; each gets an Equipment-screen card with durability state, repair requirement, and Repair control.
- **Repair materials**: the ore quantities required to restore a pickaxe (e.g. 5 lignite for Wooden); the player's held counts vs. required counts drive the enabled/disabled state and the have/need display.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A player on the Mine screen can identify the equipped pickaxe's wear state with zero navigation away from the play screen (the state is visible next to the pickaxe name at all times).
- **SC-002**: A player with insufficient repair materials can state the exact shortfall (e.g. "I have 3 of 5 lignite") from the Equipment screen alone, without clicking, tooltips-as-guesswork, or external help.
- **SC-003**: A player can complete a repair from the Equipment screen in at most two interactions (open Equipment screen → activate Repair) when durability is worn and materials are sufficient.
- **SC-004**: 100% of owned pickaxes expose a visible Repair control and durability state; 0% of owned pickaxes render a hidden-or-silent repair path.
- **SC-005**: Regression guard — durability values, wear per swing, repair costs, worn-band yield penalty, and save/load behavior are byte-identical in effect before and after the change (no engine/economy/persistence diff).
- **SC-006**: The owner re-tests the original report ("It doesn't seem that I can repair my pickaxe") and confirms the repair path is discoverable and self-explanatory.

## Assumptions

- **Presentation-only scope**: wear mechanics, repair rules, costs, the worn-band penalty, and persistence (save v19) are correct as shipped by 028 tool rework and are untouched; the unmounted legacy tool panel is out of scope — the Equipment screen is the only live repair surface.
- **Display form**: "compact durability readout" on the Mine screen means a small always-visible state next to the pickaxe name (full vs. worn indication), reusing the existing worn/durability visual language; the exact placement, styling, and whether the worn band escalates the indication are decided at the plan step through the `/frontend-design` gate (Constitution Principle XII), staying within the existing design system.
- **Have/need materials display**: the Equipment screen reuses the same have/need materials presentation already used by the Craft card; no new materials UI pattern is invented.
- **No new screens, dialogs, or toast notifications**: both fixes live in existing surfaces (Mine screen vein panel area, Equipment screen tool cards).
- **Terminology**: "repair cost" quantities shown as have/need use the game's existing ore naming (e.g. lignite, coal, copper).
- **Single player, offline game**: no networking, accounts, or analytics are involved; success criteria are verified by playing the game and by automated UI-level checks in CI.