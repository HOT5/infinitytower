---

description: "Task list for 022 ITRTG-Style UI Redesign"
---

# Tasks: ITRTG-Style UI Redesign (022)

**Input**: Design documents from `/specs/022-itrtg-ui-redesign/`

**Prerequisites**: plan.md, spec.md, design-notes.md (binding), contracts/ui-theme.md

**Tests**: CI-only per owner policy — Vitest is NOT run locally. Regression weight sits on the contract file (contracts/ui-theme.md §1) + local gates (`typecheck`, `lint`, `build`) + screenshot review.

**Organization**: Phase 0 captures the "before" evidence on the clean tree; Phases 1–7 implement in dependency order; Phase 8 runs gates + captures "after" + updates the ledger.

## Format: `[ID] [P?] [Story] Description`

## Phase 0: Before-Evidence (clean tree, blocking)

- [ ] T000 Write a throwaway Playwright script (repo root, uncommitted; system Edge via `channel: 'msedge'`, viewport 1280×720). Seed an identical state for both capture rounds: 40 swings on Mine → Market → Sell everything → shop nothing yet. Capture all five screens (`before-{mine,inventory,equipment,shop,market}.png`) into `specs/022-itrtg-ui-redesign/screenshots/`. Run against `npm run dev`. Delete the script from the repo before commit (keep a copy outside the repo for the after-round).

**Checkpoint**: Before-pair exists. Any later doubt about "did it look like this before" is settled.

## Phase 1: Foundational — tokens, rarity, icons (blocking)

- [ ] T001 [US6] Create `src/ui/components/rarity.ts` per contracts/ui-theme.md §2 (pure mapping module + `ponytail:` ceiling comment).
- [ ] T002 [US6] In `src/ui/styles.css`: delete dead legacy blocks per design-notes.md §8 (whiteboard game-era blocks, RPG-tower section, hidden tallies/bars/rows, `.sketch-frame`, `.nav-rail__*`, `.shell-body`, `.zone-banner`, `.top-bar__title/__actions`, `.mine-inventory*`, `.mine-bottom-row`, `.mine-equipped-label`, `.mine-block-progress*`, `.mkt-grid`, `.mkt-sell-btn`, `.shop-balance`, `.shop-section-label`, `.inventory-channel*`, `.market-channel*`). Verify no deleted class appears in any mounted TSX.
- [ ] T003 [US6] Rewrite the Emerald Glass section header + `:root` token block into Charcoal Forge per design-notes.md §1 (retint existing names; add `--panel`, `--panel-2`, `--edge`, `--ember`, rarity vars). Retint body/backdrop/app-shell ambient washes.

**Checkpoint**: Palette + rarity mapping exist; dead CSS gone; nothing mounted references deleted selectors (typecheck won't catch CSS — grep each deleted class against `src/ui/**/*.tsx`).

## Phase 2: Shell — topbar, settings, dialogs (US6)

- [ ] T004 [US4/US6] `App.tsx`: add CoinIcon to the credits chip and OreIcon to each ore wallet chip (markup only; `.wallet-chip` classes kept; `.brand-title` text kept).
- [ ] T005 [US6] styles.css: restyle topbar (solid bar, gold active pill, chip anatomy), brand mark, gear, settings overlay/menu/dialogs, ui-size controls, save-code area, focus-visible ring (gold) per design-notes.md §5-shell. Keep all existing class hooks.

**Checkpoint**: Shell reads as one dark panel theme.

## Phase 3: Mine screen (US1/US2/US5)

- [ ] T006 [US1] `MineScreen.tsx`: 3-column layout classes; add operations column markup (Haul / Next pickaxe + cost bar / Automation) reading only existing state; keep shaft selector markup and the bottom action row. New copy checked against the combat regex.
- [ ] T007 [US2] `VeinPanel.tsx`: add rarity accent classes to `.vein-channel` rows (via `oreRarity`/tier lookup from the rows' ore data already passed in); props unchanged; `.vein-channel` class + eligible/blocked semantics kept.
- [ ] T008 [US5] `SwingButton.tsx`: wire the swing animation — onClick adds `swinging` to the icon span, removes on `animationend` (or 350ms timeout fallback); float-pop markup/format kept.
- [ ] T009 [US1/US5/US6] styles.css: Mine screen section — shaft cards, vein panel, ops panels, MINE button (ember-gold, breathing re-tint), resurvey, float-pop re-tint, swing keyframes wired.

**Checkpoint**: Mine fills its stage; click feels like an event.

## Phase 4: Inventory (US2/US3)

- [ ] T010 [US3] `Inventory.tsx`: discovered ores → `.item-card` with rarity class + tooltip (H/D labels, price range, held, ≈ value); undiscovered → compact silhouette strip: hint line + 40px tiles that KEEP `.inv-card--undiscovered` + `aria-label="Undiscovered ore"`, icon rendered darkened (CSS filter), no "?" text cards. Keep `.inv-screen`, title, empty-hint.
- [ ] T011 [US2/US3] styles.css: Inventory section — card grid, item-card anatomy, `.tip`, silhouette strip.

**Checkpoint**: US3 scenarios pass on a fresh save (≤15% height for undiscovered).

## Phase 5: Equipment (US1/US2)

- [ ] T012 [US1] `EquipmentScreen.tsx`: keep hero cards + automation section; add ladder panel — all pickaxes as compact item cards (tier badge, icon, name, yield, H/D caps; equipped tag on the equipped card; lock glyph on locked cards). One "Equipped" word per screen (the hero badge); ladder equipped tag uses the same single instance — verify total count on the Equipment screen is intentional and the Shop screen keeps exactly one.
- [ ] T013 [US2/US5] styles.css: Equipment section — hero cards, cost-progress bar on the next-upgrade card, ladder grid, miner cards restyle.

**Checkpoint**: Equipment tiles its height; ladder reads as loot grid.

## Phase 6: Shop + Market (US1/US2)

- [ ] T014 [US1/US2] `ShopScreen.tsx`: column header summaries ("N / 7 owned"); rows gain stat lines (pickaxe: yield · H · D · hits/swing; miner: interval · upgrades), rarity accents, tooltips. Keep `.shop-row` classes, all buy-slot states, `aria-label="Buy {name}"`, and exactly one "Equipped" pill text on screen.
- [ ] T015 [US2] `MarketPanel.tsx`: header total-value span; rows gain rarity accents + tooltips (price range, held, est). Keep `.mkt-row` grid classes, `.mkt-row__price` exact `{price} cr` text, countdown markup/text, sell buttons + aria-labels.
- [ ] T016 [US1/US2/US6] styles.css: Shop + Market sections per design-notes.md §5.

**Checkpoint**: Both columns dense; market rows enriched without touching asserted text.

## Phase 7: Item-card + tooltip system (cross-cutting polish)

- [ ] T017 [US2] styles.css: finalize `.item-card` rarity system + `.tip` (incl. `.tip--below`) as shared utilities used by Phases 3–6; hover lift; edge-clipping sanity at grid boundaries.

## Phase 8: Gates, evidence, ledger

- [ ] T018 Run `npm run typecheck && npm run lint && npm run build` — all green. Fix fallout. Grep the contract file (§1) against the diff: every asserted selector/text present. Grep new copy against the combat regex.
- [ ] T019 Re-run the screenshot script (same seed steps) → `after-*.png` into `specs/022-itrtg-ui-redesign/screenshots/`. Review pairs: SC-001 density, SC-002 rarity/tooltips (hover one card in a scripted hover capture if cheap), SC-003 compact undiscovered, SC-006 reduced-motion (emulate via Playwright `reducedMotion: 'reduce'`, one capture).
- [ ] T020 Update `.specify/memory/roadmap.md` (Feature Ledger: new row + current-state + decision log entry) and `.specify/feature.json` (pointer to 022). claude-mem `memory_add` per workflow (decision: Charcoal Forge tokens; pattern: rarity.ts derivation; gotcha: CI-only tests → contract file).
- [ ] T021 `/ponytail-debt` — resolve `ponytail:` comments introduced in T001/T017 (keep the comment only if the ceiling note is still load-bearing).
- [ ] T022 Commit (screenshots included), push branch, `gh pr create` against `main`: description with spec path, per-screen change list, acceptance-scenario → evidence mapping, before/after screenshots (repo-relative paths). Do NOT merge/approve. Report PR URL.

## Dependencies & Execution Order

- Phase 0 first (clean tree). Phase 1 blocks everything visual. Phases 2–6 are screen-ordered but share styles.css → sequential. Phase 7 after all card surfaces exist (shared system extracted once). Phase 8 last.
- T018 must precede T019 (build the after-captures against a green build).

## Notes

- `[P]` parallel markers: none — one worker, one stylesheet.
- The throwaway screenshot script lives outside the commit (copy kept in the session scratch dir).
- ToolPanel.tsx / Sidebar.tsx and their CSS are intentionally untouched (dead-but-tested components; deletion is a separate chore).
## Revision R1 — ore iconography (2026-12-16, owner feedback on PR #28)

- [x] T023 Rewrite `OreIcon.tsx`: shared charcoal rock chunk + per-ore metal motifs (15 archetypes per design-notes §9); retune colliding hues in `oreColors.ts`; typecheck/lint/build green; re-capture after-screenshots; push to PR #28 branch.
- [x] T024 R2 (owner feedback round 1): recognizable per-ore motifs (§9) + larger icons + tile variants A/B explored; superseded by owner's variant C decision.
- [x] T025 R3 (owner variant C «Глубина», §10): tiles removed, floating icons at 20–56px, darkened depth surfaces, drop shadows; gates green; after-screenshots re-captured.
- [x] T026 R4 (owner rollback): revert §10 depth surfaces entirely, keep only icon treatment; backgrounds diff-verified identical to pre-C state; screenshots re-captured.
- [x] T027 R5 (owner feedback): float receipt becomes per-ore composite (icon + accent +N + name), fanned offsets for multi-ore swings; gates green.
- [x] T028 R6 (owner variant «Крупнее и с воздухом»): bigger composite float in a dark pill, raised clear of the button; gates green; mine screenshot re-captured.
- [x] T029 R7 (owner «faster»): float-pop 0.45s with compressed curve; burst-accumulation checked; gates green.
- [x] T030 R8 (owner feedback): Equipment hover tooltips — opaque locked-card tip, row-1 flip, sibling z-bump, single-tip guard; before/after shots; gates green.
- [x] T031 R9 (owner feedback): tooltip reveal switched to :focus-visible (no :focus-within stick after click); keyboard nav preserved; probe + screenshots; gates green.
