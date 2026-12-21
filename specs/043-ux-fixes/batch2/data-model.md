# Data Model: UX Fixes Batch 2 — Feedback & Copy Accuracy

**Date**: 2026-12-20 · **Spec**: [spec.md](./spec.md) · **Research**: [research.md](research.md)

**No persisted-state change.** All four fixes are **display projections** over
existing state/content — pure derivations at render time. Zero engine, content,
state, or save-schema diff (FR-007); save schema stays **v19**. No new actions,
no new persisted fields, no new types beyond local expressions.

## 1. Shop row buy control (F-05 → `ShopScreen.tsx`)

**Inputs** (existing): `content.autoMiners[tier]` → `{ id, displayName, cost: Decimal, prereqTierId? }`;
`state.mine.ownedMiners[].tierId`; `state.mine.credits: Decimal`.

**Derived row state** (existing, `ShopScreen.tsx:24-28` — unchanged):

| flag | definition |
|---|---|
| `isOwned` | `ownedMinerIds.has(tier.id)` |
| `prereqOwned` | `!tier.prereqTierId \|\| ownedMinerIds.has(tier.prereqTierId)` |
| `isAvailable` | `!isOwned && prereqOwned` |
| `isLocked` | `!isOwned && !prereqOwned` |
| `canBuy` | `isAvailable && credits.gte(tier.cost)` |

**Label projection** (the fix — two expressions in the available branch):

| row state | face | disabled | aria-label |
|---|---|---|---|
| owned | "Owned" (span) | — | — (unchanged) |
| locked | "Locked" | yes | — (unchanged) |
| available, unaffordable | **"Buy"** | yes | **`Buy {displayName}: Need {formatInt(cost − credits)} cr`** |
| available, affordable | "Buy" (gold `--ok`) | no | `Buy {displayName}` (unchanged) |

**Invariants**: "Locked" never appears when `prereqOwned` (FR-001); "Owned" wins
over everything; the face carries no reason text (layout pinned — spec edge
case); shortfall is `cost − credits` (Furnace/Research idiom math); no `title`
attribute (row `.tip` hover system stays singular — keep-as-is).

## 2. Wallet chip value (F-06 → `App.tsx:270`)

**Input**: `state.mine.credits: Decimal`.

**Projection**: `formatDecimal(credits, 3)` replaces `formatInt(credits)`
(`format.ts` untouched; `formatDecimal`'s `decimals` parameter already exists).

**Invariants** (FR-002, measured in research R2):
- Compact notation preserved: suffix tiers, zero-trimmed ("5K", never "5.00K").
- Exact integers at the display scale render identically to today
  (250 → "250", 5000 → "5K", 100000 → "100K").
- Never "NaN"/"Infinity" at any magnitude (existing guard; measured 1e1000).
- Sub-1K fractions may gain a visible decimal (spec edge case: "0.4", "456.7").
- Chip layout/label/icon/styling unchanged; no top-bar overflow at 1280×720.
- **RP chip unchanged** (`formatInt`) — extending measured non-consistent
  ("3K" vs "2.5K" at 2500), never flagged, CI-asserted ("25").

## 3. Miner Sell control (F-07 → `AutoMinerCard.tsx:37-42, 68`)

**Inputs** (existing): `sellValue = minerBackpackValue(state, content, tierId): Decimal`
(continuous market-priced accumulation); `carried`/`capacity` → `isFull`.

**Derived flags**:

| flag | definition | change |
|---|---|---|
| `canSell` | `sellValue.gt(ZERO)` — the disabled gate | **unchanged** (sell never blocked) |
| `showPayout` | `sellValue.gte(1)` | **new** — shared payout-promise gate |

**Projection** (label + hint agree at every instant — one gate feeds both):

| condition | button face | hint (`title` = `aria-label`) |
|---|---|---|
| `carried ≤ 0` (fresh) | "Sell", disabled | "Robot backpack is empty" (unchanged) |
| value ∈ (0, 1) | **"Sell"**, enabled | **"Sell {displayName}'s ore"** — no number |
| value ≥ 1 | "Sell · +{formatInt(value)} cr", enabled | "Sell {displayName}'s ore for {formatInt(value)} cr" (unchanged) |
| full backpack | hint "Backpack full — sell to resume the robot" takes precedence (unchanged); face per value ≥ 1 ⇒ "+N cr" | unchanged |

**Invariants** (FR-003): never "+0" in face or hint; at ≥ 1 cr the face shows
N ≥ 1 (`gte(1)` ⇒ `formatInt` ≥ "1" — the audit's `formatInt !== "0"` guard is
rejected: measured over-promise at [0.5, 1)); selling never blocked when full
(by construction — `canSell` untouched).

## 4. Resurvey control (F-08 → `MineScreen.tsx:164-173`)

**Input** (existing, unchanged): `refreshQuote = selectRefreshQuote(state)` →
`{ canRefresh, affordable, cost: Decimal, reason }` (`store.ts:254-263`).

**Reason enum**: `"not-depleted"` | `"insufficient-funds"` | `"ready"` |
`"unknown-mine"` (unreachable in normal UI — `activeMineId` always ∈ `content.mines`).

**Projection** (sub-label + aria mirror; `mine-refresh--${reason}` class hooks
untouched):

| quote | sub-label | aria-label |
|---|---|---|
| `ready` (enabled) | cost as today: "Free" (cost 0) / "{formatInt(cost)} cr" | "Resurvey mine" (unchanged) |
| `not-depleted` | **"Vein healthy"** | "Resurvey mine: Vein healthy" |
| `insufficient-funds` | **"Need {formatInt(cost − credits)} cr"** | "Resurvey mine: Need … cr" |
| `unknown-mine` | cost branch (today's behavior — unchanged) | unchanged |

**Invariants** (FR-004): reason data is existing (no engine change); enabled
state and `--ready` gold styling unchanged; aria mirror required because
`aria-label` replaces button content for AT (the visible reason would otherwise
be AT-invisible).

## 5. State transitions

**None.** Every entity above is a pure per-render derivation. No store actions
added, no reducer changes, no persisted fields, no save-schema migration
(v19 stays). The only runtime behavior change is the F-07 *label/hint strings* —
the sell dispatch path (`sellMiner` → settle-then-sell → `sellMinerOre`) is
byte-identical.