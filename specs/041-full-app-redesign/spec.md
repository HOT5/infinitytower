# Feature Specification: Full App Redesign — Singularity UI (v2)

**Feature Branch**: `HOT5/041-redesign`

**Created**: 2026-12-20 · **Revised**: 2026-12-20 (v2)

**Status**: Draft (v2 — hub-map UX paradigm revision)

**Input**: User description: "041 full app redesign v2 — the owner rejected the v1 UX direction (its tab-strip structure converged with other redesign efforts). The UX paradigm is replaced by the owner-mandated **hub map**: the home screen is a map of gameplay zones rendered as connected nodes; tapping a node opens its zone panel; navigation happens BY SPACE, not by menu. The visual layer stays anchored on the owner-mandated Singularity palette. Delivered as strictly self-contained, phone-friendly static HTML mocks covering all 11 surfaces. Mocks only — nothing under `src/` changes; no PR without owner approval."

## Background

Infinity Miner today is a fixed 1280×720 landscape "stage" scaled to fit the window: on a phone it renders as a small letterboxed strip, even though the game's primary context is a Telegram mini-app played on phones — and the owner reviews the redesign from a phone. The visual layer is a warm-cream-on-charcoal hand-drawn theme (Excalifont + Space Grotesk) that accreted surface-by-surface across 25 shipped features with no single identity.

Feature 041 replaces both layers with one coherent redesign, delivered first as reviewable mock pages. The v1 cycle completed spec/plan/tasks/mocks on this branch, but **the owner rejected the v1 UX direction**: its two-tier shell with a persistent tab strip converged with other redesign efforts and must be replaced. This v2 revision keeps everything that was still binding (palette, motifs, deliverable properties, scope) and re-binds the information architecture to the hub-map paradigm below.

### Singularity palette (owner-mandated, non-negotiable, unchanged from v1)

| Token | Value | Role |
|---|---|---|
| Background | `#0a0e18` | cool near-black blue — the backdrop of every surface |
| Accent 1 | `#58c4dd` | neon cyan — primary accent |
| Accent 2 | `#9d7bd8` | violet — secondary accent |
| Typography | IBM Plex Mono | monospace throughout, all roles |
| Motifs | softly glowing tabular counters; ring-fill gauge around the main action | the signature elements |

### Style family reference

The game should feel like it belongs in the *Idling to Rule the Gods* / *Revolution Idle* family: dark backdrop; luminous compact-notation numbers; one dominant central action; always-visible progression state; per-system accent colors; dense rows with detail. The game has no prestige layer — the "always-visible progression state" trait is carried by the status strip (credits, RP, mining level). **Deviation from the family, owner-mandated:** the family's persistent-tabbed-panel trait is NOT carried — v2 replaces it with the hub-map navigation paradigm below.

### Surface inventory (coverage list — all 11, unchanged)

What each surface carries today, taken from the game's own screens and content (49 ore channels, 9 bars, 9 smelt recipes, 3 furnace tiers, 8 pickaxe tiers, 4 rig tiers, 3 shafts, 5 research nodes):

| # | Surface | Primary content today | v2 role |
|---|---|---|---|
| 1 | **Mine** | mining level + XP bar; shaft selector (3 tier shafts with locked states); vein panel (ore channels, remainders, block-hit progress, equipped-tool wear); haul / next-pickaxe / automation summary; the dominant MINE action with yield floats; Resurvey | gameplay zone on the map — home of the hero action |
| 2 | **Inventory** | backpack capacity meter + capacity upgrade buys; 49-ore stash grid with market estimates; held-bars chips; robot backpacks (fill, carried, idle/full hints); undiscovered-ore tiles | gameplay zone on the map |
| 3 | **Equipment** | equipped pickaxe hero (yield / hardness / density, durability + Repair with have/need materials); next-tier Craft card; 8-tier pickaxe ladder (equip / repair / locked); rig (auto-miner) management | gameplay zone on the map |
| 4 | **Shop** | auto-miner purchase rows (4 rig tiers; owned / locked / prerequisite states) | gameplay zone on the map |
| 5 | **Market** | 49 ore price rows with the 30-minute update countdown and haul value; 9 flat-price bar rows; sell-everything footer | gameplay zone on the map |
| 6 | **Furnace** | furnace tier header (queue slots, speed factor, upgrade with shortfall); smelt queue with progress bars + countdowns; 9 research-gated recipe rows | gameplay zone on the map |
| 7 | **Research** | RP balance + credits→RP conversion row; 5-node research tree with statuses and named missing prerequisites | gameplay zone on the map |
| 8 | **Shell / top bar** | brand mark, navigation, wallet chips (credits, RP), gear | **status strip** — persistent top band (credits, RP, mining level) + utility entry |
| 9 | **Settings overlay** | UI size, cloud save, export save, import save, admin entry (dev), reset progress | utility zone — reachable from the strip or a map edge |
| 10 | **Dialogs** | reset confirmation, export (read-only code), import (+ error state) | opened from their trigger points (settings / mine actions) |
| 11 | **Dev admin** | grant console (currency, ores, equipment, backpack, robots, shafts) — dev-only | utility zone — reachable from the strip or a map edge; marked dev-only |

### Binding UX paradigm v2 — "Hub Map" (owner-mandated; replaces v1 "One-Thumb Cockpit")

The v1 direction's tab strip is forbidden. The binding structure is:

1. **The home screen is a map, not a menu.** Gameplay zones render as **nodes on a connected map** (paths/edges between them), phone-first portrait. The map's metaphor is open — a vertical shaft descent, a station map, or an abstract node graph — and is chosen at the plan step; the shaft-descent reading is the natural default because the game's progression is literally depth. The map is the only navigation paradigm on the home screen: no tab rails, no mode-switch strips.
2. **Tap a node → its zone panel opens** (overlay or pushed view) showing that surface's full content. A persistent breadcrumb / back control returns to the map. The status strip stays visible above the panel.
3. **The map shows zone state at a glance** — locked/unlocked, alerts (e.g., vein depleted, rig idle), progress hints — so the player navigates BY SPACE ("where am I, what is next"), not by menu. Locked nodes are visible with their unlock condition, never hidden.
4. **A persistent status strip stays on top** — credits, RP, mining level in compact luminous notation — on the map and inside every zone panel. Utility entries (settings, admin) live on the strip or a map edge.
5. **The ring-fill gauge motif survives, relocated.** It is allowed inside a zone panel; the hero action (the swing) lives inside the **Mine zone panel**, wrapped in the ring gauge whose fill communicates an actionable state.
6. **Forbidden anywhere in v2:** tab strips, per-surface tab navigation (a zone panel with two views — e.g. Market's ores vs bars — presents them as stacked sections in one scroll, not as tabs), and hover-dependent detail (everything is tap-opened or always-visible; the review device has no hover).
7. **Kept from v1 (still binding):** phone-first portrait as the primary canvas; one dominant central action per zone; per-system accent colors derived from the two palette anchors; every blocked/locked/depleted/empty state carrying its exit guidance; thumb-zone density; one coherent mid-game snapshot across all zones; strict per-file self-containment for the final mocks (owner reviews from a phone via a single artifact link per file — zero external or relative subresource references); fresh design from the game's own code only (isolation constraint — no other redesign effort, branch, or mock set may be read or referenced).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Phone review walkthrough (Priority: P1)

As the owner, I want to open the mocks on my phone and navigate from the hub map into every zone, so I can judge the v2 redesign end-to-end on the device I actually play and review on.

**Why this priority**: The owner's phone review is the acceptance gate for the whole redesign; everything else in this feature exists to serve it.

**Independent Test**: Open the mock at a phone-width viewport (or on the phone itself), tap each map node to open its zone panel, use the back control to return, and confirm the map and status strip stay coherent throughout.

**Acceptance Scenarios**:

1. **Given** the mock is opened at a phone width, **When** the home screen renders, **Then** it is the hub map — connected zone nodes with visible state — with the status strip above it, and no tab rail anywhere in the experience.
2. **Given** the hub map, **When** the reviewer taps each of the seven gameplay nodes in turn, **Then** each opens its zone panel as a portrait single-column flow with no horizontal overflow, and the back control returns to the map each time.
3. **Given** any zone panel, **When** the reviewer taps the utility entry on the status strip (or map edge), **Then** the settings overlay opens with every current entry (UI size, cloud save, export, import, admin, reset) thumb-reachable, and the dev admin console is reachable the same way.
4. **Given** reduced motion is enabled on the device, **When** the map or any zone loads, **Then** glow/ambient animation is suppressed and all content stays fully readable.

---

### User Story 2 - Surface fidelity against the real game (Priority: P2)

As a reviewer, I want each zone mock to carry the game's real information — real ore names, real rig tiers, real costs, real gating states — so I can judge the redesign against what the game actually does instead of placeholder scenery.

**Why this priority**: A redesign that misrepresents the game's information cannot be judged; fidelity is what makes the review meaningful.

**Independent Test**: Open any zone panel, compare its rows and labels against the game's own content lists, and confirm names, quantities, states, and guidance match the game's vocabulary.

**Acceptance Scenarios**:

1. **Given** the Market zone panel, **When** the reviewer scrolls it, **Then** all 49 ore channels appear with names taken from the game's content, and the nine bars appear at flat prices in a stacked section below — with no tab switch required to reach either.
2. **Given** the Mine zone panel, **When** the depicted state includes a depleted vein or a full backpack, **Then** the blocked action shows its exit guidance (Resurvey / sell) exactly as the game's blocked states do, and the same alert is readable on the map node.
3. **Given** the Research zone panel, **When** a node is locked, **Then** the row names the missing prerequisites, as the game does.
4. **Given** the Furnace zone panel, **When** a recipe is short of input ore, **Then** the row states how much more is needed, as the game does.
5. **Given** the Equipment zone panel, **When** a pickaxe tier is research-locked, **Then** it is not advertised as craftable, matching the game's gating.

---

### User Story 3 - Visual identity validation (Priority: P2)

As the owner, I want the Singularity palette, IBM Plex Mono, luminous counters, ring gauge, and per-system accents applied consistently across the whole set, so the redesign reads as one identity rather than seven reskins.

**Why this priority**: The palette is owner-mandated and non-negotiable; family coherence is the point of a *full* redesign.

**Independent Test**: Inspect any view's rendered values (programmatically or by eye) and confirm the tokens; view the set side by side for family consistency.

**Acceptance Scenarios**:

1. **Given** any view (map or zone panel), **When** its backdrop is sampled, **Then** it resolves to `#0a0e18` (or a tint/shade derived from it).
2. **Given** the Mine zone panel, **When** the primary action is viewed, **Then** a ring-fill gauge surrounds it and the ring's fill communicates an actionable state of that action (e.g. vein remaining).
3. **Given** any large number display (status strip, map node, zone row), **When** the value is big, **Then** it renders in compact notation, tabular-aligned, with a soft glow.
4. **Given** two different gameplay zones, **When** compared, **Then** each carries its own system accent derived from the palette anchors, visible on its map node and inside its panel.
5. **Given** any text in any view, **When** its computed font is checked, **Then** it is IBM Plex Mono.

---

### User Story 4 - Logo concept review (Priority: P3)

As the owner, I want the brand-mark concepts presented with the set — a few distinct candidates, each explainable in one sentence, tested at true small sizes — so I can steer the identity before any full kit is built.

**Why this priority**: The logo is part of the deliverable but is judged after the surfaces; the concept checkpoint keeps the owner in control of the direction.

**Independent Test**: View the concept presentation at phone width; confirm each concept renders legibly at true 64/32/16 px, works in one colour, and carries a stated recommendation.

**Acceptance Scenarios**:

1. **Given** the concept presentation, **When** viewed at phone width, **Then** each concept shows its mark at true small sizes legibly (16 px included).
2. **Given** any concept, **When** its one-line idea is read, **Then** it is a single idea rooted in the game's subject (depth → singularity), not a catalogue of mining clichés.
3. **Given** the presentation, **When** it is complete, **Then** a recommendation is stated and the full kit is offered — no kit work starts before the owner picks a direction.

---

### User Story 5 - Handoff readiness for implementation (Priority: P3)

As a future implementer, I want the mock set structured — every file strictly self-contained, zones individually reachable from the map, states shown per zone — so adopting it into the running app is transcription against a binding reference, not re-design.

**Why this priority**: This cycle ships mocks only; the set's structure is what makes the later adoption cheap and unambiguous.

**Independent Test**: A reviewer can open any delivered file alone (single artifact link, offline) and get a complete working experience; a reviewer can point at any zone plus state and say "build this" with no ambiguity.

**Acceptance Scenarios**:

1. **Given** any delivered mock file, **When** it is opened standalone from a single link (file:// or static serving, no network), **Then** it renders completely with zero external or relative subresource requests and zero console errors.
2. **Given** the primary walkthrough file, **When** any interactive element in a zone is inspected, **Then** the game's disabled/blocked variant affordance is shown (why it is blocked, what unblocks it).
3. **Given** the set, **When** tokens are inspected, **Then** palette, type scale, glow, ring, and per-system accents are declared in one place within each file and applied everywhere.

---

### Edge Cases

- **Very narrow phone (≈320 px)**: map nodes and paths scale without overlap or clipping; zone rows collapse gracefully — no horizontal scroll, no clipped labels; compact notation absorbs long numbers.
- **No network (file:// or offline open)**: zero external references means everything still renders; fonts come from inlined data.
- **Absurdly large numbers (1e30+)**: compact notation keeps status strip and rows intact — the game's numbers routinely exceed 1e308.
- **Reduced motion on**: glow/animation motifs and map transitions degrade to static styling; no information is lost.
- **Locked zones on the map**: visible, disabled, with their unlock condition readable at a glance — never hidden, never a dead end.
- **Empty states** (nothing carried, no rigs owned, empty queue): the zone panel still shows guidance (where to go next), never a blank panel.
- **AI-sounding filler copy**: removed by the unslop pass before review; the banned-phrase check is part of verification.
- **Combat vocabulary**: the game's standing combat gate bans combat words in rendered UI — mock copy is subject to the same check.
- **Dev admin surface**: mocked for completeness but explicitly marked dev-only, matching the game's standing gate.
- **State coherence**: one mid-game snapshot across all zones — a walk through the set tells one consistent story (same wallet, same haul, same rigs); map-node badges agree with what the panels show.

## Requirements *(mandatory)*

### Functional Requirements

**Deliverable & scope**

- **FR-001**: The deliverable MUST be strictly per-file self-contained static HTML mocks: every delivered file opens standalone from a single artifact link with zero external references (no CDN links, no external font/asset/image URLs) and zero relative subresource references (no shared stylesheets, no sibling-file imports); every font inlined as base64 data.
- **FR-002**: The mock set MUST cover all 11 surfaces in the Surface inventory: the seven gameplay zones (Mine, Inventory, Equipment, Shop, Market, Furnace, Research), the status strip, settings overlay, dialogs, dev admin.
- **FR-003**: The primary walkthrough MUST be navigable end to end by taps alone inside the file(s): hub map → zone panel → back to map → utility zones. The complete map-and-zones experience MUST live in one self-contained file; any additional artifact (e.g. the logo concept presentation) MUST also be fully self-contained on its own.
- **FR-004**: The mocks MUST be phone-friendly: fully usable in portrait at common phone widths with no horizontal scrolling and thumb-sized interactive targets; desktop-width rendering MUST remain intact (not the review target, but not broken).
- **FR-005**: Nothing under `src/` may change in this feature — mocks only.
- **FR-006**: No pull request may be opened without explicit owner approval.
- **FR-007**: The design MUST be created fresh from the game's own code and the Singularity tokens; no other redesign effort, branch, or mock set may be referenced, read, or copied (isolation constraint).

**UX layer — hub map**

- **FR-008**: The home screen MUST be the hub map: gameplay zones rendered as nodes connected by paths/edges, phone-first portrait, with a persistent status strip on top carrying credits, RP, and mining level. The map MUST show each zone's state at a glance — locked/unlocked, alerts, progress hints — and locked nodes MUST carry their unlock condition.
- **FR-009**: Tapping a map node MUST open that zone's panel (overlay or pushed view) with the surface's full content; a persistent breadcrumb/back control MUST return to the map; the status strip MUST stay visible above the panel. The Mine zone panel MUST keep one dominant central action (the swing) wrapped in the ring-fill gauge motif, and the ring MUST communicate an actionable state of that action.
- **FR-010**: Tab strips, per-surface tab navigation, and hover-dependent detail are FORBIDDEN anywhere in v2 — including inside zone panels. A zone with two views (e.g. Market's ores vs bars) MUST present them as stacked sections in one scroll. All detail MUST be tap-opened or always-visible.
- **FR-011**: Every zone MUST lead with its primary player question: Mine → what am I swinging at and what do I get; Inventory → what am I carrying and how much room is left; Equipment → what am I swinging with and what is next; Shop → which rigs can I buy; Market → what is my haul worth and how do I cash out; Furnace → what am I smelting and for how long; Research → what do I know and what is next.
- **FR-012**: Utility zones (settings, dev admin) MUST be reachable from the status strip or a map edge; the dialogs (reset confirmation, export, import + error) MUST be reachable from their trigger points, with their current functional entries intact — no feature dropped in translation.
- **FR-013**: Every blocked, locked, depleted, or empty state depicted — on the map or in a panel — MUST carry its exit guidance (what unblocks it, where to go).
- **FR-014**: Mock content MUST be drawn from the game's own content universe (real names, quantities, costs, intervals, countdowns) in one coherent mid-game snapshot; placeholder/lorem copy is forbidden. Map-node state badges MUST agree with the zones they point to.

**Visual layer**

- **FR-015**: The Singularity palette MUST anchor every view: background `#0a0e18`, accent 1 `#58c4dd`, accent 2 `#9d7bd8`. Derived tints/shades are allowed; the anchor values are not negotiable.
- **FR-016**: IBM Plex Mono MUST be the sole typeface family throughout — headings, body, numbers, labels — inlined as base64 within the mocks.
- **FR-017**: Key gameplay numbers (wallet, yields, prices, counters, timers) MUST render as softly glowing tabular counters in compact notation.
- **FR-018**: Each gameplay system MUST carry its own accent color derived from the palette anchors, visible on its map node and inside its panel, so zones are recognizable at a glance.
- **FR-019**: The set MUST read as one family in the *Idling to Rule the Gods* / *Revolution Idle* vein: dark backdrop, luminous compact numbers, one dominant central action per zone, always-visible progression state, dense rows with detail-level content — with the hub map as the navigation paradigm (the family's tabbed-panel trait is deliberately not carried, per FR-010).
- **FR-020**: All mock copy MUST be unslop'd — plain, specific, game-voice; no AI-sounding filler, no hedging, no marketing tone (the unslop pass mandated for the deliverable).
- **FR-021**: A logo/brand-mark concept MUST be presented with the set per the logo-design skill's concept checkpoint: a small number of distinct concepts, one-sentence ideas each, true small-size tests (16 px), one-colour viable, palette-compatible, rooted in the game's subject; the owner is offered the full kit before any kit work begins.
- **FR-022**: The mocks MUST meet the standing quality floor: visible keyboard focus, reduced motion respected, and no combat-gate vocabulary in any rendered copy.

**Verification**

- **FR-023**: The set MUST be verified by a programmatic tap/hash walk across the map and all zones (Playwright, per owner mandate): every node opens its panel, back returns to the map, zero external network requests, zero console errors. Screenshots are a last resort per owner policy.
- **FR-024**: Verification MUST confirm strict per-file self-containment (no external or relative subresource requests when a file is loaded standalone offline) and phone-width layout (no horizontal overflow at a common phone viewport), plus a structural check that no tab-rail pattern exists in the rendered DOM.

### Key Entities

- **Hub map**: the home screen — the connected node graph of gameplay zones with per-node state (locked/unlocked, alerts, progress hints) and the paths between them.
- **Zone panel**: the full-content view of one surface, opened by tapping its map node; characterized by its primary question, primary verb, system accent, back control, and depicted states (normal + blocked variants).
- **Status strip**: the persistent top band — credits, RP, mining level, utility entries — present on the map and above every zone panel.
- **Design tokens**: the Singularity anchors (background, two accents), the IBM Plex Mono type scale, glow/ring motifs, and the per-system accent map — declared once per file, applied everywhere.
- **Mid-game snapshot**: the coherent fictional progression state the mocks are drawn from (credits, carried ore, owned rigs, smelt batches, research progress, unlocked shafts, mining level) — consistent across map nodes and zone panels so a walk tells one story.
- **Logo concept**: a brand-mark candidate carrying its one-sentence idea, geometry, small-size test result, and palette variants.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 7 gameplay zones are reachable from the hub map by a single tap, each opens and returns via the back control, and a full tap-walk of the set completes with zero broken routes and zero console errors.
- **SC-002**: Zero external network requests and zero relative subresource requests occur when any delivered file is loaded standalone — per-file self-containment holds and fonts render from inlined data.
- **SC-003**: At a 390 px-wide phone viewport, no view (map, zone panel, overlay) produces horizontal overflow, map nodes do not overlap or clip, and every interactive target is at least 44 device-independent pixels in its smallest dimension.
- **SC-004**: Sampled rendered values confirm palette compliance on every view: backdrop `#0a0e18`, accents include `#58c4dd` and `#9d7bd8`, and the computed font family is IBM Plex Mono everywhere.
- **SC-005**: The Mine zone panel's primary action carries a visible ring-fill gauge whose fill state matches the depicted game state (e.g. vein remaining), and the map shows the same Mine state consistently.
- **SC-006**: Zero banned filler phrases occur in mock copy (the unslop check runs clean over all rendered text).
- **SC-007**: Zero combat-gate vocabulary words occur in rendered mock copy.
- **SC-008**: Zero tab rails, mode-switch strips, or hover-dependent detail affordances exist anywhere in the rendered mocks (structural check).
- **SC-009**: Logo concepts pass the small-size test (legible at true 16 px, one-colour viable) and are presented at the concept checkpoint with a stated recommendation before any kit is built.
- **SC-010**: The feature's branch diff contains zero changes under `src/`.
- **SC-011**: The owner completes the phone review without requesting structural rework (binary sign-off — the review is the acceptance gate).

## Assumptions

- The mock set is a design deliverable for review, not a shippable game; adoption into the running app is a later feature with its own spec (this cycle changes no `src/`).
- The v1 cycle's artifacts (research, data-model, mid-game snapshot values) remain reusable where still valid; only the UX direction (IA, navigation, shell structure) is replaced by the hub-map paradigm. The v1 mock files under `docs/mocks/041/` are superseded by the v2 mocks; the plan step decides whether to replace them in place or ship alongside for comparison.
- The owner's review device is a phone in portrait; that is the primary layout target. Desktop rendering must not break but is not the review surface.
- "Single artifact link per file" means the owner shares one link per delivered file and expects each file to work completely on its own; the primary walkthrough (map + all zones + utilities) is therefore one file, and any secondary artifact (logo presentation) is self-contained too.
- The map metaphor (shaft descent / station map / abstract graph) is an open axis resolved at the plan step under the frontend-design gate; the spec mandates the paradigm (nodes, paths, state-at-a-glance, tap-to-open), not the metaphor.
- IBM Plex Mono is available under the SIL Open Font License, which permits embedding; a subset is acceptable as long as every rendered glyph is covered.
- "Mid-game snapshot" means a coherent plausible progression state (some shafts unlocked, rigs owned, bars smelting, some research done) with exact values chosen at design time from the game's content; the mocks tell one consistent story across map and panels.
- The mocks are opened both directly from disk (file://) and via static serving; both paths must work with zero external references.
- Verification is the programmatic Playwright walk mandated by the owner (not a screenshot review — screenshots are a last resort per owner policy). Unit tests are CI-only per owner policy; this feature adds none because there is no `src/` change.
- English copy throughout; owner communication flows through the coordinator.
- npm is the package manager for any tooling touched during verification (no pnpm); the dev server, if needed, is launched detached per the owner's standing rules.
- The `/frontend-design` skill gate (Constitution Principle XII) runs before any mock markup is written, and the `/unslop` + `/logo-design` skills govern the copy and brand-mark passes of the implement step.