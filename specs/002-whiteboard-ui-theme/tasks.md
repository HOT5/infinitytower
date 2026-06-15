---
description: "Task list for Whiteboard UI Theme (Excalidraw-Style) implementation"
---

# Tasks: Whiteboard UI Theme (Excalidraw-Style)

**Input**: Design documents from `specs/002-whiteboard-ui-theme/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: **No new test tasks.** This is a presentation-only reskin; the spec (SC-002)
requires the **existing** Vitest suite + UI smoke test to pass **unchanged**. Tasks therefore
*verify* the current suite stays green rather than adding tests. Do not modify any test file.

**Organization**: Grouped by user story (US1→US3) so each ships independently. **MVP = US1.**
All changes are confined to `src/ui/**` and `public/fonts/**` (Constitution II–V untouched —
no engine/economy/content/state/save changes; save `version` unchanged).

## Format: `[ID] [P?] [Story] Description`

- **[P]** = can run in parallel (different files, no dependency on incomplete work)
- **[Story]** = US1 (core-loop look) / US2 (Floors & Skills) / US3 (feedback & polish);
  Setup, Foundational, and Polish phases carry **no** story label
- Paths follow plan.md: the reskin lives in `src/ui/` (`App.tsx`, `styles.css`,
  `components/*.tsx`) plus one self-hosted font under `public/fonts/`
- **Shared-file note**: `src/ui/styles.css` is edited by many tasks → those tasks are
  **sequential** (not `[P]`). Component `.tsx` files differ → they are the real `[P]` wins.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Acquire the one new asset and pin a regression baseline before any reskin.

- [X] T001 [P] Add the self-hosted hand-drawn font at `public/fonts/excalifont.woff2` (OFL/MIT-licensed Excalifont/Virgil); record its license note alongside the asset (offline, no CDN — Constitution VII)
- [X] T002 Capture a regression baseline: run `npm test` and confirm the existing Vitest unit + smoke suite is green before changing any UI

**Checkpoint**: font asset present; baseline suite green.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Establish the shared whiteboard visual language every story reuses (design
tokens, font, paper canvas, reusable sketch classes, the roughen filter, reduced-motion).

**⚠️ CRITICAL**: No user-story styling can begin until this phase is complete.

- [X] T003 Define whiteboard design tokens on `:root` (`--paper`, `--paper-edge`, `--ink`, `--ink-soft`, `--accent-green/violet/amber/danger`, `--ink-font`, `--num-features`, `--sketch-radius`/`-alt`/`-stroke`/`-filter`, `--motion-wobble`/`-float`) in `src/ui/styles.css` per contracts/design-tokens.md
- [X] T004 Add `@font-face` for Excalifont (`src: url("/fonts/excalifont.woff2")`, `font-display: swap`) + the fallback stack, and apply the paper canvas (`body` background over `--paper` with faint inline-SVG noise) and base hand-drawn typography in `src/ui/styles.css`
- [X] T005 Add reusable sketch utility styling (rough page frame, sticky-note card, hand-drawn button, ghost button, marker accents, `:focus-visible` outline) built from the tokens in `src/ui/styles.css`
- [X] T006 Add the global reduced-motion guard `@media (prefers-reduced-motion: reduce)` that neutralizes all `--motion-*` transitions/animations in `src/ui/styles.css` (FR-009)
- [X] T007 [P] Render the hidden inline SVG roughen filter once (`<svg aria-hidden focusable="false">` with `#roughen` = `feTurbulence` + `feDisplacementMap`) in `src/ui/App.tsx` per contracts/design-tokens.md (progressive enhancement for `filter: var(--sketch-filter)`)

**Checkpoint**: tokens, font, paper canvas, sketch classes, filter, and reduced-motion guard
exist; surfaces can now be themed.

---

## Phase 3: User Story 1 — Whiteboard look for the core loop (Priority: P1) 🎯 MVP

**Goal**: Title, Essence counter, and the clickable Tower render in the hand-drawn whiteboard
style on the paper canvas; clicking still channels Essence with readable big-number formatting.

**Independent Test**: Load with zero state → background is paper, title + counter use the
hand-drawn typeface, the Tower is a sketch-styled control; click N times → Essence = N ×
clickValue, correctly formatted within the sketch styling (quickstart V1).

- [X] T008 [US1] Restyle the page into a sketched single-column poster — apply the rough frame to `.app` (max ~420px, centered) and the hand-drawn heading to `.app__title` (text "Infinity Tower" unchanged) in `src/ui/styles.css` (FR-012)
- [X] T009 [US1] Restyle the Essence counter — marker `.essence__value`, `.essence__label`, and green `.essence__rate` with `font-variant-numeric: var(--num-features)` so large magnitudes stay compact and never clip/overflow — in `src/ui/styles.css` (FR-006)
- [X] T010 [US1] Style the Tower button `.tower` in the sketch idiom with clearly distinct `default` / `:hover` / `:active` / `:focus-visible` states (wobble gated by reduced-motion) in `src/ui/styles.css` (FR-004)
- [X] T011 [P] [US1] In `src/ui/components/ClickTower.tsx` replace the `🗼` emoji with an inline hand-drawn tower SVG (`aria-hidden="true"`, `vector-effect="non-scaling-stroke"`) inside the rough button; preserve the visible "Channel Essence" label and `aria-label="Channel Essence"` (FR-013, smoke anchor)
- [X] T012 [US1] Verify US1: run `npm test` (smoke anchors `Essence`, the `Channel Essence` button, counter `1`/`2` must still pass) and manually confirm paper background + hand-drawn title/counter + sketch Tower at zero state per quickstart V1

**Checkpoint**: US1 is an independently demonstrable, on-theme core loop (SC-001 partial,
SC-002). MVP shippable here.

---

## Phase 4: User Story 2 — Hand-drawn Floors & Skills panels (Priority: P2)

**Goal**: The Tower Floors and Skills panels render as sketched sticky-note cards with
hand-drawn buttons; owned counts, per-second output, affordability, and locked-vs-unlocked
states read clearly in the sketch language; buying/unlocking still works.

**Independent Test**: With Essence granted, the Floors and Skills panels show sketched cards
with hand-drawn Buy/Unlock buttons; affordable vs unaffordable and unlocked vs locked are
visually distinct; buying a floor and unlocking a skill still work (quickstart V3).

- [X] T013 [US2] Restyle `.panel`/`.panel__title` as hand-drawn section headers ("TOWER FLOORS" / "SKILLS") and `.list__item` as sketched sticky-note cards (shared base for floors + skills) in `src/ui/styles.css` (FR-001)
- [X] T014 [US2] Style the hand-drawn Buy/Unlock control `.list__action` with affordable vs `:disabled` expressed by **outline + opacity, not color alone**, and the unlocked `.list__item--unlocked` / `.list__tag` "✓ unlocked" mark using `--accent-green`, in `src/ui/styles.css` (FR-004, FR-005)
- [X] T015 [US2] Add card-content rules in `src/ui/styles.css` — long generator/skill names wrap and numbers stay tabular-aligned so cards never break or clip (edge cases: long names, very large numbers)
- [X] T016 [P] [US2] In `src/ui/components/FloorList.tsx` ensure the sketched-card markup/classes (name, `Owned … · …/s`, description, hand-drawn Buy with cost); keep props, `onBuy(id)` dispatch, and `disabled` affordability gating unchanged
- [X] T017 [P] [US2] In `src/ui/components/SkillList.tsx` ensure the sketched-card markup with the hand-drawn "✓ unlocked" mark vs the Unlock button; keep props and `onUnlock(id)` dispatch unchanged
- [X] T018 [US2] Verify US2 per quickstart V3: cards are sketched, buttons hand-drawn, affordable/unaffordable + unlocked/locked visually distinct, buy/unlock still function; long names wrap without clipping

**Checkpoint**: US1 + US2 deliver the whiteboard look across all progression surfaces, fully
interactive.

---

## Phase 5: User Story 3 — Sketch feedback & polish (Priority: P3)

**Goal**: Micro-interactions reinforce the whiteboard feel — a hand-drawn "+N" Essence float
on click, subtle hover/press wobble, and the footer (Export / Import / Reset) as hand-drawn
ghost buttons — all respecting reduced motion.

**Independent Test**: Click the Tower → a hand-drawn "+N" briefly floats and fades; hover
controls → subtle sketch motion; footer buttons are hand-drawn ghost buttons; enable
reduced-motion → floats/wobble suppressed while the static sketch look remains (quickstart
V4/V5).

- [X] T019 [US3] Restyle the footer `.ghost-btn` and `.ghost-btn--danger` (Reset) as hand-drawn ghost buttons in the sketch idiom (distinct destructive styling for Reset) in `src/ui/styles.css` (FR-002 footer)
- [X] T020 [US3] Add the hover/press wobble keyframes for interactive controls and the "+N" float keyframe (driven by `--motion-wobble` / `--motion-float`) in `src/ui/styles.css`
- [X] T021 [US3] Extend the reduced-motion guard in `src/ui/styles.css` so the wobble and the "+N" float are suppressed under `prefers-reduced-motion` (FR-009, US1-4/US3-2)
- [X] T022 [P] [US3] In `src/ui/App.tsx` emit a transient hand-drawn "+N" float near the Tower on click (N from the existing `clickValue` selector, display-only via `formatDecimal` — no `GameState`/economy change), removed on `animationend`
- [X] T023 [US3] Verify US3 per quickstart V4/V5: click shows the "+N" float, hover shows wobble, footer renders hand-drawn ghost buttons, and enabling reduced-motion suppresses floats/wobble

**Checkpoint**: All three stories complete — the full UI is on-theme and delightful.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Validate the success criteria and the presentation-only / zero-regression
guarantees across all surfaces.

- [X] T024 [P] Accessibility/contrast audit — confirm body text, meta, green rate, costs, and Reset all meet WCAG AA ≥ 4.5:1 on `--paper` per quickstart V7 (SC-003)
- [X] T025 [P] Responsive pass at 360px width — no horizontal scroll, no clipped numbers, poster stays usable per quickstart V6 (SC-006)
- [X] T026 [P] Font-fallback check — block `*/fonts/excalifont.woff2` and confirm graceful system-font fallback with no layout break per quickstart V8 (FR-007)
- [X] T027 [P] Save-compatibility check — a save exported before the reskin imports/loads afterward with no migration and no data loss; save `version` unchanged per quickstart V9 (SC-005)
- [X] T028 [P] Keyboard/focus pass — every control reachable with a visible focus outline; ARIA labels and the `aria-live="polite"` Essence region preserved per quickstart V10 (FR-008)
- [X] T029 Quality gate — run `npm run typecheck && npm run lint && npm run test`; all green with no test file modified (SC-002)
- [X] T030 Scope confirmation — `git diff --stat` shows changes only under `src/ui/**` and `public/fonts/**` (FR-003, Constitution II–V)
- [X] T031 Run the full quickstart V1–V10 walkthrough and confirm every acceptance scenario passes (SC-001, SC-004)
- [X] T032 Update the Feature Ledger `.specify/memory/roadmap.md` to reflect 002 status and record decisions/patterns/gotchas in the Obsidian vault `kb/click-kb` per Constitution VIII

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (T001–T002)** → **Foundational (T003–T007)** → **User Stories (T008–T023)** →
  **Polish (T024–T032)**.
- Foundational **blocks** every story: tokens (T003), font+paper (T004), sketch classes
  (T005), reduced-motion guard (T006), and the roughen filter (T007) are reused by all
  surfaces.

### User-story dependencies

- **US1 (T008–T012)** — depends only on Foundational; it is the MVP and should land first.
- **US2 (T013–T018)** — depends on Foundational; independent of US1/US3 (reuses the shared
  card/button classes).
- **US3 (T019–T023)** — depends on Foundational; the "+N" float reads the existing
  `clickValue` selector (display-only). Independently testable.

### Within each phase

- `src/ui/styles.css` tasks in the same phase are **sequential** (same file): T003→T004→T005→T006;
  T008→T009→T010; T013→T014→T015; T019→T020→T021.
- Component-file tasks run in **parallel** with the styles tasks (different files):
  T007 (App.tsx), T011 (ClickTower.tsx), T016 (FloorList.tsx), T017 (SkillList.tsx),
  T022 (App.tsx).
- Each story's **Verify** task (T012, T018, T023) runs last in its phase.

### Parallel opportunities

- **Setup**: T001 (font asset) is independent of the T002 baseline run.
- **Foundational**: T007 (App.tsx filter) ∥ the styles.css chain (T003–T006).
- **US1**: T011 (ClickTower.tsx) ∥ the styles.css chain (T008–T010).
- **US2**: T016 (FloorList.tsx) ∥ T017 (SkillList.tsx) ∥ the styles.css chain (T013–T015).
- **US3**: T022 (App.tsx float) ∥ the styles.css chain (T019–T021).
- **Polish**: T024–T028 are independent verifications and run together.

---

## Parallel Example: User Story 2

```bash
# After the US2 styles.css chain (T013–T015) is in place, the two component
# markup tasks touch different files and run in parallel:
Task: "FloorList.tsx — sketched floor cards + hand-drawn Buy (T016)"
Task: "SkillList.tsx — sketched skill cards + ✓ unlocked mark (T017)"
```

```bash
# Polish verifications are all independent:
Task: "WCAG AA contrast audit (T024)"
Task: "360px responsive pass (T025)"
Task: "Font-fallback check (T026)"
Task: "Save-compatibility check (T027)"
Task: "Keyboard/focus pass (T028)"
```

---

## Implementation Strategy

### MVP first (User Story 1 only)

1. Phase 1 Setup → 2. Phase 2 Foundational (shared visual language) → 3. Phase 3 US1 →
4. **STOP & VALIDATE** US1 independently (quickstart V1; `npm test` green) → demo the
   re-themed core loop.

### Incremental delivery

1. Setup + Foundational → shared whiteboard language ready.
2. US1 → core-loop look (MVP) → validate → demo.
3. US2 → Floors & Skills cards → validate → demo.
4. US3 → feedback & footer polish → validate → demo.
5. Polish → audits + zero-regression/save-compat gates.

Each increment is on-theme and never breaks behavior (FR-002/003).

---

## Story → Acceptance mapping

| Story | Spec scenarios | Requirements | Success criteria |
|-------|----------------|--------------|------------------|
| US1 | US1 #1–#4 | FR-001/004/006/011/012/013 | SC-001, SC-002 |
| US2 | US2 #1–#4 | FR-001/004/005/006 | SC-001 |
| US3 | US3 #1–#3 | FR-002 (footer), FR-009 | SC-001 |
| Polish | edge cases | FR-003/007/008/010 | SC-002/003/004/005/006 |

---

## Notes

- `[P]` = different files, no dependency on incomplete work; same-file (`styles.css`) tasks
  are sequential.
- `[Story]` labels appear only on US1–US3 tasks (Setup/Foundational/Polish have none).
- **Do not** edit anything under `src/content/`, `src/engine/`, `src/state/`,
  `src/engine/save/`, or `src/lib/`, and **do not** modify any test file — presentation only.
- Preserve every DOM text node, role, `aria-label`, and the Essence live region (regression
  boundary in contracts/ui-states.md §B).
- Commit after each task or logical group; stop at any checkpoint to validate a story
  independently.
