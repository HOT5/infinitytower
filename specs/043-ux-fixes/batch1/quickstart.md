# Quickstart: Validating UX Fixes Batch 1 (Accessibility Hard Gates)

**Date**: 2026-12-20 · Validation guide for the implement step. The contract
each probe proves is [contracts/ui-a11y-contract.md](contracts/ui-a11y-contract.md);
the entities/fields inspected are in [data-model.md](data-model.md). Baselines
come from `docs/ux-audit/evidence/audit-b.json` (the audit's own Script B
captures) — every probe is a before/after flip of a recorded value.

## Prerequisites

- Workspace: `C:/Users/danii/orca/workspaces/infinitytower/043-ux-fixes`,
  branch `HOT5/043-ux-fixes`.
- **npm only** (owner rule). If `node_modules` is missing: `npm install`,
  then continue — never restart the session on setup failure.
- No local test runs (CI only). Local gates: `npm run typecheck`,
  `npm run lint`. Playwright probes below are the verification.
- **No screenshots** (owner rule): programmatic checks first; screenshots are
  a last resort — max two, via sub-agent, text-only verdict.

## 1. Start the dev server (WMI-detached, survives session end)

```powershell
Invoke-CimMethod -ClassName Win32_Process -MethodName Create -Arguments @{
  CommandLine = 'cmd /c npm run dev'
  CurrentDirectory = 'C:\Users\danii\orca\workspaces\infinitytower\043-ux-fixes'
}
# log lands in %TEMP%\it-dev.log — wait for "Local: http://localhost:5173/"
```

Do NOT kill/restart a dev server the owner may already be running; check
`%TEMP%\it-dev.log` and `http://localhost:5173/` first.

## 2. Quality gates

```bash
npm run typecheck   # tsc --noEmit — green
npm run lint        # ESLint — green
```

## 3. Playwright probes (mirror the audit's evidence)

Run against `http://localhost:5173/`. Load axe-core from CDN **v4.10.2**
exactly as audited (`https://cdnjs.cloudflare.com/ajax/libs/axe-core/4.10.2/axe.min.js`
— same version the audit used). One probe script per contract clause is
fine; the probes below are the required set.

### P1 — Keyboard walk / phantom tab stops (C1, F-01)

Load Mine screen → press Tab 25× from the page body, recording
`document.activeElement` each stop, flagging stops inside
`.settings-overlay` (closed).

- **Baseline** (`evidence.tabOrder`): 6 × `::HIDDEN-OVERLAY`
  (`ui-size-option__input`, 4 × `settings-menu__item`, `settings-menu__close`).
- **Expected**: 0 hidden-overlay stops; all 25 stops on visible controls.

### P2 — Escape / focus trap / autofocus (C2, F-02)

1. Click gear → assert `document.activeElement` is inside the overlay
   (baseline: focus stayed on the gear button).
2. Press Escape → assert overlay closed (baseline
   `evidence.escapeClosesSettings.closed = false`).
3. Reopen → press Tab 4× → record outside-dialog stops (baseline
   `evidence.focusTrap`: 4 × `::OUTSIDE-DIALOG`). **Expected**: 0.
4. Open overlay → click "Export save" (dialog stacked) → press Escape →
   assert **dialog closed, overlay still open**, focus back on a
   settings-menu control.
5. Close overlay via Escape → assert focus on the gear button (existing
   Close-button idiom, `App.tsx:291`).
6. Regression: backdrop click closes overlay (`evidence.backdropClickCloses
   = true`); tooltip keyboard reveal opacity = 1 (`evidence.tooltipKeyboard`).
7. `prefers-reduced-motion: reduce` emulation → closed overlay still
   non-tabbable; computed `transition-duration` ~0.

### P3 — Contrast (C3, F-03)

1. axe-core (CDN v4.10.2) on **all 7 screens** (Mine, Inventory, Equipment,
   Shop, Market, Furnace, Research) + both dialogs (import, reset-confirm, as
   the audit ran them).
   - **Baseline**: 57 `color-contrast` Serious nodes (mine ×16, equipment
     ×15, research ×9, market ×6, furnace ×6, shop ×3, inventory ×2).
   - **Expected**: 0 on every screen; Critical stays 0; total Serious across
     the batch's rules = 0 (with P4 applied).
2. Computed-style probe: for `.wallet-chip__label`, `.eyebrow`,
   `.eq-ladder-card__meta`, `.vein-channel__sub`, header labels — resolve
   `getComputedStyle` color + nearest opaque background ancestor, compute
   WCAG ratio. **Expected**: ≥ 4.5:1 on panel `#181c25`, raised `#1e232e`,
   menu `#10131a`, page `#0b0d12` (values in research.md R3).
3. Hierarchy check: `--mut` lighter than `--mut2` on all four backgrounds.

### P4 — Undiscovered tiles (C4, F-04)

Fresh save (or any state with <49 ore types) → Inventory → axe-core:

- **Baseline**: 49 × `aria-prohibited-attr` Serious.
- **Expected**: 0; accessible-name probe on one tile reports
  "Undiscovered ore"; tile rendering unchanged (same class, same OreIcon).

### P5 — Global guards (C5)

- Console: 0 errors, 0 new warnings; 0 page errors; 0 network 5xx/404.
- Perf (Mine route): LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms
  (baseline 0.30s / 0.0005 / 32ms).
- Keep-as-is spot checks: UI-size preset switch still scales the stage;
  export dialog textarea still selects on focus; pill nav `aria-current`
  unchanged.

## 4. Expected outcome

All probes green → contract clauses C1–C5 hold → SC-001…SC-007 met → the
audit's hard-gate verdict for this batch flips from **Fail** to pass
(SC-007): 0 axe Serious nodes app-wide, 0 hidden-overlay tab stops.

Commit + push the branch (trailer `Co-Authored-By: Claude Code
<noreply@anthropic.com>`), update the Feature Ledger
(`.specify/memory/roadmap.md`), run `/ponytail-debt`. **No PR** without
owner approval.