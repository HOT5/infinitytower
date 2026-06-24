# Data Model: UI Navigation Redesign (014)

> Phase 1 output. Documents the entities introduced or modified by this feature and their relationships.
> No engine model changes. No save-schema changes. All entities are UI-layer only.

---

## 1. NavScreen (new — ephemeral UI type)

```typescript
type NavScreen = "mine" | "inventory" | "equipment" | "market";
```

| Field | Type | Description |
|-------|------|-------------|
| — | `"mine"` | Mine screen (default on load) |
| — | `"inventory"` | Inventory screen |
| — | `"equipment"` | Equipment screen (formerly Pickaxes) |
| — | `"market"` | Market screen |

**Persistence**: None. Navigation state is ephemeral `useState<NavScreen>("mine")` in `App.tsx`. It is never written to `localStorage` or included in the save file schema. On every page load the game opens to `"mine"` (FR-017).

**State transitions**:
```
any → "mine"       (tap Mine sidebar entry or game load)
any → "inventory"  (tap Inventory sidebar entry)
any → "equipment"  (tap Equipment sidebar entry)
any → "market"     (tap Market sidebar entry)
same → same        (tap currently-active entry — no-op, FR-005 scenario 4)
```

**Validation rules**: Only one active screen at a time (FR-014). The `activeScreen` value is always one of the four string literals; no "loading" or "error" state needed.

---

## 2. Sidebar (new — presentational component)

Stateless presentational component. Receives the active screen and an `onNavigate` callback.

| Prop | Type | Description |
|------|------|-------------|
| `activeScreen` | `NavScreen` | Which entry is currently highlighted |
| `onNavigate` | `(screen: NavScreen) => void` | Called when a sidebar entry is tapped |

**Entries** (fixed, authored order — FR-002):

| Order | `screen` value | Label | Icon (optional) |
|-------|---------------|-------|-----------------|
| 1 | `"mine"` | Mine | Pickaxe SVG |
| 2 | `"inventory"` | Inventory | Bag/crate SVG |
| 3 | `"equipment"` | Equipment | Gear/tool SVG |
| 4 | `"market"` | Market | Cart/coin SVG |

**Active state**: Entry whose `screen === activeScreen` receives the `.nav-rail__item--active` CSS modifier (violet border, violet box-shadow). All others are unstyled.

---

## 3. MineScreen (modified)

Removes `__mid` row (Inventory + Market). Becomes a **2-row** grid.

| Region | Content |
|--------|---------|
| `__top` | `VeinPanel` (full width — `ToolPanel` has moved to EquipmentScreen) |
| `__bottom` | `SwingButton` (Mine / Depleted action) |

The per-swing yield delta tracker (`prevInvRef`, `floatRef`) remains in `MineScreen.tsx` as before — it feeds the float receipt on `SwingButton`.

**`SwingButton` behavior change** (see R-004 in research.md):

| State | `disabled` | `aria-label` | Visual label |
|-------|-----------|-------------|--------------|
| Vein has ore (`Σremaining > 0`) | `false` | `"Mine"` | `Mine` |
| Vein depleted (`Σremaining = 0`) | `false` | `"Depleted"` | `Depleted` |

Both states dispatch `{ type: "swing" }` on click. The `ensureRegen` engine stage handles the depleted case automatically.

---

## 4. InventoryScreen (new)

Store subscription root. Reads `state.mine.inventory` and `content.oreTypes`, renders `<Inventory>`.

| Prop | Source |
|------|--------|
| `inventory` | `state.mine.inventory` |
| `oreTypes` | `content.oreTypes` |

No new state. The `<Inventory>` component is reused unchanged.

---

## 5. EquipmentScreen (new)

Store subscription root. Reads pickaxe state, renders `<ToolPanel>` with the renamed heading/label.

| Prop | Source |
|------|--------|
| `pickaxes` | `content.pickaxes` |
| `equippedPickaxeId` | `state.mine.equippedPickaxeId` |
| `credits` | `state.mine.credits` |
| `onBuy` | `() => store.dispatch({ type: "buyUpgrade" })` |

`ToolPanel`'s `aria-label` and `<h2>` both change from `"Pickaxes"` to `"Equipment"` (FR-011).

---

## 6. MarketScreen (new)

Store subscription root. Moves all market-related state derivation out of `MineScreen`. Renders `<MarketPanel>`.

| Prop | Source |
|------|--------|
| `oreTypes` | `content.oreTypes` |
| `market` | `state.market` |
| `tickIntervalMs` | `content.marketTuning.tickIntervalMs` |
| `payoutTotal` | `Σ inventory[c] × prices[c]` (computed inline, same formula as was in MineScreen) |
| `canSell` | `payoutTotal.gt(0)` |
| `onSellAll` | `() => store.dispatch({ type: "sellAll" })` |
| `onSettle` | `(nowMs) => store.dispatch({ type: "settleMarket", nowMs })` |

`payoutTotal`/`canSell` computation migrates verbatim from `MineScreen.tsx` into `MarketScreen.tsx`.

---

## 7. App shell layout change

**Before (013)**:
```
app-shell
├── top-bar
└── MineScreen (grid: 3 rows — top, mid, bottom)
```

**After (014)**:
```
app-shell
├── top-bar
└── shell-body (grid: auto 1fr — sidebar | screen-area)
    ├── Sidebar (nav-rail with 4 entries)
    └── screen-area
        └── [activeScreen === "mine"]       → MineScreen
            [activeScreen === "inventory"]  → InventoryScreen
            [activeScreen === "equipment"]  → EquipmentScreen
            [activeScreen === "market"]     → MarketScreen
```

The existing `.shell-body` CSS (`grid-template-columns: auto minmax(0, 1fr)`) is used as-is. Only one screen is rendered in the DOM at a time (FR-014) — conditional render via ternary/switch, not CSS `display: none`.

---

## 8. Unchanged entities (no modifications)

| Entity | Location | Why unchanged |
|--------|----------|---------------|
| `MineState` | `engine/model.ts` | Pure gameplay state — no navigation fields |
| `MarketState` | `engine/model.ts` | Market countdown runs regardless of active screen |
| Save schema | `engine/save/` | Navigation is not persisted |
| `VeinPanel` | `ui/components/VeinPanel.tsx` | Reused unchanged in MineScreen |
| `Inventory` | `ui/components/Inventory.tsx` | Reused unchanged in InventoryScreen |
| `MarketPanel` | `ui/components/MarketPanel.tsx` | Reused unchanged in MarketScreen |
| Top-bar (mine name, tally chips, gear) | `App.tsx` | Visible across all screens (FR-015) |
| Market countdown logic | `MarketPanel.tsx` rAF loop | Runs in MarketScreen; continues in background when other screens are active (spec §Edge Cases) |
