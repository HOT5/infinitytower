# Research: UI Navigation Redesign (014)

> Phase 0 output. All NEEDS CLARIFICATION from the plan's Technical Context are resolved here.
> Sources: codebase analysis only (no external dependencies to evaluate).

---

## R-001 — Sidebar CSS: reuse existing `.shell-body` / `.nav-rail__*` or author new?

**Decision**: Reuse existing CSS wholesale.

**Rationale**: `styles.css` already contains `.shell-body` (line 521), `.nav-rail__list`, `.nav-rail__item`, `.nav-rail__item--active`, `.nav-rail__label`, `.nav-rail__icon`, and `.screen-area` from the feature-004 tablet shell stub. These selectors are already the correct shape:

```css
.shell-body {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}
.nav-rail__item { width: 4.75rem; padding: 0.5rem 0.3rem; }
.nav-rail__item--active { border-color: var(--accent-violet); box-shadow: 2px 2px 0 0 var(--accent-violet); }
.nav-rail__label { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; }
```

The only missing piece is a `<nav>` wrapper class for the sidebar container itself (the feature-004 code used a bare `nav-rail__list`). We add one minimal rule for the sidebar `<nav>` (border-right separator, padding) — roughly 4 lines. Everything else is already authored.

**Alternatives considered**: Authoring new `.sidebar__*` CSS — rejected because it duplicates existing rules (ponytail rung 4: already-installed dependency is the existing CSS).

---

## R-002 — Sidebar width and main-content area budget

**Decision**: Use the existing `nav-rail__item` width of `4.75rem` plus sidebar padding. The sidebar will be approximately **80px wide**; the main content area gets the remaining `~1200px` of the 1280px stage.

**Rationale**: At `4.75rem` (76px at 16px base) with `0.5rem` side padding and a `1rem` gap from `.shell-body`, the sidebar column resolves to `auto` (content-driven). Each of the four entries fits comfortably (label text is 4–9 characters). The main content area inherits `minmax(0, 1fr)` which gives it all remaining space — roughly `1280 - 80 - 16 (gap) = ~1184px` — ample room for every screen's content.

**Alternatives considered**: Fixed sidebar width (e.g., `96px`) — rejected because the content-driven `auto` track already achieves this without a magic number.

---

## R-003 — MineScreen simplification: what stays, what moves

**Decision**:

| Component | After 014 |
|-----------|-----------|
| `VeinPanel` | Stays on `MineScreen` — it is the primary mine content |
| `SwingButton` | Stays on `MineScreen` — the Mine/Depleted action belongs here |
| `Inventory` | Moves to `InventoryScreen` |
| `ToolPanel` | Moves to `EquipmentScreen` (renamed) |
| `MarketPanel` | Moves to `MarketScreen` |

**MineScreen grid change**: The current 013 override sets `grid-template-rows: auto auto 1fr` (3 rows: `__top` + `__mid` + `__bottom`). After removing `__mid`, the grid reverts to 2 rows: `auto 1fr`. The `__top` div holds `VeinPanel` alone (no `ToolPanel`); `__bottom` holds `SwingButton`. The `mine-screen__top` column template (`minmax(0, 1fr) minmax(0, 1.4fr)`) becomes a single column — a `display: block` or single-column grid.

**payoutTotal / canSell computation** moves from `MineScreen.tsx` into `MarketScreen.tsx`. The yield delta tracker (`prevInvRef`, `floatRef`) stays in `MineScreen.tsx` since the float receipt is attached to `SwingButton`.

**Rationale**: Each screen becomes a thin store-subscription root that passes props to the relevant presentational component(s). This matches the existing pattern (`MineScreen` is already the subscription root for its child components). No new abstraction needed.

---

## R-004 — SwingButton: depleted behavior change

**Decision**: Remove `disabled={depleted}` from `SwingButton`. The button is **always enabled**; its label changes from "Mine" (active) to "Depleted" (vein empty). Clicking "Depleted" dispatches `{ type: "swing" }` exactly as the active state does — the `ensureRegen` stage in `engine/mining/stages/ensure-regen.ts` detects `Σremaining = 0` and regenerates the vein before `extract` runs, all atomically in the same resolver fold.

**Evidence**: `ensure-regen.ts` — `if (total.gt(0)) return ctx; // short-circuit` else regenerate. A depleted swing is already fully handled by the engine; the only code that needs changing is the UI's `disabled={depleted}` prop which was incorrectly blocking the interaction.

**Label change**: "Swing" → "Mine" (active state) per spec FR-006 + US2 scenario 4 ("taps Mine, Then the swing executes"). The `aria-label` changes from `"Swing"` to `"Mine"` (active) / `"Depleted"` (depleted). The smoke test `screen.getByRole("button", { name: "Swing" })` must be updated to `"Mine"`.

**Alternatives considered**: Keeping `disabled={depleted}` and adding a separate Depleted overlay element — rejected because the spec says "replace or disable the Mine button" (FR-008) and tapping the Depleted state triggers regen. A separate element would duplicate the click handler. One button with two states is the minimum.

---

## R-005 — NavScreen state placement

**Decision**: `const [activeScreen, setActiveScreen] = useState<NavScreen>("mine")` in `App.tsx`.

**Rationale**: Navigation state is purely UI — ephemeral, not derived from the game engine, not needed by any child beyond the screen renderer. `App.tsx` already manages other ephemeral UI state (`settingsOpen`). Adding one more `useState` there is the zero-abstraction solution (ponytail rung 5: one line). No context, no store slice, no provider needed.

**Alternatives considered**: Adding `activeScreen` to the Zustand/external store — rejected because navigation is not gameplay state and must not persist to save files (spec §Assumptions). Store slice would also require a migration stub even though navigation is never serialized.

---

## R-006 — New screen components: thin wrappers vs inline in App.tsx

**Decision**: Three new thin screen files (`InventoryScreen.tsx`, `EquipmentScreen.tsx`, `MarketScreen.tsx`), each following the `MineScreen` pattern: call `useSyncExternalStore`, derive the props the presentational component needs, render it.

**Rationale**: Inline in `App.tsx` would merge store subscriptions and prop derivation with layout, making the file harder to navigate and test. Separate files keep each screen independently testable. `MineScreen.tsx` already establishes this pattern.

**Alternatives considered**: Passing all state down as props from `App.tsx` — rejected because `App.tsx` would need to subscribe to the entire store and derive every prop for every screen, violating the "render only what's visible" principle and adding unnecessary re-renders.

---

## R-007 — Smoke test impact summary

The existing `tests/smoke/app.test.tsx` will need the following updates after this feature:

| Test assertion | Change required |
|----------------|-----------------|
| `getByRole("button", { name: "Swing" })` | → `{ name: "Mine" }` (label rename) |
| `getByLabelText("Pickaxes")` | → `getByLabelText("Equipment")` (FR-011 rename) |
| `screen.getByRole("button", { name: "Sell all ore" })` | Requires navigating to Market screen first (click sidebar "Market" entry) |
| `screen.getByRole("button", { name: "Buy Iron Pickaxe" })` | Requires navigating to Equipment screen first |
| Four-surfaces mount test | Update to check sidebar entries instead of inline panels |

Navigation in tests: `fireEvent.click(screen.getByRole("button", { name: "Market" }))` (sidebar button) before asserting Market content.

---

## R-008 — ToolPanel heading and aria-label rename

**Decision**: In `ToolPanel.tsx`, change:
- `aria-label="Pickaxes"` → `aria-label="Equipment"` on the `<section>`
- `<h2>Pickaxes</h2>` → `<h2>Equipment</h2>`

The sidebar entry label is also "Equipment". No other text in the codebase uses the word "Pickaxes" in player-facing strings (confirmed by grep; `mine-tools` CSS class is internal and stays as-is).

**Note**: The combat-forbidden regex in the smoke test includes `skill` as a forbidden word. "Equipment" does not match. Safe.
