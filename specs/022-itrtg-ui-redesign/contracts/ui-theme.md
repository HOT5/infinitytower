# Contract — UI Theme & Screens (ITRTG Redesign, 022)

Presentation-only feature. This contract binds the redesign to the existing behavioural surface. **Every selector/text listed under "Test contracts" must survive byte-identical** (CI runs the Vitest suite; it is not run locally per owner policy).

## 1. Test contracts (preserved verbatim)

### Smoke suite — `tests/smoke/app.test.tsx`

| Contract | Where it must hold |
|----------|--------------------|
| `.viewport-backdrop`, `.stage`, `.stage .app-shell` exist | App root |
| `.topbar-nav` contains buttons named `Mine`, `Inventory`, `Equipment`, `Shop`, `Market` | Topbar |
| `.screen-area` wraps the active screen | App shell |
| `aria-label="Vein"` section on Mine screen | VeinPanel root |
| Button named `Mine` (aria-label) inside `.screen-area` | SwingButton |
| `aria-label="Inventory"` / `"Equipment"` / `"Market"` surfaces | Inventory / EquipmentScreen / MarketPanel roots |
| `.vein-channel` count ≥ 2 | VeinPanel rows |
| `.inv-card--undiscovered` count ≥ 2 on Inventory with fresh save | Inventory undiscovered tiles (compact strip keeps the class) |
| `.mkt-row` count ≥ 2 | MarketPanel rows |
| `.mine-market__countdown` text matches `/Next update in\s+\d{2}:\d{2}/` | MarketPanel header |
| `.mine-market__countdown-time` text matches `/^\d{2}:\d{2}$/` | Countdown span |
| All `.mkt-row__price` textContents joined by `|` equal `content.oreTypes.map(o => price + " cr")` | Market price cells — **exact format `{price} cr`, oreTypes order** |
| `.brand-title` text `Infinity Miner` | Topbar |
| Shaft buttons named `/Iron Hollow/i`, `/Molten Chasm/i` disabled on fresh save; active shaft row carries `.shaft-selector__item--active` whose textContent matches `/Iron Hollow/i` | Mine shaft selector |
| `.float-pop` text matches `/^\+\d+\s+[A-Z][A-Z\s-]+$/` | SwingButton yield receipt |
| Shop: button `aria-label="Buy Iron Pickaxe"` exists; enabled after selling; **absent after purchase**; `getAllByText("Equipped").length === 1` while Shop is active | Shop rows — the word "Equipped" may appear exactly once, as the owned-pill text, inside a row that also contains other text (a wrapper whose entire text is "Equipped" would double-match) |
| Market: button `aria-label="Sell all ore"`, disabled at 0 ore | Sell-all bar |
| Rendered text matches none of `/HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit\s*stones?|tower|floor|zone/i` | **All new copy** |

### Unit suites

| Contract | Where |
|----------|-------|
| `MineScreen` renders text `/Surface · copper, tin/i`, `/Earn 10 cr to unlock/i`, `/Equip a steel pickaxe to unlock/i` | shaft-selector-summary.test — shaft meta string format unchanged |
| `.mine-market__countdown-time` present after settle | MarketPanel.test |
| ToolPanel `[aria-label^="Tier "]`, `.mine-tools__delta`, `[aria-label="Locked"]`, `[aria-label="Buy B"]` | ToolPanel.test — **ToolPanel component and its `.mine-tools__*` CSS are NOT touched** |

## 2. New presentational API (additive only)

### `src/ui/components/rarity.ts` (new module)

```ts
export type RarityId = "common" | "uncommon" | "rare" | "epic" | "legendary" | "mythic";
export const RARITY_ORDER: RarityId[];                 // low → high
export function rarityOfTier(tier: number): RarityId;  // 1→common … 7→mythic
export function oreRarity(ore: OreType): RarityId;     // rarityOfTier(ore.earliestPickaxeTier)
export function pickaxeRarity(tier: number): RarityId; // rarityOfTier(tier)
export function minerRarity(index: number): RarityId;  // ladder position 0..3 → common..epic
export function rarClass(id: RarityId): string;        // "rar-" + id
```

Pure functions, no content/engine imports beyond types. `ponytail:` ceiling — 6-step scale hardcoded; extend the scale array when a rarity tier above mythic is authored.

### DOM additions (classes)

| Class | Element | Notes |
|-------|---------|-------|
| `.item-card`, `.rar-{id}` | ore/pickaxe/miner cards | sets `--rar`, `--rar-soft`; left rarity bar |
| `.tip` (+ `.tip--below` variant) | `<span role="tooltip">` inside cards/rows | CSS-only reveal on `:hover` / `:focus-within` |
| `.ops-col`, `.ops-panel` | Mine operations column panels | new markup in MineScreen |
| `.eq-ladder`, `.eq-ladder-card` | Equipment ladder grid + cards | new markup in EquipmentScreen |
| `.inv-undiscovered-strip`, `.inv-silhouette` | Inventory compact undiscovered strip | tiles keep `.inv-card--undiscovered` |
| `.shop-col__summary` | Shop column header count | "N / 7 owned" |
| `.mkt-head-value` | Market header total value | new span |

### Props

No public prop changes. `VeinPanel`, `MarketPanel`, `Inventory`, `AutoMinerCard`, `SwingButton`, `ToolPanel` keep their exported interfaces. New markup is internal to each component. `MineScreen`/`EquipmentScreen`/`ShopScreen` are screens (not imported by tests except MineScreen's rendered text) and may add internal markup.

## 3. Behaviour invariants

- Button `disabled` semantics unchanged everywhere (Buy/Locked/Sell/shaft).
- Locked vs unaffordable remain visually distinct on shop/ladder (lock glyph / dashed treatment retained in new palette).
- Focus-visible ring: gold `rgba(242,177,53,.75)`, 2px, offset 2px — applied via the existing `:where(button, a, [tabindex]):focus-visible` rule (retinted, not duplicated).
- `prefers-reduced-motion: reduce`: existing global guard suppresses all new animation; `.float-pop` stays `display:none` under reduced motion; swing animation suppressed.
- Keyboard: cards carrying `.tip` get `tabindex={0}`; tooltip reveals on focus (no JS).

## 4. CSS file contract

- `src/ui/styles.css` net line count MUST decrease from 2900.
- No new `!important` outside blocks that replace pre-existing `!important` rules 1:1 (settings/menu overrides may keep their existing count or shrink).
- No new `display:none` rules targeting legacy selectors that are being deleted.
- Deleted blocks listed in design-notes.md §8; retained-but-dead components (Sidebar `.tab-nav`, ToolPanel `.mine-tools`) keep their CSS as-is.