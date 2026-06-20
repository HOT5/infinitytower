# Feature Specification: Static-Size Play HUD

**Feature Branch**: `007-static-hud-layout`

**Created**: 2026-06-20

**Status**: Draft

**Input**: User description: "I wanna have my UI be more static, like for instance when enemies hp is 144 out of 144 it is one size, when 74 of 144 it changes I wanna have it as static size of window. Next thing I wanna at the middle screen green square should say zone name and enemies left, on the orange square increase my stats and move my attack there, and also add a progress bar that will fill out for XP that I'm getting, like if I need 100 and have 50 fill it with half, it should be dynamic and updated once player receives xp, third thing move skills to its own tab."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Stable, fixed-size readouts (Priority: P1)

While fighting, the player watches numbers change constantly — enemy HP counting down, their own HP/MP, XP rising. Today, as a value changes how many digits it has (e.g. enemy HP "144 / 144" shrinking to "74 / 144"), the surrounding text and panels visibly resize and jitter. The player wants the play view to hold a **fixed size**: numbers update in place without anything around them moving or resizing.

**Why this priority**: This is the headline complaint and the foundation the other changes sit on. A jittering layout is distracting during the core moment-to-moment loop (attacking), and stabilizing it improves every screen that shows live numbers. It is independently valuable even if nothing else changes.

**Independent Test**: Start a fight and attack repeatedly from full enemy HP down to defeat. Observe that the combat panel, the player panel, and every numeric readout keep constant dimensions and position — only the digits themselves change. No element shifts horizontally or vertically as digit counts change.

**Acceptance Scenarios**:

1. **Given** an enemy at full HP shown as "144 / 144", **When** the player attacks and HP drops to "74 / 144", **Then** the combat panel and the HP readout occupy the same position and size as before (no reflow).
2. **Given** the player panel showing HP/MP/XP, **When** any of those values change digit count (e.g. HP 9 → 10, XP 99 → 100), **Then** the panel's width and the positions of its labels and neighboring panels do not change.
3. **Given** the Home play view, **When** the player switches between an enemy with small numbers and one with large numbers, **Then** the play view's overall dimensions remain constant.

---

### User Story 2 - Combat skills on their own tab (Priority: P2)

The combat-skills list currently sits at the bottom of the Home play view, competing for space with the fight. The player wants skills moved to their **own dedicated tab**, reachable from the main navigation, so the Home view focuses on the active fight and skills get their own room.

**Why this priority**: Decluttering Home directly supports the fixed-size, focused play view (US1) and is independently shippable — moving an existing panel behind a new nav destination. It carries no dependency on the other stories.

**Independent Test**: From any screen, open the new Skills tab via the navigation rail and confirm the full combat-skills list (buy / owned level / bonus) appears there, and that it no longer appears on the Home view.

**Acceptance Scenarios**:

1. **Given** the navigation rail, **When** the player looks at the available destinations, **Then** a "Skills" destination is present alongside Home, Tower, and Stats.
2. **Given** the player taps the Skills destination, **When** the Skills screen opens, **Then** every combat skill is listed with its buy action (when unowned) or its live level and attack bonus (when owned), behaving exactly as it did on Home.
3. **Given** the Home play view, **When** it is displayed, **Then** the combat-skills list is no longer shown there.

---

### User Story 3 - Current-zone banner (Priority: P2)

During a fight the player wants an at-a-glance reminder of **where they are and how much is left**: a banner in the center-top of the screen showing the current zone's name and the number of enemies remaining in the zone.

**Why this priority**: Orientation context ("which zone, how many left") is valuable on its own and independently testable, but the fight is fully playable without it, so it ranks below the core stability and decluttering work.

**Independent Test**: Enter a zone and read the center banner; confirm it names the current zone and shows a remaining-enemy count. Defeat an enemy and confirm the count decreases.

**Acceptance Scenarios**:

1. **Given** the player is fighting in a zone, **When** the play view is shown, **Then** a center-top banner displays the current zone's name and the number of enemies remaining (current enemy included).
2. **Given** the banner shows "N enemies left", **When** the player defeats the current enemy and the next appears, **Then** the remaining count decreases by one.
3. **Given** the player has no active zone selected (no current enemy), **When** the play view is shown, **Then** the banner does not display stale zone information.

---

### User Story 4 - Player panel shows combat stats and total attack (Priority: P3)

The player wants their own panel to show **more of their stats** (not just level/HP/MP) and to display their **total attack** ("Your Attack") right there, instead of having it live in the enemy/combat panel.

**Why this priority**: Consolidating the player's own numbers (including the skills-boosted total attack) in one place is a usability nicety that depends on having a stable player panel (US1) but is not required for play.

**Independent Test**: On Home, read the player panel and confirm it shows the player's combat stats (attack, defence) in addition to level/HP/MP, and that the "Your Attack" total (base plus combat-skill bonuses) appears in the player panel rather than the enemy panel.

**Acceptance Scenarios**:

1. **Given** the Home play view, **When** the player panel is shown, **Then** it displays the player's derived combat stats (attack and defence) in addition to level, HP, and MP.
2. **Given** the player owns combat skills that raise total attack, **When** the player panel is shown, **Then** it displays the player's total attack ("Your Attack") reflecting those bonuses.
3. **Given** the combat (enemy) panel, **When** it is shown, **Then** the player's "Your Attack" total is no longer duplicated there.

---

### User Story 5 - Dynamic XP progress bar (Priority: P3)

The player wants a **progress bar that fills toward the next level** based on banked XP — e.g. with 50 of 100 XP needed, the bar is half full — and it must update immediately whenever XP is gained.

**Why this priority**: A visual XP bar is a clear quality-of-life improvement over a bare "X / Y" number, but the underlying progression already works, so it ranks as a polish item.

**Independent Test**: Note the current XP and the XP needed for the next level, then defeat enemies to gain XP and confirm the bar's fill proportion tracks XP ÷ needed and visibly advances after each gain; on level-up the bar resets toward the new threshold.

**Acceptance Scenarios**:

1. **Given** the player has 50 of 100 XP needed for the next level, **When** the XP bar is shown, **Then** it is filled approximately halfway.
2. **Given** the XP bar is visible, **When** the player gains XP from defeating an enemy, **Then** the bar's fill advances to reflect the new XP-to-needed ratio without requiring any manual refresh or navigation.
3. **Given** the player gains enough XP to level up, **When** the level increases, **Then** the bar resets and fills toward the new level's (higher) XP requirement.

### Edge Cases

- **Very large numbers**: When values use compact suffixes (e.g. "1.2M / 1.2M HP"), the fixed-size reservation is based on the compact display so readouts still avoid reflow; values longer than the reserved space MUST grow gracefully without breaking the surrounding layout (truncate/wrap rather than push panels).
- **Zero / empty roster**: When the current position has no enemy (no zone selected or roster exhausted), the zone banner hides rather than showing an empty name or "0 left".
- **XP exactly at threshold**: An XP bar at 100% momentarily before a level-up resolves MUST show full, not overflow past full.
- **Last enemy**: When only the current enemy remains, the banner shows "1 enemy left" (singular), not "1 enemies left".
- **Navigation while fighting**: Moving to the Skills tab and back to Home MUST preserve the in-progress fight state and the stable layout.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The play view MUST keep constant panel dimensions and element positions as numeric values change digit count; updating a number MUST NOT cause surrounding elements to move or resize.
- **FR-002**: Numeric readouts that change during play (player HP, MP, XP, enemy HP, attack values) MUST reserve stable space sized to their compact display so digit-count changes do not reflow neighboring content.
- **FR-003**: The system MUST provide a dedicated "Skills" navigation destination, listed in the primary navigation alongside Home, Tower, and Stats.
- **FR-004**: The Skills destination MUST present the full combat-skills list with identical behavior to today (buy action when unowned; live level and attack bonus when owned).
- **FR-005**: The combat-skills list MUST be removed from the Home play view once it lives on the Skills tab.
- **FR-006**: The play view MUST show a center-top banner naming the current zone and the number of enemies remaining in the active zone roster (current enemy included).
- **FR-007**: The remaining-enemy count MUST decrease as enemies are defeated and reflect the active roster, and MUST use grammatically correct singular/plural wording.
- **FR-008**: The zone banner MUST hide when there is no active enemy/zone so it never shows stale or empty information.
- **FR-009**: The player panel MUST display the player's derived combat stats (attack and defence) in addition to level, HP, and MP.
- **FR-010**: The player panel MUST display the player's total attack ("Your Attack"), including bonuses from owned combat skills, and this total MUST no longer be shown in the enemy/combat panel.
- **FR-011**: The play view MUST display an XP progress bar whose fill proportion equals banked XP divided by the XP required for the next level.
- **FR-012**: The XP progress bar MUST update to reflect new XP immediately whenever the player gains XP, without manual refresh or navigation.
- **FR-013**: On level-up, the XP progress bar MUST reset and fill toward the new level's XP requirement, and MUST never visually overflow past full.
- **FR-014**: All readouts and the new elements MUST remain display-only — they present existing game state and add no new persisted save data.
- **FR-015**: The new elements MUST meet the project's accessibility baseline: the navigation destination is keyboard-operable and labeled, the banner and progress bar expose accessible labels, and meaning is not conveyed by color alone.

### Key Entities *(include if feature involves data)*

- **Current Zone**: The zone the player is fighting in, identified by its position (floor/zone); contributes its display name to the banner. Already part of game state.
- **Active Roster**: The ordered list of generated enemies for the current zone plus the index of the current enemy; "enemies remaining" derives from roster length minus the current index. Already part of game state.
- **Player Stats**: Level, banked XP, current/max HP and MP, derived attack and defence, and total attack (base plus combat-skill bonuses). All derived from existing attributes/state; nothing new is stored.
- **XP Threshold**: The XP required to advance from the current level to the next; combined with banked XP to compute the progress-bar fill. Already computed by the engine.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Across a full fight from an enemy's maximum HP to defeat, no play-view panel or readout changes position or size (0 px of layout shift) other than the changing digits themselves.
- **SC-002**: The combat-skills list is reachable in a single tap from the primary navigation on every screen, and is absent from the Home play view.
- **SC-003**: During any active fight, the current zone name and a correct remaining-enemy count are visible at all times; the count matches the actual number of undefeated enemies in the zone in 100% of checks.
- **SC-004**: The player's total attack (including skill bonuses) is visible on the Home play view without navigating away, and is not duplicated in the enemy panel.
- **SC-005**: After the player gains XP, the XP bar's fill reflects the new XP-to-needed ratio immediately (no manual refresh and no navigation), with fill proportion accurate to within 2% of XP ÷ required.
- **SC-006**: A first-time player can identify "which zone am I in, how many enemies are left, and how close am I to leveling up" within 5 seconds of looking at the play view, without opening any other screen.

## Assumptions

- **"Enemies left"** means the number of undefeated enemies remaining in the current zone's roster, counting the enemy currently being fought (roster length minus current index).
- **"Green square" / "orange square"** in the user's screenshot are positional annotations marking *where* content should go (center-top banner; the player-panel area below the player card), not existing UI elements to recolor.
- **"Increase my stats"** means show additional player stats (derived attack and defence) in the player panel, not raise the stat values.
- The **XP bar lives in the player panel** on the Home play view and shows the numeric "XP / needed" alongside the bar; it MAY also appear on the Stats screen but that is not required for this feature.
- **Static sizing** reserves space based on the compact (suffixed) number formatting already used by the game; astronomically long values degrade gracefully rather than expanding panels.
- This is a **presentation-only** change: no new save fields, no engine/gameplay-math changes, and no change to how XP, attack, or enemies are computed (consistent with the project's "UI renders state" architecture and versioned-save principle).
- The new Skills tab reuses the **existing combat-skills panel** behavior unchanged; only its location moves.
- The active screen/tab remains ephemeral UI state (not persisted to the save), matching the existing navigation model.
