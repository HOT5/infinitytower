# Contract: Settings & Dialog Polish (Batch 3)

**Date**: 2026-12-20 · Phase 1 output for [plan.md](../plan.md). The behavioral
contract each quickstart probe (P1–P6) proves. Baselines come from
`docs/ux-audit/report.md` + `docs/ux-audit/evidence/audit-b.json` — every
probe is a before/after flip of a recorded value.

## C1 — Valid round-trip is console-silent (F-11 · hard gate)

**Given** a fresh save (v19; `pickaxeDurability` legitimately absent),
**when** the player exports → imports the same code → loads,
**then**:

- total console warnings for the whole flow = **0** (baseline: exactly 1 —
  `save: mine.pickaxeDurability missing/malformed; seeding full durability…`,
  at 18.2s, the only warning in the entire audit);
- console errors = 0;
- restored state matches the pre-export snapshot (credits, owned tools, vein);
- seeded durability = full for owned ∪ equipped tools (the "absent = FULL"
  contract, unchanged).

**And** — warnings stay meaningful: present-but-malformed input (`null`,
non-object, array, per-entry garbage) still warns exactly as today, with
identical seeded/clamped results (CI: existing v16 malformed tests green +
the new v19 absent-silence check).

## C2 — The cloud row explains its environment (F-09)

**Outside Telegram** (`tgId === null`, the desktop case), **when** Settings
renders, **then** the "Save to cloud" row:

- stays **visible** (never hidden) and **disabled**;
- shows the hint line `Cloud sync works inside Telegram` (pinned string;
  class `settings-menu__hint`, element `id="cloud-sync-hint"`);
- exposes the same reason to assistive technology: the button's
  `aria-describedby` resolves to that hint element (visible text and AT text
  are one element — they cannot disagree).

**Inside Telegram** (probe: init-script stub of `initDataUnsafe.user.id`),
the unavailable hint is **absent** and the row behaves exactly as today:
enabled "Save to cloud" → "Saving…" while syncing → "Synced {time}" after
success. The two hints can never render simultaneously.

## C3 — One click puts the exact save code on the clipboard (F-10)

**Given** the export dialog open with clipboard permission, **when** Copy is
clicked, **then**:

- `navigator.clipboard.readText()` equals the textarea's save code
  **character-for-character**;
- a transient confirmation appears ("Copied" label, ~1.5s) reflecting the
  actual result;
- the readonly textarea + select-on-focus behavior is unchanged.

**On write failure** (denied / non-secure context): no "Copied" state ever
appears (the confirmation exists only inside the write's success path); the
manual path (select-on-focus + Ctrl+C) remains intact.

## C4 — Keyboard contract inclusion (F-09/F-10 with batch 1)

- The Copy button is reached by Tab inside the open export dialog (batch-1's
  trap selector includes enabled buttons automatically);
- Escape still closes only the topmost layer; backdrop click still closes;
- the cloud-row hint adds no focusable element (a `<p>` is not focusable) —
  the batch-1 hidden-overlay tab-stop count is unaffected.

## C5 — No-regression (FR-004)

Batch-1 and batch-2 probe suites re-run **green in full** on the same shell
file (`App.tsx`) this batch edits:

- **Batch 1**: axe-core (CDN v4.10.2) 0 Serious on all 7 screens; 25-stop
  keyboard walk → 0 `::HIDDEN-OVERLAY` stops; Escape/focus-trap contract;
  `--mut2` contrast ≥ 4.5:1.
- **Batch 2**: shop row labels at 0 credits ("Buy" + "Need N cr", never
  "Locked"); wallet-chip visible change on a ~5K sale at ~1M scale;
  miner-sell never promises "+0 cr"; Resurvey disabled reason.

## C6 — Format & version immutability (FR-001/FR-006)

- Persisted save format byte-identical (serialize untouched);
- `CURRENT_SAVE_VERSION` stays **19** — no bump, no migration change;
- no engine simulation change: RNG, ticks, resolver, economy untouched
  (F-11 is diagnostic text only);
- no new screens, dialogs, dependencies, content entries, or CSS classes
  (stacked placement default — research R4; a row layout would be the single
  allowed exception, decided at the frontend-design gate).