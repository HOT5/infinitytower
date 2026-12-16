# Contract: UI States (Backpack Capacity)

**Spec**: `specs/023-backpack-capacity/spec.md` · **Date**: 2026-12-16
**Binding for**: `src/ui/screens/InventoryScreen.tsx`, `src/ui/components/Inventory.tsx`, `src/ui/screens/ShopScreen.tsx`

> **Owner decision (2026-12-16)**: swings are never blocked, so the Mine screen has no blocked state to render — §3 below is superseded (the Inventory meter is the single surface).

> **Constitution XII gate**: any change to the visual/interactive surface must clear `/frontend-design` **before** implementation begins. The Charcoal Forge token set from `022-itrtg-ui-redesign` is the binding visual system. This contract specifies *states and data*, not pixels — the gate owns the pixels.

---

## 1. State table

Four states. `used` and `capacity` come from state; `ratio` is a derived number for the indicator only (never fed back into economy math — FR-014).

| State | Condition | Meaning |
|---|---|---|
| **roomy** | `used / capacity < 0.7` | Normal mining. |
| **near-full** | `0.7 ≤ used / capacity < 1` | Warning: next few swings will clamp. |
| **full** | `used >= capacity` | Deposits clamp to zero. Must sell. |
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

### 2.3 Capacity upgrade entry

If the Shop carries backpack upgrades, the Inventory screen may show a compact "Expand backpack — {cost} cr" entry linking to the same purchase. If Shop is the canonical surface, this is optional and must not duplicate the buy button in two places with divergent enabled states.

---

## 3. ~~Mine screen (swing affordance)~~ — SUPERSEDED (owner decision)

Swings are never blocked, so there is no blocked state to communicate. The Inventory meter (§2) is the single fill-state surface; the Mine screen is untouched.

---

## 4. Shop screen

- Backpack capacity upgrades render as `item-card shop-row` entries, matching the existing pickaxe and automation rows (including the `shop-row__buy--no` disabled treatment when unaffordable or maxed).
- Each row shows: display name, current level / max level, capacity delta, cost in credits.
- Disabled when credits are insufficient or the upgrade is maxed — same visual language as the existing automation rows.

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
| Render at `used ≥ C` | full state, sell CTA visible, progressbar `aria-valuenow = C` |
| Render over-capacity | `over` state copy, not `full` copy |
| Render at max upgrade | row shows maxed, buy disabled |
| Combat-regex smoke gate | passes |