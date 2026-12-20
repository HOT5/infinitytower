# Feature Specification: Full App Redesign

**Feature Branch**: `HOT5/039-redesign`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "039 full app redesign — UX redesign + UI visual layer (Singularity palette), self-contained phone-friendly HTML mocks"

## Surfaces in Scope

All 11 surfaces of the app get a redesigned mock:

1. **Mine**: the home surface. Swing action, veins, shaft selector, mining XP/level.
2. **Inventory**: ore and bar stock, backpack/robot capacity.
3. **Equipment**: pickaxe ladder, durability and repair, materials, automation.
4. **Shop**: auto-miner purchases and upgrades.
5. **Market**: live prices, sell actions, bars, market cycle.
6. **Furnace**: smelting recipes and batch queue.
7. **Research**: research points and the research tree.
8. **Shell / top bar**: brand, navigation, always-visible wallet and progression state.
9. **Settings overlay**: UI size, cloud save, export/import, reset, admin entry.
10. **Dialogs**: reset confirm, save export, save import.
11. **Dev admin**: developer surface behind the admin gate.

## UX Direction (independently derived)

The current app is a fixed 1280×720 stage with equal-weight nav pills and screens that bury
progression state inside individual surfaces (level/XP lives only on Mine). The redesign
restructures around the core loop, ore becomes credits and credits buy upgrades, following
the Idling-to-Rule-the-Gods / Revolution Idle family conventions:

- **Loop-first shell.** A persistent status strip is visible on every surface and carries the
  progression state that matters everywhere: credits, research points, mining level with XP
  bar, and the active shaft. The player never leaves the loop's context.
- **One dominant central action.** The Mine surface is built around a single large swing
  target. Everything else on the surface (vein rows, shaft selector) sits around it at lower
  visual weight. No competing primary buttons.
- **Ring-fill gauge on the main action.** The ring around the swing target encodes the active
  vein's remaining percentage. Depletion is the game's central tension, so that share is the
  most characteristic state to wrap around the action. Tool durability stays a dense row
  readout on Equipment, not the ring.
- **Persistent tabbed panels.** Navigation is a persistent tab rail (icon + label), ordered by
  loop role: Mine, Inventory, Equipment, Shop, Market, Furnace, Research. Dense surfaces
  (Equipment, Market, Furnace, Research) keep persistent sub-tabs inside the surface instead of
  long scroll columns.
- **Phone-first geometry.** The mocks must read on a phone: below desktop width the tab rail
  becomes a bottom thumb bar, screens stack vertically, and no surface scrolls horizontally.
  The fixed-stage scaling model is not carried into the mocks.
- **Dense rows with tooltip multipliers.** Rows are compact tabular lines (value, rate,
  delta); hovering or tapping a row exposes the multiplier breakdown behind the number.
- **Always-visible prestige-like state.** Research points and level sit in the strip at all
  times, the family convention for "where am I in the run".
- **Per-system accent colors.** Each surface family gets its own accent derived from the two
  mandated accents (cyan `#58c4dd`, violet `#9d7bd8`), so the player learns "this color = this
  system" the way the family games do.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Phone review of the core loop (Priority: P1)

The owner opens the mock set on a phone and judges the redesign where it matters most: the
shell, the tab navigation, and the Mine surface with its dominant swing action, ring gauge,
and glowing counters.

**Why this priority**: Mine is the surface the player lives on, and the owner's review
happens from a phone. If the core loop does not read on a phone screen, nothing else in the
set matters.

**Independent Test**: Open the mock index at phone width; the status strip, tab rail, and
Mine surface render with the dominant action and ring gauge, with no horizontal scroll.

**Acceptance Scenarios**:

1. **Given** the mock index opened at phone width (≤ 430 px), **when** the page loads,
   **then** the shell shows the always-visible progression strip (credits, research points,
   level + XP, active shaft) and the persistent tab navigation without horizontal scroll.
2. **Given** the Mine surface, **when** it renders, **then** exactly one dominant central
   action target is present, wrapped in a ring-fill gauge showing the active vein's
   remaining share, with vein rows and shaft selection at lower visual weight around it.
3. **Given** any surface at phone width, **when** the reviewer interacts, **then** all tap
   targets are touch-sized and content stacks vertically.

---

### User Story 2 - Walk all 11 surfaces by click/hash (Priority: P1)

A reviewer moves through every surface using clicks and hash links only: the seven game
screens, the shell, the settings overlay, the dialogs, and the dev admin.

**Why this priority**: Coverage is the owner's explicit requirement; a mock set that misses
a surface cannot be approved as a full redesign.

**Independent Test**: An automated click/hash walk visits all 11 surfaces from the index;
each renders its characteristic content.

**Acceptance Scenarios**:

1. **Given** the mock index, **when** each tab or link is followed in turn, **then** all 11
   surfaces render, each reachable within two interactions from the index.
2. **Given** the settings overlay and dialogs, **when** opened from the shell, **then** they
   appear over the current surface with their full control set (UI size, cloud save, export,
   import, reset confirm, admin entry).
3. **Given** the dev admin surface, **when** reached, **then** it is clearly marked as
   developer-only and matches the redesign's visual language.

---

### User Story 3 - Singularity visual layer conformance (Priority: P2)

Every mock uses the mandated palette and typography: background `#0a0e18`, neon cyan
`#58c4dd`, violet `#9d7bd8`, IBM Plex Mono throughout, softly glowing tabular counters, and
the ring-fill gauge motif.

**Why this priority**: The palette is owner-mandated and non-negotiable, but it decorates
structures that must already exist (US1/US2) to be judged.

**Independent Test**: A color/type audit of the rendered mocks: mandated hex values present
exactly, all text set in IBM Plex Mono (or the monospace fallback), counters glowing and
tabular.

**Acceptance Scenarios**:

1. **Given** any mock surface, **when** inspected, **then** the background is `#0a0e18` and
   the only saturated accents are derived from `#58c4dd` and `#9d7bd8`.
2. **Given** any numeric display, **when** rendered, **then** it uses tabular figures with a
   soft glow and compact notation for large values.
3. **Given** two different surface families, **when** viewed side by side, **then** their
   accent colors distinguish them while staying inside the mandated palette family.

---

### User Story 4 - Self-contained, offline delivery (Priority: P2)

The mock set is static HTML with zero external references: fonts inlined as base64, no CDN
assets, no network calls. It opens from `file://` or any static host and is verified by an
automated click/hash walk.

**Why this priority**: The owner reviews from a phone with no guarantee of hosting; the set
must just work when opened.

**Independent Test**: Open every page with the network disabled (or from `file://`); all
render fully; the automated walk completes with zero failed requests.

**Acceptance Scenarios**:

1. **Given** a mock page opened offline, **when** it loads, **then** typography, icons, and
   colors all render with zero external requests.
2. **Given** the automated walk, **when** it follows every link and hash target, **then** no
   dead links, missing assets, or console errors appear.

---

### User Story 5 - Copy that does not sound generated (Priority: P3)

All mock copy is plain, specific, and free of AI-sounding filler: labels, buttons, empty
states, tooltips, toasts.

**Why this priority**: Copy quality affects the review impression but not the structures
underneath; it is verified after the set renders.

**Independent Test**: A copy pass against the unslop checklist finds no filler phrases, no
vague praise, and no hedging language.

**Acceptance Scenarios**:

1. **Given** the full mock set, **when** the copy is reviewed, **then** no sentence matches
   known AI-filler patterns and every label names what the player controls.
2. **Given** an empty or locked state, **when** rendered, **then** the copy tells the player
   what to do next in plain terms.

### Edge Cases

- Very narrow widths (360 px) must not produce horizontal scroll on any surface.
- Extreme compact-notation values (e.g. `1.23e300`-scale numbers) must fit their rows and
  chips without overflow or clipping.
- Empty and locked states (no ore carried, depleted vein, zero research points, unaffordable
  shop items) render direction, not dead space.
- Font inlining failure degrades to the monospace fallback stack; layout must not shift
  catastrophically.
- Pages must work from `file://` with no origin-dependent behavior.
- No combat vocabulary appears anywhere in mock copy or labels (Constitution Principle XI).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The mock set MUST cover all 11 surfaces listed under "Surfaces in Scope".
- **FR-002**: The shell MUST carry an always-visible progression strip on every surface:
  credits, research points, mining level with XP bar, active shaft.
- **FR-003**: The Mine surface MUST present exactly one dominant central action target with a
  ring-fill gauge around it; the ring MUST encode the active vein's remaining share.
- **FR-004**: Navigation MUST be a persistent tab rail ordered Mine, Inventory, Equipment,
  Shop, Market, Furnace, Research; dense surfaces MUST use persistent sub-tabs inside the
  surface rather than long scroll columns.
- **FR-005**: The visual layer MUST use the mandated tokens exactly: background `#0a0e18`,
  accent `#58c4dd`, accent `#9d7bd8`. Derived tints and shades of these two hues are allowed
  for borders, hover, and glows. No other saturated hue is allowed.
- **FR-006**: All text MUST be set in IBM Plex Mono, inlined as base64 in the mock pages,
  with a monospace fallback stack.
- **FR-007**: Numeric displays MUST render as glowing tabular counters (tabular figures,
  soft glow) using compact notation for large values.
- **FR-008**: Surface families MUST be distinguishable by per-system accent colors derived
  from the two mandated accents.
- **FR-009**: Data rows MUST be dense tabular lines exposing value and rate at rest, with the
  multiplier breakdown revealed on hover or tap.
- **FR-010**: The mocks MUST be self-contained static HTML: zero external references (no CDN,
  no remote fonts, no network calls), openable offline from `file://`.
- **FR-011**: The mocks MUST be phone-friendly: legible at 360 px width, no horizontal
  scroll, touch targets at least 44 px, proper viewport metadata; below desktop width the
  tab rail becomes a bottom thumb bar.
- **FR-012**: Navigation between surfaces MUST work via clicks and hash links, and the full
  set MUST be verifiable by an automated click/hash walk with zero dead links or console
  errors.
- **FR-013**: All mock copy MUST pass the unslop review: plain verbs, sentence case, no
  filler; empty and locked states give direction.
- **FR-014**: The implement step MUST produce a logo concept for the app per the
  logo-design skill and use it in the mock shell.
- **FR-015**: Nothing under `src/` changes in this feature; the deliverable is mocks only.
  No pull request opens without owner approval.
- **FR-016**: This work MUST NOT reference, read, or copy any other redesign effort (items
  52/53, branches 040/041) or any mock set from earlier features.
- **FR-017**: No combat vocabulary appears in any mock's rendered text or labels: enemies,
  HP, attack, defence.

### Key Entities

- **Design token set**: the mandated colors, typeface, glow treatment, ring-gauge motif, and
  per-system accent derivations; the single source the mocks draw from.
- **Surface mock page**: one navigable representation of a surface (or the shell/overlay/
  dialog group), carrying representative game state (values, rows, locked states).
- **Progression strip**: the shell element holding credits, research points, level + XP,
  active shaft; visible on every surface.
- **Tab rail / thumb bar**: persistent navigation, top or side on desktop width, bottom on
  phone width.
- **Ring gauge**: the fill ring around the dominant Mine action encoding vein remaining.
- **Multiplier tooltip**: the hover/tap reveal behind dense rows.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 11 surfaces are reachable from the mock index within two interactions.
- **SC-002**: The automated click/hash walk completes with zero dead links, zero missing
  assets, and zero console errors.
- **SC-003**: Every page loads with zero external network requests (offline / `file://`).
- **SC-004**: Every surface renders at 360 px width with no horizontal scroll and all tap
  targets at least 44 px.
- **SC-005**: The owner completes the full review from a phone without opening a desktop.
- **SC-006**: A color/type audit finds the mandated hex values exact and all text in IBM Plex
  Mono or the monospace fallback.
- **SC-007**: The copy pass finds zero AI-filler phrases across all mock text.

## Assumptions

- The deliverable of this feature is the mock set itself; porting the redesign into the live
  app (`src/`) is a separate future feature and is explicitly out of scope here.
- "Phone-friendly" means a modern mobile browser at widths of 360 px and up.
- The current shipped feature set (mining tiers, ore types, shafts, furnace, research,
  auto-miners, market) is authoritative for what data each surface shows; the redesign changes
  structure and appearance, not game mechanics or numbers.
- Mock copy is in English.
- IBM Plex Mono is available under its open font license for base64 inlining.
- Page organization (single page with hash sections vs. multiple linked pages) is decided at
  the plan step; the spec only requires click/hash navigability (FR-012).