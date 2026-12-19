# UI Contract: 034 — Pickaxe Card Duplicate Materials Row

Binding DOM/CSS shape for the Equipment screen's next-tier card after the
fix. This contract is what `tests/unit/ui/EquipmentScreen.test.tsx` asserts
and what the `/frontend-design` gate must confirm at implement.

## 1. Next-tier card (`.eq-upgrade-preview`) — requirements exactly once

Invariant (FR-001, SC-001): for any recipe with ≥ 1 entry, the card contains
**exactly one** `.mat-row`, inside the `.eq-card__stats` list as the
"Materials" stat row. **Zero** materials rows appear outside the stat list —
in particular none below the Craft button.

| Player state | Stat-list Materials row | Below Craft button | Craft button |
|---|---|---|---|
| All entries short (reported case) | 1 × `.mat-row`; every chip `.mat-row__item--short` (red) | nothing (row deleted) | present, `disabled` |
| Partially short | 1 × `.mat-row`; ALL entries listed — covered `.mat-row__item--ok` (green), short `.mat-row__item--short` | nothing | present, `disabled` |
| Fully covered | 1 × `.mat-row`; all chips `--ok` | nothing | present, enabled (`.sketch-btn--primary`) |

Chip markup per entry is unchanged from 028: `<OreIcon size={14}>` +
`formatInt(have)/formatInt(need)`.

## 2. Unchanged branches (edge cases from the spec)

- **Owned next tier**: `.eq-craft-owned` line renders instead of the Craft
  button; no materials row of any kind near it; the stat-list row is
  unaffected.
- **Max tier reached**: `.eq-upgrade-preview--maxed` card renders as before;
  no materials anywhere.
- **Zero-entry recipe**: `MaterialsRow` returns `null` (existing behavior);
  the stat row's label cell still renders — the fix introduces no empty row
  or stray spacing (it only deletes the below-button block).

## 3. Surfaces that must NOT change (FR-004, SC-003)

- **ToolPanel** (Shop tool list): below-Craft `{!craftable && <MaterialsRow
  shortOnly className="mine-tools__missing">}` row stays byte-identical;
  `ToolPanel.test.tsx` assertions (2 × `--short` chips when short) stay
  green with no test edits.
- **OpsColumn**: single full row (`className="ops-mats"`) stays
  byte-identical.
- **`MaterialsRow` API** (`ToolBits.tsx`): props `entries`, `inventory`,
  `shortOnly?`, `className?` all remain — `shortOnly` stays because
  ToolPanel uses it.

## 4. CSS contract (FR-006)

- `.eq-craft-missing` rule is **deleted** from `styles.css` (dead after the
  JSX removal; repo-wide grep confirms no other reference).
- `.mat-row`, `.mat-row__item`, `.mat-row__item--ok`, `.mat-row__item--short`,
  `.mine-tools__missing`, `.ops-mats` remain (live consumers).
- No new CSS classes, no layout/color/typography changes anywhere else.

## 5. Behavioral contract (FR-003, FR-005)

- Craft enablement: `canCraft = coversCost(nextPick.recipe, inventory)` —
  unchanged expression, unchanged `disabled={!canCraft}` binding.
- No engine/state/content/save-schema file is modified; saves load
  identically.