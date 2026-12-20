# Feature Specification: Full App Redesign — UX + Singularity Visual Layer

**Feature Branch**: `HOT5/040-redesign`

**Created**: 2026-12-20

**Revised**: 2026-12-20 — revision 2

**Status**: Draft

**Input**: User description: "040-full-app-redesign — full UX + visual redesign of the Infinity Miner app, Singularity palette, phone-friendly HTML mocks"

**Revision note (v2)**: The owner rejected the v1 UX direction — its tab rail and
mode-switching panels converged with other redesign efforts and must be replaced.
Revision 2 swaps the entire navigation/IA structure for the owner-mandated
**one-scroll-canvas paradigm**: the whole game lives on one continuous vertical
scroll page (phone-first portrait); sections stack top to bottom in gameplay-loop
order; navigation is scroll plus a sticky mini-nav of anchor chips. Tab rails,
mode-switching panels, inner tab panels, and separate pages per surface are
forbidden. The visual layer (Singularity palette, derived tokens, typography,
the ring-gauge signature) and the mid-game snapshot-data approach carry over from
v1 unchanged; everything tab-structured is replaced.

## Scope

This feature redesigns the **entire Infinity Miner application surface** in two layers:

1. **UX redesign** — structure, navigation, information architecture, and screen
   flows, bound to the one-scroll-canvas paradigm above. The UX direction must not
   copy or reference any other redesign effort or any other mock set.
2. **UI visual layer** — built on the owner-mandated **Singularity color palette**
   (tokens below are non-negotiable).

**Deliverable (produced in the implement step, specified here):** a single
self-contained static HTML page under `docs/mocks/040/` — `index.html` — that is
the whole game on one scroll canvas, covering all 11 surfaces; plus a standalone
logo concept sheet `logo.html`. Phone-first portrait, verified via a Playwright
chip-click/scroll walk, copy unslop'd. **Mocks only — nothing under `src/`
changes.** No PR without owner approval.

### Singularity Palette (owner-mandated, non-negotiable)

| Token | Value | Role |
|-------|-------|------|
| Background | `#0a0e18` | Cool near-black blue — the one backdrop for every section |
| Accent 1 | `#58c4dd` | Neon cyan — primary accent, credits, Mine system |
| Accent 2 | `#9d7bd8` | Violet — secondary accent, research/progression |
| Typography | IBM Plex Mono | Monospace throughout — every role, every section |
| Motif 1 | Softly glowing tabular counters | Wallet/progression numbers glow softly, tabular alignment |
| Motif 2 | Ring-fill gauge around the main action | Circular progress ring encircling the dominant action |

### Style family reference

The result must read as belonging to the **Idling to Rule the Gods / Revolution
Idle** family. Shared traits to honor:

- Dark backdrop
- Luminous compact-notation numbers
- One dominant central action (the hero at the top of the canvas)
- Persistent tabbed panels — **this trait is overridden by the paradigm**:
  structure is one scroll canvas with anchor-chip navigation, never tabbed panels
- Always-visible progression state (mining level, research points, credits never
  buried — they live in the sticky status strip)
- Per-system accent colors (each canvas section carries its system accent)
- Dense rows with detail on tap (hover-dependent detail is forbidden — tap-opened
  or always-visible instead)

## Design Direction (binding for the plan step)

**Concept: the deep-space mining console** (unchanged from v1). The UI reads as an
instrumentation panel of a mining operation run by an observatory-grade console:
monospace instrument readouts, ring gauges, hairline panel bezels, glow only on
live numbers. Grounded in the product's own facts: the progression arc ends at
interstellar/galactic scale (the "singularity" register matches the arc), and the
app ships as a Telegram mini-app whose players are physically on phones — the
single scroll flow below matches how an idle game is actually played on a phone
(one thumb, one page, scroll and tap).

### IA redesign v2 — one scroll canvas (owner-mandated paradigm)

Problems found in the shipped app (evidence: `src/ui/App.tsx`, screens) carry over
from v1 and remain valid; the paradigm resolves each differently:

- **Nav is a flat 7-pill top bar** that does not survive a phone width →
  replaced by a sticky header: status strip + a compact anchor-chip row. There is
  no tab rail; navigation is scroll plus chips.
- **Split-brain economics** (Inventory and Market show the same underlying data
  on two screens) → one **Haul** section stacks carry, prices, sell controls, and
  storage as adjacent full-width blocks inside the same scroll flow.
- **Stub screen** (Shop rows split from Equipment rig management) → one **Tools**
  section stacks the pickaxe block above the rigs block; everything that swings
  lives in one scroll region.
- **Critical constraint hidden** (backpack fullness blocks mining but capacity
  was only visible on the Inventory screen) → backpack headroom stays in the
  always-visible sticky status strip, one glance from the MINE button.
- **Settings mixes registers** → the Settings section regroups into four blocks
  (Display / Save / Danger / Dev) with Danger visually separated, at the bottom
  of the canvas.

The redesigned canvas, top to bottom:

```
┌────────────────────────────────────┐
│ ◉ logo   420 cr   50 RP   Lv 2   pack 95/100 │ sticky status strip (glow counters)
│ [Mine][Haul][Tools][Furnace][Research][Settings] │ sticky anchor chips
├────────────────────────────────────┤
│ MINE  (cyan) — hero                │
│  shaft chips · ring-gauge MINE     │
│  vein readout · ore rows · XP · Resurvey │
├────────────────────────────────────┤
│ HAUL  (teal)                       │
│  Ore carry → Bars → Backpack blocks│
├────────────────────────────────────┤
│ TOOLS  (ice)                       │
│  Pickaxes block → Rigs block       │
├────────────────────────────────────┤
│ FURNACE  (ember)                   │
│  queue · recipes · upgrade         │
├────────────────────────────────────┤
│ RESEARCH  (violet)                 │
│  conversion · tree                 │
├────────────────────────────────────┤
│ SETTINGS  (muted)                  │
│  Display · Save · Danger · Dev     │
├────────────────────────────────────┤
│ ADMIN  (dev-only, final section)   │
└────────────────────────────────────┘
   dialogs = overlay modals on the canvas
```

Binding structural decisions:

- **One continuous vertical scroll page.** Every surface is a full-width section
  of the same canvas; the page never switches modes. Sections stack in the order
  the player actually runs the loop — dig → haul/sell → upgrade → smelt →
  research — so scroll position mirrors gameplay priority.
- **Sticky header, two compact rows.** Row 1: brand slot (logo), credits,
  research points, mining level, backpack headroom — the always-visible
  progression state. Row 2: the anchor-chip mini-nav (Mine · Haul · Tools ·
  Furnace · Research · Settings). The chip row scrolls horizontally on narrow
  viewports; the page itself never scrolls horizontally. The v1 settings gear is
  dropped — the Settings chip replaces it.
- **Anchor chips are the only navigation.** Tapping a chip smooth-scrolls to its
  section; the chip for the section currently in view is passively highlighted
  (scroll-position indicator, not a mode switch). Sections land fully visible
  below the sticky header when jumped to.
- **Section order and grouping** (this spec's decision inside the mandated
  paradigm): `#mine` → `#haul` (merged Inventory + Market) → `#tools` (merged
  Equipment + Shop) → `#furnace` → `#research` → `#settings` → `#admin`
  (dev-only). The v1 merge rationale survives — Haul and Tools each held one
  loop step's data — but inner tab panels are replaced by stacked blocks: Haul
  stacks `Ore carry | Bars | Backpack`, Tools stacks `Pickaxes | Rigs`.
- **Tier numerals only where order is truly sequential** — pickaxe ladder
  (tier 1–8), shaft tier bands, furnace rungs. Section eyebrows carry the
  system name, not decorative numbers.
- **Dialogs are overlays, not pages.** Reset confirm, export save, and import
  save render as modal overlays on the canvas, opened from the Settings section
  rows. The admin console is the final canvas section, marked dev-only, reached
  from the Settings Dev row.

### Forbidden in v2 (paradigm audit targets)

- Tab-strip navigation (top bar tabs, bottom tab rails, side rails)
- Mode-switching panels and inner tab panels (Haul/Tools blocks stack; they
  never switch)
- Separate pages per surface (one canvas file; the logo sheet is not a surface)
- Hover-dependent detail — every detail is tap-opened or always-visible

### Visual token system (derived from the mandated anchors — unchanged from v1)

Owner tokens are fixed (table above). Derived tokens stay inside the cool
blue-gray family of the background; glow is reserved for live numbers and the
primary action (restraint — Chanel's rule: one accessory).

| Token | Proposed value | Role |
|-------|----------------|------|
| `void` | `#0a0e18` (owner) | App backdrop |
| `panel` | `#101624` | Section surface, one step above backdrop |
| `panel-raised` | `#162030` | Raised rows / cards inside sections |
| `edge` | `#223047` | Hairline section bezels, dividers |
| `text` | `#e2eaf4` | Primary text, cool white |
| `muted` | `#8494ab` | Secondary text, labels |
| `faint` | `#5b6880` | Tertiary text, placeholders |
| `cyan` | `#58c4dd` (owner) | Primary accent; credits; Mine system |
| `violet` | `#9d7bd8` (owner) | Research/progression accent |
| `teal` | `#4fd6b8` (derived) | Haul/market (money) system accent |
| `ice` | `#7fa8e8` (derived) | Tools/rigs system accent |
| `ember` | `#f09a4e` (derived) | Furnace (heat) system accent — the single warm accent |
| `danger` | `#ef6a5a` (derived) | Destructive actions only (reset) |

Per-system accent = section eyebrow tint + chip tint for that section (style-
family trait, re-mapped from tabs to canvas sections).

**Typography roles (all IBM Plex Mono, unchanged):** display (600–700, uppercase
eyebrows with wide tracking), body (400), data (500, tabular figures; compact
notation for large numbers per `src/lib/format.ts` behavior: `1.25M`, `3.4k`).
Weight/tracking contrast carries personality since the family is fixed.

**Signature element (the one risk, unchanged):** the ring-fill gauge encircling
the MINE button, filling/draining with vein depletion — the hero at the top of
the canvas. Everything around it stays quiet: hairline bezels, no gradients on
section surfaces, glow only on counters and the ring.

**Motion:** restrained. Swing feedback (pickaxe glyph strike + floating
compact-notation ore pops), counter glow pulse on gain, ring transition on
depletion, smooth anchor-chip scroll jumps. No scroll-triggered reveal
animations, no ambient loops. All motion collapses under `prefers-reduced-motion`
(jumps become instant).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Owner reviews the canvas top and navigation on a phone (Priority: P1)

The owner opens `index.html` on a phone browser. The sticky header shows the logo,
glowing credits/RP/level counters, backpack headroom, and the anchor-chip row.
Below it, the Mine hero: shaft chips, the ring-gauge MINE button, the vein
readout with dense ore rows, level + XP, Resurvey. They scroll the canvas and
tap chips to jump between sections.

**Why this priority**: The canvas top and the chip navigation are the paradigm's
promise — if the hero and the sticky header do not convince on a phone, nothing
else matters. P1 alone delivers a reviewable, viable artifact.

**Independent Test**: Open `docs/mocks/040/index.html` at a 390px-wide viewport;
verify the sticky header, the Mine hero, that every chip jump lands on its
section, and that free scrolling reaches every section with no horizontal page
scroll.

**Acceptance Scenarios**:

1. **Given** the canvas at a 390px-wide viewport, **When** it renders,
   **Then** there is no horizontal page scroll, the sticky header shows credits,
   research points, mining level, and backpack headroom with soft glow, the chip
   row sits under the counters, and the MINE button carries a visible ring gauge.
2. **Given** the chip row, **When** any chip is tapped, **Then** the page
   smooth-scrolls to that section, the section eyebrow is fully visible below the
   sticky header, and the tapped chip is highlighted as the active section.
3. **Given** the Mine hero, **When** the owner inspects the vein area,
   **Then** ore channels render as dense rows with real content names (e.g.
   Chalcopyrite, Iron, Pyrite, Copper) and locked shafts show their unlock hint.

---

### User Story 2 - Owner reviews the economic loop sections: haul and tools (Priority: P2)

The owner scrolls (or chip-jumps) to **Haul**: ore-carry rows with held amounts
and live prices and sell controls, then the bars block at flat prices, then the
backpack block. Then to **Tools**: the pickaxe ladder with craft/repair/
durability, followed by the rigs block with shaft assignment, upgrades, and
purchase rows for unowned rigs. Every block is visible in one continuous flow —
nothing switches modes.

**Why this priority**: The merged Haul and Tools sections carry the majority of
the game's content and are the biggest structural change in the redesign; the
owner must be able to verify every current element survived the merge into
stacked blocks.

**Independent Test**: Chip-jump to Haul and Tools; verify all stacked blocks and
all elements listed in the surface-coverage table are present with no inner tabs.

**Acceptance Scenarios**:

1. **Given** the Haul section, **When** the owner scrolls through it, **Then**
   the Ore carry block shows held amounts, live prices, and sell controls; the
   Bars block shows flat prices and per-row sell; the Backpack block shows
   backpack used/capacity, the capacity upgrade row, and robot backpack contents
   — all as stacked blocks, no inner tabs.
2. **Given** the Tools section, **When** the owner scrolls through it, **Then**
   the equipped pickaxe, the next-tier craft preview with materials have/need,
   the full ladder with per-tier durability and repair controls, and locked
   tiers are visible in the Pickaxes block; owned rigs with shaft assignment and
   upgrade rows, and unowned rigs with purchase cost and prerequisite lock
   state, are visible in the Rigs block below.
3. **Given** any dense row that used to rely on hover for its multiplier
   detail, **When** the owner taps it, **Then** the detail is revealed (tap-open
   or always-visible) — never hover-only.

---

### User Story 3 - Owner reviews production and progression (Priority: P3)

The owner scrolls to **Furnace** (tier header, queue with progress and
countdowns, recipe rows as icon-flow strips, upgrade control) and **Research**
(RP balance, conversion row, research tree with statuses and prerequisites).

**Why this priority**: These sections are fewer and more stable than the merged
ones; they complete coverage but depend on the canvas and hero being reviewable
first.

**Independent Test**: Chip-jump to Furnace and Research; verify every element in
the surface-coverage table is present.

**Acceptance Scenarios**:

1. **Given** the Furnace section, **When** recipes render, **Then** each row
   shows the ore→bar icon flow with batch cost and duration, and research-locked
   recipes (Gold, Redstone smelting) are marked as locked per the snapshot state.
2. **Given** the Research section, **When** the tree renders, **Then** all five
   nodes show cost, description, and status (researched / available / locked
   with missing prerequisites named).

---

### User Story 4 - Owner reviews shell states: settings, dialogs, admin (Priority: P4)

The owner scrolls to the bottom of the canvas: the **Settings** section (four
regrouped blocks with Danger visually separated), opens a **dialog overlay** from
a settings row (reset confirmation, export save, import save with error state),
and reaches the **Admin** section (dev-only grant console) as the final canvas
section.

**Why this priority**: These are secondary surfaces; they complete the 11-surface
coverage requirement but are not part of the core play loop.

**Independent Test**: Jump to Settings; open each dialog overlay; scroll to
Admin; verify all states and controls listed in the surface-coverage table render.

**Acceptance Scenarios**:

1. **Given** the Settings section, **When** it renders, **Then** blocks are
   Display / Save / Danger / Dev, and the reset item is visually separated from
   the harmless items.
2. **Given** a dialog trigger in Settings, **When** tapped, **Then** the dialog
   renders as a modal overlay on the canvas; the confirm dialog states the
   consequences plainly, the export dialog shows a save code, the import dialog
   shows its error state, and each closes back to the canvas.
3. **Given** the Admin section, **When** it renders, **Then** it is labeled
   dev-only and covers currency, ores, equipment, backpack, robots, and shafts
   grant sections.

---

### Surface coverage table (all 11 surfaces → one canvas)

| # | Surface (current app) | v2 home in the canvas |
|---|----------------------|-----------------------|
| 1 | Mine screen | `#mine` hero section, top of the canvas |
| 2 | Inventory screen | `#haul` section → Backpack block |
| 3 | Market screen | `#haul` section → Ore carry + Bars blocks |
| 4 | Equipment screen | `#tools` section → Pickaxes block |
| 5 | Shop screen | `#tools` section → Rigs block (purchase rows) |
| 6 | Furnace screen | `#furnace` section |
| 7 | Research screen | `#research` section |
| 8 | Shell / top bar | Sticky header: status strip + anchor-chip nav (always on top) |
| 9 | Settings overlay | `#settings` section |
| 10 | Dialogs (confirm / export / import) | Modal overlays on the canvas, opened from Settings rows |
| 11 | Dev admin screen | `#admin` final section (dev-build only) |

All 11 live in `index.html`. Plus: **logo concept** (per the logo-design skill)
rendered in the sticky-header brand slot, with a standalone concept sheet
`logo.html`.

### Edge Cases

- **Very narrow viewport (360px):** the chip row scrolls horizontally within its
  own row; the page itself never scrolls horizontally; wallet counters, section
  eyebrows, and the ring gauge remain legible and tappable (≥44px targets); the
  sticky header stays compact (two rows, no wrapping).
- **Anchor-jump offset:** a chip jump must land with the target section's eyebrow
  fully visible below the sticky header — never hidden underneath it.
- **Long canvas rhythm:** consistent section spacing and hairline dividers so the
  scroll does not feel endless; every section carries its system-accent eyebrow
  for orientation.
- **Long numbers:** compact notation everywhere (`1.25M`, `80.4k`); counters must
  not wrap or overflow the sticky header at maximum realistic lengths.
- **Empty and blocked states:** depleted vein, backpack full (mining blocked
  with a direction to sell, anchored to the Haul section), no rigs owned, max
  pickaxe tier, empty furnace queue, zero RP — each renders as an invitation to
  act, never a dead end.
- **Locked content:** locked shafts (unlock hint), locked rigs (prerequisite),
  research-locked recipes and pickaxe tier (marked locked per the snapshot),
  locked research nodes (missing prerequisites named).
- **No hover-dependent detail:** tap-opened or always-visible only.
- **Contrast:** body text and controls meet WCAG AA contrast against `#0a0e18`
  and section surfaces; glow never reduces legibility.
- **Reduced motion:** all animation collapses under `prefers-reduced-motion`;
  anchor jumps become instant.
- **Offline review:** the page must render with zero network requests (fonts
  inlined as base64) — the owner opens the single file from a phone with no dev
  server.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The deliverable MUST be a single self-contained HTML page under
  `docs/mocks/040/` (`index.html`) that is the whole game on one scroll canvas,
  covering all 11 surfaces per the coverage table, plus the standalone logo
  concept sheet (`logo.html`).
- **FR-002**: Every delivered file MUST be self-contained: all styles inlined,
  IBM Plex Mono inlined as base64 `@font-face`, zero external or relative
  subresource references (no CDN links, no remote fonts, no network images).
- **FR-003**: Every page MUST use the Singularity palette: background `#0a0e18`,
  accents `#58c4dd` / `#9d7bd8`, IBM Plex Mono for all type, with the derived
  token system above for surfaces, text, and per-system accents.
- **FR-004**: The sticky header MUST persist on top while scrolling: status strip
  (brand slot, credits, research points, mining level, backpack headroom) plus
  the anchor-chip row. Progression state is always visible.
- **FR-005**: Navigation MUST be scroll plus the sticky anchor-chip mini-nav and
  nothing else: no tab rails, no mode-switching panels, no inner tab panels, no
  separate pages per surface. Every section MUST be reachable in one chip tap,
  and the chip for the section in view MUST be passively highlighted.
- **FR-006**: The canvas MUST open with the Mine hero — the MINE button encircled
  by a ring-fill gauge showing vein depletion — with the shaft chip row, dense
  ore-channel rows, block-hit progress, mining level + XP bar, and Resurvey
  around it. Shaft chips are an in-section control, not navigation.
- **FR-007**: All gameplay numbers MUST render in compact notation with tabular
  alignment and soft glow on the sticky-header counters. Detail that previously
  depended on hover MUST be tap-opened or always-visible.
- **FR-008**: Mock content MUST be real game content from `src/content/mining.ts`
  (ore names, pickaxe tiers, shaft names, recipes, research nodes, costs) in a
  plausible snapshot state — never lorem or placeholder strings.
- **FR-009**: The canvas MUST be phone-first portrait: correct and tappable at
  360–430px width, no horizontal page scroll (the chip row may scroll within its
  own row), tap targets ≥44px. On wide viewports the single scroll flow expands
  naturally (wider blocks, centered measure) — it never becomes a multi-pane mode
  switch.
- **FR-010**: The canvas MUST be walkable by a Playwright chip/scroll walk: chip
  taps (hash jumps), free scroll to every section, and dialog overlays opened and
  closed from Settings rows — every surface verifiable programmatically without
  screenshots.
- **FR-011**: Copy MUST be unslop'd (per the unslop skill): plain verbs, sentence
  case, specific game vocabulary, no AI-sounding filler, no exclamation marks,
  no "Welcome to" framing.
- **FR-012**: Motion MUST be restrained and purposeful (swing feedback, counter
  gain pulse, ring transition, smooth anchor jumps) with no scroll-triggered
  reveal animations and no ambient loops; all motion MUST collapse under
  `prefers-reduced-motion`.
- **FR-013**: The logo concept MUST follow the logo-design skill
  (`C:/Users/danii/.orca/bots/clicker-dev/skills/logo-design/SKILL.md`) and
  appear in the sticky-header brand slot plus a standalone concept sheet.
- **FR-014**: Nothing under `src/` MAY change; the feature ships mocks only.
  No PR without owner approval.
- **FR-015**: Visual/interactive decisions in the implement step MUST run the
  `/frontend-design` gate (Constitution XII), and implementation MUST run with
  the ponytail skill engaged (Constitution X).
- **FR-016**: Design MUST NOT reference, read, or copy any other redesign
  effort or any other mock set; everything derives from the game's own code,
  the mandated palette, and this spec.
- **FR-017**: The canvas MUST be one continuous vertical scroll: all sections
  stack full-width in gameplay-loop order (Mine → Haul → Tools → Furnace →
  Research → Settings → Admin), the page never switches modes, dialogs render as
  overlay modals on the canvas, and the admin console is the final dev-only
  section.
- **FR-018**: The Haul section MUST stack Ore carry, Bars, and Backpack as
  adjacent blocks (merged Market), and the Tools section MUST stack Pickaxes
  above Rigs (merged Shop); all original content is preserved — merges relocate,
  never drop.

### Key Entities

- **Canvas page**: the single self-contained HTML file (`index.html`) holding the
  whole game — every section, the sticky header, and the dialog overlays.
- **Section**: one full-width block of the canvas with an anchor id, a system
  name eyebrow, and its system accent; the unit both scrolling and chip jumps
  target.
- **Sticky header**: the persistent top zone — status strip row (brand slot,
  glowing counters, backpack headroom) + anchor-chip row.
- **Anchor chip**: one tap-to-jump navigation control per core section; the only
  navigation on the canvas; passively reflects the section in view.
- **Design token set**: the color/type/motion tokens above — the single source
  for every visual decision in the mocks.
- **Surface**: one of the 11 current-app surfaces; every surface maps to a row
  in the coverage table and must be visibly represented inside the canvas.
- **Snapshot state**: the plausible game state the mocks depict (early-to-mid
  game: a few hundred credits, held copper/iron/coal, tier-2 pickaxe equipped
  with partial durability, one rig owned, one research node bought) — chosen so
  locked, affordable, and in-progress states all appear at once. Reused from v1
  (structure-independent).
- **Logo concept**: the brand mark for the sticky header (singularity/mining
  motif), inline SVG, per the logo-design skill.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of the 11 surfaces are represented inside the single canvas
  page `docs/mocks/040/index.html` per the coverage table (countable: 11 rows),
  plus the standalone logo concept sheet.
- **SC-002**: 0 external network references in every delivered file (verified by
  a Playwright walk asserting zero non-file requests; fonts inlined).
- **SC-003**: A phone-width review pass (390×844) completes with no horizontal
  page scroll and no text clipping; tap targets ≥44px on all controls; the chip
  row scrolls within its own row.
- **SC-004**: A Playwright chip/scroll walk reaches every section via chip taps
  and via free scroll, opens and closes every dialog overlay, with zero failures
  and zero screenshots required.
- **SC-005**: The owner can complete the full review on a phone from one file
  link in one sitting: open `index.html`, scroll or chip-jump through Mine →
  Haul → Tools → Furnace → Research → Settings → dialogs → Admin without dead
  ends.
- **SC-006**: Color audit: every page uses only tokens from the design token
  set; background is exactly `#0a0e18`; accents exactly `#58c4dd` / `#9d7bd8`.
- **SC-007**: Copy audit: zero filler phrases (unslop skill's banned list)
  across all pages; all game terms match `src/content/mining.ts` exactly.
- **SC-008**: `git diff` shows zero changes under `src/`.
- **SC-009**: Paradigm audit: the canvas contains no tab semantics (no
  tab-role elements, no tab rails, no mode-switching or inner-tab panels, no
  per-surface pages) and no hover-dependent detail — asserted programmatically
  in the walk (navigation controls are anchor chips only).

## Assumptions

- **The paradigm is owner-mandated and overrides the v1 IA.** The one-scroll
  canvas, sticky status strip, anchor-chip navigation, and the forbidden list
  (tab rails, mode switches, per-surface pages, hover-dependent detail) are
  owner decisions, not discoveries of this spec.
- **Grouping and order inside the paradigm are this spec's decisions** (the task
  delegates them): loop order Mine → Haul → Tools → Furnace → Research →
  Settings → Admin; Inventory + Market merged into Haul and Equipment + Shop
  merged into Tools (the v1 merge rationale survives — one loop step's data per
  section — with stacked blocks replacing the inner tab panels). All original
  content is preserved; merges relocate, never drop.
- **Settings and admin become bottom canvas sections; dialogs stay overlay
  modals; the gear is dropped** in favor of the Settings chip. These mappings
  are this spec's decisions inside the mandated paradigm.
- **Snapshot data is reused from v1** (`data-model.md` §1): the snapshot is
  structure-independent and still valid; exact values may be re-checked against
  real content at plan/implement time.
- **Mocks only.** The live app (`src/`) keeps its current implementation;
  adapting the shipped app to this redesign is a separate future feature with
  its own spec. This spec's deliverable is the mock set.
- **Phone-first review.** The owner reviews on a phone via a single artifact link
  per file; pages are designed mobile-first portrait and expand on wide
  viewports without becoming multi-pane. The live app's fixed 1280×720 stage
  constraint does not bind the mocks.
- **"Prestige state" mapping.** This game has no prestige layer; the style
  family's always-visible prestige trait maps to always-visible progression
  (mining level, RP, credits) in the sticky status strip.
- **No combat language anywhere** (Constitution XI): copy and labels stay in
  mining/extraction vocabulary.
- **npm-only tooling; tests run in CI only** (standing owner rules) — the
  Playwright walk runs in the implement step under those rules.
- **Dev server, if needed for verification**, is launched detached via WMI per
  standing rules; the mocks themselves need no server (file:// openable).