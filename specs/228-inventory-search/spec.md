# Feature Specification: Inventory Search

**Feature Branch**: `HOT5/228-inventory-search`

**Created**: 2026-12-29

**Status**: Draft

**Input**: User description: "add a search in invenory" (owner request, 2026-12-29) — add a search/filter to the inventory surface so the player can locate a specific owned resource by name instead of scanning every slot.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Find an item in the inventory by name (Priority: P1)

The player opens the **Inventory** tab. Above the stock grid sits a search field. As they type, the grid of item slots filters live: only slots whose displayed name contains the typed text remain. Typing "limon" leaves the Brown Limonite slot; clearing the field restores the full inventory. The player never has to scan or hover every icon to locate one resource.

**Why this priority**: This is the whole request — a way to narrow the inventory to the item the player is looking for. It delivers value on its own with no other piece.

**Independent Test**: On a profile with several owned resources, open the Inventory tab, type a name fragment into the search field, and confirm only matching slots remain; clear the field and confirm the full grid returns. Deliverable without any change to how items are gathered, stored, or displayed.

**Acceptance Scenarios**:

1. **Given** a profile owning wood, stone, copper ore and Brown Limonite, **When** the player types "limon" into the inventory search field, **Then** only the Brown Limonite slot remains visible.
2. **Given** the same inventory, **When** the player types "LIMON" (different case) or "lim" (a partial fragment), **Then** the Brown Limonite slot still matches (case-insensitive, substring).
3. **Given** a non-empty query, **When** the player clears the field so it is empty or whitespace-only, **Then** every owned-resource slot is shown again.
4. **Given** the inventory search field, **When** the player reaches it with the keyboard, **Then** it is focusable and announced with a label (for example "Search inventory by name").

---

### User Story 2 - Clear empty and no-match states (Priority: P2)

When the typed query matches nothing, the panel says so plainly instead of showing a confusing blank grid. When the whole inventory is empty, the existing "Inventory is empty." message still applies and the search never invents items.

**Why this priority**: Honest empty/no-match feedback keeps the filter trustworthy; it depends on the filter from US1 existing.

**Independent Test**: Type a query that matches no owned item and confirm a clear "no matching items" message with zero slots; then empty the inventory and confirm the empty-inventory message is unchanged.

**Acceptance Scenarios**:

1. **Given** an inventory that owns no iron, **When** the player types "iron", **Then** a "no matching items" message is shown and no slots render.
2. **Given** an empty inventory, **When** the Inventory tab renders, **Then** the "Inventory is empty." message is shown and the search does not display phantom results.
3. **Given** a no-match query, **When** the player edits it into a matching query, **Then** the matching slots reappear without reloading the tab.

---

### Edge Cases

- Query is only whitespace (for example a single space): treated as empty — the full inventory shows.
- Query matches several items (for example "ore"): every matching slot shows, in the panel's existing order.
- The displayed name, not the internal resource id, is what matches: searching "brown-limonite" (the id) does not match unless the displayed name contains it, while searching "limonite" (the displayed name) does.
- Vein materials show their authored display name (for example "Brown Limonite") resolved through the steam name resolution fixed in item 227; the search matches that displayed name.
- Filtering does not reorder, regroup, or paginate the grid; it only narrows the set of slots shown.
- The search is transient: leaving the Inventory tab and returning starts with an empty query (the panel remounts).
- Counts, reservations and rates on each slot are untouched by filtering — the filter hides/shows slots, it never changes their values.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The Inventory panel MUST expose a search input that filters the stock slots by name as the player types (live filtering, no submit step).
- **FR-002**: The filter MUST be a case-insensitive substring match against each item's **displayed name** — the same name shown in the slot tooltip and accessible label.
- **FR-003**: Vein-material slots MUST be matched by their displayed name, which resolves through the steam resource-name resolution fixed in item 227; for example the query "limonite" matches the slot displayed as "Brown Limonite".
- **FR-004**: An empty or whitespace-only query MUST show every owned-resource slot (no filtering applied).
- **FR-005**: When zero slots match, the panel MUST show a clear "no matching items" message and render no slots.
- **FR-006**: The search input MUST be accessible: it carries a label (visible or `aria-label`) and is reachable and usable by keyboard.
- **FR-007**: Filtering MUST preserve the panel's existing slot order. The stock panel has no sort, grouping, or pre-existing filter, so the search only narrows the list.
- **FR-008**: The search MUST be a pure view-layer filter: it MUST NOT alter inventory state, simulation, counts, reservations, rates, or the save.
- **FR-009**: The feature MUST introduce no new dependencies and no new abstractions beyond the inventory surface's existing pattern; it reuses the panel's existing slot rendering and the repository's established name-filter behaviour.
- **FR-010**: The existing empty-inventory state ("Inventory is empty.") MUST remain correct, and the search control's behaviour when the inventory is empty MUST be defined (hidden or inert — it must never imply that results exist).

### Key Entities *(include if feature involves data)*

- **Stock slot / stock row**: one owned resource shown in the inventory grid, carrying its resource id, displayed name, and available / reserved / net amounts. The displayed name is the search target.
- **Search query**: the player's transient text; a case-insensitive substring matched against displayed names. Not persisted.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From opening the Inventory tab, a player narrows a populated inventory to the item they want by typing a name fragment in a single interaction — matching slot(s) appear as they type, with no submit, scroll-and-scan, or hover required.
- **SC-002**: A case-insensitive partial query (for example "limon", "LIMON", "lim") resolves to the intended slot(s) for any owned vein material or resource.
- **SC-003**: A query that matches nothing shows a clear "no matching items" message with zero slots; editing or clearing the query restores the correct slots immediately.
- **SC-004**: The search field is keyboard-reachable and announced with a label by assistive technology.
- **SC-005**: Filtering leaves every inventory count, reservation, rate, and the save schema unchanged; clearing the filter restores the exact pre-filter view with no side effects.

## Assumptions

- **Target surface**: the **Inventory** tab's stock panel (the icon grid listing every owned resource, where vein-material names such as "Brown Limonite" are shown). The Furnace screen's "Load from inventory" ore list is a different, furnace-scoped surface and is treated as out of scope unless the owner clarifies — see Open Questions.
- **Match target**: the displayed name, not the internal resource id — the player searches by what they see.
- **Live filtering, no submit**: matches the "as the owner types" request and the repository's existing name-filter behaviour used by the furnace fuel and furnace-roster filters.
- **No pagination**: the stock panel is a wrapping icon grid, not a paginated list; the filter only narrows the rows shown.
- **Transient query**: the search text is view state that resets when the Inventory tab is left and re-entered; nothing is written to the save.
- **Reuse, no new dependencies**: the implementation reuses the inventory panel's existing slot rendering and the repository's established case-insensitive name-filter pattern; no library is added.
- **UI gate**: per Constitution XII the `/frontend-design` skill runs before implementation; this spec fixes behaviour and accessibility, not pixel-level design.
- **Tests run in CI only** per owner policy; the suite is not run locally for this feature.
- **No save-version bump**: the filter is pure view-layer state; the steam / coal / vein save schemas are unchanged.

## Open Questions

- **Q1 — confirm the target surface**: the owner wrote "add a search in invenory". This spec targets the **Inventory** tab stock panel — the dedicated surface named "Inventory" that lists all owned resources and is where the owner sees vein-material names like "Brown Limonite". The alternative reading is the Furnace screen's **"Load from inventory"** ore list (also currently without a search). The Inventory tab is assumed because it is the surface literally named "Inventory"; please confirm, or redirect to the Furnace list.

## Decisions

- **D1 — Spec directory number**: `228` matches the Orca item and the branch (`HOT5/228-inventory-search`), per the convention recorded in spec `202-admin-cheat-panel` (D1); a plain sequential scan of `specs/` would have yielded `203`. Branch and directory stay consistent.
- **D2 — Target surface**: the Inventory tab stock panel, not the Furnace "Load from inventory" list (see Open Questions Q1). Rationale: the Inventory tab is the dedicated surface named "Inventory", lists all owned resources, and is where the owner encounters vein-material display names.
- **D3 — Live substring filter, no submit**: typing filters immediately; this matches the owner's phrasing and the existing furnace filter behaviour.
- **D4 — Match the displayed name, not the id**: the player searches by the name they see ("Brown Limonite"), resolved via the item 227 steam name resolution.
- **D5 — No new dependencies or abstractions**: reuse the panel's slot rendering and the repository's established name-filter pattern — the smallest change that satisfies the request.