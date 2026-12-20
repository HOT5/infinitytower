---

description: "Task list for UX Fixes Batch 1 — Accessibility Hard Gates (043)"
---

# Tasks: UX Fixes Batch 1 — Accessibility Hard Gates

**Input**: Design documents from `specs/043-ux-fixes/` (plan.md, spec.md, research.md, data-model.md, contracts/ui-a11y-contract.md, quickstart.md)

**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: No new unit/integration test tasks — owner policy is CI-only test runs. Verification is the Playwright probe set from quickstart.md (P1–P5) against the live dev server; every probe is a before/after flip of a recorded baseline in `docs/ux-audit/evidence/audit-b.json`.

**Organization**: Tasks grouped by user story (US1 contrast token, US2 keyboard access, US3 undiscovered tiles) so each is independently implemented and independently verified.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)
- Exact file paths in every task

## Standing Rules (apply to every task)

- **npm only** (owner rule) — never pnpm; leave the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` alone, never commit them
- **No local test runs** — CI only; Playwright probes are the verification
- **Dev server only WMI-detached** (`Invoke-CimMethod` per quickstart.md §1); never kill a server the owner may be running
- **No screenshots** — programmatic probes first; screenshots last resort (max two, via sub-agent, text verdict)
- **Minimal contained diffs** — the owner likes the current design; every keep-as-is element in the audit report §Keep-as-is is untouched (FR-007)
- **Commit trailer**: `Co-Authored-By: Claude Code <noreply@anthropic.com>`; **no PR** without owner approval
- **One active chat/worker at a time** — tasks execute sequentially in this single implement session
- Ponytail minimalism (Principle X): every patch is the documented smallest one from the audit report / research.md

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace and dev-server readiness. No repo code changes yet.

- [X] T001 Confirm workspace state: branch `HOT5/043-ux-fixes` at commit `bf756b8` (pull if behind); `node_modules` present — if missing run `npm install` (npm only; ignore the untracked pnpm files, never commit them)
- [X] T002 Start the dev server WMI-detached per quickstart.md §1 (`cmd /c npm run dev`, cwd = workspace root, log `%TEMP%\it-dev.log`) and confirm `http://localhost:5173/` responds; if a server is already running, reuse it — do not kill/restart

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gates that MUST complete before ANY UI code is written.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T003 Invoke the `/frontend-design` skill gate (Principle XII / FR-009) BEFORE any CSS/TSX edit, recording the batch's design decisions as "no restyle": F-03 is same grey family one step lighter (`--mut2` token only), F-01/F-02 keep the existing overlay visuals and close-button focus-restore idiom, F-04 changes no rendering. Also run the session-gate check per `.specify/extensions.yml` before the implement step

**Checkpoint**: Frontend-design gate cleared — user story implementation can begin.

---

## Phase 3: User Story 1 — Read every label in dim light (Priority: P1) 🎯 MVP

**Goal**: One `--mut2` token change clears all 57 axe Serious `color-contrast` violations app-wide (FR-004, contract C3).

**Independent Test**: Computed-style contrast probe on flagged selectors (≥ 4.5:1 on all four backgrounds) + axe-core rerun on all 7 screens (0 `color-contrast` Serious) — quickstart P3.

### Implementation for User Story 1

- [X] T004 [US1] Change the muted token at `src/ui/styles.css:26`: `--mut2: #6b7385` → `--mut2: #828a9c` — single definition site, no hardcoded copies (verified: `grep 6b7385 src/ tests/` hits only this line). Per data-model.md E4: `--mut2` before `#6b7385` (3.59:1 panel / 3.31:1 raised) → after `#828a9c` (4.92:1 panel / 4.54:1 raised / 5.37:1 menu / 5.61:1 page bg); `--mut` (`styles.css:25`, unchanged) stays lighter on every background — hierarchy preserved. Token-only fix: no per-rule overrides, no rarity-color changes (research.md R3)

### Verification for User Story 1

- [X] T005 [US1] Run the computed-style contrast probe (quickstart P3.2–P3.3): for `.wallet-chip__label`, `.eyebrow`, `.eq-ladder-card__meta`, `.vein-channel__sub`, header labels — resolve `getComputedStyle` color + nearest opaque background ancestor, compute WCAG ratio; expect ≥ 4.5:1 on panel `#181c25`, raised `#1e232e`, menu `#10131a`, page `#0b0d12`; plus hierarchy check `--mut` lighter than `--mut2` on all four backgrounds
- [X] T006 [US1] Run axe-core (CDN v4.10.2, same version as audited) on all 7 screens + both dialogs (quickstart P3.1): expect 0 `color-contrast` Serious violations (baseline 57: mine ×16, equipment ×15, research ×9, market ×6, furnace ×6, shop ×3, inventory ×2); Critical stays 0

**Checkpoint**: US1 complete — every flagged label legible app-wide; the primary hard-gate cause cleared on its own.

---

## Phase 4: User Story 2 — Keyboard access without a void (Priority: P1)

**Goal**: Closed overlay drops out of the tab order (F-01, FR-001/contract C1) and the settings overlay/dialogs behave like real modals — Escape closes topmost only, Tab contained, autofocus in, focus restored on close (F-02, FR-002/FR-003/contract C2).

**Independent Test**: Replay the audit's 25-stop Tab walk + Escape/focus-trap/autofocus/restore probes (quickstart P1, P2) against the live app.

### Implementation for User Story 2

Plan order within the batch: F-01 (CSS, two lines) before F-02 (the only multi-behavior diff, ~25 lines).

- [X] T007 [US2] F-01 — `src/ui/styles.css` overlay tab-order fix (lines 360-377, distinct region from T004's line 26): add `visibility: hidden` to `.settings-overlay`, `visibility: visible` to `.settings-overlay--open`, and extend the existing transition to `transition: opacity 0.2s ease, visibility 0.2s ease` so the fade-out is not clipped (research.md R1; FR-006 holds by construction under the global reduced-motion 0.001ms rule at `styles.css:91-99`). Verify no child rule re-declares `visibility`; the dialog block's always-open `.settings-overlay--open` element is unaffected
- [X] T008 [US2] F-02 — `src/ui/App.tsx` modal keyboard effect (~25 lines, single file, no new dependency): one `useEffect` keyed on `[settingsOpen, dialog]` attaching a `document`-level `keydown` listener while any layer is open, per research.md R2 and data-model.md E1–E3. Per data-model.md E3: focusable set = `button:not([disabled]), input:not([disabled]), textarea, select` in DOM order within the topmost layer (`dialog ? E2 element : settingsOpen ? E1 element : none`). Implement: (1) Escape closes topmost only — `dialog` → `setDialog(null)`, else `setSettingsOpen(false)`; (2) Tab/Shift+Tab wrap within the layer, `preventDefault()` only at wrap points; (3) autofocus first focusable on open, skipped when `document.activeElement` is already inside the layer (stacked-dialog graceful-close guard); confirm dialog's autofocus target is its Cancel button (`.settings-menu__close`), never "Yes, reset"; (4) cleanup restores `prev` focus if still connected — reproduces the existing gear-restore idiom at `App.tsx:291` for Escape-close without forking a pattern (line 291 stays untouched). Add refs to the settings-overlay element (`App.tsx:244-251`) and dialog element (`App.tsx:294-328`) per data-model.md E1/E2 — refs are the only new JSX surface. Reuse hooks already imported at `App.tsx:1`; no focus-trap library (ponytail rung 4)

### Verification for User Story 2

- [X] T009 [US2] Run the keyboard probes (quickstart P1 + P2) against the live dev server: (P1) 25-stop Tab walk from page body → 0 `::HIDDEN-OVERLAY` stops (baseline 6); (P2.1) gear click → focus inside overlay; (P2.2) Escape → overlay closed (baseline `escapeClosesSettings.closed = false` flips to true); (P2.3) reopen + 4 Tabs → 0 `::OUTSIDE-DIALOG` stops (baseline 4); (P2.4) stacked export dialog + Escape → dialog closed, overlay still open, focus on a settings-menu control; (P2.5) Escape-close overlay → focus on gear button; (P2.6) regressions: backdrop-click close (baseline `true`), tooltip keyboard reveal opacity = 1 (baseline `evidence.tooltipKeyboard`); (P2.7) `prefers-reduced-motion: reduce` emulation → closed overlay still non-tabbable, computed transition durations ~0. Then `npm run typecheck` + `npm run lint` green (T008 is the TSX diff)

**Checkpoint**: US2 complete — phantom tab stops gone, modal keyboard contract restored; SC-002/SC-003 met.

---

## Phase 5: User Story 3 — Undiscovered ore tiles are announced (Priority: P2)

**Goal**: Undiscovered-ore tiles expose their "Undiscovered ore" accessible name through a mechanism axe accepts — 49 `aria-prohibited-attr` Serious nodes cleared (FR-005, contract C4).

**Independent Test**: axe-core on Inventory with < 49 ore types discovered → 0 `aria-prohibited-attr` violations; accessible-name probe on one tile (quickstart P4).

### Implementation for User Story 3

- [X] T010 [US3] F-04 — `src/ui/components/Inventory.tsx:232`: add `role="img"` to the undiscovered-tile span (`<span class="inv-card inv-card--undiscovered">` wrapping `OreIcon`), keeping its existing `aria-label="Undiscovered ore"`. Per data-model.md E5: `role` `"img"` is the only change — makes `aria-label` a permitted attribute; visuals unchanged (role does not affect rendering); discovered tiles and the section-level `aria-label="Undiscovered ores"` (`Inventory.tsx:225`) untouched; change stays inside the `undiscovered.length > 0` strip only (research.md R4)

### Verification for User Story 3

- [X] T011 [US3] Run the tile probe (quickstart P4): fresh save (< 49 ore types) → Inventory → axe-core reports 0 `aria-prohibited-attr` Serious (baseline ×49); accessible-name probe on one tile reports "Undiscovered ore"; tile rendering unchanged (same class, same OreIcon)

**Checkpoint**: All three stories independently functional; axe Serious app-wide = 0 (with T006 + T011) → SC-001.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Batch-level gates, ledger, debt, and delivery. Depends on all user stories complete.

- [X] T012 Run the full probe suite end-to-end once (quickstart P1–P5 in one pass, including P5 global guards: 0 console errors/warnings, 0 page errors, 0 network 5xx/404; perf LCP ≤ 4.0s / CLS ≤ 0.25 / INP ≤ 500ms vs baseline 0.30s / 0.0005 / 32ms; keep-as-is spot checks: UI-size preset scaling, export select-on-focus, pill nav `aria-current` unchanged) and confirm the hard-gate flip: 0 axe Serious nodes app-wide, 0 hidden-overlay tab stops (SC-007); `npm run typecheck` + `npm run lint` green on the final tree
- [X] T013 Update the Feature Ledger `.specify/memory/roadmap.md`: batch 1 shipped (F-01..F-04), decision log entries, hard-gate verdict flip
- [X] T014 Run `/ponytail-debt` and resolve any `ponytail:` comments introduced by T004/T007/T008/T010 (all are documented-smallest-patch edits; expect zero or trivial resolutions)
- [X] T015 Commit all changes on `HOT5/043-ux-fixes` (message e.g. `043: implement — batch 1 accessibility hard gates`, trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`), push the branch. **No PR** without owner approval. Do NOT start the next batch chat — the coordinator does

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 (server needs deps installed); no code dependencies
- **Foundational (Phase 2)**: T003 after T002 — **BLOCKS all user story implementation** (Principle XII gate before any UI code)
- **US1 (Phase 3)**: after T003. T004 → T005 → T006 (edit → probe → axe rerun)
- **US2 (Phase 4)**: after T003. T007 → T008 → T009. No dependency on US1/US3 (different concern), but T007 and T004 both touch `styles.css` in distinct regions — sequential execution keeps the diff clean (single-worker rule anyway)
- **US3 (Phase 5)**: after T003. Fully independent of US1/US2 (different file, different concern)
- **Polish (Phase 6)**: after all stories complete

### Plan's Recommended Batch Order

research/plan order is **F-03 → F-01 → F-04 → F-02** (cheapest/most-isolated first; F-02's effect is the only multi-behavior diff and goes last). Mapped onto story phases: T004 (US1) → T007 (US2/F-01) → T010 (US3/F-04) → T008 (US2/F-02). Story phases remain the organizing structure for verification; executing T010's edit between T007 and T008 is allowed and preserves independent verifiability (T011's probe does not depend on F-02). If executing strictly phase-by-phase instead (US1 → US2 → US3), outcomes are identical — both orders satisfy every FR/SC.

### User Story Dependencies

- **US1 (P1)**: independent — token change alone clears all 57 contrast violations (MVP)
- **US2 (P1)**: independent of US1/US3 — F-01 (CSS) and F-02 (JS) compose but neither depends on the other's implementation (research R2)
- **US3 (P2)**: fully independent — Inventory strip only

### Parallel Opportunities

None in practice: single active worker/chat (owner rule) and T004/T007 share `src/ui/styles.css`. The [P] markers are therefore omitted; tasks run sequentially in the order above.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001–T002: workspace + dev server ready
2. T003: frontend-design gate cleared
3. T004: `--mut2` token change
4. T005–T006: contrast probes green
5. **STOP and VALIDATE**: US1 alone already clears the audit's primary hard-gate cause (57 contrast nodes)

### Incremental Delivery

1. Setup + Foundational → gates ready
2. US1 → probes green → labels legible app-wide (MVP!)
3. US2 → probes green → keyboard contract restored (SC-002/SC-003)
4. US3 → probes green → tiles announced (SC-001 complete)
5. Polish → full-suite confirmation, ledger, debt, commit+push

### Commit Cadence

Commit once after Phase 6 (T015) — the batch is ~30 lines across 3 files; splitting adds no reviewability. The post-implement `speckit.git.commit-push` hook (forced auto-run) covers the same commit.

---

## Notes

- All tasks start **unchecked** — checking happens only as the implement step completes them
- Every probe is a before/after flip of a recorded baseline in `docs/ux-audit/evidence/audit-b.json`; the audit report `docs/ux-audit/report.md` documents each finding's smallest patch
- data-model.md field citations: T004 → E4 (`--mut2`, `--mut`), T008 → E1/E2/E3 (overlay/dialog elements, focusable set, autofocus targets), T010 → E5 (`role`)
- FR-008 invariant: zero diff under `src/engine/`, `src/content/`, `src/state/` — if a task seems to need one, stop and re-read the plan
- Screenshots: last resort only (max two, sub-agent, text verdict) — programmatic probes first