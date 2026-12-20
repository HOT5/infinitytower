# 043 UX Fixes — Master Batch Plan

**Created**: 2026-12-20 · **Source**: `docs/ux-audit/report.md` (branch `HOT5/042-ux-audit`, commit `a442a15`) + evidence JSONs in `docs/ux-audit/evidence/`

**Owner decision**: fix **every** finding from the 042 UX audit, grouped into logical batches so the work is not done all at once. Nothing may be left unfixed.

## Findings inventory

The audit's actionable finding set is **14**: F-01 … F-11, F-13, F-14, F-15.
(F-12 — screen persistence across reload — was explicitly **ruled out** by the audit as a finding: nav position is session-transient by design. The report header's count of 15 appears to include it; the 14 IDs below are the complete set to fix.)

Every finding below lands in **exactly one batch**. Batches run **sequentially**; each batch gets its own full SDD cycle (specify → plan → tasks → implement) in its own chat/branch.

## Batch grouping

### Batch 1 — Accessibility hard gates (4 findings) · spec: [batch1/spec.md](batch1/spec.md) · plan: [batch1/plan.md](batch1/plan.md) · tasks: [batch1/tasks.md](batch1/tasks.md)

The audit's "Fail" verdict comes entirely from this group: axe Serious violations on every screen plus focusable hidden-overlay controls. All P1/P2, all small contained diffs, all verifiable by re-running the audit's own probes.

| ID | Title | Pri |
|----|-------|-----|
| F-01 | Closed settings overlay is fully tabbable (6 phantom tab stops) | High |
| F-02 | No Escape-to-close, no focus trap, no autofocus in overlay/dialogs | High |
| F-03 | `--mut2` fails contrast on every screen (57 axe Serious nodes) | High |
| F-04 | 49 undiscovered-ore tiles carry `aria-label` on role-less spans | Medium |

- **Likely files**: `src/ui/styles.css` (overlay visibility, contrast token), `src/ui/App.tsx` (overlay/dialog keyboard behavior), `src/ui/components/Inventory.tsx` (tile role)
- **Verification**: axe-core (CDN v4.10.2, as audited) on all 7 screens + dialogs → 0 Serious violations; 25-stop keyboard walk → 0 `::HIDDEN-OVERLAY` stops; Escape/focus-trap probes mirroring `audit-b.json` (Escape closes, 4 Tabs inside open overlay → 0 `::OUTSIDE-DIALOG`); computed-style contrast check on `--mut2` consumers ≥ 4.5:1 on both panel backgrounds. Programmatic only — no screenshots (owner rule).

### Batch 2 — Feedback & copy accuracy (4 findings) · spec: [batch2/spec.md](batch2/spec.md) · plan: [batch2/plan.md](batch2/plan.md) · tasks: [batch2/tasks.md](batch2/tasks.md)

The "UI promises something it doesn't deliver" group: misleading labels, silent disabled reasons, invisible reward feedback. All Medium, all one-expression/small diffs.

| ID | Title | Pri |
|----|-------|-----|
| F-05 | Shop labels affordable-but-poor items "Locked" instead of "Buy (disabled) / Need N cr" | Medium |
| F-06 | Wallet chip doesn't visibly change when you earn (`formatInt` precision at M-scale) | Medium |
| F-07 | Miner Sell button promises "Sell · +0 cr" below 1 cr | Medium |
| F-08 | Resurvey disabled at start reads "Free" with no reason | Medium |

- **Likely files**: `src/ui/screens/ShopScreen.tsx`, `src/ui/App.tsx` (wallet chips), `src/ui/components/AutoMinerCard.tsx`, `src/ui/screens/MineScreen.tsx`
- **Verification**: Playwright DOM probes mirroring `audit-a.json` / `audit-b.json` evidence: shop row button text + disabled state at 0 credits; wallet chip text before/after a backpack sell; miner-sell probe (fresh → assigned → sub-credit value); Resurvey disabled-reason text on a fresh save. Pattern reference: Furnace "need N more cr" copy (keep-as-is — copy the pattern, don't change it).

### Batch 3 — Settings & dialog polish (3 findings) · spec: [batch3/spec.md](batch3/spec.md) · plan: [batch3/plan.md](batch3/plan.md) · tasks: [batch3/tasks.md](batch3/tasks.md)

Low-priority feedback/noise fixes inside the settings overlay and its dialogs.

| ID | Title | Pri |
|----|-------|-----|
| F-09 | "Save to cloud" permanently disabled outside Telegram, unexplained | Low |
| F-10 | Export dialog has no Copy button | Low |
| F-11 | Fresh-save export→import round-trip always logs a console warning | Low |

- **Likely files**: `src/ui/App.tsx` (cloud row, export dialog), `src/engine/save/schema.ts` (parser silence on legitimately-absent optional field — parser-side is the smaller diff; no engine behavior change, determinism invariants untouched)
- **Verification**: DOM probe for cloud-row explanation/hidden state; Copy button writes the save code to clipboard (Playwright clipboard read); export→import round-trip produces **0** console warnings (kills the only warning in the entire audit — hard gate).

### Batch 4 — Onboarding, visual & hygiene (3 findings) · spec: [spec.md](spec.md) (final batch — specified at the feature root; batches 1-3 relocated under `batch1/`–`batch3/`)

| ID | Title | Pri |
|----|-------|-----|
| F-13 | Delete dead `Sidebar.tsx` (unused legacy nav, 109 lines) | Low |
| F-14 | No onboarding; jargon only explainable via hover tooltips (first-run hint + `title` attrs) | Low |
| F-15 | Market trend column is a permanent em-dash placeholder | Low |

- **Likely files**: delete `src/ui/components/Sidebar.tsx`; `src/ui/screens/MineScreen.tsx` / `src/ui/components/VeinPanel.tsx` + top bar (F-14); `src/ui/components/MarketPanel.tsx` (F-15)
- **Verification**: typecheck + build green after dead-file deletion (grep confirms no imports); DOM probes for first-run hint presence/dismissal and `title` attributes on jargon controls; market table renders without the placeholder column.
- **Design call resolved (batch-4 specify)**: the audit flagged F-15 as "confirm with owner before removing; it may be reserved space." **Owner confirmed: УДАЛИТЬ (remove the column)** — no further confirmation needed. F-14's hint copy/placement goes through the `/frontend-design` gate (Principle XII). Batch 4 also carries the batch-3 ledger addenda: (a) export-dialog textarea `aria-label` fix (pre-existing axe critical `label`), (b+c) batch-2 quickstart number corrections (73 cr refresh cost, not 75; 20–80 s sub-credit window, not 2–13 s).

## Cross-batch rules

- **Keep-as-is list is sacred** (report §"Keep-as-is notes"): visual identity, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled-state copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, reduced motion, perf profile, admin panel. No batch may touch these.
- **Minimal contained diffs** — every fix is token/copy/behavior/localized; no restyles, no redesigns.
- **Verification is programmatic** (Playwright DOM/computed-style + axe-core against the live dev server); screenshots are last resort only (owner rule: max two, sub-agent, text verdict).
- **npm only**; no local test runs (CI only); dev server detached via WMI.
- **Sequencing**: one active chat/worker at a time; batch N+1 starts only after batch N's cycle completes.