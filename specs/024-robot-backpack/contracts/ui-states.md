# Contract: UI States (Robot Backpack)

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17
**Binding for**: `src/ui/components/AutoMinerCard.tsx` (Equipment screen → Automation section)

> **Constitution XII gate**: any change to the visual/interactive surface must clear `/frontend-design` **before** implementation begins. The Charcoal Forge token set from `022-itrtg-ui-redesign` is the binding visual system. This contract specifies *states and data*, not pixels — the gate owns the pixels.

---

## 1. Derived data (render inputs only — FR-014, no gameplay math in components)

| Value | Source |
|---|---|
| `carried` | `backpackUsed(miner.inventory)` — engine helper, imported read-only |
| `capacity` | `effectiveBackpackCapacity(miner, tier)` — engine helper |
| `playerHeadroom` | `backpackHeadroom(state.mine.backpackCapacity, state.mine.inventory)` |
| `canCollect` | `carried.gt(0) && playerHeadroom.gt(0)` |

The component computes nothing beyond these reads and formatting (`formatInt`).

---

## 2. Fill readout (FR-010)

One line on the miner card: `Backpack {carried} / {capacity}` via `formatInt`, plus a fill indicator.

- Indicator must not rely on colour alone (reduced-motion / colour-blind users; Charcoal Forge rarity tokens are the only saturated colour family) — shape + text carry meaning, colour supports.
- **Accessibility**: `role="progressbar"` with `aria-valuemin={0}`, `aria-valuemax={capacity}`, `aria-valuenow={carried}`, and an `aria-label` naming the robot and state (e.g. `Crawler Drone backpack full`).
- **Full state**: when `carried ≥ capacity`, the readout shows the full condition and a hint that the robot is blocked until Collect — this is the visible consequence of FR-005 (robot stopped mining).

## 3. Collect button (FR-007 / FR-010)

| State | Condition | Button |
|---|---|---|
| **enabled** | `canCollect` | `Collect` — dispatches `{ type: "collectMiner"; minerTierId: tier.id }` |
| **disabled** | robot backpack empty OR player headroom zero | `Collect`, `disabled`, explanatory `title`/`aria-label` (e.g. `Backpack empty` / `Player backpack full`) |

One Collect per robot card; collecting robot A never affects robot B (FR-007 scenario 4 — each card dispatches its own `minerTierId`). No confirm dialog: the transfer is conservative and reversible only by selling (owner decision: manual Collect is the intended loop).

## 4. Backpack upgrade row (FR-011)

The `backpack` upgrade def renders through the **existing** generic upgrade-row loop in `AutoMinerCard` — name, `Lv n` / `MAX`, geometric cost pill. Zero new row code; the row appears automatically once the content def exists (research §R3).

## 5. Tooltip

The existing `.tip` block may gain a backpack row (carried/capacity). Copy only — no new mechanics disclosed.

## 6. What the UI must NOT do

- Must not compute capacity, headroom, or economy arithmetic beyond formatting (FR-014) — derived values come from engine helpers.
- Must not introduce a second source of truth for "full" — derived from state every render.
- Must not auto-transfer or auto-sell robot ore (owner decision: manual Collect only).
- Must not add saturated colour outside the Charcoal Forge token set.
- Must not leak combat vocabulary — the smoke test's combat-regex gate still applies (`/HP|attack|defen[cs]e|enemy|.../i`). "Collect", "Backpack", "ore" are safe.

## 7. Verification (CI only)

| Check | Asserts |
|---|---|
| Render with empty robot backpack | fill `0 / capacity`, Collect disabled |
| Render with partial fill | fill reads carried/capacity, Collect enabled when player has headroom |
| Render robot full + player full | Collect disabled (both no-op conditions visible) |
| Click Collect | dispatches `collectMiner` with the card's `minerTierId` |
| Combat-regex smoke gate | passes |