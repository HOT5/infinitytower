# Quickstart: Validating UX Fixes Batch 3 (Settings & Dialog Polish)

**Date**: 2026-12-20 · Validation guide for the implement step. The contract
each probe proves is
[contracts/settings-dialog-contract.md](contracts/settings-dialog-contract.md);
the state matrices and parse classification are in [data-model.md](data-model.md);
the measured decisions (F-11 guard split, F-09 aria wiring, F-10 mechanism)
are in [research.md](research.md). Baselines come from
`docs/ux-audit/evidence/audit-b.json` — every probe is a before/after flip of
a recorded value.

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
- Probe scripts are throwaway (never committed — batch-1/batch-2 precedent).

## 1. Dev server — reuse :5174, never :5173

A dev server for **this worktree** may already be running on **:5174**.
Before reusing it, fingerprint it: fetch `http://localhost:5174/src/ui/styles.css`
and confirm `--mut2` is `#848c9e` (this worktree's disk value, shipped with
batch 1). `:5173` serves a **different worktree with stale code** —
**forbidden** for all probes in this batch.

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

Do NOT kill a server the owner may already be running.

## 2. Quality gates

```bash
npm run typecheck   # tsc --noEmit — must be clean
npm run lint        # ESLint — must be clean
```

CI (not run locally): the Vitest suite — existing malformed-side durability
warn tests stay green untouched; the new absent-silence check
(`save-migration-v19.test.ts`, research R2) goes green.

## 3. Probe order

Work lands F-11 → F-09 → F-10 (spec priority); probes run in the same order,
each independently proving its contract before the next finding is touched.

### P1 — F-11 round-trip silence (contract C1 · hard gate)

Fresh page (clean localStorage) → play nothing (fresh save) → Settings →
Export save → capture the textarea code → Close → Import save → paste →
Load. Attach `page.on("console")` **before** navigation and count
`type() === "warning"` across the whole flow.

**Assert**: warnings = **0** (baseline: 1 — the audit's only warning);
errors = 0; credits / owned tools / vein text identical to the pre-export
snapshot. Then repeat with a hand-corrupted save (set
`pickaxeDurability` to `42` via localStorage edit, reload, export→import) →
**assert** the warning fires again (warnings stay meaningful).

### P2 — F-09 cloud-row explanation (contract C2)

Two contexts:

1. **Desktop (no stub)**: open Settings → assert the "Save to cloud" button
   is visible + disabled; the hint `Cloud sync works inside Telegram`
   (`.settings-menu__hint`, `#cloud-sync-hint`) renders under it; the
   button's `aria-describedby` === `cloud-sync-hint` and the referenced
   element's text equals the visible hint (one source — data-model §2).
2. **Telegram-simulated**: `context.addInitScript` stubbing
   `window.Telegram.WebApp = { ready(){}, expand(){}, onEvent(){}, offEvent(){},
   initDataUnsafe: { user: { id: 12345 } } }` before load → open Settings →
   assert the unavailable hint is **absent** and the button is enabled
   (baseline flip: dead unexplained control → explained / unchanged-in-TG).

Mutual exclusivity: in context 2, after a successful sync (if the cloud
endpoint is reachable in the probe environment — otherwise assert by state
inspection only) the "Synced" hint and the unavailable hint never co-render;
with no account they structurally cannot (research R3).

### P3 — F-10 Copy button (contracts C3 + C4)

`context.grantPermissions(["clipboard-read", "clipboard-write"])` →
Settings → Export save → assert the **Copy** button exists above Close
(stacked, `sketch-btn` idiom) → click → `navigator.clipboard.readText()`
=== textarea value, character-for-character → assert the label reads
"Copied" transiently and reverts to "Copy" (~1.5s) → Close still closes →
textarea focus still selects (regression: click into the textarea, assert
`selectionStart/End` span the value) → Tab from the textarea/Close reaches
Copy inside the dialog (focus containment).

**Failure path**: new context **without** clipboard permissions (and
clipboard API made unavailable via init script if the permission grant alone
still resolves) → click Copy → assert the label never reads "Copied"
(no false success) and the textarea select-on-focus path still works.

### P4 — Batch-1 rerun (contract C5 · no-regression)

Re-run batch-1's probe suite verbatim (scripts exist under the batch-1
artifacts / were throwaway — reconstruct from `specs/043-ux-fixes/batch1/`):

- axe-core (CDN v4.10.2) on all 7 screens → **0 Serious** violations;
- 25-stop keyboard walk from a closed overlay → **0 `::HIDDEN-OVERLAY`**
  stops (the new hint `<p>` and Copy button must not add phantom stops);
- Escape closes topmost layer only; 4 Tabs inside the open overlay →
  0 `::OUTSIDE-DIALOG`;
- `--mut2` computed-style contrast ≥ 4.5:1 on both panel backgrounds.

### P5 — Batch-2 rerun (contract C5 · no-regression)

Re-run batch-2's probe suite verbatim (`specs/043-ux-fixes/batch2/quickstart.md`):

- Shop rows at 0 credits: "Buy" disabled + "Need N cr" reason (never "Locked");
- Wallet chip: visible text change on a ~5K backpack sale at ~1M scale
  (`formatDecimal(credits, 3)`);
- Miner-sell: plain "Sell" below 1 cr (never "+0 cr"), "Sell · +N cr" at ≥ 1;
- Resurvey on a fresh save: disabled reason ("Vein healthy" / "Need N cr").

### P6 — Global guards (contracts C5/C6)

- Zero console errors and **no new warnings** anywhere else during P1–P3
  runs (the console listener from P1 covers all three flows);
- Perf spot-check: LCP ≤ 4.0s, CLS ≤ 0.25 (audit baselines 0.30s / 0.0005 —
  the fixes add one `<p>` and one button; nothing should move);
- Diff review: only `src/ui/App.tsx`, `src/engine/save/schema.ts`,
  `tests/unit/mining/save-migration-v19.test.ts` changed (+ this batch's
  docs); no CSS diff expected (research R4 — if the frontend-design gate
  picks a row layout, exactly one new class is the ceiling);
- Keep-as-is list untouched (audit report §Keep-as-is — FR-005): export
  select-on-focus, reset/import wording, UI-size presets, tooltip system,
  palette, pill nav, reduced motion, admin panel.

## Done when

P1–P6 all green, typecheck + lint clean, CI suite green (malformed tests +
new absent-silence check), `/frontend-design` gate cleared (F-09/F-10 slice),
`/ponytail-debt` resolved, Feature Ledger updated. **No PR without owner
approval.**