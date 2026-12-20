# Phase 0 Research: UX Fixes Batch 2 — Feedback & Copy Accuracy

**Date**: 2026-12-20 · **Spec**: [spec.md](./spec.md) · All open plan-step decisions
from the spec's Assumptions resolved below. Every decision cites the audit finding's
smallest patch (`docs/ux-audit/report.md`) and was re-verified against the current
source, the evidence JSONs (`docs/ux-audit/evidence/`), and — where the spec pinned a
measurement — measured directly (node scripts against the repo's own
`break_infinity.js@2.2.0`, replicating `src/lib/format.ts` exactly; batch-1 R3 used
the same research-measurement precedent).

## R1. F-05 — How does the Shop row convey "available but unaffordable"?

**Decision**: keep the existing three-state branch structure in `ShopScreen.tsx`
and change exactly two expressions in the available branch (lines 53–61):

1. **Button face**: `{canBuy ? "Buy" : "Locked"}` → `Buy` (always). The disabled
   styling (`shop-row__buy--no`) and `disabled={!canBuy}` are unchanged — the row
   already looks disabled, only the lie ("Locked") goes away.
2. **Accessible name**: when available-but-unaffordable, the `aria-label` carries
   the shortfall in the Furnace idiom:
   `Buy ${tier.displayName}: Need ${formatInt(tier.cost.sub(state.mine.credits))} cr`.
   When affordable, the existing `Buy ${tier.displayName}` stands.

- **Reason lives in `aria-label` only — no `title` attribute.** The row already
  reveals its `.tip` hover tooltip on `.shop-row:hover` (`styles.css:754-756`,
  keep-as-is tooltip system); a native `title` on the button would double-stack
  tooltips on hover. Spec scenario 2 accepts "tooltip/accessible name"; the
  Furnace pattern reference the spec cites is exactly this idiom —
  `FurnaceScreen.tsx:251`: `aria-label={reason ? \`Smelt ${name}: ${reason}\` : ...}`.
- **Shortfall formula = `cost − credits`**, not the full cost — mirrors the
  approved pattern's own math: `FurnaceScreen.tsx:76` (`upgradeCost.sub(credits)`)
  and `ResearchScreen.tsx:63` (`creditsCost.sub(credits)`). At the probe's 0
  credits the shortfall equals the cost, so the pinned example "Need 50 cr"
  holds exactly.
- **Locked / Owned rows untouched**: `isLocked` branch keeps "Locked" (genuine
  lock signal, FR-001); owned span keeps "Owned" (wins over everything, spec edge
  case). Button face carries no reason text — spec edge case pins the reason to
  tooltip/accessible name, "not the button face (no layout risk)";
  `.shop-row__buy` is `white-space: nowrap; overflow: hidden` (`styles.css:2245`)
  so the face width is already fixed.
- **Copy pinned**: "Need N cr" (spec SC-001) — note the Furnace *visible-text*
  idiom is lower-case mid-sentence "need N more cr"; the spec's pinned default
  wins over the pattern's casing/wording, the `/frontend-design` gate (Principle
  XII, run at implement start) may refine, and the probes pin the final strings.

**Rationale**: ladder rung 4/5 — zero new code paths, two expressions in existing
JSX; `isAvailable`/`canBuy` are already computed (`ShopScreen.tsx:26-28`). The
derived state (owned / locked / available × affordable) already separates
"prereq not owned" from "credits short" — the bug is purely that the label
projection collapses the latter into the former's string.

**Alternatives considered**:
- Face text carrying the reason ("Buy — Need 50 cr") — layout risk the spec edge
  case explicitly rules out; nowrap+ellipsis would clip. Rejected.
- `title` attribute — double tooltip against the row `.tip` system (keep-as-is).
  Rejected.
- Extending the row `.tip` with a "Need" row — touches the keep-as-is tooltip
  system's content; larger diff, same outcome. Rejected.
- Gating wording changes elsewhere (Research "Need N more cr") — keep-as-is,
  the pattern to copy, not to change (FR-006). Rejected.

**Verification mapping**: probe P1 flips `audit-a.json → evidence.shop.rows`
(all 4 rows `buyText: "Locked"` at 0 credits → row 0 disabled "Buy" + accessible
"Need 50 cr"; rows 1–3 keep "Locked").

## R2. F-06 — Precision parameter and chip scope (measured)

**Decision**: the Credits chip (`App.tsx:270`) switches
`formatInt(state.mine.credits)` → `formatDecimal(state.mine.credits, 3)`.
`format.ts` is **not** modified (the `decimals` parameter already exists). The
Research/RP chip (`App.tsx:279`) stays `formatInt`.

**Measured table** (node replication of `formatPositive`; 0 dec = today's
`formatInt`):

| Value | today (0 dec) | 2 dec | **3 dec** | note |
|---|---|---|---|---|
| 250 | "250" | "250" | "250" | exact-int clause ✓ |
| 0.4 (sub-credit miner sale) | "0" | "0.4" | "0.4" | today the chip shows a ZERO balance while credits > 0 — sibling of F-07 |
| 456.7 | "457" | "456.7" | "456.7" | spec edge case: sub-1K decimal acceptable |
| 5000 | "5K" | "5K" | "5K" | exact-int clause ✓, no trailing-zero noise |
| 1500 | "2K" | "1.5K" | "1.5K" | pre-existing tier-boundary rounding; new string strictly more honest |
| 999999 | "1000K" | "1000K" | "999.999K" | pre-existing boundary artifact both ways; no action |
| 100000 | "100K" | "100K" | "100K" | ✓ |
| **1000000 (audit before)** | "1M" | "1M" | "1M" | ✓ |
| +150 → 1000150 | "1M" | "1M" | "1M" | below 3-dec M-tier resolution (~1K) |
| +500 → 1000500 | "1M" | "1M" | "1M" | float boundary: double 1.0005 = 1.00049999… → rounds down |
| +4997 → 1004997 | "1M" | **"1M" ✗** | **"1.005M" ✓** | the discriminating case |
| +5000 → 1005000 (audit case) | "1M" | **"1M" ✗** | **"1.005M" ✓** | double 1.005 = 1.00499999… → `toFixed(2)` = "1.00" → trim → "1" |
| +5500 → 1005500 | "1M" | "1.01M" | "1.006M" | |
| +10K → 1010000 | "1M" | "1.01M" | "1.01M" | ✓ both |
| 1234567 | "1M" | "1.23M" | "1.235M" | |
| 1.234e45 | "1e45" | "1.23e45" | "1.234e45" | scientific range ✓ |
| 1e1000 | "1e1000" | "1e1000" | "1e1000" | never "NaN"/"Infinity" — guard intact at every precision ✓ |

- **Why 3, not the audit's suggested 2**: at exactly the audit's reproduction
  boundary (~5K gain on 1M) `toFixed(2)` rounds 1.005 **down** under binary
  representation ("1.00" → trim → "1M") — the suggested precision fails the
  probe the spec pins as acceptance truth. 3 decimals passes with margin: any
  gain ≥ ~1K at the M tier changes the text (the ~0.5–1K float-boundary zone
  can still coincide; 3-dec M-tier resolution is 1K, and FR-002 scopes to gains
  "meaningful at the current display scale"). The wallet probe targets a
  ~2–8K backpack → ≥ 2× margin over the threshold.
- **Exact-integer clause (FR-002/US2 s2)**: measured identical to today for
  250 / 5000 / 6000 / 100000 — no trailing-zero noise ("5K", never "5.00K").
- **Chip width**: worst realistic string grows ~4–7 chars ("1.005M",
  "999.999K"); `.wallet-chips` is `flex-shrink: 0` (`styles.css:292-297`) inside
  the fixed 1280px stage — probe P2 asserts no top-bar wrap/overflow. Styling,
  label, icon unchanged (FR-002 s4).
- **RP chip stays `formatInt`** (spec Assumption: extend "if trivially
  consistent, otherwise out of scope" → **not** trivially consistent, measured):
  `formatInt(2500)` = "3K" but `formatDecimal(2500, 3)` = "2.5K" — extending
  would change integer RP renders at the suffix tier; RP gains are discrete +25
  integers and were never flagged; `ResearchScreen.test.tsx:104` asserts the RP
  chip renders "25". Out of scope.

**Alternatives considered**:
- 2 decimals (audit suggestion) — measured boundary failure above. Rejected.
- 4+ decimals — passes, but adds string noise with no probe need (3 passes with
  margin; M-tier resolution 1K already exceeds "meaningful at display scale").
  Rejected.
- Per-tier precision (decimals only in the suffix range, sub-1K kept integer) —
  a custom formatter branch; the single existing `decimals` parameter is one
  call-site edit (rung 5) and the sub-1K decimal is spec-sanctioned. Rejected.
- Gain highlight/pulse on increase (audit's optional extra) — new motion on a
  keep-as-is surface, styling change beyond the finding's number string.
  Rejected (FR-002: layout/styling unchanged).

**Verification mapping**: probe P2 flips `audit-a.json → evidence.sellAll`
(`before: "1M", after: "1M"` → before ≠ after for a ~5K sale at ~1M) + exact-integer
spot checks + overflow guard.

## R3. F-07 — Mechanism: suppress the promise, never gate the sell

**Decision**: label suppression with a **`gte(1)` payout gate shared by button
and hint** — `canSell` (the disabled gate) stays `sellValue.gt(ZERO)`, unchanged:

```
showPayout = sellValue.gte(1)                      // NEW — one Boolean
label     = canSell && showPayout ? `Sell · +${formatInt(sellValue)} cr` : "Sell"
hint      = empty → "Robot backpack is empty"     // unchanged
          | full  → "Backpack full — sell to resume the robot"  // unchanged
          | showPayout → `Sell ${name}'s ore for ${formatInt(sellValue)} cr`  // unchanged
          | else  → `Sell ${name}'s ore`          // NEW — no number, no zero promise
```

- **The audit's suggested guard is buggy — measured.** Report F-07 suggests
  `formatInt(sellValue) !== "0"`, but `formatInt(0.5…0.9)` = **"1"** (toFixed(0)
  rounds up): the guard passes and the button promises "Sell · +1 cr" while
  paying 0.5–0.9 — the same class of lie, inverted (over-promise). `gte(1)` is
  edge-case-correct at equal brevity (ponytail rule: two equally short options →
  take the correct one). At ≥ 1 cr the existing `formatInt` rounding stands
  (N ≥ 1 always: `gte(1)` ⇒ `toFixed(0)` ≥ "1").
- **Selling is never blocked** — `canSell` is untouched, so scenario 4
  (full-backpack recovery) holds **by construction**, not by content math:
  full ⇒ 50 units carried × price ≥ 0.5 ⇒ value ≥ 25 cr ⇒ enabled. (The gating
  alternative would need that reasoning to hold for every future content value —
  a coupling the spec's own Assumption flags.)
- **Label and hint agree at every instant** (spec edge case): one shared
  `showPayout` gate feeds both — below 1 cr neither face nor tooltip carries a
  number; at ≥ 1 cr both carry the same `formatInt` value. `title` and
  `aria-label` already share the `sellHint` variable (`AutoMinerCard.tsx:64-65`).
- **Probe-window timing** (measured from content): the crawler fills ≈ 50 units
  in ≈ 330 s (`mining.ts:872` comment) at wood-pickaxe yields → value rate
  ≈ 0.075–0.45 cr/s across the 0.5–3 price bands → the sub-credit window is
  roughly the first **2–13 s** after assignment. Idle-advance semantics keep
  elapsed ≈ one frame at assignment time (`autoMiner.ts:147-150`: unassigned
  time idles the clock, never banked) — so the first observed value is small
  and the window is reliably caught by polling every ~200 ms for ~20 s from the
  assign click (spec Assumption: poll bounded windows, assert invariants).
- **Copy pinned as defaults**: sub-credit button face "Sell"; sub-credit hint
  `Sell ${name}'s ore` (amount clause dropped). The `/frontend-design` gate may
  refine wording (e.g. an "accumulating…" cue); probes pin the final strings.

**Alternatives considered**:
- Gating `canSell` on `gte(1)` (spec-permitted) — rejected: blocks a sale that
  pays real fractional credits (the wallet, post-F-06, shows sub-1K decimals —
  the sale is *visible*), scenario 4 then depends on content math instead of
  construction, and a disabled plain "Sell" is indistinguishable from the fresh
  disabled "Sell" (scenario 1) — less information, not more honesty.
- Sub-credit hint showing the true fraction ("for 0.4 cr") — honest, but a
  second format call and a face/tooltip mismatch (face says nothing, tooltip
  says 0.4); the gate may refine if the owner wants the cue. Not the default.
- Keeping `formatInt(sellValue) !== "0"` — measured over-promise bug (above).
  Rejected.

**Verification mapping**: probe P3 flips `audit-b.json → evidence.minerSellProbe`
(assigned `text: "Sell · +0 cr"`, `disabled: false` → plain "Sell" with a
number-free hint across the polled window; fresh disabled "Sell" unchanged;
≥ 1 cr → "Sell · +N cr", N ≥ 1).

## R4. F-08 — Reason mapping + the live-probe route (spec Assumption: plan decides)

**Decision (copy mapping)** — `MineScreen.tsx:164-173`, inline expression, no
helper extraction, no engine change (`selectRefreshQuote` already computes
`reason` — `store.ts:254-263`):

| quote state | sub-label | aria-label |
|---|---|---|
| `ready` (enabled) | cost as today: "Free" (0) / "N cr" | "Resurvey mine" (unchanged) |
| `not-depleted` | **"Vein healthy"** (pinned default) | "Resurvey mine: Vein healthy" |
| `insufficient-funds` | **"Need N cr"**, N = cost − credits | "Resurvey mine: Need N cr" |
| `unknown-mine` | falls through to the cost branch = **today's behavior** (unreachable in normal UI — `activeMineId` always ∈ `content.mines`) | unchanged |

- **The aria mirror is required, not optional polish**: the button's existing
  `aria-label="Resurvey mine"` *replaces* its content for assistive tech —
  without mirroring, the visible reason is invisible to screen readers (the
  audit's complaint is precisely "users can't tell"). Furnace idiom:
  `Smelt ${name}: ${reason}` (`FurnaceScreen.tsx:251`). Accessibility basics
  are never simplified away (Principle X).
- The `mine-refresh--${reason}` class hooks (incl. the `--insufficient-funds`
  danger tint, `styles.css:1518`) and the `--ready` gold styling are untouched.

**Decision (verification route)** — **live probe, no CI test**. The spec's
insufficient-funds case (unreachable on the free starter shaft) is reachable
live through a *real gameplay state*, deterministically:

- **Iron Shafts (`tier-2`) reads depleted under the starter wood pickaxe**:
  all 29 tier-2 vein materials are hardness ≥ 3 (vanadium-magnetite 4; measured
  from `mining.ts` ore table), wood is `maxHardnessTier/maxDensityTier = 2` →
  `isMineDepleted` (`store.ts:243-252`) filters every channel out → total ≤ 0
  **regardless of which vein body spawned** (no body-draw flakiness).
- **Cost is deterministic**: `computeRefreshCost` = 0.28 ×
  `computeMineStockValue` — content-only math (authored deposit midpoints ×
  authored price midpoints, `economy.ts:242-267`; never reads market state) →
  stable across loads, so the shortfall N = cost − 0 is reproducible.
- **Probe flow** (real clicks only, mirroring the audit's admin methodology):
  fresh save → "Vein healthy" (scenario 1) → Settings → Admin panel → "Unlock
  all" → Mine → click **Iron Shafts** → depleted + cost > 0 + credits 0 →
  "Need N cr" (scenario 2) → Admin → "+1M" → ready + enabled + cost label == N
  (scenario 3, cross-check: credits were 0, so shortfall == full cost).
- This is the *realistic* early-game state: a player earns 75 cr, unlocks Iron
  Shafts, still swings wood — the vein shows blocked channels (existing
  `.vein-channel--blocked` idiom, batch-1 touched its dimming) and Resurvey
  offers a paid refresh they can't afford. No save surgery, no vein grinding.

**CI component test rejected**: batch-1 precedent shipped zero new test files
(verification = probes flipping recorded baselines — roadmap decision log
2026-12-20); the mapping is two display ternaries, not the "non-trivial logic"
(branches over economy/save paths) that Principle X's one-runnable-check rule
targets; existing CI tests have **zero conflicts** (grepped: no shop-row,
resurvey, or miner-sell assertions; `ResearchScreen.test.tsx` asserts the RP
chip "25" — untouched per R2; `format.test.ts` tests `format.ts` — untouched);
and owner policy (CI-only, never run locally) means a new test would not even
execute during the implement step — CI runs it only on push-to-main/PR.

**Alternatives considered**:
- `importSave`-seeded probe (craft depleted-vein + paid-shaft state through the
  real import path) — works, but save-shape surgery for a state the real UI
  reaches with three clicks. Rejected (fragility vs. R4's deterministic route).
- CI test file over an extracted pure helper — extraction exists only to serve
  a test; no test was chosen. Rejected (ponytail rung 1: does this need to
  exist?).
- Gold Shafts (`tier-5`) as the probe shaft — same determinism, but tier-2's
  unlock threshold (75 cr) is the realistic first-paid-shaft experience.
  Noted, not used.

**Verification mapping**: probe P4 flips `audit-a.json → evidence.mine_initial`
(`resurveyLabel: "ResurveyFree"`, `resurveyDisabled: true` → "Vein healthy" +
reason in aria), covering all three spec scenarios live.

## R5. Verification tooling — how the probes run

**Decision**: throwaway Playwright scripts (repo devDependency
`playwright@^1.61.1` — already installed, ladder rung 4/5; precedent: 027/031/
033/035/037 all verified via programmatic DOM probes on the running dev server,
scripts never committed) run from the chat-scratch directory against the dev
server; axe-core from CDN **v4.10.2** exactly as audited for the batch-1 rerun.

- **Server reuse (verified 2026-12-20)**: `:5174` serves **this worktree** —
  fingerprint: `curl :5174/src/ui/styles.css` returns `--mut2: #848c9e`,
  matching the worktree disk (`styles.css:30`, batch-1 implement value);
  `:5173` serves `#6b7385` (stale code, different worktree — **never use**,
  owner rule). HMR picks up batch-2 edits live; probes run after a page reload.
- **Fallback**: if `:5174` stops matching disk, start WMI-detached
  `cmd /c npm run dev` from the worktree and read the **actual** port from
  `%TEMP%\it-dev.log` (Vite auto-increments past taken ports — never assume
  5173/5174).
- Owner rules baked in: programmatic-only (screenshots last resort — max two,
  sub-agent, text verdict); no local test runs (CI only); npm only.

**Alternatives considered**: committing probe scripts into the repo — breaks
the batch-1/audit precedent (results are recorded in the roadmap decision log,
scripts are ephemeral). Adding axe-core as a devDependency — the CDN approach
is the audited baseline; no new dep for what already works. Rejected both.

## R6. Open questions resolved (consolidated)

| Spec Assumption left open | Resolution | Where |
|---|---|---|
| F-06 precision parameter (2 suggested, boundary risk) | **3 decimals**, Credits chip only — measured | R2 |
| F-06 RP chip extension | **Out of scope** — measured non-consistency ("3K" vs "2.5K"), never flagged | R2 |
| F-07 mechanism (suppress vs gate) | **Suppress**, `gte(1)` shared gate — audit's `!== "0"` guard rejected (measured over-promise bug); sell never gated | R3 |
| F-08 insufficient-funds verification route | **Live probe** via Iron Shafts + wood-pickaxe ineligibility (deterministic); no CI test | R4 |
| F-05 reason placement | **aria-label only** (no `title` — double tooltip vs keep-as-is row `.tip`); face stays "Buy" | R1 |
| Pinned copy wording | Defaults pinned ("Vein healthy", "Need N cr", "Buy", "Sell"); `/frontend-design` gate at implement start may refine; probes pin final strings | R1/R3/R4 |
| Batch-1 no-regression gate | Re-run batch1/quickstart.md P1–P5 verbatim (probe P5) | R5 |

No NEEDS CLARIFICATION remains.