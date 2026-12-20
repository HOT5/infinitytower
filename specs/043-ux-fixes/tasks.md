---

description: "Task list for UX Fixes Batch 2 — Feedback & Copy Accuracy (043)"
---

# Tasks: UX Fixes Batch 2 — Feedback & Copy Accuracy

**Input**: Design documents from `specs/043-ux-fixes/` (plan.md, spec.md, research.md, data-model.md, contracts/ui-feedback-contract.md, quickstart.md) + batch-1 artifacts under `specs/043-ux-fixes/batch1/` + audit baselines `docs/ux-audit/evidence/audit-a.json` / `audit-b.json`

**Prerequisites**: plan.md ✅ (commit `4d078a1`), spec.md ✅ (commit `33a7655`), research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅

**Tests**: No new unit/integration test tasks — owner policy is CI-only test runs, and research verified zero existing tests assert the touched strings (no shop-row labels, resurvey sub-labels, miner-sell strings, or Credits-chip assertions; `format.test.ts` tests untouched `format.ts`; `ResearchScreen.test.tsx` asserts the RP chip "25" — untouched per R2). **Zero test-file edits.** Verification is the Playwright probe set from quickstart.md (P1–P6) against the live dev server; every probe flips a recorded audit baseline.

**Organization**: Tasks grouped by user story (US1 shop labels P1, US2 wallet precision P2, US3 sell promise P2, US4 resurvey reason P3) so each is independently implemented and independently verified. Work order = spec priority = plan order: F-05 → F-06 → F-07 → F-08, one file per finding, four disjoint files.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths in every task

## Standing Rules (apply to every task)

- **npm only** (owner rule) — never pnpm; leave the untracked `pnpm-lock.yaml` / `pnpm-workspace.yaml` alone, never commit them
- **No local test runs** — CI only; Playwright probes are the verification
- **Dev server :5174 only** — fingerprint-verify per quickstart.md §1 (`--mut2: #848c9e`); `:5173` serves a different worktree with stale code and is **forbidden**; spawn WMI-detached only as fallback and read the actual port from `%TEMP%\it-dev.log`; never kill a server the owner may be running
- **No screenshots** — programmatic probes first; screenshots last resort (max two, via sub-agent, text verdict)
- **Minimal contained diffs** — the owner likes the current design; every keep-as-is element in the audit report §Keep-as-is is untouched (FR-006); zero diff under `src/engine/`, `src/content/`, `src/state/` (FR-007); save schema stays v19
- **Commit trailer**: `Co-Authored-By: Claude Code <noreply@anthropic.com>`; **no PR** without owner approval
- **One active chat/worker at a time** — tasks execute sequentially in this single implement session
- Ponytail minimalism (Principle X): every patch is the documented smallest one from the audit report / research.md (R1–R4)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Workspace and dev-server readiness. No repo code changes yet.

- [ ] T001 Confirm workspace state: branch `HOT5/043-ux-fixes` at or past commit `4d078a1` (`git fetch --all --prune`; pull if behind); `node_modules` present — if missing run `npm install` (npm only; ignore the untracked pnpm files, never commit them)
- [ ] T002 Fingerprint-verify the dev server per quickstart.md §1: fetch `http://localhost:5174/src/ui/styles.css` and confirm `--mut2` is `#848c9e` (this worktree). If :5174 is down or mismatches, spawn WMI-detached (`Invoke-CimMethod`, `cmd /c npm run dev`, cwd = workspace root) and read the **actual** port from `%TEMP%\it-dev.log` — never assume 5173/5174; `:5173` (fingerprint `#6b7385`, different worktree) is forbidden for all probes

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution gates that MUST complete before ANY UI code is written.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T003 Invoke the `/frontend-design` skill gate (Principle XII / FR-008) BEFORE any TSX edit, recording the batch's design decisions as "no restyle, existing idiom, copy pinned by spec": F-05 keeps the disabled `shop-row__buy--no` styling and row `.tip` tooltip system, reason in `aria-label` only; F-06 changes the number string only (layout/icon/styling untouched); F-07 keeps both button and hint styling, only string content changes; F-08 keeps `mine-refresh--${reason}` class hooks and `--ready` gold styling. Pinned copy defaults ("Buy", "Need N cr", "Sell", "Vein healthy") may be refined by the gate — the probes pin the final strings. Also run the session-gate check per `.specify/extensions.yml` before the implement step

**Checkpoint**: Frontend-design gate cleared — user story implementation can begin.

---

## Phase 3: User Story 1 — The Shop never lies about locks (Priority: P1) 🎯 MVP

**Goal**: An available-but-unaffordable rig row reads "Buy" (disabled) with its real shortfall condition in the accessible name — "Locked" disappears from every prereq-satisfied row (FR-001, contract C1).

**Independent Test**: Quickstart P1 — fresh save → Shop → flip `audit-a.json → evidence.shop.rows` (all 4 rows `buyText: "Locked"` → 1 × "Buy" + 3 × "Locked").

### Implementation for User Story 1

- [ ] T004 [US1] F-05 — `src/ui/screens/ShopScreen.tsx:53-61` (the available branch only): per data-model.md §1 label projection and research R1 — (1) button face `{canBuy ? "Buy" : "Locked"}` (line 60) → always `Buy`; (2) `aria-label` (line 58) becomes `Buy ${tier.displayName}: Need ${formatInt(tier.cost.sub(state.mine.credits))} cr` when `!canBuy`, keeping `Buy ${tier.displayName}` when affordable (Furnace idiom `FurnaceScreen.tsx:251`; shortfall = cost − credits, mirroring `ResearchScreen.tsx:63`). Untouched: the `isLocked` branch (lines 48-51) keeps "Locked"; the owned span keeps "Owned"; `disabled={!canBuy}` and the `--ok`/`--no` class swap unchanged; **no `title` attribute** (row `.tip` hover stays the single tooltip system — FR-006); face carries no reason text (nowrap/ellipsis `styles.css:2245`). `formatInt` already imported (line 4)

### Verification for User Story 1

- [ ] T005 [US1] Run the P1 probe (quickstart §3 P1) against the fingerprint-verified server: (1) fresh save → Shop → Crawler Drone row (no prereq, 50 cr, wallet 0): face "Buy", `disabled = true`, `aria-label` "Buy Crawler Drone: Need 50 cr" (baseline `shop.rows[0]`: `buyText: "Locked"`); (2) rows 1-3 (Mining Bot, Industrial Rig, Quantum Array) still "Locked" disabled — 1 × "Buy" + 3 × "Locked"; (3) Admin +100 credits → buy Crawler → wallet 50 → Mining Bot row face "Buy" disabled, aria "Buy Mining Bot: Need 450 cr" (500 − 50; layered conditions resolve prereq-first, contract C1.3); (4) ≥ 500 cr → Mining Bot enabled gold `--ok`, click → purchases → "Owned"; (5) structural guards: no `title` attribute on any `.shop-row__buy` button. Then `npm run typecheck` + `npm run lint` green (T004 is the TSX diff)

**Checkpoint**: US1 complete — the first-purchase mislabel is gone; genuine locks keep theirs.

---

## Phase 4: User Story 2 — Earnings visibly land in the wallet (Priority: P2)

**Goal**: The Credits chip visibly changes on a ~5K sale at ~1M scale — the audit's exact reproduction flips (FR-002, contract C2).

**Independent Test**: Quickstart P2 — admin-grant ~1M credits → sell a ~2–8K backpack → chip text differs from "1M" (baseline `audit-a.json → evidence.sellAll`: `before: "1M", after: "1M"`).

### Implementation for User Story 2

- [ ] T006 [US2] F-06 — `src/ui/App.tsx:270`: `formatInt(state.mine.credits)` → `formatDecimal(state.mine.credits, 3)` and add `formatDecimal` to the existing import at `App.tsx:5` (idiom: `FurnaceScreen.tsx:12` — `import { formatDecimal, formatInt } from "../../lib/format"`). **3 decimals** per research R2 measured decision (the audit-suggested 2 fails the 1.005M boundary: double 1.005 = 1.00499999… → `toFixed(2)` = "1.00" → "1M"; 3 passes with margin). `src/lib/format.ts` **untouched** — the `decimals` parameter already exists. The RP/Research chip (`App.tsx:279`) stays `formatInt` (R2: extension measured non-consistent — "3K" vs "2.5K" at 2500 — never flagged, CI-asserted "25")

### Verification for User Story 2

- [ ] T007 [US2] Run the P2 probe (quickstart §3 P2): (1) integer regression — fresh save → Admin +10k → chip reads "10K" (exact integers render identically; spot-check 5000 → "5K", 100000 → "100K", never "5.00K"); (2) audit reproduction flip — `localStorage.clear()` + reload → Admin +1M → chip "1M" → grant ore until backpack value is ~2–8K cr (ore +100 grants of a cheap tier-1 ore; margin per R2) → Inventory → sell everything → chip text **differs from "1M"** (at ~5K gain reads "1.005M"); (3) no "NaN"/"Infinity" in chip text at any tested magnitude; (4) `.wallet-chips` does not wrap/overflow at 1280×720 (chips `flex-shrink: 0`, `styles.css:292-297`); label/icon/class names unchanged; (5) RP chip unchanged

**Checkpoint**: US2 complete — the primary reward-feedback channel never silently drops an earn.

---

## Phase 5: User Story 3 — The Sell button never promises zero (Priority: P2)

**Goal**: While accumulated backpack value is in (0, 1) cr the miner's Sell button shows a plain "Sell" with a number-free hint — no "+0 cr" promise in face or tooltip; selling is never blocked (FR-003, contract C3).

**Independent Test**: Quickstart P3 — admin-grant a Crawler → assign the active shaft → poll the accumulation window: no "+0" anywhere in face/tooltip (baseline `audit-b.json → evidence.minerSellProbe`: `assignedText: "Sell · +0 cr"`).

### Implementation for User Story 3

- [ ] T008 [US3] F-07 — `src/ui/components/AutoMinerCard.tsx:37-42, 68`: per data-model.md §3 and research R3 — add one Boolean `const showPayout = sellValue.gte(1)` next to `canSell` (line 37); button face (line 68) becomes `canSell && showPayout ? \`Sell · +${formatInt(sellValue)} cr\` : "Sell"`; the `sellHint` chain (lines 38-42) gains one branch: empty → "Robot backpack is empty" (unchanged), full → "Backpack full — sell to resume the robot" (unchanged), `showPayout` → `Sell ${tier.displayName}'s ore for ${formatInt(sellValue)} cr` (unchanged), else → `Sell ${tier.displayName}'s ore` (**no number — new**). `canSell` stays `sellValue.gt(ZERO)` — **never gate the sell** (R3: the audit's `formatInt !== "0"` guard is rejected, measured over-promise at [0.5, 1); full-backpack recovery holds by construction). One shared gate feeds label + hint so they agree at every instant (spec edge case); `title`/`aria-label` already share `sellHint` (lines 64-65)

### Verification for User Story 3

- [ ] T009 [US3] Run the P3 probe (quickstart §3 P3): setup fresh save → Admin → grant Crawler → Mine → pick the active shaft in the `eq-miner__shaft-select` (`AutoMinerCard.tsx:91`, `assignMinerShaft`). (1) Fresh (before assignment): disabled "Sell" (baseline `minerSellProbe.freshText/freshDisabled`); (2) sub-credit window ≈ first 2–13 s post-assignment (R3 measured): poll the button every ~200 ms for ~20 s recording every distinct text — while `minerBackpackValue ∈ (0, 1)` the face contains **no "+0"** and `title`/`aria-label` promise no number ("Sell Crawler Drone's ore"); (3) once value ≥ 1 cr the face flips to "Sell · +N cr" with N ≥ 1 and the button enables; clicking sells and credits gain exactly the Decimal value; (4) never-blocked invariant: diff inspection — the disabled gate stays `sellValue.gt(ZERO)`, the new `showPayout` feeds label + hint only

**Checkpoint**: US3 complete — no CTA ever promises nothing.

---

## Phase 6: User Story 4 — Resurvey explains why it is disabled (Priority: P3)

**Goal**: The disabled Resurvey sub-label mirrors the existing `selectRefreshQuote` reason — "Vein healthy" on a fresh save, "Need N cr" on an unaffordable paid refresh — with the aria-label mirroring it (FR-004, contract C4).

**Independent Test**: Quickstart P4 — fresh save → Mine → sub-label "Vein healthy" (baseline `audit-a.json → evidence.mine_initial`: `resurveyLabel: "ResurveyFree"`, bare cost); the paid-shaft case reaches live via Iron Shafts + wood-pickaxe ineligibility (deterministic, R4).

### Implementation for User Story 4

- [ ] T010 [US4] F-08 — `src/ui/screens/MineScreen.tsx:164-173` (inline expressions, no helper extraction, no engine change): per data-model.md §4 and research R4 — the sub-label `<span>` (line 172) branches on `refreshQuote.reason`: `ready` → cost as today ("Free" when 0, else "{formatInt(cost)} cr"); `not-depleted` → **"Vein healthy"**; `insufficient-funds` → **"Need {formatInt(refreshQuote.cost.sub(state.mine.credits))} cr"** (Furnace shortfall idiom); `unknown-mine` → falls through to the cost branch (today's behavior — unreachable in normal UI). The `aria-label` (line 169) mirrors: "Resurvey mine" when ready/unknown, "Resurvey mine: {reason copy}" otherwise (required — `aria-label` replaces button content for assistive tech, R4). Untouched: `mine-refresh--${refreshQuote.reason}` class hooks (line 166, incl. the `--insufficient-funds` danger tint `styles.css:1518`), `disabled={!refreshQuote.canRefresh}`, onClick. `formatInt` already imported (line 11)

### Verification for User Story 4

- [ ] T011 [US4] Run the P4 probe (quickstart §3 P4 — deterministic live route, R4: all tier-2 vein materials have hardness ≥ 3 > wood pickaxe's 2 → Iron Shafts read depleted regardless of vein spawn; `computeRefreshCost` is content-only math, deterministic): (1) fresh save → Mine → resurvey sub-label reads "Vein healthy", disabled, `aria-label` "Resurvey mine: Vein healthy" (baseline `mine_initial`: bare "Free"); (2) Admin → "Unlock all" → select **Iron Shafts** → sub-label "Need {N} cr" with N = cost − 0 credits (N = 75), disabled, `--insufficient-funds` class unchanged, aria mirrors; (3) Admin +1M → sub-label reads the cost ("75 cr"), button **enabled**, `--ready` gold class unchanged, `aria-label` "Resurvey mine"; (4) class hooks and enabled/disabled semantics untouched (data source `selectRefreshQuote` unchanged — zero diff under `src/state/`, `src/engine/`)

**Checkpoint**: All four stories independently functional; SC-001…SC-004 met.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Batch-level gates, ledger, debt, and delivery. Depends on all user stories complete.

- [ ] T012 Run the batch-1 no-regression rerun (FR-005, contract C5): re-run `specs/043-ux-fixes/batch1/quickstart.md` P1–P5 verbatim against the post-batch-2 build — all green: P1 25-stop keyboard walk → 0 hidden-overlay stops; P2 Escape/focus-trap/autofocus + backdrop/tooltip/reduced-motion; P3 axe-core (CDN v4.10.2, exactly as audited) on all 7 screens + dialogs → 0 Serious (color-contrast 0, aria-prohibited-attr 0), computed contrast ≥ 4.5:1, `--mut2` hierarchy intact; P4 undiscovered-tile aria probe → 0 violations; P5 global guards. Batch 2's only top-bar touch is the chip number string (C2.4 — no layout change), so no batch-1-flagged node may move
- [ ] T013 Run the P6 global guards (quickstart §3 P6, contract C6): console — 0 errors, 0 **new** warnings (the known export→import parse warning is F-11/batch-3 scope, not counted), 0 page errors, 0 network 5xx/404; perf on the Mine route — LCP ≤ 4.0 s, CLS ≤ 0.25, INP ≤ 500 ms (baselines 0.30 s / 0.0005 / 32 ms); keep-as-is spot checks — palette/visual identity, pill nav, hit-based mining, tooltip system, Furnace/Research disabled copy, backpack-full state, reset/import wording, export select-on-focus, UI-size presets, reduced motion, admin panel, performance profile; diff audit — only `src/ui/screens/ShopScreen.tsx`, `src/ui/App.tsx`, `src/ui/components/AutoMinerCard.tsx`, `src/ui/screens/MineScreen.tsx` touched; no engine/content/state/save/test-file diff; save schema stays v19
- [ ] T014 Update the Feature Ledger `.specify/memory/roadmap.md`: batch 2 shipped (F-05..F-08), decision-log entries (F-06 precision = 3 decimals, F-07 = shared `gte(1)` gate, F-08 = live-probe route), probe verdicts, SC-001…SC-007 status
- [ ] T015 Run `/ponytail-debt` and resolve any `ponytail:` comments introduced by T004/T006/T008/T010 (all are documented-smallest-patch edits; expect zero or trivial resolutions)
- [ ] T016 Commit all changes on `HOT5/043-ux-fixes` (message e.g. `043: implement — batch 2 feedback & copy accuracy`, trailer `Co-Authored-By: Claude Code <noreply@anthropic.com>`), push the branch. **No PR** without owner approval. Do NOT start the next batch chat — the coordinator does

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: T001 → T002 (server check needs the workspace confirmed); no code dependencies
- **Foundational (Phase 2)**: T003 after T001 — **BLOCKS all user story implementation** (Principle XII gate before any UI code)
- **US1 (Phase 3)**: after T003. T004 → T005 (edit → probe)
- **US2 (Phase 4)**: after T003. T006 → T007. No dependency on US1 (disjoint file)
- **US3 (Phase 5)**: after T003. T008 → T009. No dependency on US1/US2 (disjoint file)
- **US4 (Phase 6)**: after T003. T010 → T011. No dependency on US1/US2/US3 (disjoint file)
- **Polish (Phase 7)**: after all stories complete — T012/T013 need all four diffs on the live server; T014 → T015 → T016 sequential

### Execution Order

Strictly sequential (single active chat/worker — owner rule): T001 → T002 → T003 → T004 → T005 → T006 → T007 → T008 → T009 → T010 → T011 → T012 → T013 → T014 → T015 → T016. This matches the plan's recommended order (F-05 → F-06 → F-07 → F-08 by spec priority). Each story phase is a self-contained, independently verifiable increment — stopping after any checkpoint leaves a shippable state (the earlier stories' probes stay green).

### User Story Dependencies

- **US1 (P1)**: independent — one expression pair in `ShopScreen.tsx`; MVP (flips the 4-rows-"Locked" baseline alone)
- **US2 (P2)**: independent — one formatter call in `App.tsx`; interacts with US1's probe only in that both use the Admin credit grants (no code coupling)
- **US3 (P2)**: independent — one Boolean + one hint branch in `AutoMinerCard.tsx`; its probe benefits from post-F-06 wallet decimals but does not require them
- **US4 (P3)**: independent — two display ternaries in `MineScreen.tsx`; probe is self-contained (no credits needed at steps 1-2)

### Parallel Opportunities

None in practice: single active worker/chat (owner rule) and the implement step runs one session. The [P] markers are therefore omitted; all four story files are disjoint (`ShopScreen.tsx`, `App.tsx`, `AutoMinerCard.tsx`, `MineScreen.tsx`), so a multi-worker split would be safe if ever needed.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. T001–T002: workspace + fingerprint-verified server ready
2. T003: frontend-design gate cleared
3. T004: ShopScreen label fix
4. T005: P1 probe green
5. **STOP and VALIDATE**: US1 alone flips the audit's misleading-lock baseline — every new player's first Shop visit is honest

### Incremental Delivery

1. Setup + Foundational → gates ready
2. US1 → P1 green → shop tells the truth about locks (MVP!)
3. US2 → P2 green → wallet shows every earn (SC-002)
4. US3 → P3 green → sell button never promises zero (SC-003)
5. US4 → P4 green → resurvey explains itself (SC-004)
6. Polish → batch-1 rerun + global guards (SC-005/SC-006), ledger, debt, commit+push (SC-007)

### Commit Cadence

Commit once after Phase 7 (T016) — the batch is ~25 lines across 4 files; splitting adds no reviewability. The post-implement `speckit.git.commit-push` hook (forced auto-run) covers the same commit.

---

## Notes

- All tasks start **unchecked** — checking happens only as the implement step completes them
- Every probe is a before/after flip of a recorded baseline in `docs/ux-audit/evidence/audit-a.json` (`shop.rows`, `sellAll`, `mine_initial`) or `audit-b.json` (`minerSellProbe`); the audit report `docs/ux-audit/report.md` documents each finding's smallest patch
- data-model.md citations: T004 → §1 (shop label projection), T006 → §2 (wallet chip projection), T008 → §3 (miner sell flags `canSell`/`showPayout`), T010 → §4 (resurvey reason projection)
- FR-007 invariant: zero diff under `src/engine/`, `src/content/`, `src/state/`, `src/lib/format.ts`, and all test files — if a task seems to need one, stop and re-read the plan
- Timing sensitivity (spec Assumptions): T009 polls bounded windows and asserts invariants (F-07 accumulation grows between renders); T007's sell flow grants ore via the admin panel, not timing
- Screenshots: last resort only (max two, sub-agent, text verdict) — programmatic probes first