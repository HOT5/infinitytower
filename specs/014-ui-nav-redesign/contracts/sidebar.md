# Component Contract: Sidebar

> `src/ui/components/Sidebar.tsx` — new component

## Interface

```typescript
type NavScreen = "mine" | "inventory" | "equipment" | "market";

interface SidebarProps {
  /** Which screen is currently active (highlighted entry). */
  activeScreen: NavScreen;
  /** Called when the player taps a sidebar entry. */
  onNavigate: (screen: NavScreen) => void;
}
```

## Entries (static, authored order)

| `screen` | Label | CSS modifier when active |
|----------|-------|--------------------------|
| `"mine"` | Mine | `.nav-rail__item--active` |
| `"inventory"` | Inventory | `.nav-rail__item--active` |
| `"equipment"` | Equipment | `.nav-rail__item--active` |
| `"market"` | Market | `.nav-rail__item--active` |

## Behaviour contracts

- **BC-S1**: Renders a `<nav>` containing a `<ul>` with exactly four `<li>` / `<button>` entries.
- **BC-S2**: The entry whose `screen` matches `activeScreen` has the `.nav-rail__item--active` class; all others do not.
- **BC-S3**: Clicking any entry calls `onNavigate(screen)` once with the corresponding `NavScreen` value.
- **BC-S4**: Clicking the currently-active entry still calls `onNavigate(screen)` — idempotency is the caller's responsibility (`App.tsx` `useState` handles this naturally).
- **BC-S5**: All four entries are rendered regardless of which screen is active (FR-001: sidebar is persistent).
- **BC-S6**: Each entry has `aria-current="page"` when active, `aria-current={undefined}` otherwise (accessibility).
- **BC-S7**: Each button has an accessible name matching its label text (Mine / Inventory / Equipment / Market) so smoke tests can use `getByRole("button", { name: "Mine" })`.

## CSS classes used

Reuses existing `styles.css` selectors (feature-004 stubs):
- `.nav-rail__list` — `<ul>` container
- `.nav-rail__item` — each `<li>` / `<button>`
- `.nav-rail__item--active` — active modifier
- `.nav-rail__label` — text label
- `.nav-rail__icon` — optional SVG icon wrapper

New class added: `.nav-sidebar` (wrapper `<nav>` — border-right separator, sets the column boundary).
