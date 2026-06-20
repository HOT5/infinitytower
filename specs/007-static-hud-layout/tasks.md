# Tasks: Static-Size Play HUD

**Input**: Design documents from `/specs/007-static-hud-layout/`
**Prerequisites**: [plan.md](./plan.md) (required), [spec.md](./spec.md) (required)
**Branch**: `007-static-hud-layout`

**Tests**: Included where the plan calls for them — targeted checks only (extend the existing
smoke test; one unit test for the XP-fill helper). No new framework, no per-function suites
(Constitution X). Layout-only changes (US1) are verified visually + by the existing suite
staying green.

**Organization**: Tasks are grouped by user story (priority order). This is a
**presentation-only** feature — no engine/state/content/save changes.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependency on an incomplete task)
- **[Story]**: US1–US5 (maps to spec.md user stories)

## Path note

Single web app: all work is under `src/ui/` plus one helper in `src/lib/` and tests in
`tests/`. No engine/state/content/save files are touched.

---

## Phase 1: Setup

**Purpose**: Establish a clean baseline so any regression is attributable.

- [x] T001 Confirm baseline green: run `npm run typecheck && npm run lint && npm test` on branch `007-static-hud-layout` before any edits.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core work that must precede all stories.

**None.** The five stories are independent and touch mostly different files (shared files:
`src/ui/App.tsx` and `src/ui/styles.css` — sequenced in Dependencies below). MVP (US1) can begin
immediately after Setup.

---

## Phase 3: User Story 1 - Stable, fixed-size readouts (Priority: P1) 🎯 MVP

**Goal**: Numbers update in place; no panel or readout reflows as digit count changes.

**Independent Test**: Attack from full enemy HP to defeat; panels and readouts keep constant
size/position — only digits change (SC-001).

- [x] T002 [US1] In `src/ui/styles.css`, pin the `.home-screen` left column to a constant width (replace `grid-template-columns: minmax(11rem, 16rem) minmax(0, 1fr)` with a fixed left track), and add `min-width` + right-align to `.stat-bar__value` and `.combat-view__hp` so digit-count changes don't reflow (tabular-nums already set via `--num-features`). Add a `/* ponytail: min-width sized to compact format */` note.
- [x] T003 [US1] Verify SC-001 manually (full HP → defeat: zero layout shift) and confirm `npm test` still passes.

**Checkpoint**: Play view holds a fixed size — shippable MVP on its own.

---

## Phase 4: User Story 2 - Combat skills on their own tab (Priority: P2)

**Goal**: Move the existing `SkillsPanel` off Home onto a dedicated, navigable Skills tab.

**Independent Test**: Open the Skills tab from the nav rail → full skills list appears; it is gone from Home.

- [x] T004 [P] [US2] In `src/ui/screens/types.ts`, add `"skills"` to the `Screen` union and a `{ screen: "skills", label: "Skills" }` entry to `NAV_ITEMS`.
- [x] T005 [P] [US2] In `src/ui/components/NavRail.tsx`, add a decorative `case "skills"` returning an `aria-hidden` svg icon in `icon()`.
- [x] T006 [P] [US2] Create `src/ui/screens/SkillsScreen.tsx` that renders `<SkillsPanel state={state} onBuySkill={onBuySkill} />` (props: `state`, `onBuySkill`).
- [x] T007 [US2] In `src/ui/screens/HomeScreen.tsx`, remove `SkillsPanel` (and its import) and drop the `onBuySkill` prop from the component signature.
- [x] T008 [US2] In `src/ui/App.tsx`, import `SkillsScreen`, add a `screen === "skills"` route passing the `buySkill` dispatch, and remove `onBuySkill` from the `<HomeScreen>` render (depends on T004, T006, T007).
- [x] T009 [US2] In `src/ui/styles.css`, add a minimal `.skills-screen` wrapper rule so `.skills-panel` no longer depends on the Home grid's `grid-column: 1 / -1`.
- [x] T010 [US2] Extend `tests/smoke/app.test.tsx`: assert a "Skills" nav button exists, clicking it shows the combat-skills list, and the list is not on Home (depends on T008).

**Checkpoint**: Skills reachable in one tap from any screen; Home decluttered.

---

## Phase 5: User Story 3 - Current-zone banner (Priority: P2)

**Goal**: Center-top banner showing the current zone name + enemies remaining.

**Independent Test**: Enter a zone → banner names it and shows a remaining count; defeating an enemy decrements the count.

- [x] T011 [P] [US3] Create `src/ui/components/ZoneBanner.tsx`: resolve the zone name from `content.tower.floors[position.floorIndex].zones[position.zoneIndex].name`; compute enemies-left as `state.activeRun.roster.length - position.enemyIndex`; return `null` when there's no zone/enemy; singular/plural on `=== 1`; add an `aria-label`.
- [x] T012 [US3] In `src/ui/App.tsx`, render `<ZoneBanner state={state} />` inside the `.top-bar` header (depends on T011; shares `App.tsx` with T008 — sequence after it).
- [x] T013 [US3] In `src/ui/styles.css`, add `.zone-banner` styles centered in the top bar with a `/* ponytail: absolute-centered; switch to 3-col top-bar grid if it collides with the title */` note.
- [x] T014 [US3] Extend `tests/smoke/app.test.tsx`: assert the banner shows the current zone name and an enemies-left count on Home (depends on T012).

**Checkpoint**: Player always sees which zone they're in and how many enemies remain.

---

## Phase 6: User Story 4 - Player panel shows combat stats + total attack (Priority: P3)

**Goal**: Player panel shows derived ATK/DEF and the total "Your Attack"; remove it from the enemy panel.

**Independent Test**: On Home, the player panel shows attack/defence and "Your Attack" (skill-boosted total); the enemy panel no longer shows "Your Attack".

- [x] T015 [US4] In `src/ui/components/CompactPlayerStatus.tsx`, show derived ATK/DEF (via `deriveStats(player.attributes, content)`) and total "Your Attack" (via `totalAttack(state, content, Date.now())`); reuse the `.derived-stats` markup.
- [x] T016 [P] [US4] In `src/ui/components/CombatView.tsx`, remove the `combat-view__player-atk` "Your Attack" line and the now-unused `totalAttack` import.
- [x] T017 [US4] In `src/ui/styles.css`, add a `.compact-status__total-atk` rule and reserve static width on the new numeric cells (consistent with US1).
- [x] T018 [US4] Extend `tests/smoke/app.test.tsx`: assert "Your Attack" is in the player panel (`Player status`) and absent from the `Combat` panel (depends on T015, T016).

**Checkpoint**: All of the player's own numbers, including skill-boosted attack, live in one panel.

---

## Phase 7: User Story 5 - Dynamic XP progress bar (Priority: P3)

**Goal**: Native progress bar filling `xp ÷ xpRequired(level)`, live on XP gain.

**Independent Test**: With 50/100 XP the bar is ~half; gaining XP advances it without refresh; level-up resets it.

- [x] T019 [P] [US5] Add `xpFillPercent(current: Decimal, max: Decimal): number` to `src/lib/format.ts` — `max.lte(0) ? 0 : Math.min(100, current.div(max).toNumber() * 100)` (display-only; never overflows past 100).
- [x] T020 [P] [US5] Add unit tests for `xpFillPercent` to `tests/unit/format.test.ts`: 0%, ~50%, exactly 100%, overflow clamps to 100, and `max ≤ 0` → 0 (depends on T019).
- [x] T021 [US5] In `src/ui/components/CompactPlayerStatus.tsx`, render a native `<progress className="xp-bar" value={xpFillPercent(player.xp, xpRequired(player.level, content))} max={100}>` plus the numeric "XP X / Y" and an `aria-label` (depends on T015 — same file; uses `xpRequired` from `engine/stats`).
- [x] T022 [US5] In `src/ui/styles.css`, theme `.xp-meter` / `.xp-bar` minimally (fill color, track, hand-drawn feel).

**Checkpoint**: XP progress is visible and updates the instant the player gains XP.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T023 Accessibility pass (FR-015): Skills nav button is labeled + keyboard-operable, the zone banner and XP `<progress>` expose accessible labels, and no new meaning is conveyed by color alone.
- [x] T024 Full verification: `npm run typecheck && npm run lint && npm test && npm run build` (all green).
- [ ] T025 [P] Update the Obsidian vault (Constitution VIII): record feature 007 in `kb/click-kb/work/active/` and note any decisions/patterns; optionally run `/speckit.obsidian-mind.log-implement`.

---

## Dependencies & Execution Order

### Phase order

- **Setup (P1 phase)** → then user stories. **No Foundational blockers.**
- User stories are independent and can be done in **priority order (US1 → US5)** or in parallel where files don't collide.
- **Polish** last.

### Shared-file sequencing (the only cross-story constraints)

- `src/ui/App.tsx`: **T008 (US2) before T012 (US3)** — both edit the shell/header.
- `src/ui/styles.css`: T002, T009, T013, T017, T022 edit **different sections of the same file** — not parallel with each other; apply sequentially in any order.
- `src/ui/components/CompactPlayerStatus.tsx`: **T015 (US4) before T021 (US5)** — same file.
- `tests/smoke/app.test.tsx`: T010, T014, T018 edit the same file — sequence them.

### Within a story

- T008 depends on T004 + T006 + T007. T010 after T008.
- T012 depends on T011 (and after T008). T014 after T012.
- T018 after T015 + T016. T020 after T019. T021 after T015.

## Parallel Opportunities

Truly parallel (distinct files, no incomplete-task dependency):

```text
# US2 scaffolding, all different files:
T004  src/ui/screens/types.ts
T005  src/ui/components/NavRail.tsx
T006  src/ui/screens/SkillsScreen.tsx

# Cross-story new files / isolated edits:
T011  src/ui/components/ZoneBanner.tsx        (US3)
T016  src/ui/components/CombatView.tsx        (US4)
T019  src/lib/format.ts                       (US5)
```

## Implementation Strategy

### MVP first

1. T001 (baseline) → **US1 (T002–T003)** → STOP & validate fixed-size layout. Shippable MVP.

### Incremental delivery (priority order)

2. US2 (skills tab) → test → demo.
3. US3 (zone banner) → test → demo.
4. US4 (player panel stats + Your Attack) → test → demo.
5. US5 (XP bar) → test → demo.
6. Polish (T023–T025): a11y, full verify, vault.

Each story is independently testable; later stories never break earlier ones.

## Notes

- `[P]` = different files, no incomplete-task dependency.
- Presentation-only: confirm no save/engine/content files are modified (Constitution IV/V).
- Ladder (Constitution X): CSS-only static sizing, native `<progress>`, reuse `SkillsPanel`.
- Commit after each task or logical group; stop at any checkpoint to validate.

## Summary

- **Total tasks**: 25 (Setup 1, Foundational 0, US1 2, US2 7, US3 4, US4 4, US5 4, Polish 3)
- **Per story**: US1=2, US2=7, US3=4, US4=4, US5=4
- **MVP**: US1 (static sizing) alone
- **Tests**: 1 unit (xpFillPercent) + smoke extensions (skills tab, banner, Your Attack)

