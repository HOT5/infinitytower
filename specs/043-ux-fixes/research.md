# Research: UX Fixes Batch 4 — Onboarding, Visual & Hygiene

**Date**: 2026-12-20 · Phase 0 output for [plan.md](plan.md). Every decision
below is measured against the repo as it stands on `HOT5/043-ux-fixes`
(commit `534027f`); the spec's open judgment calls (hint dismissal binding,
F-13 diff boundary beyond the named comments, F-15 removal sites, title
scope) are resolved here. Owner-decided items are NOT re-litigated: F-15
= REMOVE ("УДАЛИТЬ"), hint must not touch the save schema, quickstart
numbers are fixed truth (73 / 20–80 s).

## R1. F-13 — Diff boundary: file + comments + the orphaned CSS block

**Decision**: the deletion is bigger than the spec's named scope, by exactly
the references the SC-005 probe ("zero `Sidebar` hits in `src/` + `tests/`")
forces. Measured inventory (grep, commit `534027f`):

| Site | Content | Action |
|------|---------|--------|
| `src/ui/components/Sidebar.tsx` | 109 lines, **zero importers** (the only `src/` hits outside the file itself are the two comments below; `tests/` has zero `Sidebar`/`tab-nav` hits — verified) | **Delete the file** |
| `src/ui/App.tsx:23-25` | comment: "the exported union and legacy Sidebar.tsx's exhaustive switch stay untouched" | Reword — keep the design point (local widenings never touch the exported `NavScreen` union), drop the dead-file naming |
| `src/ui/App.tsx:47-49` | comment: "Local widening keeps the exported NavScreen union (and legacy Sidebar.tsx's exhaustive switch) untouched" | Reword — same rule |
| `src/ui/styles.css:53` | comment: "legacy tokens kept for shipped ToolPanel/Sidebar CSS" | Reword — drop "/Sidebar" (the token block itself stays: ToolPanel still names it) |
| `src/ui/styles.css:2856-2859` | section comment: "Shipped-but-unmounted components (ToolPanel, Sidebar) — CSS kept verbatim" | Reword — drop "Sidebar" from the list |
| `src/ui/styles.css:2993-3025` | `/* Sidebar (unmounted; nav lives in the topbar) */` comment + the four `.tab-nav*` rules (`__list`, `__item`, `__item--active`, `__icon svg`) | **Delete the block** |

**Why the `.tab-nav*` block goes too**: its only consumer is `Sidebar.tsx`
(lines 86-98 are the sole `tab-nav` class users in the entire repo — grep
verified, including `tests/`). Once the file is deleted the rules are dead
CSS whose section comment literally names the deleted component. Leaving
them would (a) fail the SC-005 grep on the comment line and (b) contradict
the finding's own point — F-13 exists so future contributors aren't misled
into thinking two nav systems coexist; an orphaned nav CSS block misleads
the same way. Ponytail: deletion over addition, and the "CSS kept verbatim"
comment's stated purpose was keeping tokens for a *shipped* component —
once unshipped, there is nothing to keep them for.

**Scope guard**: `ToolPanel.tsx` is *also* unmounted (grep: zero importers),
and its `.mine-tools*` rules live under the same section comment. That is
**not** F-13's finding (the audit names Sidebar only) and opening a second
deletion without an owner decision violates FR-009/FR-011 — the comment
reword keeps ToolPanel's name, its CSS stays. Logged as a note for the
ledger, not acted on.

**Alternatives considered**: keep the CSS and reword only the comment
(rejected — dead rules naming a deleted system, fails the probe's spirit);
delete ToolPanel too (rejected — out of scope, new owner decision needed).

## R2. F-14 — Hint dismissal binding: localStorage flag keyed to `rng.seed`

**Decision**: one localStorage key, e.g. `infinity-tower/mine-hint-dismissed`,
whose value is `state.mine.rng.seed` captured at dismiss time. The hint
renders iff the stored value ≠ the current seed (or is absent/corrupt →
**fail open, hint shows**). Written from the MineScreen dismiss handler;
read once at render. No store dispatch, no engine change, no save-schema
touch (`CURRENT_SAVE_VERSION` stays 19).

**Why seed-bound, not a plain boolean**: the spec's edge case requires
"reset/import flows never leave a stale hidden hint for a genuinely new
mine". `reset` re-seeds a fresh starter mine (`store.ts:611-612` →
`resetGame`; the RNG seed is serialized state, `schema.ts:41/184`), and
`importSave` brings the imported save's own seed — so a new or foreign mine
always presents a seed the stored flag doesn't match, and the hint returns
by construction. **Zero cleanup hooks needed** (no reset/import listeners,
no store changes): the binding is a pure read-side comparison. A returning
player on the same mine keeps the flag matching → never nagged. Re-importing
the *same* save keeps it hidden — correct: it is the same mine.

**Alternatives considered**: plain boolean key (rejected — a reset would
strand the hint hidden for a genuinely new mine, violating the edge case);
a save-payload field (rejected — schema bump + migration, explicitly
forbidden by FR-001); `sessionStorage` (rejected — spec requires
persistence across reloads); clearing the flag inside `resetGame`/import
(rejected — engine/state diff for a UI-local concern, and the seed binding
already covers it).

**Corruption handling**: the value is a string compare; any garbage
(non-matching seed) degrades to "hint visible" — the fail-open direction
the spec mandates. No try/catch needed beyond a plain `!==` compare
(localStorage itself can throw only in exotic privacy modes; the read is
wrapped the same one-liner way the viewport lib already guards — implement
step decides between bare compare and a 2-line guard, probe pins behavior:
absent/corrupt → visible).

## R3. F-14 — Title attrs: scope, semantics, and why `title` is additive here

**Decision**: `title` on exactly the two named controls — the Resurvey
button (`MineScreen.tsx:173-184`) and the RP wallet chip (`App.tsx:284-292`).
The optional extension (richness-meta / shaft-selector "Rich · Copper, …"
line, `MineScreen.tsx:132`; vein-header `{shaftName} · {richnessTier}`,
`VeinPanel.tsx:73`) ships **only if** the `/frontend-design` gate judges it
within the same minimal idiom; default is no (audit's smallest patch).

**Measured semantics — neither control has an existing tooltip**:

- **Resurvey**: no `.tip` element anywhere on the button. Its explanation
  surface today is the `aria-label` (line 178: "Resurvey mine[: reason]")
  and the visible sub-label (the batch-2 F-08 reason copy). The `title`
  mirrors that semantics — what resurvey does (re-generate the vein) and
  its cost/reason — so face text, AT name, and hover all agree.
- **RP chip**: no `.tip`, no `title` today; the glyph is `aria-hidden`
  ("RP") + visible label "Research" + a `formatInt` value. The `title` is
  freshly authored copy: what RP is and where it comes from (credits →
  RP conversion on the Research screen — the actual game loop,
  `ResearchScreen.tsx:34/62`). Exact string pinned by the gate + probes.

**Why this doesn't contradict batch 2's "no `title` attribute" decision**
(F-05, ledger): batch 2 rejected `title` on *Shop rows* because those rows
already ship the full `.tip` hover tooltip — adding `title` would create a
competing second channel. F-14's two controls have **no tooltip at all**;
the audit's point is that they are undiscoverable without hover luck on
the machinery that exists elsewhere. `title` here is the always-available
fallback the audit asks for (spec FR-002), not a duplicate.

**Keep-as-is boundary**: the `.tip` system (`styles.css:737-748` reveal
machinery, row tooltips on Mine/Market/Inventory) is untouched — `title`
adds nothing to any element that already has a `.tip`.

## R4. F-15 — Removal sites enumerated exhaustively

**Decision**: follow the `.mkt-rows--bars` precedent (`styles.css:2568-2577`
— "4 columns (name+held · flat price · value · sell) — no trend cell, since
a trend dash would lie about a fixed price"). Every trend reference in the
repo (grep-verified, commit `534027f`):

| Site | Content | Action |
|------|---------|--------|
| `MarketPanel.tsx:113-114` | `{/* Trend placeholder */}` + `<span className="mkt-row__trend mkt-row__trend--up" aria-hidden="true">—</span>` | Delete both lines |
| `MarketPanel.tsx:79-82` | header comment naming "The trend column is a placeholder (always an em-dash, aria-hidden)" | Reword — header cells stay unlabeled; the trend sentence goes, the "rows carry their full text + tooltips for AT" point stays |
| `MarketPanel.tsx:86` | the `<span />` (3rd, unlabeled) in `.mkt-head` — the trend column's header cell | Delete (5 spans → 4: Ore · Price · Value · empty-sell) |
| `styles.css:2349` | `--mkt-cols: … minmax(24px, 0.9fr) …` (5 tracks) | Drop the trend track → 4 tracks; fr weights re-balanced by the frontend-design gate (bars precedent: `minmax(0, 2.6fr) minmax(84px, 1fr) minmax(92px, 1.2fr) 152px` is the in-repo reference; base may keep its own weights minus the track — gate decides, probe only pins column count = 4 + alignment) |
| `styles.css:2438-2451` | `.mkt-row__trend`, `--up`, `--down` rules | Delete the block |
| `styles.css:2390` | `.mkt-row` comment: "shifting price/trend/est columns between rows" | Reword — drop "trend/" (the fixed-sell-column point stays) |
| `styles.css:2458` | `.mkt-row__est` comment: "doubling the trend→value gap" | Reword — the left-align rationale survives without the trend clause |
| `styles.css:2572` | bars-variant comment ("no trend cell, since a trend dash would lie…") | **Keep** — still true and now describes the single shared reality; optional light reword at gate discretion |
| `MarketScreen.tsx:73` | bars comment ("4 cells (no trend column — flat prices)") | **Keep** — still accurate post-removal |
| `MarketPanel.tsx:88` | the 5th `<span />` (sell column, unlabeled, "self-explanatory" per the header comment) | **Keep** — it is the sell column's header cell, not trend |

**Post-removal invariants** (spec US2/FR-003, probe-pinned): header and
rows read the same 4-track `--mkt-cols` (cannot drift); sell column stays
`152px` fixed (payout-text stability preserved); row `tabIndex`/tooltip/
`aria-label` behavior untouched; `.mkt-rows--bars` override stays (its fr
weights are intentionally different from the base template); a code comment
notes "revisit when real price history lands" (FR-003) — one line at the
`--mkt-cols` site.

## R5. Addenda (b)+(c) — Quickstart corrections pinned to the ledger's measured truth

**Decision**: docs-only edits to `specs/043-ux-fixes/batch2/quickstart.md`,
numbers taken from the batch-3 ledger addenda (`.specify/memory/roadmap.md`
2026-12-20 row, findings logged for batch 4):

- **P3, line 110**: "(≈ first 2–13 s post-assignment…)" → the sub-credit
  window reads **20–80 s** (model-derived under the 025 continuous-fill
  model: 0.025 units/s × weighted-average price), **observed ≈37–38 s** in
  the batch-2/3 probe runs. The polling instruction ("poll the button every
  ~200 ms for ~20 s") adjusts to cover the observed window (~55 s cadence
  is what batch 2 actually ran — the corrected text matches what the
  rerun probes must do).
- **P4, lines 137-139**: "N = 75 − credits … at 0 credits N = 75" and
  "the cost ('75 cr')" → the deterministic refresh cost is **73** (0.28 ×
  tier-2 content-only stock value, middles all 2); where the text referenced
  75, it now states 75 is the Iron Shafts **unlock threshold**
  (`mining.ts:489` — `unlockHint: "Earn 75 cr to unlock"`), not the
  refresh cost. The invariant N = cost − credits and the ready-label
  cross-check keep working with the corrected number (batch-3 P5 rerun
  observed "Need 73 cr" / "73 cr" live).
- **`batch2/research.md`: byte-identical, untouched** — dated
  point-in-time artifact; the ledger decision log already carries the
  corrected truth (spec FR-006/assumption).

**Probe**: text assertions (quickstart contains "73" as the cost + the
unlock-threshold clarification + "20–80"; stale strings gone from the
corrected passages; `research.md` hash unchanged). No `src/` diff.

## R6. Verification tooling — carried from batch 3 (methodology, not new work)

- **Dev server**: reuse :5174 after fingerprinting (fetch
  `http://localhost:5174/src/ui/styles.css` and confirm a this-branch value
  — e.g. the batch-1 `--mut2: #848c9e`; post-F-15 the fingerprint may also
  check the 4-track `--mkt-cols`); else spawn detached via WMI and read the
  actual port from `%TEMP%\it-dev.log`. **:5173 forbidden** (stale
  different worktree).
- **Fresh save**: init-script save-key strip (`infinity-tower/save`) before
  boot on every load — the batch-2 methodology note (autosave races a bare
  `localStorage.clear()`).
- **axe-core**: CDN v4.10.2 as audited (batch-1 rerun methodology); the
  addendum-(a) probe runs it on the open Export dialog.
- **Probe scripts**: throwaway, never committed (batch-1/2/3 precedent).
  No screenshots (owner rule; max two via sub-agent with text verdict as
  last resort). No local test runs (CI only) — local gates are
  `npm run typecheck` + `npm run lint`; build/test greenness is CI-carried.
- **No-regression gate**: batch-1 suite verbatim (77 checks at batch-3
  rerun), batch-2 suite verbatim (37 checks), batch-3 suite verbatim (P1–P6
  incl. global guards: console 0 errors/warnings/pageErrors, LCP ≤ 4.0 s,
  CLS ≤ 0.25, INP ≤ 500 ms).

## R7. Open questions resolved (consolidated)

| Spec open call | Resolution | Research ref |
|----------------|------------|--------------|
| F-13 boundary — "if the plan step finds other references, the same rule applies" | Found: 3 `styles.css` comment refs + orphaned `.tab-nav*` block → reword/delete per the same rule | R1 |
| Hint dismissal mechanism ("exact key/binding is a plan-step decision") | localStorage key bound to `rng.seed`; fail-open; no cleanup hooks | R2 |
| Title scope ("two named controls are the required minimum") | Exactly the two; extension gated, default no | R3 |
| F-15 which comments/rules are stale | Exhaustive 10-site inventory above | R4 |
| Quickstart corrected numbers | 73 (cost) / 75 (unlock threshold) / 20–80 s (observed ≈37–38 s) | R5 |
| Order of work | US1→US4 per spec priority: F-14 → F-15 → addendum (a) → F-13 + docs; each probe-independent | plan §Summary |