---
description: "Tasks for feature 011-constitution-v16-gates (retroactive v1.6.0 compliance pass for feature 010)"
---

# Tasks: Constitution v1.6.0 Compliance Gates (Retroactive)

**Input**: Design documents from `specs/011-constitution-v16-gates/`

**Prerequisites**: `spec.md`, `plan.md`, `research.md`, `data-model.md`, `quickstart.md`, `checklists/requirements.md`, `checklists/frontend-design.md`

**Tests**: NOT generated as separate test tasks. Per `research.md` §R6 this feature targets zero test changes; the existing 174 tests are the regression bar (FR-006). New tests are added only *inline within an APPLY task* if (and only if) a `/ponytail-debt` simplification introduces non-trivial logic. Each story's verification task runs the existing suite via `npx vitest run` + `npx tsc --noEmit`.

**Organization**: Tasks are grouped by user story. **Execution order is US2 → US1 → US3** (not P1 numeric order). Rationale per `research.md` §R5: `/ponytail-debt` in US1 must observe the *final* code state, so US2's design-driven UI edits must land first; otherwise US1 would have to be re-run after US2.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Parallelizable — different files, no dependency on incomplete tasks
- **[Story]**: User story label (US1 = ponytail-debt gate, US2 = frontend-design gate, US3 = audit trail). Setup, Foundational, and Polish carry no story label.
- Every task carries an exact file path.

## Path Conventions

- Single-project TS + React + Vite layout. Source at `src/`, tests at `tests/`, feature docs at `specs/011-constitution-v16-gates/`, audit artifacts at `.specify/memory/roadmap.md` and `kb/click-kb/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Confirm the baseline this compliance pass measures against. No code edits.

- [X] T001 Verify branch `011-constitution-v1-6` is checked out and dependencies installed: `git rev-parse --abbrev-ref HEAD` MUST print `011-constitution-v1-6`; run `npm install` (idempotent — only fetches if `node_modules/` is stale).
- [X] T002 [P] Verify `/ponytail-debt` and `/frontend-design` skills are available in the agent environment (spec Assumption). If either is missing, STOP — the gates cannot be cleared without them.
- [X] T003 [P] Capture the pre-feature `ponytail:` inventory baseline by running `git --no-pager grep -n "ponytail:" -- src tests` and confirming it returns exactly the four matches enumerated in `specs/011-constitution-v16-gates/research.md` §R2 (one in `src/engine/skills.ts:111` IN-SCOPE; three in `src/engine/combat.ts:151`, `src/engine/resolver.ts:29`, `src/engine/resolver.ts:74` OUT-OF-SCOPE, owned by feature 009).
- [X] T004 [P] Capture the pre-feature test/typecheck baseline by running `npx tsc --noEmit` (MUST exit 0) and `npx vitest run` (MUST report 174 tests passing). This is the FR-006 regression bar — any drop below 174 passing on the final commit is a fail.

**Checkpoint**: Branch, skills, ponytail inventory, and test baseline all confirmed. Ready for Foundational.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Lock the binding policies from `research.md` so US2 and US1 don't re-litigate them mid-flight.

**⚠️ CRITICAL**: No user-story work can begin until this phase is complete.

- [X] T005 Confirm the 17-file in-scope set from `specs/011-constitution-v16-gates/research.md` §R1 by running `git diff --name-only 76aadfa~2 76aadfa -- src tests` and verifying every returned path matches the table in R1. Any drift means the diff range is wrong; resolve by re-reading the feature-010 merge commit before proceeding.
- [X] T006 Acknowledge in the implementation diff (e.g. via a brief commit-message note on the first US2 commit) that triage outcomes are bound by `specs/011-constitution-v16-gates/research.md` §R3 (APPLY / PROMOTE-TO-TODO / NO-OP) and design-notes tagging is bound by `specs/011-constitution-v16-gates/research.md` §R4 (`applied` / `no change required` / `deferred to 012`). No tagging or triage outcome outside these enumerated choices is permitted.

**Checkpoint**: Scope locked, policies locked. US2 may now begin.

---

## Phase 3: User Story 2 — Frontend-design gate cleared for the Skills market UI (Priority: P1) 🎯 RUNS FIRST

**Goal**: Invoke `/frontend-design` against the three 010 UI components, capture verbatim output as the binding decision record in `specs/011-constitution-v16-gates/design-notes.md`, validate that record against the 32-item frontend-design checklist, then apply or annotate every binding decision.

**Independent Test**: `specs/011-constitution-v16-gates/design-notes.md` exists; every decision in it carries exactly one of `applied` / `no change required` / `deferred to 012`; every `applied` decision points to a real diff hunk in this feature's branch; `npx tsc --noEmit` and `npx vitest run` remain green. Maps to SC-002, SC-003, partial SC-004.

**Constitution XII gate**: NO edit to `SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, or `CharacterPanel.tsx` may land before T007–T010 complete. The skill runs BEFORE the implementation, not after.

### Implementation for User Story 2

- [X] T007 [US2] Invoke `/frontend-design` as a **single session** covering the three components together (per `specs/011-constitution-v16-gates/research.md` §R4) — surface = "Skills market UI (010): SkillsPanel.tsx + CompactPlayerStatus.tsx + CharacterPanel.tsx". Do NOT edit any component yet. Capture session metadata: date, agent identifier, and surface scope (needed by CHK032 and by the US3 audit row).
- [X] T008 [US2] Capture the verbatim skill output from T007 to `specs/011-constitution-v16-gates/design-notes.md`. Structure: one section header naming the surface, an ordered decisions list with each decision as a self-contained statement, plus the session metadata captured in T007. File MUST exist at this path on the final commit (SC-002).
- [X] T009 [US2] Run the 32-item frontend-design checklist at `specs/011-constitution-v16-gates/checklists/frontend-design.md` against `specs/011-constitution-v16-gates/design-notes.md`. For each unchecked item (CHK001–CHK032), either (a) edit `design-notes.md` to add the missing/sharpened requirement and tick the checklist item `[x]`, or (b) tick the item `[x]` with a one-line caveat justifying why the requirement is satisfied without an explicit `design-notes.md` line. This is the Principle XII checklist gate — it BLOCKS T011–T013 until every item is `[x]`.
- [X] T010 [US2] Tag every decision in `specs/011-constitution-v16-gates/design-notes.md` with exactly one of `applied` (with placeholder for a one-line file:symbol reference filled in by T014), `no change required` (with one-line reason), or `deferred to 012` (with one-line summary). Per `research.md` §R4. Reviewer must be able to read the file and find one tag per decision (SC-003 coverage rule).
- [X] T011 [P] [US2] Apply every `applied`-tagged decision that targets `src/ui/components/SkillsPanel.tsx` to that file. No edit that is not traced to a tagged decision is permitted. If T011 produces no edit (all SkillsPanel decisions are `no change required`), commit a note in `design-notes.md` saying so.
- [X] T012 [P] [US2] Apply every `applied`-tagged decision that targets `src/ui/components/CompactPlayerStatus.tsx` to that file. Same constraint as T011.
- [X] T013 [P] [US2] Apply every `applied`-tagged decision that targets `src/ui/components/CharacterPanel.tsx` to that file. Same constraint as T011.
- [X] T014 [US2] For each `applied`-tagged decision in `specs/011-constitution-v16-gates/design-notes.md`, fill in the one-line `→ {file}:{symbol}` reference pointing at the diff hunk that implements it (FR-005, SC-003 traceability). Reviewer must be able to map each decision to a concrete code change without reading the whole diff. Depends on T011–T013.
- [X] T015 [US2] Run `npx tsc --noEmit` then `npx vitest run` from repo root after the US2 component edits. Both MUST be green (174+ tests passing). Any new test added under this story must be checked in alongside the component edit that motivated it; trivial style/layout edits add no test (per `research.md` §R6).

**Checkpoint**: Gate 8 cleared. `design-notes.md` is the binding decision record; every decision is tagged and (where `applied`) traced to a diff hunk; the test suite is green. US1 may now begin.

---

## Phase 4: User Story 1 — Ponytail-debt resolved on shipped feature 010 (Priority: P1)

**Goal**: Run `/ponytail-debt` over the 17 in-scope files (now including any US2 edits) and resolve every `ponytail:` finding per the R3 triage policy (APPLY, PROMOTE-TO-TODO, or NO-OP). Recursive gate: any new `ponytail:` introduced by US2 itself is also closed here.

**Independent Test**: `git --no-pager grep -n "ponytail:" -- src tests` returns only the three feature-009-owned matches (`combat.ts:151`, `resolver.ts:29`, `resolver.ts:74`) — never anything inside the 17 010-changed files; `npx tsc --noEmit` and `npx vitest run` remain green. Maps to SC-001 and partial SC-004.

### Implementation for User Story 1

- [X] T016 [US1] Invoke `/ponytail-debt` over the 17-file in-scope set listed in `specs/011-constitution-v16-gates/research.md` §R1. Record the findings (file, line, current text, proposed resolution). Findings outside the in-scope set are informational only and MUST NOT be resolved by this feature (spec Assumption + research §R2).
- [X] T017 [US1] Triage the known finding at `src/engine/skills.ts:111` (`settleSkills` clock clamp) per `research.md` §R3. Expected outcome per §R3 "Specific call on the one known in-scope finding": **NO-OP** (promote to a plain `//` comment with the `ponytail:` token removed; preserve the forward-only-clamp rationale and the "anti-cheat upgrade path" note). Final choice is whatever `/ponytail-debt` confirms in T016; record the chosen outcome (`APPLY` / `PROMOTE-TO-TODO` / `NO-OP`) in the commit message.
- [X] T018 [US1] Apply the triage outcome from T017 to `src/engine/skills.ts` (the line ~111 ponytail comment). Constitution IV constraint: if any code in `engine/` changes, `nowMs` MUST stay a function argument — no `Date.now()` or `Math.random()` introduced inside the engine. Constitution III constraint: `Decimal` stays for any XP/level/price math touched. Same save + same `nowMs` ⇒ identical state (trivially satisfied by NO-OP).
- [X] T019 [US1] Recursive gate: re-grep `git --no-pager grep -n "ponytail:" -- src tests` AND specifically inspect the three US2-edited UI files (`SkillsPanel.tsx`, `CompactPlayerStatus.tsx`, `CharacterPanel.tsx`). If US2 introduced any new `ponytail:` comment, triage it now under the same `research.md` §R3 policy and resolve in the same file. This is the spec edge case "A new `ponytail:` comment is introduced by this feature itself".
- [X] T020 [US1] Verify SC-001: run `git --no-pager grep -n "ponytail:" -- src tests` from repo root; output MUST contain ONLY the three feature-009-owned matches (`src/engine/combat.ts:151`, `src/engine/resolver.ts:29`, `src/engine/resolver.ts:74`). Any line referencing any other file (especially the 17 010-changed files) is a gate-7 FAIL — return to T016 and re-triage.
- [X] T021 [US1] Run `npx tsc --noEmit` then `npx vitest run` after the ponytail-debt edits. Both MUST be green (174+ tests passing). Per `research.md` §R6, if T018 was a NO-OP (the expected outcome) no new tests are needed; if any APPLY introduced non-trivial logic, the smallest runnable check must be added under `tests/unit/` in the same commit.

**Checkpoint**: Gate 7 cleared. The 17-file set holds zero `ponytail:` tokens; the recursive gate is closed; the test suite is green. US3 may now begin.

---

## Phase 5: User Story 3 — Quality-gate evidence captured in the Feature Ledger (Priority: P3)

**Goal**: Record that gates 7 and 8 are cleared for feature 010, citing `011-constitution-v16-gates` as the evidence link. Update the roadmap (mechanical), the vault (durable memory per Constitution VIII), and let the `speckit.obsidian-mind.log-implement` after_implement hook add bonus context.

**Independent Test**: `Select-String -Path .specify/memory/roadmap.md -Pattern 'gate-7|gate-8|011-constitution-v16-gates'` matches at least one row that cites both gates and references this feature as evidence; `kb/click-kb/work/active/010-skill-token-allocation.md` exists with a "Gate evidence" section; `kb/click-kb/brain/Key Decisions.md` has an ADR-lite row dated 2026-06-20 for the retroactive pass. Maps to SC-005 and FR-007/FR-008.

### Implementation for User Story 3

- [X] T022 [US3] Append a Decision Log row to `.specify/memory/roadmap.md` §6 dated 2026-06-20 summarising the v1.6.0 retroactive pass and citing `011-constitution-v16-gates` as the evidence link. Row MUST include the strings `gate-7`, `gate-8`, and `011-constitution-v16-gates` for SC-005 grep verification.
- [X] T023 [US3] In the same `.specify/memory/roadmap.md`, annotate the feature 010 ledger row (`F-042`) in §3 with `(gates 7+8 cleared by 011)` so at-a-glance ledger audits see the closure. Sequential after T022 (same file).
- [X] T024 [P] [US3] Create `kb/click-kb/work/active/010-skill-token-allocation.md` (file does not currently exist) with a "Gate evidence" section that names both cleared gates, the date 2026-06-20, and a relative-path link to `specs/011-constitution-v16-gates/`. Per `research.md` §R7.
- [X] T025 [P] [US3] Append one ADR-lite row to `kb/click-kb/brain/Key Decisions.md` dated 2026-06-20: "Retroactive v1.6.0 gate pass for feature 010 (`011-constitution-v16-gates`)" with a one-line rationale (gates introduced after 010 shipped; retroactive pass keeps the ledger honest). Per `research.md` §R7.
- [X] T026 [US3] Update the preamble of `.specify/memory/roadmap.md` if applicable: bump `Last updated` to today and, if convention requires it, point `Current spec` at `011-constitution-v16-gates`. Sequential after T022/T023 (same file).

**Checkpoint**: Audit trail recorded in both the mechanical roadmap and the durable vault. The `speckit.obsidian-mind.log-implement` after_implement hook (configured in `.specify/extensions.yml`) will fire automatically after implementation and may extend the vault note — that is welcome and additive.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Run the quickstart validation suite end-to-end and confirm every Success Criterion holds on the final commit. This is the gate-closing pass.

- [X] T027 [P] Run quickstart V1 (SC-001): `git --no-pager grep -n "ponytail:" -- src tests` from repo root — output MUST be exactly the three feature-009-owned lines listed in `specs/011-constitution-v16-gates/quickstart.md` §V1. Anything else fails gate 7.
- [X] T028 [P] Run quickstart V2 (SC-002): confirm `specs/011-constitution-v16-gates/design-notes.md` exists and `(Get-Item)` length ≥ 200 bytes.
- [X] T029 [P] Run quickstart V3 (SC-003): `Select-String -Path 'specs/011-constitution-v16-gates/design-notes.md' -Pattern '^(applied|no change required|deferred to 012)' | Measure-Object` MUST equal the number of decisions in the file; reviewer also visually confirms each tag is correct.
- [X] T030 [P] Run quickstart V4 (SC-004): `npx tsc --noEmit` exits 0 AND `npx vitest run` reports all suites passing (174+ tests). This is the FR-006 regression bar on the final commit.
- [X] T031 [P] Run quickstart V5 (SC-005): `Select-String -Path '.specify/memory/roadmap.md' -Pattern 'gate-7|gate-8|011-constitution-v16-gates'` MUST match at least one row citing both gates and this feature as evidence.
- [X] T032 Run quickstart V6 (SC-006 preview): `Select-String -Path '.specify/memory/constitution.md' -Pattern 'XII\. Frontend-Design Skill Gate|/ponytail-debt'` MUST match both patterns, proving the next plan authored against this codebase will inherit both gates in its Constitution Check by default.
- [ ] T033 Run quickstart V7 (manual smoke): `npm run dev`, then in the dev server confirm the Skills market still allocates Spirit-Stone tokens, escalates price per `basePrice × priceGrowth^n`, refunds LIFO without reducing earned level, and renders the single Home **Attack** value with folded skill bonuses. Any behaviour change not authorised by an `applied` decision in `design-notes.md` is a FR-006 / FR-007 fail.

**Done state**: SC-001..SC-006 all green; gates 7 and 8 cleared for feature 010; audit trail recorded. The after_implement hooks (`speckit.obsidian-mind.log-implement`, `speckit.git.commit-push`) will run automatically per `.specify/extensions.yml`.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately.
- **Foundational (Phase 2)**: Depends on Setup. BLOCKS US2, US1, and US3.
- **User Story 2 (Phase 3)**: Depends on Foundational. RUNS FIRST among the user stories per `research.md` §R5.
- **User Story 1 (Phase 4)**: Depends on US2 completion. `/ponytail-debt` must observe the final code state (including any US2 UI edits); running US1 before US2 forces a re-run.
- **User Story 3 (Phase 5)**: Depends on US1 AND US2 completion. The audit row records "both gates cleared"; it cannot truthfully claim that until both are.
- **Polish (Phase 6)**: Depends on US3 completion. Runs the full quickstart validation on the final state.

### User Story Dependencies (Critical Path)

```
Setup → Foundational → US2 (frontend-design) → US1 (ponytail-debt) → US3 (audit) → Polish
```

US1 and US2 are both P1, but they are **NOT** parallelizable in this feature — US2 must precede US1 for the recursive-gate reason. US3 is P3 and strictly trails both.

### Within Each User Story

- **US2 (Phase 3)**: T007 → T008 → T009 (checklist BLOCKS code edits) → T010 → {T011, T012, T013 in parallel} → T014 → T015
- **US1 (Phase 4)**: T016 → T017 → T018 → T019 → T020 → T021
- **US3 (Phase 5)**: T022 → T023 (same file, sequential) AND {T024, T025} in parallel; T026 last

### Parallel Opportunities

- **Phase 1**: T002, T003, T004 can run in parallel (all independent verification commands).
- **Phase 3 (US2)**: T011, T012, T013 are three different component files with no shared state — true [P]. T009's checklist run is sequential and BLOCKS T011–T013 per Principle XII.
- **Phase 5 (US3)**: T024 and T025 are different vault files — [P]. T022 and T023 both edit `.specify/memory/roadmap.md` and must be sequential.
- **Phase 6**: T027–T031 are all read-only validation commands on different artifacts — all [P]. T032 and T033 are sequential at the end (T033 needs the dev server).

---

## Parallel Example: User Story 2 component application

```text
# After T010 completes (every decision tagged), launch the three component edits together:
Task: "[US2] Apply applied-tagged decisions to src/ui/components/SkillsPanel.tsx"
Task: "[US2] Apply applied-tagged decisions to src/ui/components/CompactPlayerStatus.tsx"
Task: "[US2] Apply applied-tagged decisions to src/ui/components/CharacterPanel.tsx"
# Then T014 (traceability annotation) runs once all three return.
```

## Parallel Example: User Story 3 vault writes

```text
# After T022/T023 update roadmap.md, vault writes are independent:
Task: "[US3] Create kb/click-kb/work/active/010-skill-token-allocation.md with Gate evidence section"
Task: "[US3] Append ADR-lite row to kb/click-kb/brain/Key Decisions.md"
```

---

## Implementation Strategy

### MVP scope

This feature is itself the MVP — it has no "ship just US1 and stop" branch. Both gates are mandatory under constitution v1.6.0; recording the closure (US3) without doing the work (US1 + US2) would be fraud against the audit trail. **The minimum shippable increment is Setup → Foundational → US2 → US1 → US3 → quickstart V1–V5 green.** T033 (manual dev-server smoke) and T032 (SC-006 preview) are belt-and-braces — the feature can technically merge with them deferred to PR review, but the recommendation is to run them before opening the PR.

### Incremental delivery (suggested commit boundaries)

1. Setup + Foundational → one commit ("011: baseline + policy lock").
2. US2 T007–T010 → one commit ("011/US2: design-notes captured + tagged"). NO component edits yet.
3. US2 T011–T015 → one commit per component file (or one combined commit) ("011/US2: apply design-notes decisions to {component}").
4. US1 T016–T021 → one commit ("011/US1: ponytail-debt resolved").
5. US3 T022–T026 → one commit ("011/US3: gate-7/gate-8 evidence recorded").
6. Polish T027–T033 → no commit unless validation surfaces a regression that needs fixing.

The `speckit.git.commit-push` after_implement hook will then auto-push the branch.

### Constitution Re-Check before merge

Before opening the PR, re-read `specs/011-constitution-v16-gates/plan.md` §Constitution Check and confirm every principle still passes against the final diff. Any change that (a) introduces a new dependency, (b) touches `Decimal` types, (c) modifies `CURRENT_SAVE_VERSION`, (d) edits a file outside the 17-file in-scope set, or (e) edits a UI component not driven by an `applied` decision in `design-notes.md` is a Constitution violation and must be reverted or escalated to a separate spec.

---

## Notes

- [P] tasks = different files, no incomplete dependencies — safe to run concurrently.
- [Story] label maps a task to a user story so the implementation diff is traceable.
- This is a **process feature**: it changes no gameplay, no engine math, no content data, no save schema. The only permitted code edits are (i) `/ponytail-debt`-driven simplifications inside the 17 in-scope files and (ii) `/frontend-design`-driven adjustments to the three named UI components.
- Pre-existing `ponytail:` comments in feature-009 files (`src/engine/combat.ts`, `src/engine/resolver.ts`) are explicitly OUT OF SCOPE. They are owned by feature 009's own ledger row and will be closed in a future retroactive pass (likely `013-…`).
- A substantial visual redesign suggested by `/frontend-design` is captured as a `deferred to 012` tag in `design-notes.md`, NOT applied in this feature. The spec edge case is explicit.
- The frontend-design checklist (`specs/011-constitution-v16-gates/checklists/frontend-design.md`, 32 items) is the "unit tests for English" pass on `design-notes.md`. T009 ticks every item; an unchecked item BLOCKS component edits under Principle XII.
