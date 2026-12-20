# Quickstart: Validating UX Fixes Batch 4 (Onboarding, Visual & Hygiene — FINAL)

**Date**: 2026-12-20 · Validation guide for the implement step. The
contract each probe proves is
[contracts/batch4-ui-contract.md](contracts/batch4-ui-contract.md); the
hint-state matrix and market column map are in [data-model.md](data-model.md);
the measured decisions (F-13 boundary, dismissal binding, title scope,
removal sites, corrected numbers) are in [research.md](research.md).
Baselines come from `docs/ux-audit/report.md`,
`docs/ux-audit/evidence/audit-a.json` / `audit-b.json`, and the
batch-1/2/3 ledger rows — every probe is a before/after flip of a recorded
value or a grep-verifiable invariant.

## Prerequisites

- Workspace: `C:/Users/danii/orca/workspaces/infinitytower/043-ux-fixes`,
  branch `HOT5/043-ux-fixes`.
- **npm only** (owner rule). If `node_modules` is missing: `npm install`,
  then continue — never restart the session on setup failure. The untracked
  `pnpm-lock.yaml` / `pnpm-workspace.yaml` are broken leftovers: leave
  alone, never commit.
- No local test runs (CI only). Local gates: `npm run typecheck`,
  `npm run lint`. Playwright probes below are the verification; build +
  Vitest greenness is CI-carried.
- **No screenshots** (owner rule): programmatic checks first; screenshots
  are a last resort — max two, via sub-agent, text-only verdict.
- Probe scripts are throwaway (never committed — batch-1/2/3 precedent).

## 1. Dev server — reuse :5174, never :5173

A dev server for **this worktree** may already be running on **:5174**.
Before reusing it, fingerprint it: fetch
`http://localhost:5174/src/ui/styles.css` and confirm a this-branch value
(batch 1 shipped `--mut2: #848c9e`; after F-15 the 4-track `--mkt-cols` at
the `.mkt-rows` site is a second fingerprint). `:5173` serves a **different
worktree with stale code** — **forbidden** for all probes in this batch.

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
npm run typecheck   # tsc --noEmit — must be clean (Sidebar deletion included)
npm run lint        # ESLint — must be clean
```

CI (not run locally): the Vitest suite stays green untouched — no test
file edits are expected (zero `Sidebar`/`tab-nav`/trend references in
`tests/`, verified by grep).

## 3. Probe order

Findings are probed in spec-priority order — each independently
verifiable — then the three prior-batch reruns close the batch.

### P1 — F-14 first-run hint + title attrs (contract C1 + C2 · P1 story)

Fresh save (init-script save-key strip on `infinity-tower/save`, per the
batch-2/3 methodology) → Mine:

1. Hint visible with the **gated pinned copy**; built in the `ops-hint`
   idiom; dismiss affordance present.
2. Dismiss → hint absent → reload → **still absent** (returning player
   never nagged).
3. Export the save **after** dismissal → the exported code contains
   **no** dismissal flag (byte-compare against a pre-dismissal export of
   the same state where feasible; schema v19 untouched).
4. Settings → Reset progress → confirm → Mine → hint **visible again**
   (new `rng.seed` — data-model §1 matrix row 4).
5. Corrupt-flag case (probe: write garbage to the dismissal key, reload)
   → hint **visible** (fail-open).
6. Resurvey button: non-empty `title` mirroring the sub-label/aria-label
   semantics ("Vein healthy" agreement on a fresh save).
7. RP chip: non-empty `title` explaining RP (credits → Research screen).
8. Tooltip keep-as-is: a `.tip` row (vein channel or market row) still
   reveals on hover and keyboard focus; no `title` added to any `.tip`
   element.
9. Layout guards: Mine-route CLS ≤ 0.25 (baseline 0.0005); action row +
   veil panel inside the 1280×720 stage (no overflow/wrap).

### P2 — F-15 Market trend-column removal (contract C3 · P2 story)

Market screen, both tabs:

1. Ores tab: **0** `.mkt-row__trend*` nodes in the DOM (baseline: every
   row an em-dash); `.mkt-head` child count = **4**.
2. Computed `grid-template-columns` on `.mkt-head` and on a `.mkt-row`
   resolve to the same 4-track template.
3. Sell-column stability: payout text changes (sell ore / grant credits
   via Admin) never move the price/value columns' x-positions; sell track
   stays fixed.
4. Row tooltip (`.tip`) hover + focus reveal intact; per-row Sell and
   Sell-everything flows still work (credits increase).
5. Bars tab: renders unchanged (4-column template, sell-all row).
6. Grep (repo, not DOM): `mkt-row__trend` → **0 hits in `src/`**;
   revisit-when-price-history comment present at the `--mkt-cols` site.

### P3 — Addendum (a): export-textarea accessible name (contract C4 · P3 story)

Settings → Export save:

1. Save-code textarea exposes a non-empty accessible name (probe:
   accessible-name computation or the pinned `aria-label` string).
2. **axe-core** (CDN v4.10.2) on the open Export dialog: **0 critical,
   0 Serious** violations (baseline: one critical `label`).
3. Keep-as-is: readonly + select-on-focus still work; Copy button
   (batch 3) behavior unchanged; Escape closes, focus returns to the
   trigger (batch 1 contract).
4. Import dialog: textarea unchanged (placeholder name still passes
   axe); its dialog probes stay green.

### P4 — F-13 dead-code deletion (contract C5 · P4 story)

1. `src/ui/components/Sidebar.tsx` does not exist (fs check).
2. `grep -rn "Sidebar" src/ tests/` → **0 hits**; `grep -rn "tab-nav"
   src/` → **0 hits**.
3. `npm run typecheck` + `npm run lint` clean.
4. App boots clean on Mine (console 0 errors — the deleted component was
   never mounted; this proves nothing imported it at runtime).

### P5 — Addenda (b)+(c): quickstart truth (contract C6 · P4 story)

1. `batch2/quickstart.md` P4 passage contains **73** as the refresh cost
   and names 75 as the Iron Shafts **unlock threshold**.
2. P3 passage contains **20–80 s** (+ observed ≈37–38 s); the stale
   "2–13" string is gone from the corrected passage.
3. `batch2/research.md` **byte-identical** (git diff empty / hash
   unchanged).
4. Diff audit: this slice touched **no** `src/` file.

### P6 — Batch-1 rerun (contract C7 · no-regression)

[batch1/quickstart.md](batch1/quickstart.md) P1–P5 verbatim — all green:
axe Serious 0 on all 7 screens + dialogs, hidden-overlay tab stops 0
(25-stop walk), outside-dialog stops 0, Escape/focus-trap/autofocus,
tooltip keyboard reveal, `--mut2` ≥ 4.5:1 on all four backgrounds
(77-check parity with the batch-3 rerun).

### P7 — Batch-2 rerun (contract C7 · no-regression)

[batch2/quickstart.md](batch2/quickstart.md) P1–P6 verbatim — all green:
shop labels at 0 credits ("Buy" + "Need N cr" layering), wallet-chip
visible sale at ~1M scale (3 decimals), miner-sell never "+0" across the
sub-credit window (poll cadence per the corrected P3 numbers), Resurvey
reason ("Vein healthy" / "Need 73 cr" / ready "73 cr"), keep-as-is
checks.

### P8 — Batch-3 rerun + global guards (contract C7 · closure)

[batch3/quickstart.md](batch3/quickstart.md) P1–P6 verbatim — all green:
0-warning fresh-save round-trip, cloud-row hint (both Telegram cases),
Copy button, plus the global guards: console **0 errors / 0 warnings /
0 pageErrors** across every batch-4 flow; **LCP ≤ 4.0 s, CLS ≤ 0.25,
INP ≤ 500 ms** (audit baselines 0.30 s / 0.0005 / 32 ms); keep-as-is
audit (FR-008 list) + diff audit (only the files named in plan
§Project Structure changed).

## Done when

- P1–P5 each fully green (every finding independently verified in
  spec-priority order).
- P6–P8 fully green — **all three prior batches re-run verbatim** and the
  global guards hold (FR-007, SC-007, SC-008).
- Grep invariants: zero `Sidebar` / `tab-nav` / `mkt-row__trend` hits in
  `src/` + `tests/`.
- `CURRENT_SAVE_VERSION` = 19; save schema, engine, content, state, lib:
  zero diff (FR-009).
- `/frontend-design` gate recorded before any UI code (F-14/F-15);
  `/ponytail-debt` resolved after implementation (Principle X);
  Feature Ledger updated with item 55's done-means (all 14 actionable
  findings fixed; F-12 ruled out) — **no PR without owner approval**
  (FR-011, SC-009).