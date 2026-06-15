# Feature Specification: Tablet UI Restructure (Multi-Screen Landscape Navigation)

**Feature Branch**: `004-tablet-ui-restructure`

**Created**: 2026-06-15

**Status**: Draft — clarified (zone preview · inventory→stats · portrait fallback); ready for planning

**Input**: User description: "I want to restructure the UI, UI should be more like iPad style, like horizontal than vertical, it should have different screen like the bottom buttons export, import and reset should be at right top corner with a gear sign like settings. Then think about UX of a good clicker/idle/rpg game where icon like inventory, tower (where you select floor and zone), zone also need to specify the number of enemies killed and left. Also when hovering a zone when selecting the zone it should say the recommended stats and average drop. Main screen should be like player stat compact and mob fighter area. also I wanna have a icon like tower, but for stats to see full stat of player"

## Overview

Today the entire game renders as a single **vertical** column: a title bar, three stacked
panels (character sheet, combat, tower map), and a row of Export/Import/Reset buttons at the
bottom. This feature **reorganizes that same content into a horizontal, tablet-style ("iPad")
app shell** made of distinct, **navigable screens** instead of one long scroll.

The new shell introduces:

- A **landscape layout** that uses horizontal space and keeps the core loop visible without
  scrolling.
- A **persistent icon navigation** to switch between screens: **Home** (combat), **Tower**
  (floor/zone selection), and **Stats** (full character sheet + a read-only resource summary).
- A **Home screen** that pairs a **compact player-status strip** with the **mob-fighter**
  (active combat) area — the player's main moment-to-moment view.
- A **settings menu** behind a **gear icon in the top-right corner** that houses the
  **Export / Import / Reset** actions (relocated from the bottom bar).
- A **Tower screen** where the player browses floors and zones, sees **how many enemies are
  defeated and how many remain** per zone, and — when hovering or focusing a zone — previews
  its **recommended stats** and **average drop** before committing to fight there.
- A **Stats screen** (its own icon, alongside the tower icon) showing the **full** character
  sheet, while Home stays compact.

This is a **presentation- and navigation-layer change**, in the same spirit as the
whiteboard reskin (feature 002). Per the project constitution, the UI renders state and
dispatches intents and **never computes economy/combat math** — so this feature introduces
**no** changes to combat formulas, leveling, rewards, content definitions, or the save
schema/version. The advisory values the new screens display (enemies defeated/remaining,
recommended stats, average drop) are **derived deterministically from existing content and
formulas**, not newly invented gameplay math. A save created before the restructure MUST load
afterward with **no migration** and play identically. The whiteboard/Excalidraw visual
language (feature 002) is retained and extended across all screens.

### Rough layout (landscape app shell — illustrative, not final art)

```text
┌─────────────────────────────────────────── INFINITY TOWER ──────────────────────┐
│                                                          ✦ 12.4K Spirit Stones  ⚙ │  ← top bar: currency + gear (settings)
│ ┌──────┐  ┌──────────────────────── HOME ──────────────────────────────────────┐ │
│ │  ⌂   │  │  ┌─ you (compact) ──────┐   ┌─ mob fighter ───────────────────────┐ │ │
│ │ Home │  │  │ Lv 7   HP ▓▓▓▓░ 84/120│   │  Dust Wisp        HP 24 / 24        │ │ │
│ ├──────┤  │  │ MP ▓▓░  Atk 42 Def 18 │   │  ATK 6   DEF 3   XP 5               │ │ │
│ │  ⛁   │  │  └───────────────────────┘   │            (  PUNCH  )              │ │ │
│ │ Tower│  │                               └─────────────────────────────────────┘ │ │
│ ├──────┤  └────────────────────────────────────────────────────────────────────┘ │
│ │  ▤   │                                                                            │
│ │ Stats│   Tower screen (when selected): floors → zones, each zone shows X/Y        │
│ └──────┘   defeated; hovering a zone previews recommended stats + average drop.     │
└──────────────────────────────────────────────────────────────────────────────────┘

  Tower screen + zone preview (hover/focus):
   Floor 0 · The Threshold
    [ Cracked Steps ✓ 3/3 ]  [ Dim Landing ▸ 1/3 ]  [ Hollow Hall 🔒 ]  …
                              └ hover ┐
                              ┌─────────────────────────────┐
                              │ Dim Landing                 │
                              │ Recommended: Atk ~30 · Def ~8 · HP ~140 │
                              │ Avg drop: 6 XP · 3 ✦        │
                              │ Enemies: 1 defeated · 2 left│
                              └─────────────────────────────┘
```

## Clarifications

### Session 2026-06-15

- Q: In the zone preview, what should "recommended stats" mean? → A: Show **derived target player stats** (recommended Attack / Defence / HP computed deterministically from the zone's toughest enemy), AND let the player see **all zone info** — the full roster of enemy types that appear in the zone with their **min–max stats** (HP / Attack / Defence).
- Q: What should the Inventory screen contain (no item/spending system exists yet)? → A: There is **no separate Inventory screen**. Provide a **read-only resource summary** (current **Spirit Stones** balance + lifetime/resource totals) and place it **on the Stats screen** instead.
- Q: Is a portrait/phone fallback in scope, or is landscape-only acceptable? → A: **Landscape-only** for this feature. Below the supported landscape minimum width, the shell stays usable and shows a **"rotate your device"** hint; a full portrait/phone reflow is **out of scope** (could be a later feature).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Landscape app shell with a Home screen (compact stats + mob fighter) (Priority: P1) 🎯 MVP

The player opens the game on a tablet or desktop and, instead of a tall vertical stack, sees a
**horizontal app shell**: a persistent navigation with icons on one side and a **Home** screen
that places a **compact player-status strip** next to the **mob-fighter** (combat) area. The
player can read their level/HP/MP at a glance and punch the current enemy without scrolling.

**Why this priority**: This is the irreducible restructure — turning the vertical page into a
landscape, screen-based shell with the main play view (status + fighter) front and center. With
only this slice the app already looks and feels iPad-style and the core loop (see enemy → punch
→ see result) is fully playable. It establishes the shell and navigation surface every other
screen plugs into.

**Independent Test**: Load the game on a landscape viewport; confirm the layout is horizontal
(navigation beside content, not a single vertical column), the Home screen shows a compact
player summary alongside the combat area, and punching the current enemy still applies the
documented damage, counterattack, and defeat → next-enemy behavior — all without vertical
scrolling.

**Acceptance Scenarios**:

1. **Given** a landscape (tablet/desktop) viewport, **When** the app loads, **Then** content is
   arranged horizontally (persistent navigation beside the active screen) rather than as one
   vertical column, and the primary loop is visible without scrolling.
2. **Given** the Home screen, **When** it renders, **Then** it shows a **compact** player-status
   summary (at least level, HP, MP) next to the mob-fighter area (current enemy + Punch).
3. **Given** the current enemy on Home, **When** the player presses Punch, **Then** damage,
   counterattack, and defeat → next-enemy resolve exactly as they do today.
4. **Given** the current position has no enemy, **When** Home renders, **Then** the mob-fighter
   area prompts the player to choose a zone (no crash, no empty dead-end).
5. **Given** a very large value (e.g., Spirit Stones at 1.00e12), **When** shown on Home,
   **Then** it remains readable in compact notation — never clipped, overflowing, `NaN`, or
   `Infinity`.

---

### User Story 2 - Settings menu behind a top-right gear (Export / Import / Reset) (Priority: P2)

The player finds **Export**, **Import**, and **Reset** under a **gear (settings) icon in the
top-right corner** instead of a row of buttons at the bottom of the page. Opening the gear
reveals the three actions; each works exactly as before.

**Why this priority**: It directly fulfills the request to move the bottom buttons into a
settings affordance and declutters the main view, but the game is already playable without it
(US1). It is small, self-contained, and independently demonstrable.

**Independent Test**: Click the top-right gear; confirm a settings menu opens with Export,
Import, and Reset; verify Export reveals the current save code, Import loads a pasted code
(and fails gracefully on a bad code), and Reset asks for explicit confirmation before wiping
progress — none of which appear as a persistent bottom bar anymore.

**Acceptance Scenarios**:

1. **Given** the app shell, **When** the player looks at the top-right corner, **Then** a gear
   (settings) icon is present and the old bottom Export/Import/Reset row is gone.
2. **Given** the gear, **When** the player activates it, **Then** a settings menu opens exposing
   Export, Import, and Reset.
3. **Given** the settings menu, **When** the player chooses Export, **Then** the current save
   code is revealed (as today); **When** they choose Import with a valid code, **Then** progress
   loads; **When** the code is invalid, **Then** a graceful error is shown and existing progress
   is preserved.
4. **Given** the settings menu, **When** the player chooses Reset, **Then** an explicit
   confirmation is required and only on confirmation is progress wiped.
5. **Given** the settings menu is open, **When** the player presses Escape or activates a
   close/back affordance, **Then** the menu closes and focus returns to the shell.

---

### User Story 3 - Tower screen: browse floors/zones with enemies defeated and remaining (Priority: P2)

The player opens the **Tower** screen from its icon and sees the tower laid out as **floors and
their zones**, each marked locked / current / cleared. **Every zone shows how many enemies are
defeated and how many remain.** Selecting an unlocked zone sends the fight there and returns the
player to combat.

**Why this priority**: Dedicated floor/zone navigation with visible per-zone progress is a core
"good idle/RPG UX" ask and gives the climb structure. It depends on the shell (US1) but is
independently valuable and testable.

**Independent Test**: Open the Tower screen; confirm floors and zones render with correct
locked/current/cleared states, each zone shows a defeated/remaining count, selecting an unlocked
zone moves the fight to that zone's first enemy, and locked zones cannot be selected.

**Acceptance Scenarios**:

1. **Given** the Tower screen, **When** it renders, **Then** all floors and their zones are
   listed with locked / current / cleared states consistent with the existing unlock rules.
2. **Given** any zone, **When** it is shown, **Then** it displays the number of enemies defeated
   and the number remaining for that zone (e.g., "1 defeated · 2 left", or a cleared indicator).
3. **Given** an unlocked zone, **When** the player selects it, **Then** the fight moves to that
   zone's first enemy and the player can return to Home to fight.
4. **Given** a locked zone or floor, **When** displayed, **Then** it is visually distinct and
   cannot be selected.
5. **Given** the player switches to the Tower screen mid-fight and back, **When** they return,
   **Then** the in-progress fight (current enemy, remaining HP, position) is unchanged.

---

### User Story 4 - Zone preview: recommended stats and average drop on hover/focus (Priority: P2)

Before committing, the player **hovers or keyboard-focuses a zone** and sees a preview of the
zone's **recommended stats** (derived target player Attack/Defence/HP), its **average drop**
(average XP and Spirit Stones across the zone's enemies), and the **full roster of enemy types**
that appear in the zone with their **min–max stats** (HP/Attack/Defence). This helps them decide
where to grind or whether they're strong enough to advance.

**Why this priority**: It's an explicit request and a hallmark of good idle/RPG UX (informed
decisions before engaging). It builds on the Tower screen (US3) but is a distinct, demonstrable
increment.

**Independent Test**: On the Tower screen, hover or focus a zone; confirm a preview appears
showing the recommended target stats, the zone's average XP and Spirit Stone drop, and the zone's
enemy roster with each enemy type's min–max stats, and that these values are deterministic and
consistent with what the player actually encounters when fighting there.

**Acceptance Scenarios**:

1. **Given** a zone on the Tower screen, **When** the player hovers or keyboard-focuses it,
   **Then** a preview appears showing the zone's recommended target stats (Attack/Defence/HP),
   its average drop (XP and Spirit Stones), and the zone's enemy roster.
2. **Given** the preview, **When** the same zone is previewed again without state changes,
   **Then** the values are identical (deterministic — no randomness).
3. **Given** the preview's average drop, **When** compared to actually fighting the zone's
   enemies, **Then** it reflects the same reward formulas the enemies use (no contradiction).
4. **Given** a touch device with no hover, **When** the player taps to focus/select the zone,
   **Then** the same recommended stats, average drop, and enemy roster are reachable (preview is
   not hover-only).
5. **Given** a locked zone, **When** previewed, **Then** the preview still communicates the
   zone's recommended stats/drop/roster while the zone remains non-selectable (so the player can
   gauge what's ahead).
6. **Given** a zone preview, **When** it renders, **Then** it lists each enemy type that appears
   in the zone with that type's min–max HP, Attack, and Defence across the zone's enemies, and
   the recommended target stats are derived from the zone's toughest enemy.

---

### User Story 5 - Stats screen: full character sheet from its own icon (Priority: P2)

The player opens a **Stats** screen from a dedicated icon (sitting alongside the tower icon) and
sees their **full** character sheet — level, XP toward next level, all primary attributes
(STR/AGI/INT), all derived stats (HP, MP, Attack, Defence), unspent attribute points, and
lifetime counters — plus a **read-only resource summary** (current Spirit Stones balance and
resource totals). The Home screen, by contrast, shows only a compact subset. There is **no
separate Inventory screen**; the resource summary lives here.

**Why this priority**: It satisfies the "an icon like tower, but for stats" request and the
"Home should be compact" intent by giving full detail its own destination. Depends on the shell
(US1) but is independently valuable and testable.

**Independent Test**: Open the Stats screen; confirm it shows the complete character sheet and
attribute allocation; confirm the compact Home summary is a strict subset (no value contradicts
the full sheet); allocate a point and verify derived stats update per the documented formulas.

**Acceptance Scenarios**:

1. **Given** the Stats screen, **When** it renders, **Then** it shows level, XP toward next
   level, STR/AGI/INT, HP, MP, Attack, Defence, unspent points, and lifetime counters.
2. **Given** unspent attribute points, **When** the player allocates a point (or uses
   auto/even-split), **Then** the derived stats recompute exactly per the documented formulas
   (as today).
3. **Given** both Home and the Stats screen, **When** the same stat appears on both, **Then**
   the values agree (Home is a strict, non-contradictory subset).
4. **Given** the Stats screen mid-fight, **When** the player returns to Home, **Then** the fight
   state is unchanged.
5. **Given** the Stats screen, **When** it renders, **Then** it also shows a read-only resource
   summary — the player's current Spirit Stones balance and resource totals — and there is no
   separate Inventory destination.

---

### Edge Cases

- **Narrow / portrait viewport** (below the supported landscape minimum width): the shell is
  **landscape-only** — it stays usable and surfaces a **"rotate your device"** hint rather than
  reflowing into a full portrait layout; no navigation or action is permanently hidden.
- **Single-enemy or already-cleared zone**: the defeated/remaining count must read correctly
  (e.g., "2/2 defeated" or a cleared badge) and not show negative or off-by-one counts.
- **Hovering a locked zone**: preview content vs. selectability — preview informs, selection
  stays disabled.
- **Touch devices without hover**: the zone preview must be reachable via tap/focus, not
  hover-only.
- **Keyboard-only operation**: every nav icon, the gear menu, zone selection, Punch, and
  attribute allocation must be reachable and operable by keyboard; opening the settings menu
  traps/returns focus sensibly and Escape closes it.
- **Reduced-motion preference**: any screen-transition or navigation animation is minimized or
  disabled while the static look is preserved.
- **Switching screens mid-fight**: navigating away and back never resets the current enemy, its
  remaining HP, or the player's position.
- **Very large numbers on the compact Home strip**: values stay in compact notation and never
  overflow the compact area, clip, or render `NaN`/`Infinity`.
- **Reset from the gear menu**: still requires explicit confirmation; an accidental open of the
  gear does not risk progress.

## Requirements *(mandatory)*

### Functional Requirements

**App shell & layout**

- **FR-001**: System MUST present the game as a **landscape (horizontal) tablet-style app
  shell** that uses horizontal space, organizing content across distinct screens instead of a
  single vertical scroll.
- **FR-002**: System MUST provide a **persistent icon navigation** to switch between, at
  minimum, **Home** (combat), **Tower**, and **Stats**, with the **active screen clearly
  indicated**.
- **FR-003**: Switching screens MUST **preserve game state and the in-progress fight** — the
  current enemy, its remaining HP, the player's HP/MP, and the tower position are unchanged when
  navigating away and back.
- **FR-004**: The shell and every screen MUST retain the existing **whiteboard/Excalidraw visual
  language** (feature 002) — sketch surfaces, hand-drawn type, and marker accents.
- **FR-005**: The game MUST open on the **Home** screen by default.

**Home screen**

- **FR-006**: The Home screen MUST display a **compact player-status summary** (at minimum:
  level, HP, MP) **alongside** the mob-fighter area.
- **FR-007**: The mob-fighter area MUST show the **current enemy** (name, remaining/max HP, and
  key stats) and the **Punch** action, preserving today's combat behavior (damage,
  counterattack, defeat → next enemy, defeat-of-player handling).
- **FR-008**: When the current position has no enemy, the mob-fighter area MUST prompt the
  player to **choose a zone** rather than showing an empty or broken state.

**Settings (gear)**

- **FR-009**: System MUST provide a **settings entry point shown as a gear icon in the top-right
  corner** of the shell.
- **FR-010**: Activating the gear MUST open a settings menu exposing **Export**, **Import**, and
  **Reset**, each behaving exactly as today (Export reveals the save code; Import loads a pasted
  code and **fails gracefully** on bad input without losing progress; Reset requires **explicit
  confirmation** and is irreversible).
- **FR-011**: Once relocated into settings, Export/Import/Reset MUST **no longer occupy a
  persistent bottom bar**.
- **FR-012**: The settings menu MUST be dismissible (e.g., Escape or a close/back control) with
  focus returning to the shell.

**Tower screen**

- **FR-013**: The Tower screen MUST list **all floors** and, within each, **their zones**,
  showing **locked / current / cleared** states consistent with the existing unlock rules
  (sequential zone/floor unlocking).
- **FR-014**: For **each zone**, the Tower screen MUST show the **number of enemies defeated and
  the number remaining** in that zone (with a clear cleared-state indicator when applicable).
- **FR-015**: Selecting an **unlocked** zone MUST move the fight to that zone's first enemy and
  let the player return to combat; **locked** zones/floors MUST be visually distinct and
  **non-selectable**.
- **FR-016**: The Tower screen MUST continue to support **ascension** to the next floor under
  the same player-confirmed conditions as today (clearing a floor unlocks the next).

**Zone preview**

- **FR-017**: When the player **hovers or keyboard-focuses** a zone, the system MUST present a
  **preview** containing (a) the zone's **recommended stats**, (b) its **average drop** (average
  XP and Spirit Stones across the zone's enemies), and (c) the zone's **enemy roster** — every
  enemy type that appears in the zone with that type's **min–max stats** (HP / Attack / Defence).
- **FR-018**: "Recommended stats" MUST be presented as **derived target player guidance** —
  recommended **Attack / Defence / HP** computed deterministically from the zone's **toughest
  enemy** — so the player can gauge whether they are strong enough to fight there.
- **FR-019**: Preview values (recommended stats, average drop, and enemy-roster min–max stats)
  MUST be **derived deterministically** from existing content and the existing combat/reward
  formulas (no randomness, no newly invented gameplay math) so they match what the player
  actually experiences in the zone.
- **FR-020**: The preview MUST be reachable on **touch devices** (via tap/focus), not hover-only.

**Stats screen**

- **FR-021**: A **Stats screen**, reachable from a **dedicated stats icon**, MUST show the
  **full** character sheet: level, XP toward next level, all primary attributes (STR/AGI/INT),
  all derived stats (HP, MP, Attack, Defence), unspent attribute points, and lifetime counters.
- **FR-022**: **Attribute allocation** (spend a point; auto/even-split) MUST remain available and
  behave exactly as today.
- **FR-023**: The compact Home summary MUST be a **strict subset** of the Stats screen — no
  stat shown in both may contradict the other.

**Resource summary (on the Stats screen)**

- **FR-024**: The **Stats screen** MUST include a **read-only resource summary** showing the
  player's current **Spirit Stones** balance and resource totals. This feature has **no separate
  Inventory screen or icon** — the resource summary is folded into Stats.

**Cross-cutting (non-regression, accessibility, scaling)**

- **FR-025**: The layout MUST target **tablet/desktop landscape** widths (**landscape-only** for
  this feature). On viewports below the supported landscape minimum, the shell MUST remain usable
  and present a **"rotate your device"** hint; all navigation and actions MUST remain reachable
  (nothing permanently hidden or unusable). A full **portrait/phone reflow is out of scope**.
- **FR-026**: All large gameplay numbers MUST remain readable via **compact formatting** on
  every screen (never clipped, `NaN`, or `Infinity`).
- **FR-027**: The restructure MUST NOT change combat math, leveling, rewards, content
  definitions, or the **save schema/version**; an existing save MUST load **without migration**
  and play identically (UI renders state and dispatches intents only — no economy/combat math in
  the UI).
- **FR-028**: All interactive controls (nav icons, gear/settings, zone selection, Punch,
  allocation) MUST be **operable by keyboard**, expose **accessible names**, and the **active
  screen MUST be programmatically determinable** for assistive technology.
- **FR-029**: Any screen-transition or navigation animation MUST respect the user's
  **reduced-motion** preference.

### Key Entities *(include if feature involves data)*

> These are **presentation/navigation** concepts and **derived (read-only) projections** of
> existing state. No new **persisted** save data is introduced (the active screen is ephemeral
> UI state).

- **Screen (View)**: A distinct, full-area destination — **Home**, **Tower**, **Stats** —
  exactly one active at a time; selected via navigation.
- **Navigation item**: An icon (+ accessible label) mapped to a Screen; reflects active vs.
  inactive state.
- **Settings menu**: A transient panel opened from the top-right gear, hosting Export / Import /
  Reset.
- **Compact player status**: A reduced projection of the player's state for Home (e.g., level,
  HP, MP) — a strict subset of the full Stats screen.
- **Zone progress**: A derived, per-zone count of **enemies defeated vs. remaining** (and a
  cleared flag), computed from the zone's enemy list and the player's position/cleared set.
- **Zone preview**: A derived, per-zone advisory bundle — **recommended stats** (target player
  Attack/Defence/HP from the toughest enemy), **average drop** (average XP and Spirit Stones),
  and the **enemy roster** (each enemy type in the zone with its min–max HP/Attack/Defence) —
  computed from existing content and formulas.
- **Resource summary**: A read-only projection on the **Stats** screen of the player's current
  **Spirit Stones** balance and resource/lifetime totals (there is no separate Inventory
  destination).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a landscape tablet/desktop viewport, the primary loop (see current enemy →
  Punch → see result) is **fully visible without vertical scrolling**.
- **SC-002**: From any screen, the player can reach **any** of Home, Tower, and Stats in **one**
  tap/click.
- **SC-003**: The player can locate and use Export, Import, and Reset via the **gear** in **at
  most two interactions** (open settings → choose action), with no persistent bottom button bar.
- **SC-004**: For **every** zone, the player can see the count of enemies **defeated and
  remaining** without selecting it.
- **SC-005**: For **every** zone, the player can preview its **recommended stats** and **average
  drop** before committing to fight there, and the previewed drop matches what fighting the zone
  actually awards.
- **SC-006**: The **full** set of player stats is viewable on demand (Stats screen) while Home
  shows only a compact subset — 100% of stats present on Home also appear, in agreement, on the
  Stats screen.
- **SC-007**: **100%** of pre-existing actions (Punch, allocate, auto-allocate, select zone,
  ascend, Export, Import, Reset) remain available and behave identically after the restructure.
- **SC-008**: An existing pre-restructure save **loads and plays with no loss of progress and no
  migration**.
- **SC-009**: **100%** of interactive controls are operable by keyboard alone, and the active
  screen is programmatically determinable by assistive technology.
- **SC-010**: Switching to another screen and back **preserves the in-progress fight** (same
  enemy, remaining HP, and position) in 100% of cases.
- **SC-011**: Across all screens, gameplay numbers up to at least 1.00e12 render in readable
  compact notation with **zero** occurrences of clipping, overflow, `NaN`, or `Infinity`.

## Assumptions

- **Presentation/navigation only**: Like feature 002, this feature touches only how state is
  arranged and navigated. It introduces **no** changes to combat/leveling/reward formulas,
  content definitions, or the save schema/version, and therefore **no migration**. Advisory
  values (enemies defeated/remaining, recommended stats, average drop) are **derived
  deterministically** from existing content and formulas — not new gameplay math — keeping the
  UI free of economy/combat computation (Constitution IV–V, VII).
- **Visual language**: The whiteboard/Excalidraw theme (feature 002) is **retained and
  extended** to the new screens; no new art direction is introduced here.
- **Navigation chrome**: Navigation is a **persistent icon rail/bar**; **settings live behind a
  gear in the top-right** per the request. The exact placement of the nav (e.g., left rail vs.
  another edge) and screen-transition styling are design details to be finalized in planning.
- **Default & active screen**: The game **opens on Home**. The active screen is **ephemeral UI
  state** and is **not** added to the persisted save in this feature (optionally remembered as a
  local UI preference, but persisting it is out of scope).
- **"Mob fighter" = existing combat**: the current enemy + Punch experience; **"compact player
  stat" = a reduced subset** of today's character panel.
- **Stats vs. Home split**: The Stats screen is the **superset**; Home is a curated **subset**.
- **Target platforms**: Modern desktop and tablet browsers in **landscape** (**landscape-only**
  for this feature). Below the supported landscape minimum width, the shell stays usable and
  shows a **"rotate your device"** hint; a full portrait/phone reflow is out of scope.
- **No separate Inventory screen**: There is **no Inventory destination** in this feature. The
  read-only **resource summary** (Spirit Stones balance + totals) lives on the **Stats** screen;
  a true item/inventory system remains out of scope (feature 003 deferred Spirit Stones
  spending).
- **Determinism**: Current combat has **no randomness**, so "recommended stats" and "average
  drop" are exact, reproducible derivations.

## Dependencies

- **Feature 002 (Whiteboard UI Theme)**: provides the shared sketch visual language reused by
  every screen.
- **Feature 003 (RPG Tower Progression)**: provides the player model, floors/zones/enemies
  content, combat/reward formulas, and unlock rules that the new screens render and derive from.

## Out of Scope

- Any change to combat, leveling, reward, or unlock **math/balance**.
- An **item/inventory data system**, a **separate Inventory screen/icon**, or **spending**
  Spirit Stones (deferred per feature 003; the Stats screen shows a read-only resource summary
  instead).
- **Idle/auto-attack** or any new gameplay action.
- A full **mobile-portrait redesign / reflow** (landscape-only ships with a "rotate your device"
  hint below the minimum width; a true portrait layout could be a later feature).
- Persisting the active screen (or other UI preferences) into the game **save**.
