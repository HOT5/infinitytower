# Contract — UI Controls: Size Selector, Icons & Accessibility (`src/ui/*`)

The player-facing interface contract for US1's size control and US3's icon refresh. **Behavioral and accessibility requirements are binding here. Visual specifics — exact glyphs, spacing scale, emphasis treatment, hierarchy — are owned by the mandatory `/frontend-design` (impeccable) gate (FR-021, Principle XII) and are NOT fixed by this contract.**

---

## 1. UI-size control (Settings overlay) — US1 / FR-002

Lives in the existing inline Settings overlay (`src/ui/App.tsx`).

**Behavior**:
- Presents **three** options in order — `Small (960×540)`, `Default (1280×720)`, `Large (1600×900)` — each labelled with its size.
- The **currently active** preset is visually indicated and programmatically marked (e.g. `aria-pressed`/`aria-current` on the active option, or a `radiogroup` with the active radio checked).
- Selecting an option: (a) updates the `uiSize` React state, (b) calls `saveUISize(id)`, (c) the `--stage-scale` effect recomputes immediately → interface re-renders at the new size **without reload** (FR-005).
- A size change is **presentation-only**: it MUST NOT dispatch any gameplay `Action`, mutate the store, or reset the market countdown (FR-006, SC-005). The gameplay store and the `--stage-scale` CSS variable are independent surfaces.

**Accessibility**:
- The control group has an accessible name (e.g. "UI size").
- Options are keyboard-operable and expose their selected state to assistive tech.
- Must be fully visible/operable within the Settings overlay at every size (FR-012).

**Startup**: `App` initializes `uiSize` from `loadUISize()` and applies the corresponding `factor` on first paint (the existing `useLayoutEffect` runs before first render), so a persisted non-default size is active immediately on reload (FR-008, SC-006) with no flash of the default size.

---

## 2. Sidebar navigation icons — US3 / FR-014

`src/ui/components/Sidebar.tsx` (revisits the 014 "text-only labels" decision).

**Behavior**:
- Each of the four entries (Mine, Inventory, Equipment, Market) shows a **meaningful icon together with its label** (icon + text, not icon-only).
- Icons are **inline SVG**, stroke-based, `currentColor`, consistent with the existing inline gear icon — **no** new dependency, icon font, sprite, or raster asset.
- The active-entry affordance (violet offset-shadow `nav-rail__item--active`) and `aria-current="page"` are preserved.

**Accessibility**: because the visible text label remains, icons are decorative (`aria-hidden="true"`); the accessible name stays the label text (existing smoke test queries `getByRole("button", { name: "Mine" })` etc. must keep passing).

---

## 3. Primary-action icons & emphasis — US3 / FR-015

Each screen's primary action is reinforced with a recognizable icon and visually emphasized over secondary controls:

| Screen | Primary action | Component |
|---|---|---|
| Mine | Mine / swing | `SwingButton.tsx` |
| Market | Sell All | `MarketPanel.tsx` |
| Equipment | Buy / upgrade | `ToolPanel.tsx` |
| (shell) | Settings | gear button in `App.tsx` (already iconified) |

**Behavior**: primary actions carry an icon and stronger visual weight than secondary/disabled controls. The specific emphasis treatment (color, weight, size) is **set by the frontend-design gate**, not here.

**Accessibility (FR-016, SC-007)**: any control that becomes **icon-only** MUST expose an accessible name via `aria-label` describing its action. Controls keeping visible text keep their text as the name. No information available today to assistive tech may be removed (FR-019).

---

## 4. Fit & legibility — US2 / FR-011..013, FR-018

- At the 1280×720 design surface (and therefore at all three sizes — see research R2), every control and every piece of information on all four screens and the Settings overlay is fully visible, unclipped, reachable without scrolling (FR-011/012).
- Known fit-risk surfaces to audit/fix: Equipment screen (full pickaxe ladder via `ToolPanel`), the Depleted indicator (`VeinPanel`), Market `Sell All` + countdown, Settings overlay with the new size control added.
- Body text and labels remain legible (meet contrast) and are neither truncated nor overlapping at any size (FR-013/018, SC-008). The sketch identity (roughen filter, hand-drawn frame, paper palette) is retained (FR-017).

---

## 5. Preservation (FR-019, FR-020, SC-009)

- Every prior screen, control, and piece of information remains present and functional: navigation across the four screens, mining swing, inventory, equipment purchase, market sell, and save export/import/reset.
- Landscape-only operation + portrait rotate hint preserved at every UI size (FR-020).
- Existing `tests/smoke/app.test.tsx` assertions (sidebar entries by accessible name, `.stage` wrapper, swing/sell/buy round-trip, combat-word gate) MUST stay green.

---

## 6. Gate dependency (binding)

No component or CSS in sections 1–4 may be implemented before the `/frontend-design` (impeccable) skill is invoked for this feature and produces the binding design direction (FR-021, Constitution XII). This contract fixes **what** each control must do and expose; the skill fixes **how** it looks.
