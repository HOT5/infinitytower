# Feature Specification: Furnace Pure-A Recipe Rows + Copper Bar Icon

**Feature Branch**: `033-furnace-pure-a-recipes`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Furnace recipe rows get the pure-A redesign (owner-approved from mockup v5): the copper row's line becomes an icon flow — copper ore icon, big bold arrow, copper-bar ingot icon — with the written conversion demoted to small text under it and no name block; a new 3D copper ingot icon is added; the 'Smelt' prefix is dropped from every recipe name. Copper only this cycle."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Copper recipe row reads as an icon flow (Priority: P1)

As a player opening the Furnace screen, I see the copper recipe row's main line as a picture of what happens: the copper ore icon, then a big bold arrow, then a copper-bar ingot icon of the same size as the ore icon. There is no recipe title on the row. The written conversion ("10 Copper → 1 Copper Bar") still exists, but demoted to small text under the icon flow.

**Why this priority**: This is the owner-approved core of the feature — the visual language change that makes the furnace screen readable at a glance.

**Independent Test**: Open the Furnace screen and look at the copper recipe row: it shows ore icon → arrow → ingot icon on the main line, small conversion text under it, no title, and the right cluster (timer, held/needed, Queue button) unchanged.

**Acceptance Scenarios**:

1. **Given** the Furnace screen is open with copper smelting unlocked, **When** I look at the copper recipe row, **Then** its main line is the icon flow (ore icon, big bold arrow, ingot icon of the same size) with no recipe title block.
2. **Given** the copper recipe row, **When** I look under the icon flow, **Then** the written conversion "10 Copper → 1 Copper Bar" appears in small text.
3. **Given** the copper recipe row, **When** I have enough copper ore, **Then** the action button is the orange "Queue" button exactly as before.
4. **Given** the copper recipe row, **When** I lack ore (or the queue is full), **Then** the disabled/reason button state is exactly as before.

---

### User Story 2 - Copper bar ingot icon exists (Priority: P2)

As a player, I see a copper-bar ingot icon in the copper row: a 3D-looking ingot (perspective top face with a specular highlight) in the copper palette matched to the existing copper ore dots, consistent with the unique ore icon system established in feature 027.

**Why this priority**: The icon is a required asset for Story 1's row, but it is a standalone deliverable that can be built and verified on its own.

**Independent Test**: The new ingot icon renders at the row's icon size, reads as a copper ingot (not a coin, not a flat rectangle), and matches the copper palette of the existing copper ore icon.

**Acceptance Scenarios**:

1. **Given** the copper recipe row, **When** it renders, **Then** the ingot icon is the same size as the ore icon in the flow.
2. **Given** the ingot icon, **When** compared against the copper ore icon, **Then** the palette matches the copper tones already used for ore dots.

---

### User Story 3 - Recipe names lose the "Smelt" prefix (Priority: P3)

As a player, I see every furnace recipe named by its ore only — "Copper", "Iron", "Magnetite", … — because the whole screen is smelting and the prefix adds no information.

**Why this priority**: A small, self-contained cleanup across all recipe names; delivers value alone and touches nothing else.

**Independent Test**: Open the Furnace screen and read every recipe name: none begins with "Smelt"; everything else on the rows is untouched.

**Acceptance Scenarios**:

1. **Given** the Furnace screen with multiple unlocked recipes, **When** I read the recipe names, **Then** each name is the bare ore name (e.g. "Iron"), never "Smelt Iron".
2. **Given** the iron recipe row, **When** I look at it, **Then** only its name changed — layout, icon, conversion text, timer, held/needed and button are untouched, and it has NO ingot icon this cycle.

---

### Edge Cases

- Research-locked recipes (e.g. Gold Smelting unlock) stay hidden until their unlock node is researched — the row redesign must not change unlock gating.
- The icon flow removes the recipe title from the copper row; the action button must still announce which recipe it queues (accessibility label keeps the recipe identity).
- Recipes other than copper and iron keep their current layout (title + conversion text) — only names are shortened; only the copper row gets the icon flow.
- The queue section rows are out of scope — their text conversion stays as it is.
- Long or narrow layouts: the icon flow plus right cluster must not overlap or wrap on the standard viewport.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The copper recipe row's main line MUST be an icon flow: the existing copper ore icon, then a big bold arrow, then the copper-bar ingot icon at the same size as the ore icon.
- **FR-002** *(V2 "pipeline strip" iteration, 2026-12-19 — supersedes the no-title rule)*: The copper recipe row MUST be a single line: the icon flow, the product title ("Copper Bar"), and the cost chip share one row — no stacked title block and no separate conversion sub-line.
- **FR-003** *(V2 iteration — supersedes the demoted sub-line)*: The written conversion is represented on the copper row by the product title plus a small inline cost chip (input quantity + ore name, e.g. "10 Copper"); the "10 Copper → 1 Copper Bar" sub-line under the flow is removed.
- **FR-004** *(V2 iteration)*: The right cluster of every recipe row (smelt timer, action button with its affordable/disabled states) MUST remain unchanged. The "N held · N needed" counter is removed row-wide; a shortage is signalled instead by a dimmed Queue button (label stays "Queue"; the reason survives in its tooltip + aria-label) and a desaturated ore icon. No blinking or sheen strip exists anywhere on a recipe row — the running state is a static accent underline under the title, visible only while a batch is smelting.
- **FR-005**: The "Smelt" prefix MUST be dropped from every furnace recipe display name (all recipes, not just copper).
- **FR-006**: A new copper-bar ingot icon asset MUST be created: 3D ingot look (perspective top face + specular highlight), copper palette matched to the existing copper ore dots, consistent with the unique ore icon system from feature 027.
- **FR-007**: The iron recipe row MUST keep its current layout (title + conversion text, ore icon only); no iron ingot icon is added this cycle.
- **FR-008**: Recipe rows other than copper and iron MUST keep their current layout; only their names are shortened (FR-005).
- **FR-009**: Recipe visibility gating (research unlocks) and queueing behavior MUST be unchanged by this feature.
- **FR-010**: The action button on the copper row MUST still expose the recipe identity to assistive technology despite the row having no visible title.

### Key Entities

- **Smelt recipe display name**: the user-facing name of a recipe; changes from "Smelt X" to "X" for every recipe.
- **Copper bar ingot icon**: new visual asset representing a copper bar; used in the copper row's icon flow; palette derived from the copper ore icon.
- **Furnace recipe row**: the screen element this feature restructures for the copper row and renames everywhere.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** *(V2 iteration)*: On the Furnace screen, the copper recipe row is one single line — icon flow (ore → arrow → ingot), product title, cost chip — with no stacked block and no sub-line; verified visually against the approved V2 "pipeline strip" mockup.
- **SC-002**: 100% of visible furnace recipe names contain no "Smelt" prefix (all unlocked recipes checked).
- **SC-003**: Queueing behavior is unchanged: a player can still queue copper with enough ore and sees the same timer/held/needed values as before the change.
- **SC-004**: The iron (and all other non-copper) rows keep their previous layout — only the name text differs.
- **SC-005**: All existing automated checks (CI) pass with the change; no behavior regressions in smelting.

## Assumptions

- The approved mockup (may be cleaned up visually; the owner's bullets are authoritative) is at `C:\Users\danii\AppData\Roaming\orca\chat-scratch\d12c7eb601172b6c3731957093acf62f\furnace-full-screen-mockup-v5.html`.
- Pure A was chosen by the owner (the hybrid variant was rejected) — do not re-litigate the layout.
- Copper only this cycle; iron gets its icon-flow treatment and ingot icon in a later cycle.
- The branch stacks on `031-followup-market-bars` while PRs #43 and #44 are open; rebase onto main at implement if they merge first.
- Tests run in CI only; no local test runs.
- The icon artwork direction follows feature 027's unique ore icon system (owner bullet).

## V2 Polish Iteration (owner review, 2026-12-19)

Attempts 1–2 of the pure-A row (`52b5581`, `8e1caa8`) were rejected. The owner picked variant **V2 "Pipeline strip"** from `recipe-row-variants.html` (owner scratch: `chat-scratch/d12c7eb601172b6c3731957093acf62f/`). Owner-approved design bullets:

- Single-line row — no stacked title block.
- Ore icon and ingot icon with a 16px breathing gap; bold thick arrow glyph between them (chunky SVG stroke, not a thin text arrow).
- Cost shown as a small inline chip (input quantity + ore name).
- Static accent underline under the title, visible only while a batch is running; no blinking/sheen strip when idle (the craft-track column and its sheen animation are deleted row-wide).
- No held/needed counter text; shortage = dimmed Queue button + desaturated ore icon (reason kept in tooltip + aria-label).
- Seams kept: `iconFlow` content flag (copper only), `IngotIcon`, research gating + queueing; right cluster (timer, button) behavior otherwise unchanged.

FR-002/FR-003/FR-004/SC-001 above carry the V2 text; the User Story 1 scenario details that described the earlier layout (no title on the row, conversion sub-line under the flow) are superseded by it. Classic rows (iron etc.) keep their icon + name + detail layout per FR-007/FR-008 — the detail line already carries their cost, so no chip is added there this cycle.