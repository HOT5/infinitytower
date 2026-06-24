# Component Contracts: Screen Wrappers

> New files: `src/ui/screens/InventoryScreen.tsx`, `EquipmentScreen.tsx`, `MarketScreen.tsx`
> Modified: `src/ui/screens/MineScreen.tsx`

---

## InventoryScreen

```typescript
// No props — store subscription root
export function InventoryScreen(): JSX.Element
```

**Behaviour contracts**:
- **BC-IS1**: Calls `useSyncExternalStore(store.subscribe, store.getState)`.
- **BC-IS2**: Renders `<Inventory inventory={state.mine.inventory} oreTypes={content.oreTypes} />` — identical props to the current MineScreen usage.
- **BC-IS3**: `aria-label="Inventory"` present on the rendered `<section>` (delegated to Inventory component — unchanged).
- **BC-IS4**: Per-channel rows (`.inventory-channel`) equal `content.oreTypes.length`.

---

## EquipmentScreen

```typescript
// No props — store subscription root
export function EquipmentScreen(): JSX.Element
```

**Behaviour contracts**:
- **BC-ES1**: Renders `<ToolPanel pickaxes={content.pickaxes} equippedPickaxeId={state.mine.equippedPickaxeId} credits={state.mine.credits} onBuy={() => store.dispatch({ type: "buyUpgrade" })} />`.
- **BC-ES2**: `ToolPanel`'s `<section>` carries `aria-label="Equipment"` (FR-011 — changed from `"Pickaxes"`).
- **BC-ES3**: `ToolPanel`'s `<h2>` reads "Equipment" (FR-011).
- **BC-ES4**: `aria-label` on Buy buttons follows the pattern `"Buy {tier.displayName}"` (unchanged — e.g., `"Buy Iron Pickaxe"`).
- **BC-ES5**: The word "Pickaxes" does not appear in any player-facing rendered text on this screen.

---

## MarketScreen

```typescript
// No props — store subscription root
export function MarketScreen(): JSX.Element
```

**Behaviour contracts**:
- **BC-MS1**: Derives `payoutTotal = Σ inventory[c] × prices[c]` using the same formula as the current `MineScreen.tsx` (identical Decimal math).
- **BC-MS2**: Derives `canSell = payoutTotal.gt(0)`.
- **BC-MS3**: Renders `<MarketPanel>` with all required props (see data-model.md §6).
- **BC-MS4**: `aria-label="Market"` present on the rendered `<section>` (delegated to MarketPanel — unchanged).
- **BC-MS5**: The `onSettle` callback dispatches `{ type: "settleMarket", nowMs }` — unchanged from current MineScreen wiring.
- **BC-MS6**: "Sell all ore" button is disabled when `canSell` is false; enabled and labelled `"Sell All · +{N} cr"` when true (unchanged MarketPanel rendering).

---

## MineScreen (modified)

**Removed** from `MineScreen.tsx`:
- `__mid` div containing `<Inventory>` and `<MarketPanel>`
- `payoutTotal` / `canSell` derivation (moved to MarketScreen)
- `ToolPanel` import and render (moved to EquipmentScreen)
- Imports for `Inventory`, `MarketPanel`, `ToolPanel`

**Retained** in `MineScreen.tsx`:
- `useSyncExternalStore` subscription
- `firstSite` / `sumDecimalMap` helpers
- Per-swing yield delta tracker (`prevInvRef`, `floatRef`, yield-delta logic)
- `VeinPanel` render in `__top`
- `SwingButton` render in `__bottom`

**Behaviour contracts**:
- **BC-M1**: `aria-label="Vein"` present on VeinPanel (unchanged).
- **BC-M2**: `SwingButton` renders with `aria-label="Mine"` when `remainingTotal.gt(0)`, `aria-label="Depleted"` when depleted.
- **BC-M3**: `SwingButton` is **never** `disabled` (both active and depleted states are interactive — FR-008).
- **BC-M4**: Clicking `SwingButton` in depleted state dispatches `{ type: "swing" }`, which the engine resolves as a regen swing via `ensureRegen`.
- **BC-M5**: Float receipt (`.float-pop`) appears after a successful swing — behaviour unchanged from 013.
- **BC-M6**: `.mine-screen` uses a 2-row grid (`auto 1fr`) — the `__mid` row and its CSS override (`grid-template-rows: auto auto 1fr`) are removed.

---

## App.tsx shell changes

**New state**:
```typescript
const [activeScreen, setActiveScreen] = useState<NavScreen>("mine");
```

**Layout change** — replaces `<MineScreen />` direct render:
```jsx
<div className="shell-body">
  <Sidebar activeScreen={activeScreen} onNavigate={setActiveScreen} />
  <div className="screen-area">
    {activeScreen === "mine"      && <MineScreen />}
    {activeScreen === "inventory" && <InventoryScreen />}
    {activeScreen === "equipment" && <EquipmentScreen />}
    {activeScreen === "market"    && <MarketScreen />}
  </div>
</div>
```

**Behaviour contracts**:
- **BC-A1**: Exactly one screen is mounted in the DOM at a time (FR-014).
- **BC-A2**: `activeScreen` starts as `"mine"` (FR-017).
- **BC-A3**: Top-bar (mine name, tally chips, settings gear) remains above `shell-body` and is visible regardless of active screen (FR-015).
- **BC-A4**: `Sidebar` is rendered inside `shell-body` and is always present regardless of active screen (FR-001).
