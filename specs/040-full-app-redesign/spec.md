# Feature Specification: Full App Redesign — UX + Singularity Visual Layer

**Feature Branch**: `HOT5/040-redesign`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "040-full-app-redesign — full UX + visual redesign of the Infinity Miner app, Singularity palette, phone-friendly HTML mocks"

## Scope

This feature redesigns the **entire Infinity Miner application surface** in two layers:

1. **UX redesign** — structure, navigation, information architecture, and screen
   flows. The UX direction is discovered fresh from the game's own code and content;
   it must not copy or reference any other redesign effort or any other mock set.
2. **UI visual layer** — built on the owner-mandated **Singularity color palette**
   (tokens below are non-negotiable).

**Deliverable (produced in the implement step, specified here):** self-contained
static HTML mock pages under `docs/mocks/040/`, phone-friendly, verified via a
Playwright click/hash walk, copy unslop'd, plus a logo concept per the
logo-design skill. **Mocks only — nothing under `src/` changes.** No PR without
owner approval.

### Singularity Palette (owner-mandated, non-negotiable)

| Token | Value | Role |
|-------|-------|------|
| Background | `#0a0e18` | Cool near-black blue — the one backdrop for every surface |
| Accent 1 | `#58c4dd` | Neon cyan — primary accent, credits, Mine system |
| Accent 2 | `#9d7bd8` | Violet — secondary accent, research/progression |
| Typography | IBM Plex Mono | Monospace throughout — every role, every surface |
| Motif 1 | Softly glowing tabular counters | Wallet/progression numbers glow softly, tabular alignment |
| Motif 2 | Ring-fill gauge around the main action | Circular progress ring encircling the dominant action |

### Style family reference

The result must read as belonging to the **Idling to Rule the Gods / Revolution
Idle** family. Shared traits to honor:

- Dark backdrop
- Luminous compact-notation numbers
- One dominant central action
- Persistent tabbed panels
- Always-visible prestige state (for this game: always-visible progression —
  mining level, research points, credits never buried inside a screen)
- Per-system accent colors
- Dense rows with tooltip multipliers

## Design Direction (binding for the plan step)

**Concept: the deep-space mining console.** The UI reads as an instrumentation
panel of a mining operation run by an observatory-grade console: monospace
instrument readouts, ring gauges, hairline panel bezels, glow only on live
numbers. Grounded in the product's own facts, not decoration: the game's
progression arc ends at interstellar/galactic scale (the "singularity" register
matches the arc), and the app ships as a Telegram mini-app whose players are
physically on phones (the mobile-first IA below matches how the game is
actually played).

### IA redesign (independently discovered)

Current problems found in the shipped app (evidence: `src/ui/App.tsx`, screens):

- **Nav is a flat 7-pill top bar.** Seven text-only pills crowd the top bar and
  do not survive a phone width; navigation carries no icons in the live top bar.
- **Split-brain economics.** Inventory and Market show the same underlying data
  (held ore, prices, selling) on two screens; a player must know which screen
  holds what.
- **Stub screen.** Shop holds only 4 auto-miner purchase rows while rigs are
  also managed in Equipment (shaft assignment, upgrades) — "everything that
  swings" is split across two screens.
- **Critical constraint hidden.** Backpack fullness blocks mining, but capacity
  is only visible on the Inventory screen — far from the action that needs it.
- **Settings mixes registers.** Harmless display options sit next to
  destroy-all-progress reset with no visual separation.

Redesigned information architecture:

- **Five persistent tabs, ordered by the actual gameplay loop** — order encodes
  the loop the player really runs (dig → sell → upgrade → smelt → research):
  1. **Mine** (home, default) — the dominant action screen
  2. **Haul** — Inventory + Market merged: what you carry, what it's worth,
     sell it. Persistent inner tab panel: `Ores | Bars | Storage`
     (Storage = backpack capacity + upgrades + robot backpacks)
  3. **Tools** — Equipment + Shop merged: everything that swings. Persistent
     inner tab panel: `Pickaxes | Rigs` (Rigs = owned auto-miners, shaft
     assignment, upgrades, plus the purchase rows formerly on Shop)
  4. **Furnace** — smelting: queue, recipes, furnace tier upgrade
  5. **Research** — credits→RP conversion + research tree
- **Persistent shell on every page:** status strip (credits counter, research
  points counter, backpack headroom indicator, settings gear) + bottom tab bar
  on narrow viewports (left rail on wide viewports). Progression state
  (level, RP, credits) is always visible — the style family's "always-visible
  prestige state" maps to this game's level/RP/wallet.
- **Mine screen flow (phone):** shaft selector as a horizontal chip row
  (Surface / Iron / Gold with locked states) → vein readout (node name, ore
  channels as dense rows, block-hit progress) → **ring-gauge MINE button** as
  the single dominant central action → mining level + XP bar → Resurvey.
  Compact ops summaries (top haul rows, next-pickaxe preview, rig status) live
  below the action on narrow, in a side column on wide.
- **Backpack headroom moves into the persistent status strip** — the constraint
  that blocks mining is always one glance from the Mine button.
- **Settings regroups into four sections** — Display (UI size), Save
  (export / import / cloud sync), Danger (reset — visually separated, confirm
  dialog), Dev (admin panel entry, dev-build only).
- **Tier numerals only where order is truly sequential** — pickaxe ladder
  (tier 1–8), shaft tier bands, furnace rungs. No decorative numbering
  elsewhere.

### Visual token system (derived from the mandated anchors)

Owner tokens are fixed (table above). Derived tokens stay inside the cool
blue-gray family of the background; glow is reserved for live numbers and the
primary action (restraint — Chanel's rule: one accessory).

| Token | Proposed value | Role |
|-------|----------------|------|
| `void` | `#0a0e18` (owner) | App backdrop |
| `panel` | `#101624` | Panel surface, one step above backdrop |
| `panel-raised` | `#162030` | Raised rows / cards inside panels |
| `edge` | `#223047` | Hairline panel bezels, dividers |
| `text` | `#e2eaf4` | Primary text, cool white |
| `muted` | `#8494ab` | Secondary text, labels |
| `faint` | `#5b6880` | Tertiary text, placeholders |
| `cyan` | `#58c4dd` (owner) | Primary accent; credits; Mine system |
| `violet` | `#9d7bd8` (owner) | Research/progression accent |
| `teal` | `#4fd6b8` (derived) | Haul/market (money) system accent |
| `ice` | `#7fa8e8` (derived) | Tools/rigs system accent |
| `ember` | `#f09a4e` (derived) | Furnace (heat) system accent — the single warm accent |
| `danger` | `#ef6a5a` (derived) | Destructive actions only (reset) |

Per-system accent = tab icon tint + screen header accent (style-family trait).

**Typography roles (all IBM Plex Mono):** display (600–700, uppercase eyebrows
with wide tracking), body (400), data (500, tabular figures — inherent to the
family; compact notation for large numbers per `src/lib/format.ts` behavior:
`1.25M`, `3.4k`). Weight/tracking contrast carries personality since the family
is fixed.

**Signature element (the one risk):** the ring-fill gauge encircling the MINE
button, filling/draining with vein depletion — the hero of the home screen.
Everything around it stays quiet: hairline bezels, no gradients on panels,
glow only on counters and the ring.

**Motion:** restrained. Swing feedback (pickaxe glyph strike + floating
compact-notation ore pops), counter glow pulse on gain, ring transition on
depletion, tab-switch fade ≤150ms. Respect `prefers-reduced-motion`. No
ambient animation loops.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Owner reviews the redesigned home screen on a phone (Priority: P1)

The owner opens the Mine mock page on a phone browser. They see the full shell
(status strip with glowing credits/RP/backpack counters, bottom tab bar), the
shaft chip row, the vein readout with dense ore-channel rows, and one dominant
ring-gauge MINE button. They can tap every tab and land on a working page.

**Why this priority**: Mine is the game's home and the dominant action; if the
home screen and the navigation shell do not convince on a phone, nothing else
matters. P1 alone delivers a reviewable, viable artifact (the shell + home).

**Independent Test**: Open `docs/mocks/040/index.html` at a phone viewport;
verify shell, Mine content, and that each tab link navigates to its page.

**Acceptance Scenarios**:

1. **Given** the Mine page at a 390px-wide viewport, **When** it renders,
   **Then** there is no horizontal scroll, the status strip shows credits,
   research points, and backpack headroom, and the MINE button carries a
   visible ring gauge.
2. **Given** any page with the tab bar, **When** a tab is tapped, **Then** the
   app navigates to that surface's page and the active tab is visibly marked.
3. **Given** the Mine page, **When** the owner inspects the vein area,
   **Then** ore channels render as dense rows with real content names (e.g.
   Chalcopyrite, Iron, Pyrite, Copper) and locked shafts show their unlock
   hint.

---

### User Story 2 - Owner reviews the economic loop: carry, sell, upgrade (Priority: P2)

The owner walks the loop the game actually runs: open **Haul** (ores with
prices and sell controls, bars at flat prices, storage/backpack state), then
open **Tools** (pickaxe ladder with craft/repair/durability, rigs with shaft
assignment and upgrades, purchase rows for unowned rigs).

**Why this priority**: The merged Haul and Tools screens carry the majority of
the game's content and are the biggest IA change in the redesign; the owner
must be able to verify every current element survived the merge.

**Independent Test**: Open the Haul and Tools pages; verify all inner tabs and
all elements listed in the surface-coverage table below are present.

**Acceptance Scenarios**:

1. **Given** the Haul page, **When** inner tabs are cycled, **Then** the Ores
   view shows held amounts, live prices, and sell controls; the Bars view shows
   flat prices and per-row sell; the Storage view shows backpack used/capacity,
   capacity upgrade rows, and robot backpack contents.
2. **Given** the Tools page, **When** the Pickaxes tab is open, **Then** the
   equipped pickaxe, the next-tier craft preview with materials have/need, the
   full ladder with per-tier durability and repair controls, and locked tiers
   are all visible.
3. **Given** the Tools page Rigs tab, **When** rigs are listed, **Then** owned
   rigs show shaft assignment and upgrade rows, and unowned rigs show their
   purchase cost and prerequisite lock state.

---

### User Story 3 - Owner reviews production and progression (Priority: P3)

The owner opens **Furnace** (tier header, queue with progress and countdowns,
recipe rows as icon-flow strips, upgrade control) and **Research** (RP
balance, conversion row, research tree with statuses and prerequisites).

**Why this priority**: These surfaces are fewer and more stable than the
merged screens; they complete coverage but depend on the shell being
reviewable first.

**Independent Test**: Open the Furnace and Research pages; verify every
element in the surface-coverage table is present.

**Acceptance Scenarios**:

1. **Given** the Furnace page, **When** recipes render, **Then** each row shows
   the ore→bar icon flow with batch cost and duration, and research-locked
   recipes (Gold, Redstone smelting) are marked as locked or hidden per the
   snapshot state.
2. **Given** the Research page, **When** the tree renders, **Then** all five
   nodes show cost, description, and status (researched / available / locked
   with missing prerequisites named).

---

### User Story 4 - Owner reviews shell states: settings, dialogs, admin (Priority: P4)

The owner opens the settings page (four regroupped sections with Danger
visually separated), the dialogs page (reset confirmation, export save, import
save with error state), and the admin page (dev-only grant console).

**Why this priority**: These are secondary surfaces; they complete the 11-surface
coverage requirement but are not part of the core play loop.

**Independent Test**: Open each page; verify all states and controls listed in
the surface-coverage table render.

**Acceptance Scenarios**:

1. **Given** the settings page, **When** it renders, **Then** sections are
   Display / Save / Danger / Dev, and the reset item is visually separated from
   the harmless items.
2. **Given** the dialogs page, **When** all three dialog states render,
   **Then** the confirm dialog states the consequences plainly, the export
   dialog shows a save code, and the import dialog shows its error state.
3. **Given** the admin page, **When** it renders, **Then** it is labeled
   dev-only and covers currency, ores, equipment, backpack, robots, and shafts
   grant sections.

---

### Surface coverage table (all 11 surfaces → mock pages)

| # | Surface (current app) | Redesign home | Mock page |
|---|----------------------|---------------|-----------|
| 1 | Mine screen | Mine tab (home) | `index.html` |
| 2 | Inventory screen | Haul tab → Storage inner tab | `haul.html` |
| 3 | Market screen | Haul tab → Ores/Bars inner tabs | `haul.html` |
| 4 | Equipment screen | Tools tab → Pickaxes inner tab | `tools.html` |
| 5 | Shop screen | Tools tab → Rigs inner tab (purchase rows) | `tools.html` |
| 6 | Furnace screen | Furnace tab | `furnace.html` |
| 7 | Research screen | Research tab | `research.html` |
| 8 | Shell / top bar | Status strip + tab bar (persistent on every page) | all pages |
| 9 | Settings overlay | Settings page + gear in status strip | `settings.html` |
| 10 | Dialogs (confirm / export / import) | Dialogs page | `dialogs.html` |
| 11 | Dev admin screen | Admin page (dev-build only) | `admin.html` |

Plus: **logo concept** (per the logo-design skill) rendered in the shell brand
slot on every page, with a standalone concept sheet.

### Edge Cases

- **Very narrow viewport (360px):** tab bar labels, wallet counters, and ring
  gauge must remain legible and tappable (≥44px targets); no horizontal scroll
  on any page.
- **Long numbers:** compact notation everywhere (`1.25M`, `80.4k`); counters
  must not wrap or overflow the status strip at maximum realistic lengths.
- **Empty and blocked states:** depleted vein, backpack full (mining blocked
  with a direction to sell), no rigs owned, max pickaxe tier, empty furnace
  queue, zero RP — each renders as an invitation to act, never a dead end.
- **Locked content:** locked shafts (unlock hint), locked rigs (prerequisite),
  research-locked recipes and pickaxe tier (hidden or marked locked per the
  snapshot), locked research nodes (missing prerequisites named).
- **Contrast:** body text and controls meet WCAG AA contrast against `#0a0e18`
  and panel surfaces; glow never reduces legibility.
- **Reduced motion:** all animation collapses under `prefers-reduced-motion`.
- **Offline review:** every page must render with zero network requests
  (fonts inlined as base64) — the owner opens the file from a phone with no
  dev server.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The deliverable MUST be static HTML mock pages under
  `docs/mocks/040/` covering all 11 surfaces per the coverage table, plus the
  logo concept.
- **FR-002**: Every mock page MUST be self-contained: all styles inlined,
  IBM Plex Mono inlined as base64 `@font-face`, zero external references (no
  CDN links, no remote fonts, no network images).
- **FR-003**: Every page MUST use the Singularity palette: background `#0a0e18`,
  accents `#58c4dd` / `#9d7bd8`, IBM Plex Mono for all type, with the derived
  token system above for surfaces, text, and per-system accents.
- **FR-004**: The shell MUST persist on every page: status strip (credits,
  research points, backpack headroom, gear) and navigation (bottom tab bar on
  narrow viewports; left rail on wide viewports). Progression state is always
  visible.
- **FR-005**: Navigation MUST be five tabs in loop order (Mine, Haul, Tools,
  Furnace, Research); inner tab panels on Haul (`Ores | Bars | Storage`) and
  Tools (`Pickaxes | Rigs`); every surface reachable in one tap from any other.
- **FR-006**: The Mine screen MUST present one dominant central action — the
  MINE button encircled by a ring-fill gauge showing vein depletion — with the
  shaft chip row, dense ore-channel rows, block-hit progress, mining level +
  XP, and Resurvey around it.
- **FR-007**: All gameplay numbers MUST render in compact notation with
  tabular alignment and soft glow on the persistent counters; tooltip
  multipliers/details on dense rows (style-family trait).
- **FR-008**: Mock content MUST be real game content from `src/content/mining.ts`
  (ore names, pickaxe tiers, shaft names, recipes, research nodes, costs) in a
  plausible snapshot state — never lorem or placeholder strings.
- **FR-009**: Pages MUST be phone-friendly: correct and tappable at 360–430px
  width, no horizontal scroll, tap targets ≥44px, responsive up to desktop
  width where wide layouts expand naturally.
- **FR-010**: All mock pages MUST be walkable by a Playwright click/hash walk:
  tab and inner-tab navigation MUST work via clicks and/or hash fragments so
  every surface is verifiable programmatically without screenshots.
- **FR-011**: Copy MUST be unslop'd (per the unslop skill): plain verbs,
  sentence case, specific game vocabulary, no AI-sounding filler, no
  exclamation marks, no "Welcome to" framing.
- **FR-012**: Motion MUST be restrained and purposeful (swing feedback, counter
  gain pulse, ring transition, tab fade ≤150ms) and MUST collapse under
  `prefers-reduced-motion`.
- **FR-013**: The logo concept MUST follow the logo-design skill
  (`C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md`) and
  appear in the shell brand slot on every page plus a standalone concept sheet.
- **FR-014**: Nothing under `src/` MAY change; the feature ships mocks only.
  No PR without owner approval.
- **FR-015**: Visual/interactive decisions in the implement step MUST run the
  `/frontend-design` gate (Constitution XII), and implementation MUST run with
  the ponytail skill engaged (Constitution X).
- **FR-016**: Design MUST NOT reference, read, or copy any other redesign
  effort or any other mock set; everything derives from the game's own code,
  the mandated palette, and this spec.

### Key Entities

- **Mock page**: one self-contained HTML file; renders one surface (or one
  shell state) with the persistent shell; cross-links to sibling pages.
- **Design token set**: the color/type/motion tokens above — the single source
  for every visual decision in the mocks.
- **Surface**: one of the 11 current-app surfaces; every surface maps to a row
  in the coverage table and must be visibly represented.
- **Snapshot state**: the plausible game state the mocks depict (early-to-mid
  game: a few hundred credits, held copper/iron/coal, tier-2 pickaxe equipped
  with partial durability, one rig owned, one research node bought) — chosen so
  locked, affordable, and in-progress states all appear at once.
- **Logo concept**: the brand mark for the shell (singularity/mining motif),
  inline SVG, per the logo-design skill.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the 11 surfaces are represented in `docs/mocks/040/` per
  the coverage table (countable: 8 HTML pages + logo concept sheet).
- **SC-002**: 0 external network references in every page (verified by a
  Playwright walk asserting zero non-file requests; fonts inlined).
- **SC-003**: A phone-width review pass (390×844) completes with no horizontal
  scroll and no text clipping on any page; tap targets ≥44px on all controls.
- **SC-004**: A Playwright click/hash walk reaches every tab and every inner
  tab on every page with zero failures and zero screenshots required.
- **SC-005**: The owner can complete the full review walk on a phone in one
  sitting: open the folder, tap through Mine → Haul → Tools → Furnace →
  Research → settings → dialogs → admin without dead ends.
- **SC-006**: Color audit: every page uses only tokens from the design token
  set; background is exactly `#0a0e18`; accents exactly `#58c4dd` / `#9d7bd8`.
- **SC-007**: Copy audit: zero filler phrases (unslop skill's banned list)
  across all pages; all game terms match `src/content/mining.ts` exactly.
- **SC-008**: `git diff` shows zero changes under `src/`.

## Assumptions

- **Mocks only.** The live app (`src/`) keeps its current Charcoal Forge
  implementation; adapting the shipped app to this redesign is a separate
  future feature with its own spec. This spec's deliverable is the mock set.
- **Phone-first review.** The owner reviews on a phone; pages are designed
  mobile-first and expand on wide viewports. The live app's fixed 1280×720
  stage constraint does not bind the mocks.
- **IA merges are my discovered direction.** The task delegates UX direction
  discovery ("independently discover"); the Haul and Tools merges are design
  decisions of this spec, not owner mandates. All original content is
  preserved — merges relocate, never drop.
- **Snapshot state.** Mocks depict an early-to-mid game snapshot (see Key
  Entities) so that locked, affordable, and in-progress states coexist; exact
  values are chosen at plan/implement time to stay plausible against real
  content.
- **"Prestige state" mapping.** This game has no prestige layer; the style
  family's always-visible prestige trait maps to always-visible progression
  (mining level, RP, credits) in the persistent shell.
- **No combat language anywhere** (Constitution XI): copy and labels stay in
  mining/extraction vocabulary.
- **npm-only tooling; tests run in CI only** (standing owner rules) — the
  Playwright walk runs in the implement step under those rules.
- **Dev server, if needed for verification**, is launched detached via WMI per
  standing rules; mocks themselves need no server (file:// openable).