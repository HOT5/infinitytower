# Contract: Bars UI Surfaces (Market tabs · Inventory strip · Furnace cleanup)

UI-surface contract. **The `/frontend-design` skill gate (Constitution XII)
MUST run before any of these tasks is implemented**; its output is the binding
design decision. This contract fixes the behavioral surface; the gate fixes
the visual treatment (tab-strip placement, spacing, emphasis).

## §1. Market screen — Ores / Bars tabs (`src/ui/screens/MarketScreen.tsx`)

- **Tab state**: `useState<"ores" | "bars">`, default `"ores"`. Transient —
  never dispatched to the store, never persisted.
- **Ores tab**: renders `<MarketPanel>` with the EXACT same props as today
  (`MarketScreen.tsx:21-31`). `MarketPanel.tsx` is NOT edited (FR-003, SC-006).
- **Bars tab**: renders a row block inside the existing `mkt-rows panel-face`
  idiom, one row per `content.bars` entry (content-driven count — currently 9,
  never hardcoded), each row showing:
  - display name + held amount (`held > 0` → `"N held"`, else `"none held"` —
    same wording idiom as the Ores rows);
  - fixed price: `formatInt(bar.sellPrice)` + " cr" (flat — no trend cell, no
    countdown dependency);
  - per-type Sell button: `Sell · +<held × price> cr` when held > 0, else
    disabled plain "Sell" (`mkt-row__sell` / `mkt-row__sell--no` classes);
    `onClick` dispatches `{ type: "sellBar", barId }`; `aria-label`
    `Sell all <displayName>` (mirrors the Ores button).
- **Sell everything** (Bars tab only): one button reusing the `mkt-sellall`
  class; label `Sell everything · +<Σ held × price> cr` when anything is held,
  else plain "Sell everything"; disabled when nothing held anywhere (FR-009);
  dispatches `{ type: "sellBars" }`.
- **Header**: unchanged (countdown + haul value stay ore-market scoped).
- **Accessibility**: tab controls are real buttons with `aria-pressed` (or
  equivalent toggle semantics); row buttons keep explicit `aria-label`s.

## §2. Inventory — held-bars strip (`Inventory.tsx` + `InventoryScreen.tsx`)

- **New optional prop** on `Inventory`: `bars?: { id: string; displayName: string; amount: Decimal }[]`
  — pre-filtered by `InventoryScreen` to `amount > 0` (FR-001: only held types
  listed; FR-001 scenario 3: no bar entries when nothing held).
- **Rendering**: a small "Bars" section after the ore grid — one chip per
  entry: `displayName` + `formatInt(amount)` (reuse the `inv-robot__chip`
  idiom; NO `OreIcon`, NO rarity class, NO market-value line — bars have no
  ore iconography and flat prices are already shown in the Market).
- **Capacity untouched (FR-002)**: `used`/`capacity` props and all backpack
  math stay ore-only; the title/count line stays ore-scoped.
- **Ore listing unchanged** when no bars are held.

## §3. Furnace — sell-all removal (`src/ui/screens/FurnaceScreen.tsx`)

- **DELETE**: the sell-all footer button (current lines 226-234) and the
  `sellTotal` accumulation (lines 52-59; `heldRows` computation STAYS — the
  passive Bars display uses it).
- **DELETE**: dead `.furn-sellall` CSS rules (`styles.css:2667-2686`).
- **KEEP**: queue panel, recipe list, and the passive held-bars display
  (name + amount + value rows) exactly as-is (FR-008, SC-004).
- **Ordering (US3)**: this task ships only after §1 is live — removing the
  furnace control before Market selling exists would take selling away.

## §4. Invariants across all surfaces

- Selling bars NEVER touches ore prices, ore holdings, or market settlement
  state (spec Edge Cases); the reducer contract (`bar-sales.md` §1) is the
  guarantee, the UI just dispatches.
- No bar control is enabled while nothing of its type is held (FR-009); the
  reducer no-ops regardless (defense in depth).
- Local gates: `npm run typecheck` + lint green. Tests run in CI only (owner
  policy).