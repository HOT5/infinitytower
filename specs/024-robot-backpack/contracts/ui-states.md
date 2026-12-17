# Contract: UI States (Robot Backpack)

**Spec**: `specs/024-robot-backpack/spec.md` · **Date**: 2026-12-17
**Binding for**: `src/ui/components/AutoMinerCard.tsx` (Equipment screen → Automation section) · `src/ui/components/Inventory.tsx` + `src/ui/screens/InventoryScreen.tsx` (Inventory screen → Robot backpacks section, owner request 2026-12-17)

> **Constitution XII gate**: any change to the visual/interactive surface must clear `/frontend-design` **before** implementation begins. The Charcoal Forge token set from `022-itrtg-ui-redesign` is the binding visual system. This contract specifies *states and data*, not pixels — the gate owns the pixels.

---

## 1. Derived data (render inputs only — FR-014, no gameplay math in components)

| Value | Source |
|---|---|
| `carried` | `backpackUsed(miner.inventory)` — engine helper, imported read-only |
| `capacity` | `effectiveBackpackCapacity(miner, tier)` — engine helper |
| `sellValue` | `minerBackpackValue(state, content, tier.id)` — engine helper (Σ carried × current market price) |
| `canSell` | `sellValue.gt(ZERO)` |

The component computes nothing beyond these reads and formatting (`formatInt`). (Owner override 2026-12-17: `playerHeadroom`/`canCollect` removed — robot ore sells to credits, the player backpack is never involved.)

---

## 2. Fill readout (FR-010)

One line on the miner card: `Backpack {carried} / {capacity}` via `formatInt`, plus a fill indicator.

- Indicator must not rely on colour alone (reduced-motion / colour-blind users; Charcoal Forge rarity tokens are the only saturated colour family) — shape + text carry meaning, colour supports.
- **Accessibility**: `role="progressbar"` with `aria-valuemin={0}`, `aria-valuemax={capacity}`, `aria-valuenow={carried}`, and an `aria-label` naming the robot and state (e.g. `Crawler Drone backpack full`).
- **Full state**: when `carried ≥ capacity`, the readout shows the full condition and a hint to Sell — `Backpack full — robot paused. Sell to resume.` (visible consequence of FR-005).

## 3. Sell button (owner override 2026-12-17 — replaces manual Collect)

| State | Condition | Button |
|---|---|---|
| **enabled** | `canSell` | `Sell · +{formatInt(sellValue)} cr` — market sell idiom; dispatches `{ type: "sellMiner"; minerTierId: tier.id }` |
| **disabled** | `!canSell` (robot backpack empty) | `Sell`, `disabled`, explanatory hint (e.g. `Robot backpack is empty`) |

Button text stays `white-space: nowrap` inside a `flex-wrap: wrap` row so a growing credit figure can never shift the layout (R10 lesson, 022). One Sell per robot card; selling robot A never affects robot B (each card dispatches its own `minerTierId`). No confirm dialog: selling is immediate and the robot resumes filling gradually (continuous-fill core).

## 4. Backpack upgrade row (FR-011)

The `backpack` upgrade def renders through the **existing** generic upgrade-row loop in `AutoMinerCard` — name, `Lv n` / `MAX`, geometric cost pill. Zero new row code; the row appears automatically once the content def exists (research §R3).

## 5. Tooltip

The existing `.tip` block may gain a backpack row (carried/capacity). Copy only — no new mechanics disclosed.

## 6. What the UI must NOT do

- Must not compute capacity or economy arithmetic beyond formatting (FR-014) — derived values (`sellValue`) come from the engine helper.
- Must not introduce a second source of truth for "full" — derived from state every render.
- Must not auto-transfer robot ore into the player backpack; manual Sell IS the intended loop (owner override 2026-12-17 replaces the earlier "manual Collect only" decision — auto-sell remains out).
- Must not add saturated colour outside the Charcoal Forge token set.
- Must not leak combat vocabulary — the smoke test's combat-regex gate still applies (`/HP|attack|defen[cs]e|enemy|.../i`). "Collect", "Backpack", "ore" are safe.

## 7. Verification (CI only)

| Check | Asserts |
|---|---|
| Render with empty robot backpack | fill `0 / capacity`, Sell disabled with empty hint |
| Render with partial fill | fill reads carried/capacity, Sell enabled, label `Sell · +N cr` matches `minerBackpackValue` |
| Render robot full | fill reads capacity/capacity, hint `Sell to resume` visible |
| Click Sell | dispatches `sellMiner` with the card's `minerTierId` |
| Combat-regex smoke gate | passes |

---

## 8. Inventory screen — Robot backpacks (owner request 2026-12-17)

The owner wants to see, on the Inventory screen, both sides of the economy: **my inventory** (existing player panel, unchanged) and **my robots' inventories** — what each owned robot holds.

### Placement & data

- A `Robot backpacks` section (`.eyebrow` label, the established section-label pattern) renders **between the player's ore grid and the undiscovered-ores footer strip** — reading order: mine → robot hauls → discovery hint.
- Hidden entirely when no robots are owned (the Equipment screen is where robots are built; no nag line).
- Per owned robot, one `.panel-face` strip (the same strip language as the capacity meter and undiscovered strip):
  - Head row: robot tier `displayName` (`.inv-capacity__name`) + `carried {used} / {capacity}` via `formatInt`; suffixes — `— full, sell to resume mining` when `used ≥ capacity` (the visible FR-005 consequence, pointing at the Sell loop on Equipment) or `— idle, assign a shaft on Equipment` when unassigned.
  - `.bar`/`.bar-fill` progressbar (`role="progressbar"`, 0–100 pct, `aria-label` `{name} backpack fill`).
  - Carried channels as chips (`OreIcon` 28px + name + `formatInt(amount)`, authored `oreTypes` order); empty backpack → `Backpack empty — it fills as the robot mines.`
- Derived values only (FR-014): `InventoryScreen` builds `RobotBackpackView[]` via `backpackUsed` + `effectiveBackpackCapacity` (engine helpers); the `Inventory` component computes nothing but percentages and formatting. No new store actions, no engine changes, no save-schema change.
- Read-only: selling stays on the Equipment card (one Sell per robot); the inventory view has no buttons.