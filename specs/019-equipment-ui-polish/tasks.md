---

description: "Task list for 019 Equipment UI Polish"
---

# Tasks: Equipment UI Polish (019)

**Input**: Design documents from `/specs/019-equipment-ui-polish/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/tool-panel.md, design-notes.md, quickstart.md

**Tests**: Additive only — one new `ToolPanel.test.tsx` covering rank, delta, and locked-vs-unaffordable distinction (per SC-005: keep existing 75 green, add 1 → 76).

**Organization**: Tasks grouped by user story. All UI tasks touch the same two files (`ToolPanel.tsx`, `styles.css`), so within a story they are sequential; across stories they are also sequential (one PR, single-file conflicts).

## Format: `[ID] [P?] [Story] Description`

---

## Phase 1: Setup

*(No setup tasks. Project tooling, deps, lint, test runner all already in place.)*

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Authored content needed by US3 and consumed safely by every row.

- [ ] T001 Add `HARDNESS_LABELS` and `DENSITY_LABELS` `Record<number, string>` maps (tiers 1–8) to `src/content/mining.ts` per `design-notes.md`. Export both. Add a `// ponytail:` comment naming the ceiling (8 slots = current max 7 + 1 headroom; upgrade path: extend the map when a tier 9 pickaxe is authored).

**Checkpoint**: Label maps available. US3 unblocked. Other stories can begin.

---

## Phase 3: User Story 1 — Tier rank at a glance (Priority: P1) 🎯 MVP

**Goal**: Every pickaxe row shows a numeric tier badge; equipped row's badge picks up the green accent.

**Independent Test**: Quickstart §US1 — open Equipment, every row has a circular badge with `tier.tier`; ranks strictly increase down the chain; equipped badge is green.

### Implementation for User Story 1

- [ ] T002 [US1] In `src/ui/components/ToolPanel.tsx`, render a `<span class="mine-tools__rank" aria-label={\`Tier ${t.tier}\`}>{t.tier}</span>` as the FIRST child of `.mine-tools__info` on every row.
- [ ] T003 [US1] In `src/ui/styles.css`, append `.mine-tools__rank` styles per `design-notes.md` (circular ink-bordered badge ~28px, monospace numeral, `paper-edge` bg, green border + green text under `.mine-tools__item--equipped`).

**Checkpoint**: MVP shippable. Player sees tier rank.

---

## Phase 4: User Story 2 — Upgrade preview / delta (Priority: P1)

**Goal**: The immediate next-up row shows a Δ line with yield range delta and threshold transitions. Locked rows show none.

**Independent Test**: Quickstart §US2 — exactly one row carries Δ text matching `next - equipped`.

### Implementation for User Story 2

- [ ] T004 [US2] In `src/ui/components/ToolPanel.tsx`, derive `equippedTier` once; for each row, compute `isNextUp = tier.prereqTierId === equippedPickaxeId && tier.upgradeCost !== undefined`. When `isNextUp`, append a `<p class="mine-tools__delta">` after `.mine-tools__meta` with the format `Δ +{dyMin}–+{dyMax}/swing · H{a}→{b} · D{c}→{d}` (omit each segment when its delta is zero; omit whole line if all three deltas are zero).
- [ ] T005 [US2] In `src/ui/styles.css`, append `.mine-tools__delta` style (small, ink-muted, single line, no margin top beyond meta's natural gap; ellipsis if it overflows row width at 1280×720).

**Checkpoint**: Player sees what the next purchase actually buys.

---

## Phase 5: User Story 3 — Human-readable thresholds (Priority: P2)

**Goal**: Every row's threshold area reads as words sourced from the authored maps, with a small `H{n}/D{n}` subscript.

**Independent Test**: Quickstart §US3 — labels are words; edit `HARDNESS_LABELS` and the change appears everywhere via HMR.

### Implementation for User Story 3

- [ ] T006 [US3] In `src/ui/components/ToolPanel.tsx`, import `HARDNESS_LABELS, DENSITY_LABELS` from `src/content/mining.ts`. Replace the existing `.mine-tools__thresholds` content with `{HARDNESS_LABELS[t.maxHardnessTier] ?? \`H${t.maxHardnessTier}\`} · {DENSITY_LABELS[t.maxDensityTier] ?? \`D${t.maxDensityTier}\`} <sub>H{t.maxHardnessTier}/D{t.maxDensityTier}</sub>`. The `??` fallback is the defensive one-liner (data-model invariant).
- [ ] T007 [US3] In `src/ui/styles.css`, append a `.mine-tools__thresholds sub` rule (smaller, 0.8em, ink-muted, no italic) so the subscript reads as a quiet annotation.

**Checkpoint**: Threshold text is intelligible without memorising the H/D code.

---

## Phase 6: User Story 4 — Cost progress (Priority: P2)

**Goal**: On a disabled Buy button, a 2px ink rule under the label scales with `credits / cost`.

**Independent Test**: Quickstart §US4 — disabled state shows scaled rule; reaching 100% activates the button.

### Implementation for User Story 4

- [ ] T008 [US4] In `src/ui/components/ToolPanel.tsx`, on the next-up row only, compute `const ratio = Math.min(1, Math.max(0, credits.div(tier.upgradeCost!).toNumber()))` (UI-only Decimal→number conversion permitted per data-model.md). When the Buy button is rendered AND disabled, add `style={{ ['--progress' as string]: ratio.toFixed(3) }}`.
- [ ] T009 [US4] In `src/ui/styles.css`, append the `.mine-tools__buy[disabled]::after` rule from `design-notes.md` (absolute-positioned 2px ink bar, `transform: scaleX(var(--progress, 0))`, `transform-origin: left`, `opacity: 0.55`). The enabled button intentionally has no rule.

**Checkpoint**: Saving toward an upgrade is now visible motion.

---

## Phase 7: User Story 5 — Locked vs unaffordable (Priority: P3)

**Goal**: Locked rows (chain prereq unmet) render dashed + dimmed with a lock glyph; the next-up unaffordable row keeps its solid border + disabled button + progress rule + Δ.

**Independent Test**: Quickstart §US5 — visual difference recognisable without reading text.

### Implementation for User Story 5

- [ ] T010 [US5] In `src/ui/components/ToolPanel.tsx`, redefine row class logic: equipped → `--equipped`; next-up (affordable or not) → no extra modifier; otherwise → `--locked`. On `--locked` rows, replace the Buy button entirely with `<span class="mine-tools__lock" aria-label="Locked">{INLINE_LOCK_SVG}</span>` (inline SVG path from `design-notes.md`). Do NOT render `.mine-tools__delta` on locked rows.
- [ ] T011 [US5] In `src/ui/styles.css`, append `.mine-tools__item--locked` rule (dashed ink border, `opacity: 0.7`, no box-shadow) and `.mine-tools__lock` rule (same footprint as the buy button slot, ink-stroke svg, centred). Verify the existing `--equipped` solid-green-bordered style still wins over `--locked` if both were ever applied (they are mutually exclusive in T010, but defend in CSS).

**Checkpoint**: All 5 user stories functional.

---

## Phase 8: Polish & Cross-Cutting

- [ ] T012 Add `tests/unit/ui/ToolPanel.test.tsx`: render with a mock 3-tier content set and a chosen equipped id; assert (a) every row has `aria-label="Tier {n}"`, (b) exactly one row has `.mine-tools__delta`, (c) the locked row has `aria-label="Locked"` and no Buy button, (d) the disabled Buy carries an inline `--progress` style with the expected ratio. Use existing test setup (vitest + @testing-library/react if already a dep; otherwise plain react-test-renderer — check existing tests under `tests/unit/` first).
- [ ] T013 Run `npm run typecheck && npm run lint && npm test` from repo root. All must be green. Expect 76 total tests (was 75, +1 from T012).
- [ ] T014 Run quickstart.md walkthrough manually in the dev build at 1280×720; verify each US section and both edge cases (max tier equipped; zero credits).
- [ ] T015 Invoke `/ponytail-debt` to resolve the `ponytail:` comment added in T001 (and any others introduced). The map ceiling comment stays only if its upgrade path is still valid; otherwise delete or refine.

---

## Dependencies & Execution Order

### Phase Dependencies

- Setup (Phase 1): none — no tasks.
- Foundational (Phase 2 / T001): blocks **only** US3 (T006). Other stories may technically start before T001, but since one PR ships everything, treat T001 as first.
- User Stories: US1 → US2 → US3 → US4 → US5 in priority order. They share two files, so sequential is the realistic order; no parallelism gained by reordering.
- Polish (Phase 8): after all user-story tasks land.

### Within Each User Story

- The component edit (`ToolPanel.tsx`) precedes the style edit (`styles.css`) only because the modifier class names are introduced there first; either order works in practice.

### Parallel Opportunities

- None across user-story tasks (shared files).
- T013 and T014 can be run in either order; T015 must follow T013 (lint may flag the ponytail comment if it lives past cleanup).

---

## Implementation Strategy

### MVP First (US1 only)

1. T001 (label maps — even though US1 doesn't use them, costs nothing to land them now)
2. T002 + T003 → tier badges visible.
3. **STOP and VALIDATE**: Quickstart §US1.

### Incremental Delivery

1. MVP (US1) → demo.
2. Add US2 (delta) → demo.
3. Add US3 (labels) → demo.
4. Add US4 (progress) → demo.
5. Add US5 (locked) → demo.
6. Polish (T012–T015) → ship.

This whole feature is small enough (≈80–150 lines net across 3 files) that a single PR landing US1–US5 + polish is the expected path. The incremental list above exists for review-bisection, not for separate PRs.

---

## Notes

- `[P]` tasks: none — every UI task touches `ToolPanel.tsx` or `styles.css` (shared files).
- `[Story]` label maps to FR-* and SC-* in spec.md.
- Constitution checks (esp. Principle X Ponytail, XI no-combat, XII frontend-design-gate): pre-cleared in plan.md.
- No save migration. No engine edit. No store edit.
