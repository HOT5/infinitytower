# Feature Specification: Admin Panel — Single Vertical Scroll List of Sections

**Feature Branch**: `HOT5/060-admin-panel-scroll`

**Created**: 2026-12-22

**Status**: Draft

**Input**: Owner request (translated): "Let's rework the admin panel a bit. All routes must be there — so I can scroll down and just pick what I want to add, not sideways." Orca item 60, linked to item 14 (the original dev-only admin panel). Today the panel lays its section cards out in a 3-column flow and the owner must scan sideways; the panel must become ONE vertical column — scroll down, pick the section, grant inside it. Specify only — no plan, no tasks, no code.

## Background

The admin screen (dev-only grant console, opened from Settings under the `ADMIN_ENABLED` double gate: build-time DEV flag AND runtime localhost hostname — `src/lib/admin.ts`) currently renders six section cards inside `.admin-flow`, which is a CSS multi-column flow (`columns: 3`, `src/ui/styles.css:491–498`) inside a vertically scrollable area. Tall sections snake across the three columns (the comment at styles.css:489–490 says so explicitly: "tall cards (ores ×15) pack naturally instead of stretching grid rows"), so finding a section means scanning sideways, and reading order snakes column-to-column. The ore list has since grown far past the ×15 of that comment: as of this writing `content.oreTypes` authors **49** ores.

The owner wants the opposite: a single vertical list where every section is a stacked block, reached by scrolling DOWN. This is a UI/layout-only rework of the admin screen surface (`src/ui/screens/AdminScreen.tsx` + the `.admin-*` rules in `src/ui/styles.css`). Everything around it is frozen:

- **Grant behavior** — every button keeps dispatching the same `adminGrant` intent (same kind, ids, amounts) through the same pure `reduceAdminGrant` (store.ts:348); grants keep bypassing costs and the backpack capacity clamp.
- **The gate** — `ADMIN_ENABLED` double trust boundary and the production-bundle tree-shake guarantee (0 admin UI strings in dist; the reducer case folds to a no-op) are unchanged.
- **The header** — Admin title, the dashed danger "DEV ONLY" stamp, and the ← Back button (returns to the originating screen) stay.
- **The extensibility pattern** — "a future admin feature is one more `<AdminSection>` block in the JSX — no registry, no framework" (AdminScreen.tsx header comment). The rework must not make adding a section harder.

Current sections and their grant surface (current order, as authored in `src/content/mining.ts`):

| # | Section | Rows | Grant buttons per row |
|---|---------|------|----------------------|
| 1 | Currency | 1 (Credits, live total) | +1 / +2 / +100 / +10k / +1M |
| 2 | Ores | all `content.oreTypes` (49 today) | +1 / +2 / +100, live per-ore amount |
| 3 | Equipment | all `content.pickaxes` (8 today) | Grant (unowned) — or Owned / Equipped tag |
| 4 | Backpack | all `content.backpackUpgrades` (1 today: Backpack Capacity) | +1 / +2, disabled at max Lv |
| 5 | Robots | all `content.autoMiners` (4 today) + nested upgrade rows (4 each = 16) | Grant per tier (unowned); +1 / +2 per owned tier's upgrades, disabled at max Lv |
| 6 | Shafts | 1 (Unlock all shafts) + "N locked" meta | Unlock all, disabled/"All unlocked" when none locked |

Note: the `AdminGrant` union (store.ts:100–109) also carries `bars` and `xp` kinds that have **no UI buttons today**. Exposing them is a new grant type and therefore out of scope (see Assumptions).

## User Scenarios & Testing

### User Story 1 — One vertical list: scroll down, pick a section (Priority: P1)

The owner opens the Admin panel. All six sections are stacked in a single vertical column, top to bottom. The owner scrolls DOWN through the list; every section is a visually distinct block; the owner stops at the section they want and works inside it. At no viewport size do sections sit side-by-side.

**Why this priority**: This is the entire owner request — the rework's reason to exist.

**Independent Test**: Open the admin screen at the standard stage size and inspect the rendered section blocks: they form one vertical stack in order; scroll to the bottom and confirm every section (including the last, Shafts) was reachable by vertical scrolling alone, with no horizontal panning at any point.

**Acceptance Scenarios**:

1. **Given** the admin screen is open, **When** the panel renders, **Then** all six existing sections appear stacked in a single vertical column, in the current order (Currency, Ores, Equipment, Backpack, Robots, Shafts), with no two sections side-by-side.
2. **Given** the stacked list is taller than the visible panel (it always is — the Ores section alone has 49 rows), **When** the owner scrolls down, **Then** every section and every row inside it is reachable by vertical scrolling only, with no horizontal scroll or pan required.
3. **Given** any section in the list, **When** the owner picks a grant button inside it, **Then** the grant applies exactly as described in User Story 2.

---

### User Story 2 — Every existing grant keeps working exactly as today (Priority: P1)

The rework moves blocks; it changes nothing else. Every grant button, live readout, tag, disabled state, the DEV ONLY stamp, and the Back button behave identically to the current panel.

**Why this priority**: The admin panel is the owner's dev tool — a layout change that silently breaks a grant path (or the gate, or the header) is worse than no change at all. This story is the regression contract.

**Independent Test**: Walk every section top to bottom and exercise each button kind at least once (credits, an ore grant, a pickaxe Grant, a backpack upgrade, a robot Grant + a robot upgrade, unlock-all-shafts), checking state deltas and readouts against pre-rework behavior; then click Back.

**Acceptance Scenarios**:

1. **Given** the Credits row, **When** any of +1 / +2 / +100 / +10k / +1M is clicked, **Then** credits increase by exactly that amount and the live total updates.
2. **Given** any ore row, **When** +1 / +2 / +100 is clicked, **Then** that ore's inventory increases by exactly that amount and the per-ore readout updates.
3. **Given** an unowned pickaxe row, **When** Grant is clicked, **Then** the pickaxe is granted and shaft-unlock evaluation re-runs (tier-gated shafts open immediately, as today); owned/equipped rows show their Owned / Equipped tag and no Grant button.
4. **Given** a backpack upgrade below max level, **When** +1 / +2 is clicked, **Then** its level rises and the Lv x/max readout updates; at max level both buttons are disabled (as today).
5. **Given** an unowned robot tier, **When** Grant is clicked, **Then** the tier is owned and its nested upgrade rows appear; given an owned tier, **When** an upgrade's +1 / +2 is clicked, **Then** the upgrade level rises and updates, and both buttons are disabled at max level.
6. **Given** locked shafts exist, **When** Unlock all is clicked, **Then** all shafts unlock, the "N locked" meta disappears, and the button becomes disabled with the "All unlocked" label (as today).
7. **Given** the panel header, **When** the panel renders, **Then** the Admin title, the DEV ONLY stamp, and the ← Back button are present, and Back returns to the screen the admin panel was opened from.

---

### User Story 3 — Adding a section stays one boring block (Priority: P2)

A future admin feature (e.g. exposing the existing `bars` / `xp` grant kinds, a save-tools section) must remain a single self-contained section block appended to the vertical list — the same deliberately-boring pattern the screen documents today.

**Why this priority**: The panel is expected to grow ("a tool that will grow" — Feature Ledger, 2026-12-17); the rework must not introduce a registry, framework, or layout machinery that makes growth harder.

**Independent Test**: Code-shape review: a new section is one more section block in the list markup; no other file or abstraction changes. (No new section is built by this feature.)

**Acceptance Scenarios**:

1. **Given** the reworked panel, **When** a developer adds a seventh section, **Then** it is one more section block in the single vertical list, rendered as the next stacked block, with no layout, registry, or framework change required.

---

### User Story 4 — Narrow windows do not regress (Priority: P3)

The app runs a fixed 1280×720 stage scaled to fit the window. At narrower windows (and thus smaller scale), the single column must remain fully usable — the rework may not introduce clipping, horizontal overflow, or unreachable buttons that the current 3-column flow did not have.

**Why this priority**: Explicit owner requirement ("do not regress"), but secondary to the desktop scroll-and-pick flow that is the request's core.

**Independent Test**: Open the admin screen at the standard stage and at a narrow window; confirm rows are complete, buttons are clickable, and no content is clipped or overflows horizontally in either.

**Acceptance Scenarios**:

1. **Given** a narrow window (stage scaled down to fit), **When** the admin screen renders, **Then** the single column reflows acceptably: no clipped rows, no horizontal overflow, every grant button visible and clickable.

---

### Edge Cases

- **The Ores section is the tallest block (49 rows today)** — the list is simply long; vertical scrolling is the designed answer. No card packing, clamping, or internal sub-columns are reintroduced inside a section.
- **Robots' nested upgrade rows** — the indented sub-row hierarchy (upgrade rows sit under their robot's name row) must survive the rework intact.
- **Content growth** — if `content.oreTypes` / `pickaxes` / `autoMiners` / `backpackUpgrades` grow, the list grows vertically with no layout change; that is the intended scaling path, not an edge case to engineer around.
- **Shafts meta text** — the "N locked" count lives in the section head and must still render (and vanish when zero) exactly as today.
- **Live state while the panel is open** — readouts update from the existing store subscription (e.g. after a grant, or an autosave tick); the rework does not touch reactivity.
- **Very small windows** — fit-to-window scaling shrinks the whole stage; row content must not clip or overflow horizontally at the smallest supported scale.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The admin panel MUST render all sections in ONE vertical column — sections stack top-to-bottom, and no side-by-side or multi-column arrangement of sections is permitted at any viewport size.
- **FR-002**: All six existing sections MUST remain present, in the current order: Currency, Ores, Equipment, Backpack, Robots, Shafts.
- **FR-003**: Every existing grant button MUST keep dispatching the same admin grant intent (same kind, ids, amounts) and produce the same state change as before the rework.
- **FR-004**: Live value readouts (credits total, per-ore amounts, Owned / Equipped tags, upgrade Lv x/max, locked-shaft count) MUST keep rendering and updating from game state.
- **FR-005**: Disabled states MUST be preserved: backpack- and robot-upgrade buttons at max level, and the shafts Unlock-all button when no shaft is locked.
- **FR-006**: The header MUST keep the Admin title, the DEV ONLY stamp, and the Back button; Back MUST return to the screen the admin panel was opened from.
- **FR-007**: The panel MUST remain behind the existing double gate (build-time DEV flag AND runtime localhost hostname), and the production bundle MUST NOT contain the admin UI — the tree-shake / no-op-reducer guarantee is unchanged.
- **FR-008**: Adding a new admin section MUST remain a single self-contained section block appended to the list — no registry, no framework, no layout machinery (the existing deliberately-boring extensibility pattern).
- **FR-009**: Every section and row MUST be reachable by vertical scrolling within the panel; the panel MUST NOT require horizontal scrolling or panning at the standard stage size.
- **FR-010**: At fit-to-window scaled (narrower) sizes the single column MUST reflow acceptably — no clipped content, no horizontal overflow, all grant buttons visible and clickable (no regression from current behavior).
- **FR-011**: This rework MUST NOT change the store, engine, content, save schema, or any surface other than the admin screen and its styles.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the admin screen open at the standard 1280×720 stage, every section is reachable by vertical scrolling only — 0 horizontal scrolls or pans are needed to reach any grant button.
- **SC-002**: 100% of the grant buttons present before the rework produce identical state deltas after it, verified behaviorally: 5 credit buttons; 3 per ore row (49 ore rows today); one Grant per unowned pickaxe (8 pickaxes today); 2 per backpack-upgrade row (1 row today); one Grant per unowned robot tier plus 2 per nested upgrade (4 tiers + 16 upgrade rows today); 1 unlock-all-shafts button.
- **SC-003**: The owner flow "open → scroll down → pick a section → grant" completes without any sideways scanning: sections are visually distinct stacked blocks in one column.
- **SC-004**: Zero diff outside the admin UI surface (the admin screen component and the `.admin-*` style rules): store, engine, content, and save-schema files are untouched, and the production bundle still contains 0 admin UI strings.
- **SC-005**: Adding a seventh section is demonstrably one section block — code review confirms the pattern held with no new abstractions introduced.

## Assumptions

- **A1**: Sections stay always-expanded — no collapse/accordion. The owner asked to "scroll down and just pick"; collapsing would add interaction state nobody requested (recorded as Open Question Q1).
- **A2**: Section order is unchanged (Currency → Shafts), matching the current DOM order.
- **A3**: "All routes must be there" is read as "every existing section is present and reachable in the list" — not new navigation or routing.
- **A4**: The app keeps its fixed 1280×720 stage with fit-to-window scaling; no new responsive breakpoints are introduced by this feature.
- **A5**: Visual decisions (single-column width — full stage vs centered max-width, spacing, whether section cards keep the reused `.panel-face` face) belong to the `/frontend-design` gate (Principle XII) at plan/implement time, not to this spec.
- **A6**: The `bars` and `xp` grant kinds exist in the store's `AdminGrant` union but have no UI buttons today; adding buttons for them is a new grant type and out of scope.
- **A7**: No save-schema change; grants keep bypassing purchase costs and the backpack capacity clamp (existing semantics).
- **A8**: Tests stay CI-only per repo policy; verification follows repo convention — typecheck/lint locally, behavioral probes on the dev server, production-bundle grep for admin strings.

## Open Questions *(non-blocking — defaults documented; resolve at plan time if the owner cares)*

- **Q1**: Should sections stay always-expanded (default, A1), or would the owner prefer collapsible sections for the 49-row Ores and 20-row Robots lists? Default: always-expanded — scroll is the requested mechanism. **Resolved (revision 1, owner feedback 2026-12-22)**: sections stay expanded but NOT fully open — long lists (Ores, Robots) cap their body with an internal vertical scroll area.
- **Q2**: Single-column width — full stage width, or a centered max-width column? Visual decision delegated to the `/frontend-design` gate (A5). **Resolved (revision 1, owner feedback 2026-12-22)**: FULL width — the centered 800px column (research R1) is rejected; rows wrap downward when content does not fit.
- **Q3**: Keep the current section order (default, A2), or reorder sections (e.g. most-used first)? Default: unchanged.

---

## Revision 1 (2026-12-22 — owner feedback on the shipped layout, commit 8d01920)

The owner tried the centered 800px single-column layout and issued three overrides (binding; they amend this spec's resolved defaults, not its frozen surfaces — FR-002…FR-007, FR-011 and the double gate all still hold):

1. **Full width** (amends Q2 / A5): the panel and rows span the full available width — `max-width: 800px; margin-inline: auto` removed from `.admin-screen`.
2. **Wrap from the bottom**: when row content does not fit horizontally at narrow widths it wraps/stacks downward — `flex-wrap: wrap` on `.admin-row` and `.admin-row__buttons`; no clipping, no horizontal overflow.
3. **Internal section scroll** (amends Q1 / A1): long sections are NOT fully open — the Ores list (49 rows) and other tall lists (Robots: 4 tiers + 16 nested upgrade rows) scroll INSIDE their card (`.admin-card__body`: `max-height: 320px; overflow-y: auto`), keeping the page a short scroll-down list of section cards. Short sections are untouched by the cap.

Everything from revision 0 survives: single vertical column, section order, all grants/behaviors, header + DEV ONLY stamp + Back, localhost gate, production tree-shake guarantee, and the one-more-`<AdminSection>`-block extensibility pattern.

## Revision 2 (2026-12-22 — owner feedback on 6a2a1c2)

Owner: "if there is room to place several widgets in width, several may be placed in width. One must ALWAYS be stretched, if logically it has very much empty space." Binding mechanism (amends FR-001's no-side-by-side clause and the rev-1 one-card-per-row layout; DOM order, grants, header, gate all unchanged):

1. **Tiling**: `.admin-flow` becomes a wrapping flex row container; short section cards (`flex: 1 1 340px`) sit side by side when they fit — in the current DOM order the tileable pair is Equipment + Backpack (Currency is followed by tall Ores; Robots blocks Shafts, so those stay lone rows).
2. **One always stretched**: every card grows, so no row ever ends in a trailing gap — a lone card is exactly the stretched card; the tileable pair splits the leftover evenly. A per-row "designate one card" rule (tallest/last) is not expressible in pure CSS without knowing line composition, and a lone Backpack at narrow widths must stretch too — equal grow is the only rule that holds at every width.
3. **Tall sections own their row**: Ores (49 rows) and Robots (20 rows) keep `flex: 1 1 100%` (positional: 2nd/5th child — CSS cannot detect content height; a section appended last tiles as short by default) and keep the rev-1 internal scrollbar (`max-height: 320px`).
4. **Narrow degrade**: `flex-wrap` puts one card per row; rows still wrap content downward (rev 1); nothing clips. Panel stays full width (rev 1).

## Revision 3 (2026-12-22 — owner feedback on fcc2d4c)

Owner: "Robots and Shafts could be done in two columns the same way as Equipment and Backpack — don't you think?" Robots joins tiling: only Ores (2nd child, the 49-row list) keeps the full-width row + internal scrollbar. Short-card basis raised 340px → 480px so lines pack as PAIRS (Equipment+Backpack, Robots+Shafts, ~610px each) instead of a three-card line — the feasible window is (402, 610] at the 1234px flow width (three cards share a line only while 3×basis + 2×14 ≤ width; a pair while 2×basis + 14 ≤ width). Everything else is unchanged: wrapping flex row, equal grow (no trailing gap — a lone card is the stretched one; Currency stays lone because tall Ores blocks its row in the frozen DOM order), graceful narrow wrap, full-width panel, zero JSX/DOM change.