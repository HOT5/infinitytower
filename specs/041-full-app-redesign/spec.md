# Feature Specification: Full App Redesign — Singularity UI

**Feature Branch**: `HOT5/041-redesign`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "041 full app redesign — complete redesign of the Infinity Miner UI in two layers: (1) a UX redesign (structure, navigation, information architecture, screen flows) whose direction is discovered independently from the game's own code; (2) a UI visual layer anchored on the owner-mandated Singularity color palette. Delivered as self-contained, phone-friendly static HTML mock pages covering all 11 surfaces, plus a logo concept per the logo-design skill. Mocks only — nothing under `src/` changes; no PR without owner approval."

## Background

Infinity Miner today is a fixed 1280×720 landscape "stage" scaled to fit the window: on a phone it renders as a small letterboxed strip, even though the game's primary context is a Telegram mini-app played on phones — and the owner reviews the redesign from a phone. The top bar packs brand, seven nav pills, two wallet chips, and a gear into one desktop-width row. The visual layer is a warm-cream-on-charcoal hand-drawn theme (Excalifont + Space Grotesk) that accreted surface-by-surface across 25 shipped features with no single identity.

Feature 041 replaces both layers with one coherent redesign, delivered first as reviewable mock pages:

1. **UX redesign** — structure, navigation, information architecture, screen flows. The direction below is discovered fresh from the game's own screens; no other redesign effort or mock set may be referenced, read, or copied (isolation constraint).
2. **UI visual layer** — anchored on the owner-mandated **Singularity palette** (non-negotiable tokens below), in the feel of the *Idling to Rule the Gods* / *Revolution Idle* family.

This cycle ships **mocks only**. Nothing under `src/` changes; adoption into the running app is a later feature with its own spec.

### Singularity palette (owner-mandated, non-negotiable)

| Token | Value | Role |
|---|---|---|
| Background | `#0a0e18` | cool near-black blue — the backdrop of every surface |
| Accent 1 | `#58c4dd` | neon cyan — primary accent |
| Accent 2 | `#9d7bd8` | violet — secondary accent |
| Typography | IBM Plex Mono | monospace throughout, all roles |
| Motifs | softly glowing tabular counters; ring-fill gauge around the main action | the signature elements |

### Style family reference

The game should feel like it belongs in the *Idling to Rule the Gods* / *Revolution Idle* family: dark backdrop; luminous compact-notation numbers; one dominant central action; persistent tabbed panels; always-visible progression state; per-system accent colors; dense rows with tooltip-level detail. The game has no prestige layer — the "always-visible progression state" trait is carried by the wallet (credits, research points) plus the mining level.

### Surface inventory (coverage list — all 11)

What each surface carries today, taken from the game's own screens and content (49 ore channels, 9 bars, 9 smelt recipes, 3 furnace tiers, 8 pickaxe tiers, 4 rig tiers, 3 shafts, 5 research nodes):

| # | Surface | Primary content today |
|---|---|---|
| 1 | **Mine** | mining level + XP bar; shaft selector (3 tier shafts with locked states); vein panel (ore channels, remainders, block-hit progress, equipped-tool wear); haul / next-pickaxe / automation summary; the dominant MINE action with yield floats; Resurvey |
| 2 | **Inventory** | backpack capacity meter + capacity upgrade buys; 49-ore stash grid with market estimates; held-bars chips; robot backpacks (fill, carried, idle/full hints); undiscovered-ore tiles |
| 3 | **Equipment** | equipped pickaxe hero (yield / hardness / density, durability + Repair with have/need materials); next-tier Craft card; 8-tier pickaxe ladder (equip / repair / locked); rig (auto-miner) management |
| 4 | **Shop** | auto-miner purchase rows (4 rig tiers; owned / locked / prerequisite states) |
| 5 | **Market** | Ores/Bars tabs; 49 price rows with the 30-minute update countdown and haul value; 9 flat-price bar rows; sell-everything footer |
| 6 | **Furnace** | furnace tier header (queue slots, speed factor, upgrade with shortfall); smelt queue with progress bars + countdowns; 9 research-gated recipe rows |
| 7 | **Research** | RP balance + credits→RP conversion row; 5-node research tree with statuses and named missing prerequisites |
| 8 | **Shell / top bar** | brand mark, navigation, wallet chips (credits, RP), gear |
| 9 | **Settings overlay** | UI size, cloud save, export save, import save, admin entry (dev), reset progress |
| 10 | **Dialogs** | reset confirmation, export (read-only code), import (+ error state) |
| 11 | **Dev admin** | grant console (currency, ores, equipment, backpack, robots, shafts) — dev-only |

### Discovered UX direction — "One-Thumb Cockpit"

Discovered independently from the game's own screens (isolation constraint respected); this is the binding direction for the plan and design steps:

1. **Phone-first portrait is the primary canvas.** The fixed landscape stage is the single biggest UX gap: the game is played on phones (Telegram mini-app) and reviewed from a phone. Every surface lays out as a single-column portrait flow first. Desktop-width rendering must not break, but it is not the review target.
2. **Two-tier persistent shell.** A fixed status strip (brand mark, credits, RP, mining level — compact luminous notation) sits above a persistent horizontally scrollable tab strip carrying all seven gameplay surfaces 1:1 — no hidden "More" menu, so the owner's coverage list stays directly addressable. The gear lives in the status strip and opens the settings overlay.
3. **Always-visible progression state.** Mining level + XP moves from Mine-only into the status strip; wallet chips persist on every surface (the family trait, adapted — the game has no prestige).
4. **One dominant central action per surface.** Mine keeps the swing as the hero, wrapped in the owner-mandated ring-fill gauge; every other surface keeps its single primary verb visually dominant (Sell everything, Smelt, Craft, Convert, Buy).
5. **Thumb-zone density, touch-true details.** Dense rows stay (family trait), but hover-only tooltips become tap-opened detail popovers — the review device has no hover. Multipliers and details ride the rows.
6. **Per-system accent colors** derived from the two palette anchors: each gameplay system (mine, inventory, tools, trade, furnace, research…) carries one accent so surfaces are recognizable at a glance.
7. **Flow guidance over dead ends.** Every blocked state points at its exit: depleted vein → Resurvey; full backpack → sell; idle rig → assign a shaft; locked tier / recipe / shaft → what unlocks it; undiscovered ore → deeper shafts and better pickaxes.
8. **Shop stays its own surface** (coverage), already adjacent to Equipment in tab order, with the buy↔manage cross-reference kept explicit ("rigs sold here, managed in Equipment") so the split stops being a maze.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Phone review walkthrough (Priority: P1)

As the owner, I want to open the mock set on my phone and tap through every surface, so I can judge the redesign end-to-end on the device I actually play and review on.

**Why this priority**: The owner's phone review is the acceptance gate for the whole redesign; everything else in this feature exists to serve it.

**Independent Test**: Open the set at a phone-width viewport (or on the phone itself), tap through all 11 surfaces via the shell's own navigation, and confirm each renders legibly with no horizontal scrolling and no broken route.

**Acceptance Scenarios**:

1. **Given** the mock set is opened at a phone width, **When** the reviewer taps through the tab strip, **Then** all seven gameplay surfaces render as portrait single-column flows with no horizontal overflow.
2. **Given** any surface, **When** the reviewer taps the gear in the status strip, **Then** the settings overlay opens with every current entry (UI size, cloud save, export, import, admin, reset) thumb-reachable.
3. **Given** a surface route opened directly by hash, **When** it renders, **Then** the surface stands alone correctly with the persistent shell intact.
4. **Given** reduced motion is enabled on the device, **When** any surface loads, **Then** glow/ambient animation is suppressed and all content stays fully readable.

---

### User Story 2 - Surface fidelity against the real game (Priority: P2)

As a reviewer, I want each mock to carry the game's real information — real ore names, real rig tiers, real costs, real gating states — so I can judge the redesign against what the game actually does instead of placeholder scenery.

**Why this priority**: A redesign that misrepresents the game's information cannot be judged; fidelity is what makes the review meaningful.

**Independent Test**: Pick any surface, compare its mock rows and labels against the game's own content lists, and confirm names, quantities, states, and guidance match the game's vocabulary.

**Acceptance Scenarios**:

1. **Given** the Market surface mock, **When** the reviewer scans the rows, **Then** all 49 ore channels appear with names taken from the game's content, and the Bars tab carries all 9 bars at flat prices.
2. **Given** the Mine surface mock, **When** the depicted state includes a depleted vein or a full backpack, **Then** the blocked action shows its exit guidance (Resurvey / sell) exactly as the game's blocked states do.
3. **Given** the Research surface mock, **When** a node is locked, **Then** the row names the missing prerequisites, as the game does.
4. **Given** the Furnace surface mock, **When** a recipe is short of input ore, **Then** the row states how much more is needed, as the game does.
5. **Given** the Equipment surface mock, **When** a pickaxe tier is research-locked, **Then** it is not advertised as craftable, matching the game's gating.

---

### User Story 3 - Visual identity validation (Priority: P2)

As the owner, I want the Singularity palette, IBM Plex Mono, luminous counters, ring gauge, and per-system accents applied consistently across the whole set, so the redesign reads as one identity rather than seven reskins.

**Why this priority**: The palette is owner-mandated and non-negotiable; family coherence is the point of a *full* redesign.

**Independent Test**: Inspect any surface's rendered values (programmatically or by eye) and confirm the tokens; view the set side by side for family consistency.

**Acceptance Scenarios**:

1. **Given** any surface, **When** its backdrop is sampled, **Then** it resolves to `#0a0e18` (or a tint/shade derived from it).
2. **Given** the Mine surface, **When** the primary action is viewed, **Then** a ring-fill gauge surrounds it and the ring's fill communicates an actionable state of that action (e.g. vein remaining).
3. **Given** any large number display, **When** the value is big, **Then** it renders in compact notation, tabular-aligned, with a soft glow.
4. **Given** two different surfaces, **When** compared, **Then** each carries its own system accent derived from the palette anchors.
5. **Given** any text on any surface, **When** its computed font is checked, **Then** it is IBM Plex Mono.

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

As a future implementer, I want the mock set structured — surfaces individually addressable, tokens declared once, states shown per surface — so adopting it into the running app is transcription against a binding reference, not re-design.

**Why this priority**: This cycle ships mocks only; the set's structure is what makes the later adoption cheap and unambiguous.

**Independent Test**: A reviewer can point at any surface plus state and say "build this", with no ambiguity about which screen or which state is meant.

**Acceptance Scenarios**:

1. **Given** the set, **When** a surface is requested by its hash route, **Then** exactly that surface's mock is served.
2. **Given** any interactive element in a mock, **When** the game has a disabled/blocked variant of it, **Then** the mock shows the variant's affordance (why it is blocked, what unblocks it).
3. **Given** the set, **When** tokens are inspected, **Then** palette, type scale, glow, ring, and per-system accents are declared in one place and applied everywhere.

---

### Edge Cases

- **Very narrow phone (≈320 px)**: rows collapse gracefully — no horizontal scroll, no clipped labels; compact notation absorbs long numbers.
- **No network (file:// or offline open)**: zero external references means everything still renders; fonts come from inlined data.
- **Absurdly large numbers (1e30+)**: compact notation keeps rows intact — the game's numbers routinely exceed 1e308.
- **Reduced motion on**: glow/animation motifs degrade to static styling; no information is lost.
- **Empty states** (nothing carried, no rigs owned, empty queue): the mock still shows guidance (where to go next), never a blank panel.
- **AI-sounding filler copy**: removed by the unslop pass before review; the banned-phrase check is part of verification.
- **Combat vocabulary**: the game's standing combat gate bans combat words in rendered UI — mock copy is subject to the same check.
- **Dev admin surface**: mocked for completeness but explicitly marked dev-only, matching the game's standing gate.
- **State coherence**: one mid-game snapshot across all surfaces — a walk through the set tells one consistent story (same wallet, same haul, same rigs).

## Requirements *(mandatory)*

### Functional Requirements

**Deliverable & scope**

- **FR-001**: The deliverable MUST be self-contained static HTML mock pages under `docs/mocks/041/` — zero external references (no CDN links, no external font/asset/image URLs); every font inlined as base64 data.
- **FR-002**: The mock set MUST cover all 11 surfaces in the Surface inventory: Mine, Inventory, Equipment, Shop, Market, Furnace, Research, shell/top bar, settings overlay, dialogs, dev admin.
- **FR-003**: Each surface MUST be addressable by its own hash route, and the set MUST be walkable end to end by clicks alone (navigation lives inside the mocks).
- **FR-004**: The mocks MUST be phone-friendly: fully usable in portrait at common phone widths with no horizontal scrolling and thumb-sized interactive targets; desktop-width rendering MUST remain intact (not the review target, but not broken).
- **FR-005**: Nothing under `src/` may change in this feature — mocks only.
- **FR-006**: No pull request may be opened without explicit owner approval.
- **FR-007**: The design MUST be created fresh from the game's own code and the Singularity tokens; no other redesign effort or mock set may be referenced, read, or copied.

**UX layer**

- **FR-008**: The shell MUST be two-tier and persistent per the discovered direction: a status strip (brand mark, credits, RP, mining level, gear) above a persistent tab strip carrying all seven gameplay surfaces 1:1; the gear opens the settings overlay; the status strip is visible on every surface.
- **FR-009**: The Mine surface MUST keep one dominant central action (the swing), wrapped in the ring-fill gauge motif; the ring MUST communicate an actionable state of that action.
- **FR-010**: Every surface MUST lead with its primary player question: Mine → what am I swinging at and what do I get; Inventory → what am I carrying and how much room is left; Equipment → what am I swinging with and what is next; Shop → which rigs can I buy; Market → what is my haul worth and how do I cash out; Furnace → what am I smelting and for how long; Research → what do I know and what is next.
- **FR-011**: Hover-only detail (tooltips) MUST become tap-opened detail on touch layouts — the review device has no hover.
- **FR-012**: Every blocked, locked, depleted, or empty state depicted MUST carry its exit guidance (what unblocks it, where to go), per the discovered direction.
- **FR-013**: Mock content MUST be drawn from the game's own content universe (real names, quantities, costs, intervals, countdowns) in one coherent mid-game snapshot; placeholder/lorem copy is forbidden.
- **FR-014**: The settings overlay, the dialogs (reset confirmation, export, import + error), and the dev admin console MUST each be represented with their current functional entries intact — no feature dropped in translation.

**Visual layer**

- **FR-015**: The Singularity palette MUST anchor every surface: background `#0a0e18`, accent 1 `#58c4dd`, accent 2 `#9d7bd8`. Derived tints/shades are allowed; the anchor values are not negotiable.
- **FR-016**: IBM Plex Mono MUST be the sole typeface family throughout — headings, body, numbers, labels — inlined as base64 within the mocks.
- **FR-017**: Key gameplay numbers (wallet, yields, prices, counters, timers) MUST render as softly glowing tabular counters in compact notation.
- **FR-018**: Each gameplay system MUST carry its own accent color derived from the palette anchors, so surfaces are recognizable at a glance (per-system accents, family trait).
- **FR-019**: The set MUST read as one family in the *Idling to Rule the Gods* / *Revolution Idle* vein: dark backdrop, luminous compact numbers, one dominant central action per surface, persistent tabbed panels, always-visible progression state, dense rows with tooltip-level detail.
- **FR-020**: All mock copy MUST be unslop'd — plain, specific, game-voice; no AI-sounding filler, no hedging, no marketing tone (the unslop pass mandated for the deliverable).
- **FR-021**: A logo/brand-mark concept MUST be presented with the set per the logo-design skill's concept checkpoint: a small number of distinct concepts, one-sentence ideas each, true small-size tests (16 px), one-colour viable, palette-compatible, rooted in the game's subject; the owner is offered the full kit before any kit work begins.
- **FR-022**: The mocks MUST meet the standing quality floor: visible keyboard focus, reduced motion respected, and no combat-gate vocabulary in any rendered copy.

**Verification**

- **FR-023**: The set MUST be verified by a programmatic click/hash walk across all surfaces (Playwright, per owner mandate): every route reachable, zero external network requests, zero console errors. Screenshots are a last resort per owner policy.
- **FR-024**: Verification MUST confirm self-containment (no external requests when loaded offline) and phone-width layout (no horizontal overflow at a common phone viewport).

### Key Entities

- **Surface**: one of the 11 covered screens; hash-addressable; characterized by its primary question, primary verb, system accent, and depicted states (normal + blocked variants).
- **Design tokens**: the Singularity anchors (background, two accents), the IBM Plex Mono type scale, glow/ring motifs, and the per-system accent map — declared once, applied everywhere.
- **Mid-game snapshot**: the coherent fictional progression state the mocks are drawn from (credits, carried ore, owned rigs, smelt batches, research progress, unlocked shafts, mining level) — consistent across surfaces so a walk tells one story.
- **Logo concept**: a brand-mark candidate carrying its one-sentence idea, geometry, small-size test result, and palette variants.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 11 of 11 surfaces are represented and reachable by hash walk with zero broken routes and zero console errors.
- **SC-002**: Zero external network requests occur when the set is loaded — self-containment holds and fonts render from inlined data.
- **SC-003**: At a 390 px-wide phone viewport, no surface produces horizontal overflow, and every interactive target is at least 44 device-independent pixels in its smallest dimension.
- **SC-004**: Sampled rendered values confirm palette compliance on every surface: backdrop `#0a0e18`, accents include `#58c4dd` and `#9d7bd8`, and the computed font family is IBM Plex Mono everywhere.
- **SC-005**: The Mine surface's primary action carries a visible ring-fill gauge whose fill state matches the depicted game state (e.g. vein remaining).
- **SC-006**: Zero banned filler phrases occur in mock copy (the unslop check runs clean over all rendered text).
- **SC-007**: Zero combat-gate vocabulary words occur in rendered mock copy.
- **SC-008**: Logo concepts pass the small-size test (legible at true 16 px, one-colour viable) and are presented at the concept checkpoint with a stated recommendation before any kit is built.
- **SC-009**: The feature's branch diff contains zero changes under `src/`.
- **SC-010**: The owner completes the phone review without requesting structural rework (binary sign-off — the review is the acceptance gate).

## Assumptions

- The mock set is a design deliverable for review, not a shippable game; adoption into the running app is a later feature with its own spec (this cycle changes no `src/`).
- The owner's review device is a phone in portrait; that is the primary layout target. Desktop rendering must not break but is not the review surface.
- IBM Plex Mono is available under the SIL Open Font License, which permits embedding; a subset is acceptable as long as every rendered glyph is covered.
- "Mid-game snapshot" means a coherent plausible progression state (some shafts unlocked, rigs owned, bars smelting, some research done) with exact values chosen at design time from the game's content; the mocks tell one consistent story across surfaces.
- The mocks are opened both directly from disk (file://) and via static serving; both paths must work with zero external references.
- Verification is the programmatic Playwright walk mandated by the owner (not a screenshot review — screenshots are a last resort per owner policy). Unit tests are CI-only per owner policy; this feature adds none because there is no `src/` change.
- English copy throughout; owner communication flows through the coordinator.
- npm is the package manager for any tooling touched during verification (no pnpm); the dev server, if needed, is launched detached per the owner's standing rules.
- The `/frontend-design` skill gate (Constitution Principle XII) runs before any mock markup is written, and the `/unslop` + `/logo-design` skills govern the copy and brand-mark passes of the implement step.