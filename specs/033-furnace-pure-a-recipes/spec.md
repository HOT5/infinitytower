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

- **FR-001** *(round 4 — every smelting recipe row)*: Each recipe row's main line MUST be an icon flow: the input ore's icon, then a big bold arrow, then the output bar's ingot icon at the same size as the ore icon. The ingot is tinted from that ore's curated 027 palette; the same 3D geometry serves all nine metals.
- **FR-002** *(V2 round 4 — supersedes the no-title rule and the copper-only scope)*: EVERY recipe row MUST be a single line: the icon flow, the product title ("Copper Bar", "Iron Bar", …), and the cost chip share one row — no stacked title block and no separate conversion sub-line. Round 6: the product title sits ATTACHED right next to the ingot icon — inside the fixed icon+name pair track, with no separated column and no gap between the ingot and its name.
- **FR-003** *(V2 round 4 — supersedes the demoted sub-line)*: The written conversion is represented by the product title plus a small inline cost chip (input quantity + ore name, e.g. "10 Copper"); the conversion sub-line under the flow is removed.
- **FR-004** *(V2 round 4)*: The right cluster of every recipe row (smelt timer, action button with its affordable/disabled states) MUST remain unchanged apart from the round-4 button semantics below. The "N held · N needed" counter is removed row-wide; a shortage is signalled by the dimmed action pill alone (round 6 — the ore icon stays fully colored at all times on this screen; the desaturation made the whole screen look dull). No progress expression exists on a recipe row at all — no sheen strip, no track, and (round 4) no running underline, idle or running; batch progress lives in the queue rows. The action button carries the text label "Smelt" (round 5 — the round-4 flame glyph was rejected; the row title already names the product), the accessible name carries the smelt wording ("Smelt <recipe>"), and the shortage reason survives in its tooltip + aria-label.
- **FR-005**: The "Smelt" prefix MUST be dropped from every furnace recipe display name (all recipes, not just copper).
- **FR-006** *(round 4 — all nine bars)*: The ingot icon asset MUST use the 3D ingot look (perspective top face + specular highlight) consistent with the unique ore icon system from feature 027; round 4 tints every smeltable bar's ingot from its ore's curated `ORE_COLORS` palette (copper, iron, magnetite, cassiterite, cinnabar, sulfur, ruby, gold, redstone). Unknown bar ids render nothing (seam, not speculation).
- **FR-007** *(superseded by round 4)*: ~~The iron recipe row keeps its classic layout~~ — iron is an icon-flow row with a rust-tinted ingot like every other recipe. The classic icon + name + detail layout remains only as the `iconFlow` data seam; no current entry uses it.
- **FR-008** *(superseded by round 4)*: ~~Rows other than copper and iron keep their classic layout~~ — every recipe is a flow row; only their names were shortened (FR-005).
- **FR-009** *(round 4 wording)*: Recipe visibility gating (research unlocks — gold/redstone stay hidden until researched) and queueing behavior MUST be unchanged by this feature. The button's visible semantics changed from "Queue" to smelt wording (rounds 4–5 — glyph, then the text label "Smelt"), but what it does — queue one batch — is untouched; the queue panel's own head (Queue eyebrow + chip) is a separate element and stays as-is.
- **FR-010** *(rounds 4–5)*: The action button on every row MUST still expose the recipe identity and state to assistive technology: its accessible name is "Smelt <recipe>" when enabled and "Smelt <recipe>: <reason>" when disabled (the visible label is the bare word "Smelt" — the row title already names the product — so the accessible name carries the recipe wording).
- **FR-011** *(rounds 5–6)*: All recipe rows MUST present identical element geometry — fixed track widths pin the icon flow together with its attached product title (one pair track) and the cost chip to the same positions on every row regardless of recipe name length (the cost chip must not shift between recipes); the right cluster (constant-width timer + "Smelt" pill) stays aligned.

### Key Entities

- **Smelt recipe display name**: the user-facing name of a recipe; changes from "Smelt X" to "X" for every recipe.
- **Copper bar ingot icon**: new visual asset representing a copper bar; used in the copper row's icon flow; palette derived from the copper ore icon.
- **Furnace recipe row**: the screen element this feature restructures for the copper row and renames everywhere.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001** *(rounds 4–6)*: On the Furnace screen every unlocked smelting row is one single line — icon flow (ore → big bold arrow → tinted ingot) with the product title attached right next to the ingot, cost chip — with no stacked block, no sub-line and no progress underline; the ore icons stay fully colored; verified visually against the approved V2 "pipeline strip" mockup plus the round-4–6 owner bullets.
- **SC-002**: 100% of visible furnace recipe names contain no "Smelt" prefix (all unlocked recipes checked).
- **SC-003** *(round 4)*: Queueing behavior is unchanged: a player can still queue copper with enough ore via the "Smelt" button (accessible name "Smelt Copper") and sees the same smelt timer as before the change; the held/needed counter was removed in the V2 iteration.
- **SC-004** *(superseded by round 4)*: ~~Iron and other rows keep their previous layout~~ — every row shares the flow layout; the per-row differences are the tinted ingot, title and cost chip only, and research gating is untouched.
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

### Round 4 (owner review, 2026-12-19 — supersedes the notes above where they conflict)

The V2 row was reviewed with four owner changes, shipped in one pass:

1. **No progress underline at all** — the static accent strip under the title is deleted, idle or running; the row carries no progress expression (no track, no sheen, no strip). Batch progress lives in the queue rows; the right cluster (timer / button) is unchanged.
2. **Bigger arrow** — the chunky SVG flow arrow grows from 22×22/stroke-3 to 28×28/stroke-3.5 with a longer shaft (owner: bigger + slightly longer; `/frontend-design` gate call).
3. **Icon flow for every recipe** — `iconFlow: true` on all 9 `smeltRecipes` entries; `IngotIcon` gains the remaining 8 bar ids, one shared 3D geometry tinted per ore from the 027 `ORE_COLORS` palettes (iron rust, magnetite zinc-grey, cassiterite slate, cinnabar red, sulfur yellow, ruby crimson, gold, redstone). Unknown bar ids still render nothing (seam). Gold/redstone stay research-gated; the flow applies once a row is shown. FR-007/FR-008's classic layout is superseded — it remains only as the `iconFlow` data seam.
4. **Smelt glyph button** (item 41 e558) — the visible "Queue" label is wrong semantics (the player initiates smelting, not queuing): the button becomes an icon-only flame glyph inheriting the button's text colour, and the accessible name switches to smelt wording — "Smelt <recipe>" enabled, "Smelt <recipe>: <reason>" disabled; the tooltip reason is unchanged. The queue panel's section head (Queue eyebrow + chip) is a separate element and stays untouched.

FR-001–FR-004, FR-006, FR-009, FR-010, SC-001, SC-003 and SC-004 above carry the round-4 text.

### Round 5 (owner review, 2026-12-19 — supersedes the notes above where they conflict)

The round-4 rows were reviewed with two owner changes, shipped in one push:

1. **Flame glyph rejected** (item 41 e563) — the owner rejected the round-4 flame glyph icon ("the current icon is disgusting"); the button carries a text label instead. The label was dictated "Smooth" via voice input — read as **Smelt**, the action word established in round 4 and already carried by the accessible name. The visible label is the bare word "Smelt" on every row (the row title already names the product); accessible name + tooltip wording is unchanged per FR-009/FR-010.
2. **Stable element geometry** — the cost chips shifted back and forth between recipes depending on the recipe name length (owner: "look terrible"). Every row now presents identical element geometry (FR-011): the flow row's title + chip group rides fixed grid tracks (`auto 150px 120px` — flow block | title track with ellipsis safety | chip track, the pill stretched to its track with centred text); the right cluster (constant-width mm:ss timer + "Smelt" pill) was already constant. `/frontend-design` gate call.

FR-004, FR-009, FR-010 and SC-003 above carry the round-5 text; FR-011 is new in round 5.

### Round 6 (owner review, 2026-12-19 — supersedes the notes above where they conflict)

The round-5 rows were reviewed with two owner changes, shipped in one push:

1. **Product name attached to the ingot** (item 41 e568) — the round-5 fixed-track layout separated the title from the ingot with its own 150px column; the owner wants the name right next to the ingot, attached, with no separated column or gap. The icon flow + title now ride one fixed-width pair track (`.furn-recipe-row__pair`: a 300px grid track = 140px icon flow + a 160px name zone, gap 0 between ingot and name), so FR-011 geometry is kept by making the pair the fixed track instead of separating them (FR-002/FR-011).
2. **Colored ore icon** — the owner saw the ore icons "somehow dim, smelting" on the furnace screen. Cause: the `--short` shortage desaturation (`filter: saturate(0.15) …`, which REPLACED the base icon filter) greyed the ore icon on every row the player could not afford — a fresh save has every row short, so the whole screen looked dull. Fix per the owner requirement: the icon desaturation is dropped entirely; the ore icon stays fully colored (vivid 027 palette) at all times on this screen and the shortage cue is the dimmed action pill only (FR-004). Audited for any other filter/opacity/blend applied to row icons on this screen that other screens do not apply — none found; the icons match their everywhere-else treatment (base drop-shadow only).

FR-002, FR-004, FR-011 and SC-001 above carry the round-6 text.