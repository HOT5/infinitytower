---

description: "Task list for UX Fixes Batch 3 — Settings & Dialog Polish (043)"
---

# Tasks: UX Fixes Batch 3 — Settings & Dialog Polish

**Input**: Design documents from `specs/043-ux-fixes/` (plan.md, spec.md, research.md R1–R6, data-model.md, contracts/settings-dialog-contract.md C1–C6, quickstart.md P1–P6) + prior-batch artifacts under `specs/043-ux-fixes/batch1/` and `batch2/` (no-regression probe suites) + audit baselines `docs/ux-audit/evidence/audit-b.json` and `docs/ux-audit/report.md`

**Prerequisites**: plan.md ✅ (commit `95c2122`), spec.md ✅ (commit `370f171`), research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: Exactly ONE test-file edit — one absent-silence check added to `tests/unit/mining/save-migration-v19.test.ts` (research R2; the fix is a branch, so one runnable check lands behind it per the ponytail rule). Owner policy: **CI only, never run Vitest locally** — the check cannot be observed red/green here; it pins the parser contract in CI. Existing malformed-side warn tests (v16 `:197-240`, v19 scenario 4) stay untouched and green — R1 verified no test anywhere asserts a warn on the absent field. Verification is the Playwright probe set from quickstart.md (P1–P6) against the live dev server; every probe flips a recorded audit baseline.

**Organization**: Tasks grouped by user story (US1 = F-11 parser silence P1, US2 = F-09 cloud-row explanation P2, US3 = F-10 Copy button P3) so each is independently implemented and independently verified. Work order = spec priority = plan order: **F-11 → F-09 → F-10**. F-11 first: it is the P1 hard gate, the only finding outside `App.tsx`, needs no UI surface, and is exempt from the frontend-design gate (engine-diagnostic-only).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US3)
- Exact file paths in every task

## Standing Rules (apply to every task)

- **npm only** (owner rule) — never pnpm; leave the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` alone, never commit them
- **No local test runs** — CI only; Playwright probes are the verification
- **Dev server :5174 only** — fingerprint-verify per quickstart.md §1 (`--mut2: #848c9e`); `:5173` serves a different worktree with stale code and is **forbidden**; spawn WMI-detached only as fallback and read the actual port from `%TEMP%\it-dev.log`; never kill a server the owner may be running
- **No screenshots** — programmatic probes first; screenshots last resort (max two, via sub-agent, text verdict)
- **Minimal contained diffs** — the owner likes the current design: two source files (`src/ui/App.tsx`, `src/engine/save/schema.ts`) + one test file (`tests/unit/mining/save-migration-v19.test.ts`), ~25 lines total; every keep-as-is element in the audit report §Keep-as-is untouched (FR-005); zero engine-simulation/content/state diff, no save-schema version bump (stays **v19**), no persisted-format change (FR-006)
- **Commit trailer**: `Co-Authored-By: Claude Code <noreply@anthropic.com>`; **no PR** without owner approval
- **One active chat/worker at a time** — tasks execute sequentially in this single implement session
- Ponytail minimalism (Principle X): every patch is the documented smallest one from the audit report / research.md (R1–R4); `/frontend-design` gate (Principle XII / FR-007) cleared before any UI code (F-09/F-10 slices)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace and dev-server readiness. No repo code changes yet.

- [X] T001 Confirm workspace state: branch `HOT5/043-ux-fixes` at or past commit `95c2122` (`git fetch --all --prune`; pull if behind); `node_modules` present — if missing run `npm install` (npm only; ignore the untracked pnpm files, never commit them)
- [X] T002 Fingerprint-verify the dev server per quickstart.md §1: fetch `http://localhost:5174/src/ui/styles.css` and confirm `--mut2` is `#848c9e` (this worktree's disk value). If :5174 is down or mismatches, spawn WMI-detached (`Invoke-CimMethod`, `cmd /c npm run dev`, cwd = workspace root) and read the **actual** port from `%TEMP%\it-dev.log` — never assume 5173/5174; `:5173` (different worktree, stale code) is forbidden for all probes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gates that MUST complete before ANY UI code is written.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Invoke the `/frontend-design` skill gate (Principle XII / FR-007) BEFORE any TSX edit — covers the F-09/F-10 slices; the F-11 slice is exempt (engine-diagnostic-only, no UI surface). Record the batch's design decisions as "no restyle, existing idiom, copy pinned by spec" (plan Constitution Check + research R3/R4): F-09 keeps the `settings-menu__hint` idiom (`styles.css:440`) with pinned default copy "Cloud sync works inside Telegram" (the gate may refine wording — probes pin the final string) and the `aria-describedby` → hint wiring; F-10 keeps the sketch-button idiom with stacked Copy-above-Close placement as the zero-CSS default (a row layout with exactly one new class `.settings-menu__row { display: flex; gap }` is the single allowed CSS exception if the gate picks it) and the transient label-swap "Copy"→"Copied" ~1.5s mechanism (a brief hint line would also satisfy the gate — requirement is truthful + transient either way). Also run the session-gate check per `.specify/extensions.yml` before the implement step

**Checkpoint**: Frontend-design gate cleared — user story implementation can begin (T004/T005 for F-11 would be exempt, but the gate runs once at implement start per plan).

---

## Phase 3: User Story 1 — A valid save round-trip is console-silent (Priority: P1) 🎯 MVP

**Goal**: The parser's durability step goes silent on the legitimately-absent case while warnings stay meaningful on real corruption — a fresh-save export→import round-trip logs 0 console warnings (FR-001, contract C1; the audit's hard gate, baseline: exactly 1 warning in the entire audit).

**Independent Test**: Quickstart P1 — fresh save → Settings → Export save → Close → Import → paste → Load with a console listener attached: warnings 1 → 0; then a hand-corrupted save still warns.

### Implementation for User Story 1

- [X] T004 [US1] F-11 — `src/engine/save/schema.ts:277-294` (`parsePickaxeDurability`): per research R1 + data-model.md §1 classification — hoist `const absent = raw === undefined;` at the guard (line 284) and keep the condition otherwise identical (`absent || raw === null || typeof raw !== "object" || Array.isArray(raw)`), but wrap the existing `console.warn` (lines 285-287) in `if (!absent)` — absent seeds silently, malformed non-object (`null`/`42`/`[]`/`"str"`) warns exactly as today with the same full seed. The seeding block (lines 288-293) and the per-entry parse/fallback loop (lines 295-314) are **untouched**; serialize (lines 540-544), `CURRENT_SAVE_VERSION` (line 38), the migration path, and all RNG/tick/resolver code get zero diff — diagnostic text only (FR-001/FR-006, contract C6). Update the doc comment (lines 271-276, currently "Absent or malformed … with a warn") with one sentence to match the new behavior — comments that lie are how the next bug starts (R1)

- [X] T005 [US1] F-11 CI check — `tests/unit/mining/save-migration-v19.test.ts`: add ONE absent-silence assertion per research R2, mirroring the scenario-4 idiom (lines 223-239): `createInitialMiningState(miningContent, NOW)` → `JSON.parse(JSON.stringify(serialize(fresh)))` → `delete raw.mine.pickaxeDurability` → `deserialize`, with `vi.spyOn(console, "warn")`, then assert (a) **zero** warns and (b) the seeded `pickaxeDurability` map carries full `durabilityMax` (via the already-imported `miningContent.pickaxes`) for every owned ∪ equipped id — data-model.md §1 "Absent" row. Place next to the scenario-4 current-version grace suite (same file; a new `it`/`describe`). Existing tests stay untouched — v16 malformed-side warn asserts (R1-verified as the only durability warn assertions) must remain green. **CI only — never run locally**; the live round-trip outcome is proven by T006's probe

### Verification for User Story 1

- [X] T006 [US1] Run the P1 probe (quickstart §3 P1, contract C1) against the fingerprint-verified server: (1) fresh page (clean localStorage), play nothing → Settings → Export save → capture the textarea code → Close → Import save → paste → Load, with `page.on("console")` attached **before** navigation and counting `msg.type() === "warning"` across the whole flow → warnings = **0** (baseline `audit-b.json → consoleWarnings`: exactly 1, `save: mine.pickaxeDurability missing/malformed; seeding full durability…`, at 18.2s); errors = 0; credits / owned tools / vein text identical to the pre-export snapshot (the audited "round-trip restored state" positive survives); (2) warnings stay meaningful — hand-corrupt the save (`pickaxeDurability` set to `42` via localStorage edit), reload, export→import → the warning fires again, seeded/clamped result unchanged (data-model.md §1 malformed rows). Then `npm run typecheck` + `npm run lint` green (T004/T005 are the diffs)

**Checkpoint**: US1 complete — the app's only console warning is gone; warnings fire only on real corruption.

---

## Phase 4: User Story 2 — The cloud-save row explains itself (Priority: P2)

**Goal**: Outside Telegram the disabled "Save to cloud" button carries a visible reason hint with pinned copy "Cloud sync works inside Telegram", bound as the button's accessible description — explain-not-hide, no restyle (FR-002, contract C2).

**Independent Test**: Quickstart P2 — desktop context (no Telegram stub) → Settings → hint visible under the disabled button + `aria-describedby` resolves to it; Telegram-simulated context → hint absent, row behaves as today.

### Implementation for User Story 2

- [X] T007 [US2] F-09 — `src/ui/App.tsx:341-351` (cloud-save row): per research R3 + data-model.md §2 matrix — (1) render under the disabled cloud button (after line 348): `{!tgId && <p id="cloud-sync-hint" className="settings-menu__hint">{final copy}</p>}` with the pinned default "Cloud sync works inside Telegram" (or the T003 gate's refined wording — probes pin the final string); (2) bind the button element (lines 341-346): `aria-describedby={!tgId ? "cloud-sync-hint" : undefined}` — one source of truth: the visible hint element IS the AT description, so face text and AT text cannot drift (FR-002 "must agree" is structural, not duplicated). The row is **never hidden** (explain-not-hide pinned by spec assumption). Mutual exclusivity is structural (R3): the existing "Synced {time}" hint (lines 349-351) renders only after a successful sync, which requires `tgId` — no extra guard. Untouched: button face (`cloudSyncing ? "Saving…" : "Save to cloud"`), `disabled={cloudSyncing || !tgId}` (line 345), `onClick` (line 344); `settings-menu__hint` class already exists (`styles.css:440`) — expected zero CSS diff

### Verification for User Story 2

- [X] T008 [US2] Run the P2 probe (quickstart §3 P2, contract C2) against the live server, two contexts: (1) **desktop (no stub)** → open Settings → assert the "Save to cloud" button is visible + disabled, the hint `#cloud-sync-hint` (`.settings-menu__hint`) renders under it with the pinned copy, and the button's `aria-describedby` === `cloud-sync-hint` with the referenced element's text equal to the visible hint (one source — data-model.md §2); (2) **Telegram-simulated** — `context.addInitScript` stubbing `window.Telegram.WebApp = { ready(){}, expand(){}, onEvent(){}, offEvent(){}, initDataUnsafe: { user: { id: 12345 } } }` **before load** (App.tsx:65-70 reads exactly this surface) → open Settings → the unavailable hint is **absent** and the button is enabled; mutual exclusivity — the unavailable hint and the "Synced" hint never co-render (assert by state inspection if the cloud endpoint is unreachable in the probe environment; with no account they structurally cannot, R3). Then `npm run typecheck` + `npm run lint` green (T007 is the diff)

**Checkpoint**: US2 complete — the dead control explains its environment limit; inside Telegram nothing changes.

---

## Phase 5: User Story 3 — One-click save-code copy (Priority: P3)

**Goal**: The export dialog offers a Copy button (pinned label) that puts the exact save code on the clipboard in one click, with transient truthful feedback — never a false success (FR-003, contracts C3 + C4).

**Independent Test**: Quickstart P3 — grant clipboard permissions → Settings → Export save → Copy → `navigator.clipboard.readText()` equals the textarea value character-for-character; failure path shows no "Copied".

### Implementation for User Story 3

- [X] T009 [US3] F-10 — `src/ui/App.tsx` export dialog: per research R4 + data-model.md §3 (~6 lines) — (1) `const [copied, setCopied] = useState(false);` next to the other dialog state (line 53 area); (2) `handleExport` (line 221) resets honest state: `setCopied(false)` before `setDialog({ kind: "export", code: store.exportSave() })` — a fresh dialog always starts honest; (3) inside the export dialog branch (lines 384-389), insert **above the existing Close button** (line 388): `<button type="button" className="settings-menu__item sketch-btn" onClick={() => { void navigator.clipboard.writeText(dialog.code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}>{copied ? "Copied" : "Copy"}</button>` — stacked placement, zero CSS (R4 default; if the T003 gate picked a row instead, exactly one new class is the ceiling). **Truthful by construction**: the label swaps only inside `.then()` — a rejected write (denied permission, non-secure context) leaves "Copy" showing; no false success is possible (FR-003, spec scenario 3). No timer cleanup (R4 ponytail ceiling: a stale timer on a closed dialog is a no-op state write on `App`, which never unmounts; upgrade path = clear on dialog change — mark with a `ponytail:` comment if kept, resolve in T015). Untouched: the readonly textarea + select-on-focus `onFocus` (line 387, keep-as-is), the Close button (line 388), all keyboard code — batch-1's focus-trap selector (`App.tsx:148-153`, `button:not([disabled])…`) includes the enabled Copy button automatically, Escape/backdrop contract unchanged. Platform clipboard API — no new dependency (ladder rung 4)

### Verification for User Story 3

- [X] T010 [US3] Run the P3 probe (quickstart §3 P3, contracts C3 + C4): `context.grantPermissions(["clipboard-read", "clipboard-write"])` → Settings → Export save → assert the **Copy** button exists above Close (stacked, `sketch-btn` idiom) → click → `navigator.clipboard.readText()` === the textarea value, character-for-character → the label reads "Copied" transiently and reverts to "Copy" (~1.5s) → Close still closes → textarea focus still selects (regression: click into the textarea, assert `selectionStart/End` span the value) → Tab from the textarea/Close reaches Copy inside the dialog (focus containment, contract C4). **Failure path**: new context **without** clipboard permissions (and the clipboard API made unavailable via init script if the permission grant alone still resolves) → click Copy → the label **never** reads "Copied" (no false success) and the select-on-focus path still works. Then `npm run typecheck` + `npm run lint` green (T009 is the diff)

**Checkpoint**: All three stories independently functional; SC-001…SC-003 met.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Batch-level no-regression gates, ledger, debt, and delivery. Depends on all user stories complete.

- [X] T011 Run the batch-1 no-regression rerun (FR-004, contract C5): re-run the `specs/043-ux-fixes/batch1/quickstart.md` probe suite verbatim against the post-batch-3 build (scripts were throwaway — reconstruct from the batch-1 artifacts) — (1) axe-core (CDN v4.10.2, exactly as audited) on all 7 screens + dialogs → **0 Serious** violations (color-contrast 0, aria-prohibited-attr 0); (2) 25-stop keyboard walk from a closed overlay → **0 `::HIDDEN-OVERLAY`** stops — the new hint `<p>` (not focusable) and the Copy button must add no phantom stops (contract C4); (3) Escape closes the topmost layer only; 4 Tabs inside the open overlay → 0 `::OUTSIDE-DIALOG`; (4) `--mut2` computed-style contrast ≥ 4.5:1 on both panel backgrounds

- [X] T012 Run the batch-2 no-regression rerun (FR-004, contract C5): re-run the `specs/043-ux-fixes/batch2/quickstart.md` probe suite verbatim — (1) shop rows at 0 credits: "Buy" disabled + "Need N cr" reason, never "Locked"; (2) wallet chip: visible text change on a ~5K backpack sale at ~1M scale (`formatDecimal(credits, 3)`); (3) miner-sell: plain "Sell" below 1 cr (never "+0 cr"), "Sell · +N cr" at ≥ 1; (4) Resurvey on a fresh save: disabled reason ("Vein healthy" / "Need N cr"). Batch 3 touches the same shell file (`App.tsx`) — the top-bar chips and screen components batch 2 fixed must not move

- [X] T013 Run the P6 global guards (quickstart §3 P6, contracts C5/C6): (1) console — zero errors and **no new warnings** anywhere else during the P1–P3 runs (the P1 listener covers all three flows); (2) perf spot-check — LCP ≤ 4.0s, CLS ≤ 0.25 (audit baselines 0.30s / 0.0005 — the fixes add one `<p>` and one button; nothing should move); (3) diff audit — only `src/ui/App.tsx`, `src/engine/save/schema.ts`, `tests/unit/mining/save-migration-v19.test.ts` changed (+ this batch's docs); no CSS diff expected (stacked default, R4 — a row layout would be exactly one new class, the ceiling); `CURRENT_SAVE_VERSION` stays 19 (`schema.ts:38`), serialize untouched, migration path untouched; (4) keep-as-is spot checks (FR-005, audit report §Keep-as-is): palette/visual identity, pill nav, hit-based mining, tooltip system, Furnace/Research disabled copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, focus-visible outlines, reduced motion, admin panel, performance profile

- [X] T014 Update the Feature Ledger `.specify/memory/roadmap.md`: batch 3 shipped (F-09..F-11), decision-log entries (F-11 = parser-side guard split, absent silent / malformed warns, + one v19 absent-silence CI check; F-09 = `aria-describedby` → single-source hint element, pinned copy; F-10 = promise-`.then()`-only label swap, stacked placement, zero CSS), probe verdicts P1–P6, SC-001…SC-006 status

- [X] T015 Run `/ponytail-debt` and resolve any `ponytail:` comments introduced by T004/T009 — the only expected one is the R4 stale-timer ceiling on the Copy feedback timeout (remove the comment or take the documented upgrade path, clear-on-dialog-change)

- [ ] T016 Commit all changes on `HOT5/043-ux-fixes` (message e.g. `043: implement — batch 3 settings & dialog polish`, trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`), push the branch. **No PR** without owner approval. Do NOT start the next batch chat (batch 4 — onboarding, visual & hygiene) — the coordinator does

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 (server check needs the workspace confirmed); no code dependencies
- **Foundational (Phase 2)**: T003 after T001 — **BLOCKS all user story implementation** (Principle XII gate before any TSX edit; F-11's T004/T005 are exempt from the gate's content but the gate runs once at implement start per plan)
- **US1 (Phase 3)**: after T003 (exempt slice — could start immediately, but single-worker sequentiality keeps one order). T004 → T005 → T006 (parser fix → CI check → probe + gates)
- **US2 (Phase 4)**: after T003. T007 → T008. Cloud-row region of `App.tsx` — disjoint from US3's dialog region, but same file → sequential
- **US3 (Phase 5)**: after T003. T009 → T010. Same shell file as US2 (`App.tsx`) — strictly after T007/T008
- **Polish (Phase 6)**: after all stories complete — T011/T012/T013 need all three diffs on the live server; T014 → T015 → T016 sequential

### Execution Order

Strictly sequential (single active chat/worker — owner rule): T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012 → T013 → T014 → T015 → T016. This matches the plan's work order (F-11 → F-09 → F-10 by spec priority). Each story phase is a self-contained, independently verifiable increment — stopping after any checkpoint leaves a shippable state (the earlier stories' probes stay green).

### User Story Dependencies

- **US1 (P1)**: independent — `schema.ts` + one test file; no UI surface, frontend-design gate exempt; MVP (flips the audit's only-console-warning baseline alone, the batch's hard gate)
- **US2 (P2)**: independent code path — the settings-menu cloud row in `App.tsx`; shares the file with US3 but touches a different region (lines 341-351 vs 384-389 + state at 53/221); no probe coupling
- **US3 (P3)**: independent code path — the export-dialog branch + one transient state flag in `App.tsx`; benefits from nothing in US1/US2; its probe reuses the same Settings → Export navigation as P1's flow (probe convenience only, no code coupling)

### Parallel Opportunities

None in practice: single active worker/chat (owner rule) and the implement step runs one session. The [P] markers are therefore omitted. US1's files (`schema.ts`, `save-migration-v19.test.ts`) are disjoint from US2/US3's `App.tsx`, so a multi-worker split would be safe if ever needed — but US2 and US3 both edit `App.tsx` and must stay sequential even then.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001–T002: workspace + fingerprint-verified server ready
2. T003: frontend-design gate cleared (F-09/F-10 slices)
3. T004–T005: parser guard split + CI absent-silence check
4. T006: P1 probe green
5. **STOP and VALIDATE**: US1 alone flips the audit's only console warning — the batch's hard gate, warnings mean something real again

### Incremental Delivery

1. Setup + Foundational → gates ready
2. US1 → P1 green → round-trip is console-silent, warnings stay meaningful (SC-001, MVP!)
3. US2 → P2 green → the dead cloud control explains itself (SC-002)
4. US3 → P3 green → save-code recovery is one click (SC-003)
5. Polish → batch-1 + batch-2 reruns + global guards (SC-004/SC-005), ledger, debt, commit+push (SC-006)

### Commit Cadence

Commit once after Phase 6 (T016) — the batch is ~25 lines across 3 files; splitting adds no reviewability. The post-implement `speckit.git.commit-push` hook (forced auto-run) covers the same commit.

---

## Notes

- All tasks start **unchecked** — checking happens only as the implement step completes them
- Contract mapping: T004/T005/T006 → C1 + C6; T007/T008 → C2; T009/T010 → C3 + C4; T011/T012 → C5; T013 → C5 + C6. FR mapping: FR-001→US1, FR-002→US2, FR-003→US3, FR-004→T011/T012, FR-005→T013, FR-006→T004/T013, FR-007→T003
- data-model.md citations: T004 → §1 (parse classification — absent/malformed/well-formed rows), T005 → §1 "Absent" row (zero warns + full seed), T007 → §2 (cloud-row state matrix incl. `aria-describedby` column), T009 → §3 (copy-control state matrix + dialog layout order)
- Every probe is a before/after flip of a recorded baseline in `docs/ux-audit/evidence/audit-b.json` (`consoleWarnings` — the only warning, at 18.2s); the audit report `docs/ux-audit/report.md` §Quick wins / §Improvement proposals documents each finding's smallest patch
- Probe scripts are throwaway (never committed — batch-1/batch-2 precedent); screenshots last resort only (max two, sub-agent, text verdict)
- Watch items for the implement step: (1) T005's check must not perturb the existing scenario-4 tests (spy restore in `finally`, same idiom); (2) T009's stale-timer ceiling is the one intentional `ponytail:` candidate; (3) T011's 25-stop walk must not gain phantom stops from the new hint/Copy button; (4) T013's diff audit must show no CSS change unless the T003 gate picked the row layout