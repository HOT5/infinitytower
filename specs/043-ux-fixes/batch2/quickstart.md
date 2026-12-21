# Quickstart: Validating UX Fixes Batch 2 (Feedback & Copy Accuracy)

**Date**: 2026-12-20 · Validation guide for the implement step. The contract
each probe proves is
[contracts/ui-feedback-contract.md](contracts/ui-feedback-contract.md); the
derived flags/labels are in [data-model.md](data-model.md); the measured
decisions (F-06 precision, F-07 gate, F-08 route) are in
[research.md](research.md). Baselines come from
`docs/ux-audit/evidence/audit-a.json` / `audit-b.json` — every probe is a
before/after flip of a recorded value.

## Prerequisites

- Workspace: `C:/Users/danii/orca/workspaces/infinitytower/043-ux-fixes`,
  branch `HOT5/043-ux-fixes`.
- **npm only** (owner rule). If `node_modules` is missing: `npm install`,
  then continue — never restart the session on setup failure. The untracked
  `pnpm-lock.yaml` / `pnpm-workspace.yaml` are broken leftovers: leave alone,
  never commit.
- No local test runs (CI only). Local gates: `npm run typecheck`,
  `npm run lint`. Playwright probes below are the verification.
- **No screenshots** (owner rule): programmatic checks first; screenshots are
  a last resort — max two, via sub-agent, text-only verdict.

## 1. Dev server — reuse :5174, never :5173

A dev server for **this worktree** is already running on **:5174**. Before
reusing it, fingerprint it: fetch `http://localhost:5174/src/ui/styles.css`
and confirm `--mut2` is `#848c9e` (this worktree's disk value, shipped with
batch 1). `:5173` serves a **different worktree with stale code** (fingerprint
`#6b7385`) — **forbidden** for all probes in this batch.

If :5174 is not up or the fingerprint mismatches, spawn detached via WMI
(survives session end) and read the **actual** port from the log — do not
assume 5173/5174:

```powershell
Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = 'cmd /c npm run dev'
  CurrentDirectory = 'C:\Users\danii\orca\workspaces\infinitytower\043-ux-fixes'
}
# log lands in %TEMP%\it-dev.log — wait for the "Local: http://localhost:PORT/" line
```

Do NOT kill a server the owner may already be running. Probe scripts are
throwaway (never committed — batch-1 precedent).

## 2. Quality gates

```bash
npm run typecheck   # tsc --noEmit — green
npm run lint        # ESLint — green
```

CI runs the test suite (`.github/workflows/build.yml` + `pr-checks.yml`):
expect green with **zero test-file edits** (research verified no existing
test asserts the touched strings; `format.ts` is untouched).

## 3. Playwright probes

One throwaway script per probe suite (batch-1 precedent: Playwright ^1.61.1
is already a devDependency; axe-core from CDN v4.10.2 only where P5 needs it).
Run against the fingerprint-verified server.

### P1 — Shop labels (C1, F-05)

Fresh save → Shop screen:

1. Crawler Drone row (no prereq, 50 cr, wallet 0): button face is **"Buy"**,
   `disabled = true`, `aria-label` = "Buy Crawler Drone: Need 50 cr".
   - **Baseline** (`audit-a → evidence.shop.rows[0]`): `buyText: "Locked"`,
     `buyDisabled: true`, class `shop-row__buy--no`.
2. The other 3 rows (Mining Bot, Industrial Rig, Quantum Array — prereqs not
   owned) still read "Locked", disabled. **Expected**: 1 × "Buy" + 3 × "Locked".
3. Deterministic layered-conditions flip: Admin → credits **+100** → buy the
   Crawler (50 cr) → wallet 50 → Mining Bot row now reads face "Buy",
   disabled, `aria-label` "Buy Mining Bot: Need 450 cr" (500 − 50).
4. Affordable path unchanged: with ≥ 500 cr the Mining Bot button enables
   (gold `--ok`); click → purchases → "Owned" span.
5. Structural guards: no `title` attribute on any `.shop-row__buy` button
   (row `.tip` hover stays the single tooltip system); button face text width
   unchanged (`.shop-row__buy` nowrap/ellipsis, `styles.css:2245`).

### P2 — Wallet precision (C2, F-06)

1. **Integer regression**: fresh save → Admin → credits **+10k** → chip
   reads "10K" (exact integers render identically — research R2 measured:
   5000 → "5K", 100000 → "100K" at 3 decimals, zero-trimmed).
2. **Audit reproduction flip** (`audit-a → evidence.sellAll`:
   `before: "1M", after: "1M"`): fresh save (`localStorage.clear()` + reload)
   → Admin → credits **+1M** → chip "1M" → grant ore until the backpack
   value is ~2–8K cr (ore +100 grants of a cheap tier-1 ore; margin per
   research R2) → Inventory → sell everything → chip text **differs from
   "1M"** (at ~5K gain it reads "1.005M"; the probe asserts before ≠ after —
   the 1.005M boundary is what 2-decimal precision would have swallowed).
3. No "NaN"/"Infinity" anywhere in the chip text (formatter guard intact).
4. Layout: `.wallet-chips` row does not wrap/overflow at 1280×720; chip
   label/icon/styling classes unchanged (diff is the formatter call only).
5. RP chip unchanged ("K"-notation, `formatInt`) — untouched in the diff.

### P3 — Miner sell promise (C3, F-07)

Setup: fresh save → Admin → grant **Crawler** → Mine screen → in the
AutoMinerCard "Assigned Shaft" select (`AutoMinerCard.tsx:91`,
`assignMinerShaft`) pick the active shaft → the robot starts filling.

1. **Fresh** (before assignment): disabled "Sell", "Backpack 0 / 50".
   - **Baseline** (`audit-b → evidence.minerSellProbe`): `freshText: "Sell"`,
     `freshDisabled: true`.
2. **Sub-credit window** (≈ first 20–80 s post-assignment under the 025
   continuous-fill model — 0.025 units/s × weighted-average price; observed
   ≈37–38 s in the batch-2/3 probe runs; poll the button every ~200 ms for
   ~55 s and record every distinct text): while
   `minerBackpackValue ∈ (0, 1)` the button text contains **no "+0"**, and
   `title`/`aria-label` promise no number ("Sell Crawler Drone's ore").
   - **Baseline**: `assignedText: "Sell · +0 cr"`, `assignedDisabled: false`
     — the audit caught the card mid-window.
3. **Positive path**: once value ≥ 1 cr, text flips to "Sell · +N cr"
   (N ≥ 1) and the button enables; clicking sells, credits gain exactly the
   Decimal value (`sellMinerOre`).
4. **Never-blocked invariant** (FR-003, data-model §3): `canSell` logic
   untouched — diff inspection: the disabled gate stays
   `sellValue.gt(ZERO)`; the new `showPayout = sellValue.gte(1)` gate feeds
   label + hint only. (Full-backpack scenario: recovery path holds by
   construction — no content-math dependency.)

### P4 — Resurvey reason (C4, F-08)

Deterministic live route (research R4 — all tier-2 vein materials have
hardness ≥ 3 > wood pickaxe's 2, so the starter pickaxe makes Iron Shafts
permanently ineligible → `isMineDepleted` true regardless of vein spawn):

1. **Fresh save** → Mine → resurvey sub-label reads **"Vein healthy"**
   (`not-depleted` reason; starter refresh is free), disabled,
   `aria-label` "Resurvey mine: Vein healthy".
   - **Baseline** (`audit-a → evidence.mine_initial`):
     `resurveyLabel: "ResurveyFree"`, `resurveyDisabled: true`.
2. Admin → **"Unlock all"** shafts → select **Iron Shafts** → sub-label
   reads **"Need {N} cr"** where N = 73 − credits (Furnace shortfall idiom;
   at 0 credits N = 73), disabled, `--insufficient-funds` class unchanged.
   The deterministic refresh cost is **73** (0.28 × tier-2 content-only
   stock value, middles all 2); 75 is the Iron Shafts **unlock threshold**
   (`mining.ts` — `unlockHint: "Earn 75 cr to unlock"`), not the cost.
3. Admin → credits **+1M** → sub-label reads the cost ("73 cr"), button
   **enabled**, `--ready` gold class unchanged, aria-label "Resurvey mine".
4. Class hooks `mine-refresh--${reason}` and the enabled/disabled semantics
   untouched (data source `selectRefreshQuote` unchanged).

### P5 — Batch-1 regression (C5)

Re-run the batch-1 probe suite verbatim against the post-batch-2 build —
[batch1/quickstart.md](batch1/quickstart.md) P1–P5, all green:

- P1 keyboard walk: 0 hidden-overlay stops (25 stops).
- P2 Escape/focus-trap/autofocus + backdrop/tooltip/reduced-motion regressions.
- P3 axe-core (CDN v4.10.2) on all 7 screens + dialogs: 0 Serious
  (color-contrast 0, aria-prohibited-attr 0); computed-contrast ≥ 4.5:1;
  `--mut2` hierarchy intact.
- P4 undiscovered-tile aria probe: 0 violations.
- P5 global guards (console/perf/keep-as-is spot checks).

Batch-2's only top-bar touch is the chip **number string** (C2.4 — no layout
change), so no batch-1-flagged node may move.

### P6 — Global guards (C6)

- Console: 0 errors, 0 **new** warnings (the known export→import parse
  warning is F-11/batch-3 scope — not counted); 0 page errors; 0 network
  5xx/404.
- Perf (Mine route): LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms
  (baselines 0.30 s / 0.0005 / 32 ms).
- Keep-as-is spot checks: palette/visual identity, pill nav, hit-based
  mining, tooltip system, Furnace/Research disabled copy, backpack-full
  state, reset/import wording, export select-on-focus, UI-size presets,
  reduced motion, admin panel, performance profile.
- Diff audit: only `src/ui/` files touched (`ShopScreen.tsx`, `App.tsx`,
  `AutoMinerCard.tsx`, `MineScreen.tsx`); no engine/content/state/save diff;
  save schema stays v19.

## 4. Expected outcome

All probes green → contract clauses C1–C6 hold → SC-001…SC-007 met
(spec.md): the audit's four batch-2 findings flip from Fail to pass
(SC-006), batch-1 gates stay green (SC-005), no keep-as-is regression, no
console/perf regression (SC-007).

## 5. Finish

1. Commit + push the branch (trailer
   `Co-Authored-By: Claude Code <noreply@anthropic.com>`).
2. Update the Feature Ledger (`.specify/memory/roadmap.md`) — decision log.
3. Run `/ponytail-debt` (mandatory — resolve any `ponytail:` comments).
4. **No PR** without owner approval.