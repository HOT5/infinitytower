# Feature Specification: Market BARS Tab — Bar Icons

**Feature Branch**: `035-market-bars-icons`

**Created**: 2026-12-19

**Status**: Draft

**Input**: User description: "The Market tab's BARS sub-tab lists bars (Copper Bar, Iron Bar, Magnetite Bar, Cassiterite Bar, Cinnabar Bar, Sulfur Bar, Ruby Bar, Gold Bar, Redstone Bar) as text-only rows. The owner wants bar images shown there too — the same way icons already appear elsewhere in the game (Market Ores tab, Furnace recipe rows). Tracker item 44. Display-only follow-up: no gameplay/economy changes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Every BARS row shows its bar icon (Priority: P1)

As a player opening Market → BARS, I see each bar row carrying its bar's ingot icon to the left of the name — in the same slot, at the same size, and with the same treatment as the ore icons on the Market Ores tab and the ingot icons on the Furnace recipe rows. Everything else on the row (name, held amount, price, value, Sell button) is unchanged.

**Why this priority**: This is the owner's entire request (tracker item 44) — a single display slice that ships and verifies on its own.

**Independent Test**: Open Market → BARS and look at any row: the bar's ingot icon appears left of the name, identical in size and placement to the Ores-tab row icons; the rest of the row is byte-for-byte the same experience as before the change.

**Acceptance Scenarios**:

1. **Given** the Market screen is open on the BARS tab, **When** I look at any bar row (e.g. Copper Bar), **Then** the row shows that bar's ingot icon in the same row slot the Ores tab gives its ore icons (left of the name/held text block), at the same rendered size.
2. **Given** a bar row with zero held, **When** I look at it, **Then** the icon still shows — the icon identifies the bar, not the stock — and the held line still reads "none held" / "N held" as before.
3. **Given** all BARS rows, **When** I compare them, **Then** every row shares identical icon size and vertical alignment, and name, held amount, price, value and Sell button are unchanged from the current layout.
4. **Given** the BARS tab with bars held, **When** I use a row's Sell button or "Sell everything", **Then** the selling flow behaves exactly as before (same amounts, same labels, same disabled states).
5. **Given** a bar type without dedicated ingot art (possible only with future content — all 9 current bars have art), **When** its row renders, **Then** no broken or empty icon artifact appears; the row degrades to today's text-only display and the other rows are unaffected.

---

### Edge Cases

- All 9 current content bars have dedicated ingot art (verified against the code 2026-12-19) — scenario 5's fallback cannot trigger on shipped content.
- Long names ("Cassiterite Bar") beside the icon must not wrap or overflow the name column on the standard 1280×720 viewport; the existing name-column behavior stays as-is.
- The row set stays content-driven (one row per defined bar) — if the bar list grows, no row is hardcoded and the icon must not shift the 4-column bars grid.
- Assistive technology: icons stay decorative (aria-hidden, like every existing game icon); row and Sell-button accessible names are unchanged.
- Out of scope and untouched: the Inventory held-bars strip (text chips per contract 031 §2) and the Furnace recipe rows (already carry ingot icons since 033).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Every bar row in the Market BARS tab MUST show that bar's ingot icon — the same 3D ingot artwork established in feature 033 and already used on Furnace recipe rows — placed left of the bar name, in the same row slot the Market Ores tab gives its ore icons.
- **FR-002**: The icon's rendered size and placement MUST match the sibling icon rows: the same size as the Ores-tab ore icons and the Furnace ingot icons (currently 40px), in the same who-cell slot and gap treatment.
- **FR-003**: A bar without dedicated ingot art MUST NOT render a broken or empty icon placeholder; its row MUST degrade gracefully to today's text-only display (the established 033 seam: unknown bar id → no icon), and the alignment of every other row MUST be unaffected.
- **FR-004**: Display-only: selling behavior (per-row Sell, Sell everything), flat prices, held amounts, estimated values, the row grid columns, tab state and the save schema MUST be unchanged by this feature. No gameplay or economy change.
- **FR-005**: The BARS row set MUST stay content-driven (one row per defined bar); adding a future bar MUST NOT require a Market UI edit to get its icon (or its graceful fallback).
- **FR-006**: Icons MUST stay decorative for assistive technology (aria-hidden, like every existing game icon); row and Sell-button accessible names MUST be unchanged.

### Key Entities

- **Bar type** (existing, unchanged): a content-defined entry with id, display name and flat sell price — the BARS row set derives from it.
- **Bar ingot icon** (existing asset, reused): the feature-033 3D ingot artwork, tinted per bar from the curated 027 ore palette; covers all 9 current bars.
- **Market BARS row**: the row composition this feature extends with an icon slot — icon + name/held + flat price + value + Sell button (baseline: `contracts/market-bars-ui.md` §1 in spec 031).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of BARS-tab rows (all 9 current bars) show a bar icon; verified visually in the running game at the standard viewport.
- **SC-002**: The icon treatment is indistinguishable from the sibling rows — same slot, same rendered size, same shadow treatment as the Ores-tab ore icons and the Furnace ingots; owner visual sign-off on the "here too" consistency request.
- **SC-003**: Zero selling behavior delta: per-row Sell, Sell everything, prices, values, held amounts and disabled states are identical before and after the change.
- **SC-004**: All quality gates are green at merge (typecheck, lint, tests — including the existing smoke and combat-regex gates); the diff adds no new dependency and touches no engine, content or save code.

## Assumptions

- **No missing art**: all 9 current bars already have dedicated ingot artwork (the 033 round-4 set matches `content.bars` exactly, and every bar's ore has a curated palette entry) — this feature creates zero new artwork.
- **Fallback philosophy**: follow the owner-approved 033 seam (unknown bar id → no icon, text-only row). A neutral placeholder ingot is deliberately NOT specified — it cannot trigger on shipped content (YAGNI, Principle X); revisit only if future content adds a bar outside the ingot set.
- **Scope**: the Market BARS tab only. The Inventory held-bars strip stays text chips per contract 031 §2 ("NO OreIcon" clause); extending icons there would be a separate follow-up if the owner wants it.
- The **/frontend-design gate (Principle XII)** MUST run before implementation — this change touches React/CSS/layout; the gate fixes the exact visual treatment (size confirmation, gap, placement) on top of the behavior this spec pins.
- The row grid (4-column bars variant, no trend cell) and column widths stay unchanged — the icon lives inside the existing first cell (flex row: icon + text block).
- Behavioral baseline: `specs/031-furnace-market-bars/contracts/market-bars-ui.md` §1 — every clause except the row composition (which gains the icon slot per FR-001/FR-002) stays in force.
- Tests run in CI per owner policy; local gates (typecheck, lint) run before push.