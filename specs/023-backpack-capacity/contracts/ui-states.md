# Contract: UI States (Backpack Capacity)

**Spec**: `specs/023-backpack-capacity/spec.md` · **Date**: 2026-12-16
**Binding for**: `src/ui/screens/InventoryScreen.tsx`, `src/ui/components/Inventory.tsx`, `src/ui/screens/ShopScreen.tsx`

> **Owner revision (2026-12-16, PR #30 review)**: zero-headroom mining is **blocked** — §3 is revived in narrow form (disabled Mine control + hint). Partial headroom still clamps; the Inventory meter (§2) remains the fill-state surface.

> **Constitution XII gate**: any change to the visual/interactive surface must clear `/frontend-design` **before** implementation begins. The Charcoal Forge token set from `022-itrtg-ui-redesign` is the binding visual system. This contract specifies *states and data*, not pixels — the gate owns the pixels.

---

## 1. State table

Four states. `used` and `capacity` come from state; `ratio` is a derived number for the indicator only (never fed back into economy math — FR-014).

| State | Condition | Meaning |
|---|---|---|
| **roomy** | `used / capacity < 0.7` | Normal mining. |
| **near-full** | `0.7 ≤ used / capacity < 1` | Warning: next few swings will clamp. |
| **full** | `used >= capacity` | Zero headroom — mining is **blocked**; Mine control disabled. Must sell. |
| **over** | `used > capacity` | Only reachable by loading a legacy save over the starter default (FR-025). Not an error; a transient. |

`over` is deliberately distinct from `full`: the player must be able to tell "I need to sell" from "my old save dropped me above the line".

---

## 2. Inventory screen (primary surface)

### 2.1 Capacity meter

Rendered in the existing `.inv-screen` header area, above `.inv-grid`.

- **Content**: `used / capacity` via `formatInt`, plus a fill indicator.
- **Fill indicator** must not rely on colour alone (reduced-motion / colour-blind users; also the Charcoal Forge rarity tokens are the only saturated colour family — FR-015). Shape + text carry the meaning; colour supports.
- **Accessibility**: `role="progressbar"` with `aria-valuenow={used}`, `aria-valuemin={0}`, `aria-valuemax={capacity}`, and an `aria-label` naming the state (`Backpack full` / `Backpack near full` / `Backpack 42 of 100`).

### 2.2 Full-state call-to-action

When state is `full` or `near-full`, a hint row appears pointing at the release valve:

> **Backpack full — sell ore to free space.**

When state is `over`:

> **Over capacity (loaded from an older save) — sell ore to get below {capacity}.**

The sell affordance is the existing `018` per-ore sell button and sell-all. No new selling mechanic.

### 2.3 Capacity upgrade entry (as implemented, PR #30 review)

Backpack upgrades live **only in Inventory** (Shop does not carry them). Rendered as a compact inline control on the meter row — name + `Lv {level}/{maxLevel}`, buy pill reusing the `shop-row__buy` treatment — not a full-width `item-card shop-row` card (owner rejected that layout, 2026-12-16). Maxed shows the `--owned` "Maxed" pill; unaffordable uses `--no`.

---

## 3. Mine screen (swing affordance) — revived in narrow form (owner revision)

At zero headroom (`used >= capacity`) the Mine/swing control is **disabled** — reusing the existing `.mine-swing:disabled` treatment (same visual language as the "Depleted" state). The label swaps to `Backpack Full`, and a status hint appears beneath:

> **Backpack is full — sell ore to free space.**

With partial headroom the button stays enabled and the deposit clamps (no Mine-screen change). `depleted` takes precedence over `full` when both apply.

---

## 4. ~~Shop screen~~ — not applicable

Backpack capacity upgrades ship in Inventory only (§2.3); Shop carries no backpack row. If that changes, rows must follow the §2.3 compact treatment rather than a full-width `item-card shop-row`.

---

## 5. What the UI must NOT do

- Must not compute capacity, headroom, or economy arithmetic beyond formatting (FR-014).
- Must not introduce a second source of truth for "full". `isBackpackFull` is derived from state, never stored in component state.
- Must not add saturated colour outside the Charcoal Forge token set.
- Must not leak combat vocabulary — the smoke test's combat-regex gate still applies (SC-010).

---

## 6. Verification (CI only)

| Check | Asserts |
|---|---|
| Render at `used < 0.7·C` | roomy state, no warning row |
| Render at `used >= C` | full state, sell CTA visible, progressbar `aria-valuenow = C`, Mine control disabled + hint |
| Render over-capacity | `over` state copy, not `full` copy |
| Render at max upgrade | row shows maxed, buy disabled |
| Combat-regex smoke gate | passes |