# Phase 1 Data Model: Mine — Ore List Scroll

Presentation-only feature: **no state shape changes, no new persistence, no engine/content data**. The "model" is the fixed metric set the CSS bound is derived from, plus the two constants the implement step locks.

## Entities

### 1. Ore/vein row list region (`#vein-list`) — the scroll region

| Field | Value (after change) | Source |
|---|---|---|
| id | `vein-list` — unchanged, no new ids | `SteamMvpScreen.tsx:1628` |
| children | `.compact-row` per identified vein cell, ids `mine-vein-<index>` — unchanged | `SteamMvpScreen.tsx:1091-1117` |
| growth | monotonic (`identified` never resets), worst case 120 rows (`gridCells`) | engine `src/engine/vein.ts:175,185` |
| new CSS contract | `max-height: <bound>`, `overflow-y: auto`, `scrollbar-width: thin` (base) + `max-height: <bound-wide>` at `min-width: 660px` | research D1/D2 |
| state added | none — the bound is CSS; nothing to persist, nothing to migrate | — |

### 2. Compact row (`.compact-row`) — the metric inputs (read-only facts)

| Metric | Value | Source |
|---|---|---|
| button min-height | 44px (global `.button` rule) | `styles.css:1363-1366` |
| padding-block | 7px | `styles.css:1497` |
| border-top | 1px | `styles.css:1498` |
| minimum row height | ≈59px (44 + 7×2 + 1) | derived |
| font | 15px / 1.45 | `styles.css:1499` |
| copy layout | two-column grid at ≥660px, stacked below (taller rows) | `styles.css:1509-1513` |
| reason line | `.compact-reason` adds height when present, `display: none` when `:empty` | `styles.css:1504,1507` |
| button column | `clamp(96px, 32%, 131px)` below 660px, 135px at ≥660px | `styles.css:1494,1510` |

### 3. Scroll bound constants — locked by the implement step

| Constant | Scope | Derivation |
|---|---|---|
| `max-height` (base) | `< 660px` | 3 × measured row height at worst wrapping (320px) + slack ≤2px |
| `max-height` (override) | `≥ 660px` | 3 × measured row height at 1440px + slack ≤2px |

Measured headlessly (FR-010 protocol) before the constants are written; re-measured during verification at 320/390/1440 (FR-003 drift guard). Not gameplay values — no Decimal involvement (Principle III).

### 4. Identified vein cell — unchanged engine fact (context only)

`discoveredProgress >= content.tuning.identificationThreshold` (10 blocks) flips `cell.identified`; drives row count only. No diff to `src/engine/`, `src/content/`, or `src/state/`.

## Validation rules

- The bound must never clip the third full row at any reference width (FR-003) — a base sized to the tallest configuration is safe at shorter ones.
- At ≤3 rows: rendered output identical to pre-change (FR-002) — guaranteed by `max-height` geometry, verified by measurement.
- Row ids/order/attributes untouched (FR-008); `#mine-actions` stays outside the region with exactly one button (FR-005, 145 contract).

## State transitions

None. Vein state, counters, and saves are unchanged (steam v22 / coal v21; no migration, no version bump).