# Contract: UI Feedback & Copy Accuracy (Batch 2)

**Date**: 2026-12-20 · This is the behavioral contract the four fixes must
satisfy, expressed as observable UI behavior (the app has no external API; the
"interface" is what players, screen readers, and DOM probes observe). Each
clause maps to a spec FR/SC and to the audit evidence baseline it flips.
Probes in [quickstart.md](../quickstart.md) verify every clause.

## C1. Shop label contract (F-05 → FR-001, SC-001)

1. At 0 credits on a fresh save, the Crawler Drone row (no prereq, 50 cr) shows
   a **disabled button whose face is "Buy"** — never "Locked" — and its
   accessible name carries the shortfall: "Need 50 cr" (Furnace idiom).
   Baseline: `audit-a.json → evidence.shop.rows[0]` (`buyText: "Locked"`,
   `buyDisabled: true`; all 4 rows "Locked").
2. Prereq-locked rows (Mining Bot → Crawler Drone, Industrial Rig, Quantum
   Array at 0 owned) still show disabled "Locked" — the genuine lock signal
   survives. Baseline: 4 × "Locked" → after: 1 × "Buy" + 3 × "Locked".
3. "Locked" never appears on a row whose prereq is owned (FR-001 invariant).
   After buying the Crawler at ≥ 50 cr, Mining Bot shows disabled "Buy" with
   "Need 450 cr" (500 − 50) — layered conditions resolve prereq-first.
4. Affordable → enabled "Buy" (gold `--ok`); clicking purchases (owned →
   "Owned" span). The affordable path is unchanged.
5. The reason lives in the accessible name only: button face width/layout
   unchanged (nowrap + ellipsis, `styles.css:2245`); the row `.tip` hover
   tooltip system is untouched (keep-as-is, FR-006); no `title` attribute is
   added (double-tooltip avoidance — research R1).

## C2. Wallet precision contract (F-06 → FR-002, SC-002)

1. **Audit reproduction flips**: selling a ~5K cr backpack at ~1M credits
   visibly changes the Credits chip text. Baseline: `audit-a.json →
   evidence.sellAll` (`before: "1M", after: "1M"`). Precision = 3 decimals
   (research R2 measured: the audit-suggested 2 fails at the 1.005M boundary).
2. Exact integers at the display scale render identically to today:
   250 → "250", 5000 → "5K", 100000 → "100K" — no trailing-zero noise
   (never "5.00K").
3. "NaN"/"Infinity" never render at any magnitude (formatter guard intact;
   measured 1e1000 → "1e1000").
4. Chip layout, labels, icons, styling unchanged — only the number string's
   precision differs; no top-bar wrap/overflow at 1280×720 (chips are
   `flex-shrink: 0`).
5. The RP/Research chip is unchanged (`formatInt`) — out of scope per spec
   Assumption (research R2 measured non-consistency; never flagged).

## C3. Sell-promise contract (F-07 → FR-003, SC-003)

1. Fresh miner (empty backpack): disabled "Sell" — unchanged. Baseline:
   `audit-b.json → evidence.minerSellProbe.freshText/freshDisabled` ("Sell",
   true).
2. Accumulated value ∈ (0, 1) cr: the button text **never contains "+0"**, and
   the tooltip/accessible label never promises "0 cr" (shows "Sell {name}'s
   ore" — no number). Baseline: `minerSellProbe.assignedText`
   ("Sell · +0 cr", enabled false→true flip is the bug).
3. Value ≥ 1 cr: "Sell · +N cr" with N ≥ 1 — the positive path is unchanged.
4. **Selling is never blocked by the fix**: `canSell` stays `sellValue > 0`;
   a full backpack (robot paused) remains sellable — recovery path holds by
   construction (research R3), no content-math dependency.
5. Label and tooltip agree at every instant — one shared `gte(1)` gate feeds
   both (spec edge case: sub-credit accumulation grows between renders).

## C4. Resurvey-reason contract (F-08 → FR-004, SC-004)

1. Fresh save (vein healthy; starter refresh free): disabled sub-label reads
   **"Vein healthy"** (pinned default) instead of the bare cost, and the
   accessible name mirrors the reason. Baseline: `audit-a.json →
   evidence.mine_initial` (`resurveyLabel: "ResurveyFree"`,
   `resurveyDisabled: true`).
2. Paid-shaft depleted vein + credits below cost (live route: Iron Shafts
   under the wood starter pickaxe — deterministic, research R4): disabled
   sub-label reads **"Need N cr"** (N = cost − credits, Furnace pattern).
3. Depleted + affordable: button **enabled**, sub-label shows the cost
   ("Free" when 0, else "N cr"), `--ready` gold styling unchanged.
4. `unknown-mine` reason: behavior unchanged (unreachable in normal UI).
5. No engine change: the reason comes from the existing `selectRefreshQuote`
   output; `mine-refresh--${reason}` class hooks untouched.

## C5. Batch-1 regression (FR-005, SC-005)

Re-run the batch-1 probe suite ([batch1/quickstart.md](../batch1/quickstart.md)
P1–P5) verbatim against the post-batch-2 build — all stay green:

- axe-core (CDN v4.10.2) on all 7 screens + dialogs → 0 Serious
  (color-contrast 0, aria-prohibited-attr 0; batch 2 changes no token/class).
- 25-stop keyboard walk → 0 hidden-overlay stops.
- Escape/focus-trap/autofocus probes → green (batch 2 touches `App.tsx` — the
  wallet-chip region is disjoint from the overlay keyboard effect).
- `--mut2` (`#848c9e`) contrast spot-check ≥ 4.5:1 + hierarchy vs `--mut`.
- Batch-2's chip text growth (C2.4) does not reintroduce overflow or move any
  batch-1-flagged node.

## C6. Global guards (FR-006, FR-007; verified via SC-006, SC-007)

Unchanged after the batch, verified programmatically:

- Keep-as-is list untouched: visual identity/palette, pill nav, hit-based
  mining feedback, tooltip system, Furnace/Research disabled-state copy,
  backpack-full state, reset/import wording, export select-on-focus, UI-size
  presets, reduced motion, admin panel, performance profile.
- Console: 0 errors, 0 **new** warnings (the known export→import parse warning
  is F-11/batch-3 scope — not counted); 0 page errors; 0 network 5xx/404.
- Performance: LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms (baseline 0.30s / 0.0005 /
  32ms — the fixes add no render or engine work).
- Quality gates: `npm run typecheck`, `npm run lint` green locally; CI test
  suite green with **zero test-file edits** (verified: no existing test
  asserts shop-row labels, resurvey sub-labels, miner-sell strings, or the
  Credits chip; `format.test.ts` tests untouched `format.ts`).
- Save schema stays v19; no engine/content/state/resolver/RNG diff.