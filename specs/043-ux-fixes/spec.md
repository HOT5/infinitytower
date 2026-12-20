# Feature Specification: UX Fixes Batch 3 — Settings & Dialog Polish

**Feature Branch**: `HOT5/043-ux-fixes`

**Created**: 2026-12-20

**Status**: Draft

**Input**: User description: "043 UX fixes batch 3 — fix the settings & dialog-polish findings from the 042 UX audit: F-09 ('Save to cloud' permanently disabled outside Telegram, unexplained), F-10 (export dialog has no Copy button), F-11 (fresh-save export→import round-trip always logs a console warning). Real src/ code fixes, minimal contained diffs; the owner likes the current design — no restyle beyond each finding. Master grouping in fix-plan.md; batches 1–2 are implemented and probe-verified (latest commit 23cbc5c) and must not regress."

## Problem Statement

Batches 1 (accessibility hard gates) and 2 (feedback & copy accuracy) of the 043 UX-fix cycle are implemented and probe-verified. Batch 3 fixes the "settings & dialog polish" group — three Low findings from `docs/ux-audit/report.md`, all contained small diffs inside the settings overlay and its dialogs:

1. **Dead disabled control (F-09)**: outside Telegram the "Save to cloud" button is permanently disabled (`disabled={cloudSyncing || !tgId}` — `tgId` is only ever set from the Telegram WebApp user id, which a desktop browser never has) with no reason given. Desktop players — the audit's own persona — see a dead control and cannot tell whether cloud save is broken, unavailable to them, or something they did wrong.
2. **One-keystroke-away recovery (F-10)**: the export dialog shows the 3,276-char save code in a readonly textarea with select-on-focus (an audited positive) and a Close button — but no Copy button. Recovering the save code relies on focus-select + manual Ctrl+C; clipboard copy is one click away from being one keystroke.
3. **The only console warning in the app (F-11)**: current-version fresh saves legitimately omit the optional `pickaxeDurability` field (schema marks it optional; serialize omits it when undefined; "absent key = FULL durability" is the documented contract). The parser nonetheless warns on `undefined` — so a perfectly valid fresh-save export→import round-trip always logs `save: mine.pickaxeDurability missing/malformed; seeding full durability…`. No data loss (seeding = full durability = correct), but it trains players/devs to ignore warnings, and the audit hard gate counts any console warning: this was the **only** warning in the entire audit (fired at 18.2s during the import step).

The owner likes the current design: every keep-as-is element listed in the audit report MUST NOT be touched; fixes are minimal diffs in the same visual language. This cycle's established disabled-reason pattern (Furnace/Research copy — itself keep-as-is — and batch 2's F-05/F-08 "surface the reason" fixes) is the reference for F-09.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - A valid save round-trip is console-silent (Priority: P1)

As a player (or developer) backing up and restoring a save, I want a perfectly valid export→import round-trip to produce zero console warnings, so warnings mean something real — they fire only on actual corruption, never on legitimate data.

**Why this priority**: the audit's improvement table ranks F-11 first among the P3 findings ("kills the only console warning in the app; keeps warnings meaningful"), and `fix-plan.md` elevates its outcome to a hard gate for this batch ("export→import round-trip produces **0** console warnings"). A warning that fires on valid data is a false alarm that devalues every other warning in the app.

**Independent Test**: fresh save → Settings → Export save → close → Import → paste the same code → Load; delivering just this story already drives the round-trip's console-warning count from 1 (audit baseline) to 0.

**Acceptance Scenarios**:

1. **Given** a fresh save (current schema version; the optional durability map legitimately absent from the save data), **When** the player exports and then imports the same save code, **Then** the entire round-trip logs **0** console warnings (audit baseline: exactly 1 — `save: mine.pickaxeDurability missing/malformed; seeding full durability…`, the only warning in the whole audit) and the restored state matches the pre-export state (credits, owned tools, vein) with 0 console errors — the audited positive "round-trip restored state" is preserved.
2. **Given** save data where the durability map is present but malformed (e.g. hand-edited garbage: a non-object value, `null`, an array, or per-entry unparseable/negative values), **When** the save is loaded, **Then** the parser still warns as it does today and still seeds/clamps to the existing fallbacks — warnings stay meaningful (fire only on actual corruption); the parse result is identical to today's in every case.
3. **Given** the absent-field case, **When** the save is parsed, **Then** the seeded result is unchanged: full durability for every owned ∪ equipped tool (the documented "absent = FULL" contract) — silence removes the false alarm, nothing else about the outcome changes.
4. **Given** the fix applied, **When** the save format is inspected, **Then** the persisted format is byte-identical to today's and the schema version is untouched — the change is diagnostic-only; no migration path or engine simulation behavior (RNG, ticks, resolver) is altered.

---

### User Story 2 - The cloud-save row explains itself (Priority: P2)

As a desktop player opening Settings, I want the greyed-out "Save to cloud" button to tell me why — cloud sync needs Telegram — instead of sitting there dead and unexplained, so I know my save situation is fine and the control is environment-limited, not broken.

**Why this priority**: every desktop player who opens Settings meets the dead control (the audit persona is exactly that); the confusion touches data safety ("can I keep my progress?"). It ranks below US1 by hard-gate status but above US3 because a misleading dead control is commission-adjacent confusion, while US3 removes friction from a path that already works.

**Independent Test**: open Settings in a desktop browser (no Telegram WebApp) and inspect the "Save to cloud" row; delivering just this story already replaces the silent dead control with an explained, environment-limited one.

**Acceptance Scenarios**:

1. **Given** the game running outside Telegram (no Telegram user account available — the desktop-browser case), **When** the Settings overlay renders, **Then** the "Save to cloud" row remains visible and disabled, and a hint line next to it conveys the reason with the pinned default copy **"Cloud sync works inside Telegram"** (audit suggestion) — i.e. the control is unavailable in this environment because cloud sync is tied to the player's Telegram account; it is not broken, and the player did nothing wrong. The row is **not hidden** (explain > hide: keeps the control discoverable and matches this cycle's surface-the-reason pattern).
2. **Given** the same desktop context, **When** the disabled control's accessible name/description is inspected, **Then** the same reason is conveyed to assistive technology (consistent with batch 2's F-05/F-08 accessible-reason pattern; the visible hint and the accessible description must agree).
3. **Given** the game running inside Telegram (user account available — simulated for the probe), **When** the Settings overlay renders, **Then** the unavailable hint does NOT appear, and the row behaves exactly as today: enabled "Save to cloud" → "Saving…" while syncing → "Synced <time>" hint after success.
4. **Given** the fix applied, **When** the settings menu renders, **Then** the hint reuses the existing `settings-menu__hint` idiom (one line, same styling family) — no restyle; the unavailable hint and the post-sync "Synced" hint can never show simultaneously (a sync requires the account, so the two states are mutually exclusive).

---

### User Story 3 - One-click save-code copy (Priority: P3)

As a player exporting my save to back it up, I want a Copy button that puts the full save code on my clipboard in one click, so recovery of my safety net doesn't depend on remembering select-on-focus + Ctrl+C.

**Why this priority**: the export path already works (readonly textarea, select-on-focus verified as an audited positive) — this removes friction from a working path rather than fixing a broken promise; it ranks last within the batch by exposure (only players who export hit it).

**Independent Test**: Settings → Export save → click Copy → read the clipboard; delivering just this story already makes save-code recovery one click.

**Acceptance Scenarios**:

1. **Given** the export dialog is open, **When** it renders, **Then** it shows a **Copy** button (pinned label) in addition to the existing Close button, built with the existing sketch-button idiom — the save-code textarea stays readonly with select-on-focus unchanged (keep-as-is).
2. **Given** the export dialog is open and the clipboard is writable, **When** the player clicks Copy, **Then** the clipboard contains the **exact** displayed save code (character-for-character identical to the textarea content), and a transient confirmation appears that truthfully reflects the result (e.g. a "Copied" state on the button or a brief hint line — mechanism is a plan/frontend-design decision; the requirements are: truthful, transient, no false success).
3. **Given** the clipboard write fails (API unavailable or permission denied — e.g. a non-secure context), **When** the player clicks Copy, **Then** no false success is shown, and the manual recovery path (select-on-focus + Ctrl+C) remains intact — the player is never left believing the code was copied when it wasn't.
4. **Given** the export dialog is open, **When** the keyboard contract is exercised, **Then** the Copy button participates in the dialog's existing focus containment (batch 1's trap includes it automatically), Escape still closes only the topmost layer, and backdrop-click closing still works (audited positives).

---

### Edge Cases

- **F-11 silence scope**: only the legitimately-absent case (`undefined` — key missing from the save data) goes silent; `null`, non-object, array, and per-entry malformed values keep warning exactly as today. Seeded parse results are identical in every case.
- **F-11 migration interplay**: the migration path always seeds the durability map for migrated (old-version) saves — the silent-absent case only arises for current-version saves where the key was legitimately omitted by serialize. Migration code is untouched.
- **F-11 CI tests**: existing save-migration tests assert warns on **malformed** input (kept — that behavior is unchanged); no current test asserts a warn on the **absent** field (verified in `tests/unit/mining/save-migration-v16.test.ts`). If the plan adds an absent-silence unit check it lands in CI (owner rule: no local test runs).
- **F-09 hint coexistence**: the existing "Synced <time>" hint appears only after a successful sync, which requires the account — the unavailable hint and the sync hint are mutually exclusive states; no layout conflict.
- **F-09 accessible association**: the hint must be reachable by assistive technology as the disabled control's description (`aria-describedby` or equivalent); batch 1's overlay work (closed-overlay tab order, focus trap, Escape) must not conflict — the overlay is a live dialog while open.
- **F-10 clipboard failure modes**: `writeText` rejects on denied permission or non-secure context — the confirmation must reflect the actual result (no false "Copied"); the transient state must not depend on animation finishing (reduced-motion safe, batch-1 property).
- **F-10 dialog layout**: one extra button in the settings-menu card — placement "next to Close" per the audit; exact arrangement (row vs stacked) is a frontend-design decision within the sketch idiom; no restyle, no new dialog.
- **Batch-1 no-regression**: batch 3 edits the same shell file (`App.tsx`) batches 1 and 2 both changed — batch 1's probes (axe-core Serious = 0 on all 7 screens, 0 hidden-overlay tab stops in the 25-stop walk, Escape/focus-trap contract, `--mut2` contrast ≥ 4.5:1) must be re-run and stay green.
- **Batch-2 no-regression**: batch 2's probes (shop row labels at 0 credits, wallet-chip change on a ~5K sale at ~1M scale, miner-sell never promising "+0 cr", Resurvey disabled reason) must be re-run and stay green — same shell file.
- **Keep-as-is**: export select-on-focus, reset/import wording, UI-size presets, tooltip system, visual identity/palette, pill nav, backpack-full state, reduced-motion support, admin panel — all untouched.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001** (F-11): The save parser's durability step MUST stay silent when the durability map is legitimately **absent** from the save data (the documented "absent = FULL durability" contract): seed full durability for owned ∪ equipped tools with no console warning. It MUST keep warning on **present-but-malformed** data (null, non-object, array, per-entry unparseable/negative values) and on every existing per-entry fallback. Parse results MUST be identical to today's in all cases; the persisted format is unchanged; the save schema version is NOT bumped; no migration-path change; engine determinism invariants untouched (diagnostic text only — no RNG/tick/resolver/simulation change). Hard gate: a fresh-save export→import round-trip logs exactly **0** console warnings (audit baseline: 1).
- **FR-002** (F-09): When the game runs outside Telegram (no Telegram user account), the "Save to cloud" control MUST remain visible but explain itself: a visible hint line conveys the reason with the pinned default copy "Cloud sync works inside Telegram" (frontend-design gate may refine wording; probes pin the final string) — the control is environment-limited, not broken, and no player action is required. The disabled control's accessible name/description MUST convey the same reason (visible hint and accessible description agree). Inside Telegram, the unavailable hint MUST NOT appear and the row's existing behavior (enabled → "Saving…" → "Synced <time>") is unchanged. The row MUST NOT be hidden. The hint reuses the existing `settings-menu__hint` idiom — no restyle.
- **FR-003** (F-10): The export dialog MUST offer a one-click path to the clipboard: a **Copy** button (pinned label) alongside the existing Close button, in the existing sketch-button idiom; the readonly textarea and its select-on-focus behavior are unchanged (keep-as-is). Clicking Copy MUST write the exact displayed save code to the clipboard and MUST confirm the result truthfully with transient feedback (mechanism/duration open to the plan step; requirements: truthful, transient, never a false success on failure). On clipboard-write failure the manual path (select-on-focus + Ctrl+C) remains intact. The Copy button participates in the dialog's existing keyboard contract (focus containment includes it; Escape closes topmost layer only; backdrop-click closing unchanged).
- **FR-004**: Batch 1 and batch 2 fixes MUST NOT regress — both probe suites re-run green: batch 1 (axe-core 0 Serious on all 7 screens, 0 hidden-overlay tab stops in the 25-stop keyboard walk, Escape/focus-trap contract, muted-token contrast ≥ 4.5:1) and batch 2 (shop row labels at 0 credits, wallet-chip visible change on a ~5K sale at ~1M scale, miner-sell zero-promise suppression, Resurvey disabled reason).
- **FR-005**: Keep-as-is elements MUST NOT be touched (audit report §Keep-as-is): visual identity/palette, pill nav, hit-based mining feedback, tooltip system, Furnace/Research disabled-state copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, focus-visible outlines, reduced-motion support, admin panel, performance profile.
- **FR-006**: Scope constraints: changes are UI copy/behavior (F-09, F-10) plus the parser diagnostic (F-11) only — no engine simulation/economy/resolver/RNG/gameplay-value changes; no save-schema version bump, migration change, or persisted-format change; no new screens, dialogs, dependencies, or content entries.
- **FR-007**: The implementation MUST pass the `/frontend-design` skill gate (Constitution Principle XII) before UI code is written — F-09 and F-10 touch the visual/interactive surface (F-11 is engine-diagnostic-only, gate N/A for that slice) — and MUST follow the ponytail minimalism ladder (Principle X): each finding has a documented smallest patch in the audit report.

### Verification Approach *(owner-mandated: programmatic, no screenshots)*

Each acceptance scenario is verified against the live dev server serving THIS branch's worktree (WMI-detached `npm run dev`; a prior-batch instance on :5174 may be reused if its fingerprint matches this branch — :5173 belongs to a different worktree serving stale code and MUST NOT be used) with Playwright DOM/text/state probes mirroring the audit's own evidence (`docs/ux-audit/evidence/audit-b.json`):

- **Round-trip warning probe** (mirrors `audit-b` `consoleWarnings` — the only warning, at 18.2s): fresh save → Settings → Export save → capture the code → close → Import → paste → Load → assert **0** console warnings for the whole flow (hard gate), 0 console errors, and restored state matching the pre-export snapshot.
- **Malformed-input warning guard** (CI-level, mirrors `save-migration-v16.test.ts`): hand-crafted garbage durability input still warns + seeds full (existing malformed-side tests stay green); absent-field silence gets a CI unit check if the plan adds one (no local test runs — CI only).
- **Cloud-row probe** (F-09): desktop context (no Telegram WebApp) → open Settings → "Save to cloud" disabled + visible hint with the pinned reason + hint bound as the control's accessible description; Telegram-simulated context (init-script stub of `window.Telegram.WebApp.initDataUnsafe.user.id`) → unavailable hint absent, row behavior unchanged.
- **Copy-button probe** (F-10): grant clipboard permissions → Settings → Export save → Copy button present → click → clipboard text equals the save code character-for-character; transient truthful confirmation shown; Close still closes; select-on-focus still selects (regression); Tab reaches Copy inside the dialog (focus-containment inclusion).
- **Batch-1 rerun**: axe-core (CDN v4.10.2, as audited) on all 7 screens → 0 Serious; 25-stop keyboard walk → 0 hidden-overlay stops; Escape/focus-trap probes; `--mut2` contrast spot-check ≥ 4.5:1.
- **Batch-2 rerun**: shop-row probe at 0 credits; wallet-chip before/after a ~5K sale at ~1M; miner-sell probe across the accumulation window; Resurvey disabled-reason probe.
- Screenshots are last resort only: max two, via sub-agent, text verdict (owner rule). No local test runs (CI only); these probes are the verification.

### Key Entities

- **Cloud-save row**: the settings-menu control whose availability derives from the runtime environment (Telegram account present or not) plus sync state; the unavailable hint is the projection of "no account in this environment" (F-09).
- **Save code**: the versioned envelope string shown in the export dialog — the player's backup/recovery artifact; the Copy button is its one-click projection to the clipboard (F-10).
- **Durability-map parse step**: the parser's handling of the optional `pickaxeDurability` field — absent means full durability (documented contract); warnings are diagnostics reserved for present-but-corrupt data (F-11).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Fresh-save export→import round-trip logs exactly **0** console warnings (baseline: 1 — the only warning in the entire audit), 0 console errors, and the restored state matches the pre-export snapshot; malformed-input warnings still fire and seeded results are unchanged (CI unit checks green).
- **SC-002**: Cloud-row probe: in desktop context the disabled "Save to cloud" row shows the pinned reason hint and exposes the same reason via its accessible description; in the Telegram-simulated context the unavailable hint is absent and row behavior is unchanged (baseline: dead disabled control, no explanation).
- **SC-003**: Copy probe: one click puts the exact save code on the clipboard (character-for-character match); confirmation is truthful and transient; the failure path never shows a false success; select-on-focus and Close behavior unchanged (baseline: no Copy button, recovery via manual Ctrl+C).
- **SC-004**: Batch-1 + batch-2 no-regression reruns pass in full (every probe listed in the Verification Approach).
- **SC-005**: No console errors or NEW warnings introduced anywhere else; performance thresholds stay green (LCP ≤ 4.0s, CLS ≤ 0.25, INP ≤ 500ms — audit baseline 0.30s / 0.0005 / 32ms).
- **SC-006**: Quality gates green: typecheck, lint, and the CI test suite pass; the Feature Ledger (`.specify/memory/roadmap.md`) is updated after implement; no PR without owner approval.

## Assumptions

- **Smallest-patch guidance is authoritative**: the audit documents a smallest patch per finding (F-09: hint text "Cloud sync works inside Telegram" under the row, or hide — see next bullet; F-10: a Copy button calling `navigator.clipboard.writeText` next to Close, ~6 lines with the existing `sketch-btn` idiom; F-11: parser-side silence on `undefined`, warn only on malformed non-undefined input — `fix-plan.md` confirms "parser-side is the smaller diff"). The plan step may refine mechanics, but FR-001…FR-003 outcomes are fixed.
- **F-09 explain-not-hide is pinned**: the audit offered "explain or hide"; the hint approach is chosen for consistency with this cycle's established disabled-reason pattern (batch 2 F-05/F-08; the Furnace/Research copy is the approved keep-as-is reference) and to preserve the discoverability that cross-device sync exists for Telegram players. Hiding the row is rejected.
- **F-09 copy pinning**: "Cloud sync works inside Telegram" is the pinned default (audit suggestion); the frontend-design gate may refine wording; the probes pin the final string.
- **F-10 feedback mechanism**: transient confirmation (e.g. label swap "Copy" → "Copied", or a brief hint line) — exact mechanism and duration are a plan-step + frontend-design decision; requirements are fixed: truthful (reflects the actual clipboard result), transient, reduced-motion safe, no layout-shift risk. Button placement ("next to Close" per the audit) and arrangement are frontend-design decisions within the sketch idiom.
- **F-11 versioning**: no save-schema version bump — Constitution V applies to breaking state changes; the persisted format and the parse semantics for valid saves are unchanged (diagnostic-only). Migration path untouched.
- **F-11 probe route**: the live round-trip probe (0 warnings) is the acceptance truth; the malformed-side guard is verified by the existing CI migration tests staying green (they assert warns on malformed input — unchanged behavior), plus a CI-level absent-silence check if the plan adds one. Owner policy: no local test runs, CI only.
- **Telegram simulation**: the F-09 inside-Telegram scenario is probed by stubbing the Telegram WebApp user id via an init script before app load — no real Telegram environment needed.
- **Environment**: npm only (no pnpm; untracked broken pnpm files left alone, never committed); dev server detached via WMI; :5174 may serve this branch (reuse if fingerprint matches); :5173 forbidden; screenshots last resort (max two, sub-agent, text verdict); commit trailer per owner rule; no PR without owner approval; claude-mem RETIRED.
- **Scope boundary**: F-13…F-15 (batch 4 — onboarding, visual & hygiene) are NOT in this batch; F-12 remains ruled out per `fix-plan.md`.
- **Artifact layout**: batch 1 artifacts live under `specs/043-ux-fixes/batch1/`; batch 2 under `specs/043-ux-fixes/batch2/` (relocated in prep commit `1811221`); this batch 3 spec lives at the feature root, with `fix-plan.md` remaining at the root as the master grouping.