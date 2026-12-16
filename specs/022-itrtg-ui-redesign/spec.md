# Feature Specification: ITRTG-Style UI Redesign

**Feature Branch**: `HOT5/itrtg-redesign`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "Visual redesign of the Infinity Miner UI toward the dense dark panel-game aesthetic of Idling to Rule the Gods (ITRTG). Presentation-only: no game logic, engine, state, or content changes; no public component API changes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Every screen reads as finished, not hollow (Priority: P1)

A player opens any of the five screens and sees a dense, complete panel layout — no large empty regions. Today the Mine screen has an empty centre, Equipment is ~65% black, and the Shop's right column drowns in void.

**Why this priority**: Screen density is the core complaint from the UI audit and the defining trait of the target aesthetic. If screens still read as hollow, the rest of the redesign is decoration on a broken layout.

**Independent Test**: Open each screen at the fixed 1280×720 stage on a fresh save. Pass = every screen's panels tile the available area with no single void region larger than a panel's worth; screenshots reviewed side-by-side with the pre-change captures.

**Acceptance Scenarios**:

1. **Given** a fresh save, **When** the Mine screen opens, **Then** the layout is a three-column panel grid (shafts | vein | operations) plus the action row, with the operations column carrying live data (haul, next-upgrade progress, automation status) instead of empty space.
2. **Given** a fresh save, **When** the Equipment screen opens, **Then** the full pickaxe ladder renders as item cards below the equipped/next-upgrade heroes, and owned automation renders as cards — the screen tiles its height with content instead of ~65% void.
3. **Given** a fresh save, **When** the Shop screen opens, **Then** both columns render dense item cards with per-item stat lines and column summaries, and neither column leaves a large void at default credit counts.
4. **Given** any screen, **When** the player resizes the browser window, **Then** the fixed 1280×720 stage scaling behaviour is unchanged.

---

### User Story 2 — Value hierarchy through rarity (Priority: P1)

The player can tell at a glance how valuable an ore, tool, or miner is: every item card carries a rarity-coloured border/accent derived from authored game data (ore `earliestPickaxeTier`, pickaxe `tier`, miner position in the ladder), and hovering or keyboard-focusing a card reveals a tooltip with its stats.

**Why this priority**: Rarity framing is the signature "ITRTG feel" — it turns a flat list into a loot grid and communicates progression value without new mechanics.

**Independent Test**: Open Inventory, Equipment, Shop, and Market. Pass = each item surface shows a rarity accent, and a mouse hover AND a keyboard focus both reveal a stats tooltip; tooltip content matches authored content values.

**Acceptance Scenarios**:

1. **Given** the Inventory screen, **When** the player hovers an ore card, **Then** a tooltip shows the ore's stats (hardness/density labels, sell-price range, held amount, market value); the same tooltip appears when the card receives keyboard focus.
2. **Given** two ores of different authored tiers, **When** their cards render, **Then** their rarity accents differ, and the accent order matches the authored value order (higher `earliestPickaxeTier` ⇒ higher rarity colour).
3. **Given** pickaxe ladder cards and auto-miner cards, **When** they render, **Then** they carry rarity accents derived from their tier position and show stat tooltips (yield range, hardness/density caps, hits per swing; miner swing interval and upgrade count).
4. **Given** the Market screen, **When** the player hovers an ore row, **Then** a tooltip shows the price range and held/value info; the row keeps its existing price text format.
5. **Given** a touch device with no hover, **When** a card renders, **Then** the primary stats are still visible on the card face without the tooltip (tooltip is enrichment, not the only channel).

---

### User Story 3 — Undiscovered content stays compact (Priority: P1)

On a fresh save the Inventory screen shows ~15 "Undiscovered ore ?" cards that read as a bug. Undiscovered ore must instead be conveyed compactly — silhouette tiles plus a one-line hint — so the unknown never dominates the screen.

**Why this priority**: It is the single most bug-looking surface in the current UI and the first thing a new player sees on Inventory.

**Independent Test**: Fresh save → Inventory. Pass = no large "?" cards; undiscovered ore appears as small dark silhouette tiles with a summary hint line; discovered ores still render full cards.

**Acceptance Scenarios**:

1. **Given** a fresh save (0 ore held), **When** the Inventory screen opens, **Then** undiscovered ore renders as compact silhouette tiles (small, darkened, shape-hinted) grouped under a hint line such as "N ore types undiscovered — dig deeper to reveal", and the screen still shows the Inventory surface label.
2. **Given** the player has mined Copper, **When** Inventory opens, **Then** Copper renders as a full card and the remaining undiscovered ores remain compact tiles.
3. **Given** all ore types discovered, **When** Inventory opens, **Then** no silhouette tiles or hint line render.

---

### User Story 4 — Icons for the game's nouns (Priority: P2)

Credits, ore, pickaxes, and auto-miners each have a simple inline-SVG icon in the game palette, used consistently in the topbar wallet chips, item cards, and shop rows.

**Why this priority**: Icons carry the panel-game density and make scan-paths faster; they are cheap (inline SVG, no assets, no deps).

**Independent Test**: Pass = a credits icon appears in every credits surface (topbar chip, price lines where space allows), ore icons appear on every ore surface, pickaxe/miner icons on their cards and rows; no raster or third-party art is introduced.

**Acceptance Scenarios**:

1. **Given** the topbar, **When** it renders wallet chips, **Then** the credits chip and each ore chip carry their icon beside the value.
2. **Given** item cards in Inventory/Equipment/Shop, **When** they render, **Then** each shows its icon tile (ore crystal / pickaxe / miner glyph).
3. **Given** the repo, **When** the diff is reviewed, **Then** all icons are inline SVG authored in this repo — no copied third-party artwork, no new image files, no new dependencies.

---

### User Story 5 — Tangible game feedback (Priority: P2)

Swinging feels like an event: the pickaxe icon animates on click, the yield float-pop stays, progress bars exist for block hits and upgrade-cost progress, and ambient motion (button glow, bar shimmer) is subtle and constant-but-quiet. All of it honours `prefers-reduced-motion`.

**Why this priority**: Idle miners live on feedback; the audit found click feedback thin (the swing keyframes exist but are never applied) and progress affordances absent outside the vein panel.

**Independent Test**: Click Mine repeatedly. Pass = pickaxe icon plays its swing animation per click; float-pop shows yield; block-hit bar and upgrade-cost progress update; with `prefers-reduced-motion: reduce` emulated, no animation runs.

**Acceptance Scenarios**:

1. **Given** the Mine screen, **When** the player clicks the Mine button, **Then** the pickaxe icon plays a short swing animation and the button gives press feedback.
2. **Given** a block is being broken, **When** hits land, **Then** the hit-progress bar reflects landed/required hits (existing behaviour, restyled).
3. **Given** credits below the next pickaxe cost, **When** the Equipment or Mine operations panel renders the upgrade card, **Then** a cost-progress bar reflects `min(1, credits/cost)`.
4. **Given** `prefers-reduced-motion: reduce`, **When** any of the above interact, **Then** no CSS animation or transition runs beyond the instant state change.

---

### User Story 6 — One coherent dark fantasy-panel theme (Priority: P2)

All five screens, the topbar, the settings dialog, and the stage backdrop share one dark charcoal/fantasy panel aesthetic: dense bordered panels with header strips, gold/ember accents, rarity colour as the saturated hierarchy, Excalifont kept for display headings.

**Why this priority**: A redesign that only restyles screens leaves the shell (topbar, settings, dialogs) mismatched; cohesion is what makes it read as one game.

**Independent Test**: Screenshot review of all five screens + settings dialog. Pass = one palette family, consistent panel/header/card language, no leftover light-theme or emerald-glass fragments.

**Acceptance Scenarios**:

1. **Given** any screen, **When** it renders, **Then** panels use the shared panel treatment (solid dark surface, 1px edge, header strip with uppercase small-caps label).
2. **Given** the settings dialog, **When** it opens, **Then** it matches the new theme (no whiteboard-paper remnants).
3. **Given** the stage backdrop and shell, **When** they render, **Then** background is dark charcoal with the existing ambient glow language, re-tinted to the new palette.

---

### User Story 7 — No CSS debt added; touched legacy removed (Priority: P3)

The redesign does not add `!important` layers or `display:none` overrides on top of legacy selectors. Legacy selectors that are already dead/hidden and are touched by this work are deleted (dead RPG/combat-era blocks, hidden tallies, hidden bars).

**Why this priority**: Keeps the stylesheet maintainable; the file is already ~2900 lines with ~1000 lines of dead theme history.

**Independent Test**: Pass = diff review shows no new `!important` outside pre-existing overridden blocks (net reduction preferred), dead blocks deleted, and `styles.css` line count below the starting count.

**Acceptance Scenarios**:

1. **Given** the diff, **When** reviewed, **Then** no new `!important` declaration or `display:none` legacy-killer rule is introduced beyond what replaces existing ones.
2. **Given** dead legacy blocks (pre-pivot combat/tower/skills/stats panels, hidden mine-tally, hidden composition bar, hidden old market/shop elements), **When** the feature lands, **Then** those rule blocks are deleted and no rendered output changes.
3. **Given** existing button states (disabled Buy, locked rows, depleted Mine), **When** the redesign renders, **Then** every state keeps its existing affordance semantics (disabled = not clickable, visually de-emphasised; locked vs unaffordable remain distinct).

---

### Edge Cases

- A save with every ore discovered: Inventory shows cards only, no silhouette strip (US3 scenario 3).
- Max pickaxe tier equipped: Equipment shows the "Max tier" state in the ladder and hero card; no cost-progress bar.
- Zero owned miners: Equipment automation section keeps its current "not rendered" behaviour; the Mine operations panel shows a hint pointing to the Shop instead of an empty panel.
- Very long numbers (late game, compact notation): card faces must not overflow — values truncate with ellipsis or shrink, tooltips wrap.
- Window smaller than 1280×720: stage scaling unchanged; no screen introduces its own scrollbars at the fixed stage size with shipped content counts (7 pickaxes, 4 miners, 15 ores, 4 shafts).
- `prefers-reduced-motion: reduce`: all new animation suppressed by the existing global guard.
- Keyboard-only navigation: tooltips reachable via focus; focus-visible ring visible on the new palette (contrast-checked).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every screen (Mine, Inventory, Equipment, Shop, Market) MUST render a dense panel layout that fills the 1280×720 stage with no single void region larger than one panel.
- **FR-002**: The Mine screen MUST present shaft selection, vein status, and an operations column carrying live player data (held-ore haul, next-upgrade cost progress, automation status).
- **FR-003**: Item surfaces (ore cards, pickaxe ladder cards, miner cards, shop rows, market rows) MUST carry a rarity accent derived only from authored content data (no new content fields, no engine/store changes).
- **FR-004**: Item surfaces MUST reveal a stats tooltip on hover AND on keyboard focus; primary stats MUST remain visible on the card face without the tooltip.
- **FR-005**: Undiscovered ore MUST render as compact silhouette tiles plus a summary hint line — never as full-size "?" cards; the existing `.inv-card--undiscovered` contract (≥2 elements on Inventory with undiscovered ore) MUST be preserved for the smoke suite.
- **FR-006**: Credits, ore, pickaxe, and auto-miner icons MUST be inline SVG in the game palette; no raster images, no third-party art, no new dependencies.
- **FR-007**: The Mine button MUST play a pickaxe swing animation on click (the existing keyframes become wired), keep the float-pop yield receipt, and keep its depleted/disabled semantics.
- **FR-008**: Upgrade-cost progress MUST render as a bar reflecting `min(1, credits/cost)` wherever the next pickaxe purchase is surfaced as a card.
- **FR-009**: All motion MUST be suppressed under `prefers-reduced-motion: reduce` (existing global guard covers new animations).
- **FR-010**: The theme MUST be coherent across screens, topbar, settings dialog, and stage backdrop; Excalifont MAY remain for display headings.
- **FR-011**: The redesign MUST NOT introduce new `!important` layers or `display:none` overrides on top of legacy selectors; dead legacy selector blocks that this work touches MUST be deleted.
- **FR-012**: All existing behaviours and test contracts MUST be preserved: nav button names, ARIA labels (Vein/Inventory/Equipment/Market), `.mkt-row`/`.mkt-row__price` format, countdown text, shaft selector names/disabled states/`--active` modifier, float-pop text format, exactly one "Equipped" text on the Shop screen after a purchase, `Buy {name}` aria-labels, the combat-regex gate.
- **FR-013**: The engine (`src/engine/`), state (`src/state/`), content (`src/content/`), save schema, and public component props MUST NOT change. Only `src/ui/` (styles + presentational markup) is edited.

### Key Entities

- **Rarity tier**: a presentation-only mapping from authored data (ore `earliestPickaxeTier`, pickaxe `tier`, auto-miner ladder position) to a fixed colour scale (common → mythic). Lives in `src/ui/` only.
- **Panel**: the shared visual unit — solid dark surface, 1px edge, header strip (uppercase, letter-spaced, muted), body.
- **Item card**: panel-family surface for an ore/pickaxe/miner with icon tile, rarity accent, name, value line, and tooltip.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Before/after screenshot pairs (all five screens, same seeded state) show no large void regions on Mine, Equipment, or Shop after the change.
- **SC-002**: 100% of item surfaces across the five screens carry a rarity accent; hover and keyboard-focus tooltips verified on a sample of each surface type.
- **SC-003**: Fresh-save Inventory renders zero full-size "?" cards; undiscovered ore occupies a compact strip (≤ ~15% of screen height).
- **SC-004**: `npm run typecheck`, `npm run lint`, and `npm run build` are green; the CI test suite (not run locally per owner policy) is not knowingly broken — every class/aria/text contract listed in FR-012 is preserved in the diff.
- **SC-005**: `styles.css` net line count decreases (dead legacy deleted exceeds new theme added), with no new `!important` outside replaced blocks.
- **SC-006**: With reduced motion emulated, a click on the Mine button produces no animation frames (instant state change only).

## Assumptions

- The redesign is purely presentational: no new player actions, no save fields, no content-schema changes. Rarity is derived in `src/ui/` from existing authored fields.
- The fixed 1280×720 stage remains the only design target; no responsive breakpoints.
- Shipped content counts (7 pickaxes, 4 auto-miner tiers, 15 ore types, 4 shafts) fit the new layouts without scrollbars.
- Existing tests (smoke + unit) encode the behavioural contract; they are preserved, not modified, by this feature.
- Excalifont (self-hosted) and Space Grotesk (already linked) are the only typefaces; no new font requests.