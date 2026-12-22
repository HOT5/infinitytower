# Phase 1 Data Model: Admin Panel Vertical List (060)

**No data changes.** No persisted state, no save schema, no content entities,
no store types (`AdminGrant` union untouched), no engine surfaces (spec
FR-011). This document records what the rework *does* change: the rendered DOM
contract of the admin screen (layout only — element names, classes, and
structure are unchanged; only the container layout rules differ).

## §1. Persisted state — none

`MiningState`, the save schema, and every migration are untouched. Grants keep
mutating existing fields through the existing pure `reduceAdminGrant`
(store.ts:348) with the same bypass semantics (no costs, no backpack clamp).

## §2. Rendered DOM contract (layout-only change)

Unchanged structure, top to bottom (AdminScreen.tsx:99–238):

| Node | Class(es) | Role | Change |
|---|---|---|---|
| root | `.admin-screen` | flex column, `height: 100%` | **+ `max-width: 800px; margin-inline: auto`** (centered instrument column) |
| header | `.admin-header` | title + DEV ONLY stamp + ← Back | none |
| list container | `.admin-flow` | `flex: 1; min-height: 0; overflow-y: auto` scroll area | **− `columns: 3; column-gap: 14px`** → plain block container; children stack vertically natively |
| section (×6) | `section.panel-face.admin-card` | one card per section; `aria-label` = section title | **− `break-inside: avoid`** (multi-column-only, now dead); `margin-bottom: 14px` kept as inter-card rhythm |
| row (×~76) | `.admin-row` (+ `--sub` for robot upgrades) | label / value / buttons flex row | none |
| grant button | `.sketch-btn.admin-grant-btn` (+ `--primary`) | dispatches `adminGrant` | none |

Sections in DOM order (== visual order, FR-002/R4): Currency, Ores, Equipment,
Backpack, Robots, Shafts.

> **Revision 1 (2026-12-22, owner override)**: the root row's centering is
> removed (`.admin-screen` is full width); `.admin-card__body` gains
> `max-height: 320px; overflow-y: auto` (tall sections scroll inside the
> card — Ores, Robots; short cards untouched); `.admin-row` and
> `.admin-row__buttons` gain `flex-wrap: wrap`. Structure, element names,
> and classes are unchanged.

> **Revision 2 (2026-12-22, owner override)**: layout only — `.admin-flow`
> is now a wrapping flex row container; `.admin-card` tiles short sections
> (`flex: 1 1 340px`, growing — no trailing row gap at any width) and
> keeps tall sections (2nd/5th child: Ores, Robots) on their own
> full-width row (`flex: 1 1 100%`, internal scroll unchanged). DOM
> structure, element names, and classes remain unchanged.

> **Revision 3 (2026-12-22, owner override)**: layout only — Robots
> (5th child) leaves the full-width positional rule (only Ores, 2nd
> child, stays full width) and tiles with Shafts; the shared
> short-card basis rises 340px → 480px so lines pack as pairs
> (Equipment+Backpack, Robots+Shafts). DOM structure, element names,
> and classes remain unchanged.

## §3. Row sources (content — untouched, read-only)

| Section | Data source | Rows today |
|---|---|---|
| Currency | fixed row (credits) | 1 |
| Ores | `content.oreTypes` | 49 |
| Equipment | `content.pickaxes` | 8 |
| Backpack | `content.backpackUpgrades` | 1 |
| Robots | `content.autoMiners` (+ nested `tier.upgrades`) | 4 + 16 sub-rows |
| Shafts | locked count from `content.mines` vs `state.mine.unlockedShaftIds` | 1 |

Content growth adds rows, never layout work (spec Edge Cases; FR-008 pattern).

## §4. Extensibility seam (FR-008)

Adding an admin feature = appending one more `<AdminSection>` JSX block inside
`.admin-flow`. The block container stacks it automatically; no registry, no
framework, no CSS edit. The seam is unchanged by this rework.