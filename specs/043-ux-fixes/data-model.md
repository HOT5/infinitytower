# Data Model: UX Fixes Batch 4 — Onboarding, Visual & Hygiene

**Date**: 2026-12-20 · Phase 1 output for [plan.md](plan.md). This batch
adds **no persisted domain data** — the "model" is two UI state matrices
and a before/after layout map. The save schema is untouched everywhere
(`CURRENT_SAVE_VERSION` stays **19**, persisted format byte-identical, no
migration). Decisions referenced here come from [research.md](research.md).

## 1. First-run hint state (F-14 → `MineScreen.tsx`, UI-local only)

One UI-local value, read-side compared — never written to the save payload,
never dispatched through the store:

| Field | Value | Notes |
|-------|-------|-------|
| Storage | `localStorage["infinity-tower/mine-hint-dismissed"]` (key name finalized at implement; prefix follows the existing `infinity-tower/save` idiom) | Device-local; not part of `MiningState` |
| Value | `state.mine.rng.seed` captured at dismiss time | The seed is serialized save state (`schema.ts:41/184`), stable across reloads of the same mine, re-rolled by `reset`, imported from a foreign save |

**State matrix** (hint visibility = a pure function of stored flag vs
current seed):

| Stored flag | Current `rng.seed` | Hint renders | Scenario |
|-------------|--------------------|--------------|----------|
| absent | any | **yes** | fresh save / first visit (fail-open toward onboarding) |
| any garbage (non-string, wrong value) | any | **yes** | corrupt flag — fail-open, never toward data |
| = seed | seed | **no** | dismissed on this mine — returning player never nagged, survives reload |
| ≠ seed (e.g. old seed) | new seed (post-`reset`) | **yes** | genuinely new mine — stale-hidden hint impossible by construction |
| = old seed | imported seed | imported seed ≠ old seed → **yes**; same save re-imported → no | reset/import flows never strand a hidden hint for a new mine |

**Invariants**: no write path touches the store, engine, or save
serialization; the dismiss handler writes the flag once (one-liner); reads
happen at render. Reduced-motion: any dismiss animation is within the
existing global `prefers-reduced-motion` guard (batch-1 property, keep-as-is).

## 2. Market row grid — column map before/after (F-15 → `MarketPanel.tsx` + `styles.css`)

Shared template `--mkt-cols` binds `.mkt-head` (decorative, `aria-hidden`)
and every `.mkt-row`; the bars variant overrides it (`.mkt-rows--bars`).

| Column | Before (base/Ores) | After (base/Ores) | Bars variant (unchanged) |
|--------|--------------------|-------------------|--------------------------|
| 1 | `.mkt-row__who` — `minmax(0, 2.1fr)` · header `<span>Ore</span>` | same track, weights rebalanced by the gate · `<span>Ore</span>` | name+held · `minmax(0, 2.6fr)` |
| 2 | `.mkt-row__price` — `minmax(84px, 1.1fr)` · `<span>Price</span>` | same · `<span>Price</span>` | flat price · `minmax(84px, 1fr)` |
| 3 | **`.mkt-row__trend` — `minmax(24px, 0.9fr)` · unlabeled `<span/>`** (em-dash placeholder, `aria-hidden`) | **REMOVED** (track + row span + header span + rules) | value · `minmax(92px, 1.2fr)` |
| 4 | `.mkt-row__est` — `minmax(92px, 1.2fr)` · `<span>Value</span>` | same track · `<span>Value</span>` | sell · `152px` |
| 5 | sell button — `152px` fixed · unlabeled `<span/>` | becomes track 3→4: same `152px` fixed · `<span/>` kept | — |

**After**: both tab variants declare **4 columns**; header cell count = 4;
rows and header read the same template (drift impossible); sell column
stays fixed-width (payout-text stability property preserved); row
`tabIndex` / `.tip` tooltip / `aria-label` untouched; sell flow untouched.
The `.mkt-rows--bars` override **stays** (intentionally different fr
weights — it is a width variant, not redundancy).

## 3. Save-code textareas — accessible-name sources (addendum a → `App.tsx` dialogs)

| Dialog | Element | Accessible name source | Change |
|--------|---------|------------------------|--------|
| Export (`dialog.kind === "export"`, `App.tsx:401-421`) | `.save-code-area` textarea, `readOnly`, select-on-focus | **none today** (axe critical `label`) | **+ one `aria-label` attribute** (copy pinned by probes; gate N/A — attribute-only a11y) |
| Import (`dialog.kind === "import"`, `App.tsx:423-430`) | `.save-code-area` textarea | `placeholder="Paste save code here…"` (passes axe) | **none — keep-as-is** |

Untouched around the fix: readonly + `onFocus` select behavior, batch-3
Copy button (`copied` state + timer cleanup), batch-1 focus containment
(the textarea was already focusable — tab order and trap semantics
unchanged), dialog Escape/backdrop contract.

## 4. Persistence surface — what does NOT change (FR-009)

- `MiningState` / save schema: **no new fields**, no version bump (stays
  19), no migration change, serialized output byte-identical.
- `src/engine/`, `src/content/`, `src/state/`, `src/lib/`: **zero diff**.
- The only new persistent artifact in the entire batch is the one
  UI-local localStorage flag (§1) — device-local onboarding state, outside
  every schema, migration, and save-payload path.