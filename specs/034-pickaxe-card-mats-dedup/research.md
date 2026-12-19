# Phase 0 Research: 034 — Pickaxe Card Duplicate Materials Row

**No NEEDS CLARIFICATION markers remained in the Technical Context** — the
spec's two open questions were owner-confirmed on 2026-12-19 (see
`spec.md` § Clarifications) and the root cause was verified in code before
specifying. This file records the verified findings and the resolved
decisions in the Decision / Rationale / Alternatives format.

## 1. Root cause (verified in code, 2026-12-19)

**Decision**: the duplicate is exactly two JSX sites in
`src/ui/screens/EquipmentScreen.tsx`, both introduced by the 028 tool rework
(commit `27239b7`):

- The full "Materials" stat row — `EquipmentScreen.tsx` ~99–102 — renders
  every recipe entry via `<MaterialsRow entries={nextPick.recipe ?? []} …>`
  (no `shortOnly`), green when covered, red when short.
- The below-button missing row — ~116–123 — renders
  `{!canCraft && <MaterialsRow … shortOnly className="eq-craft-missing" />}`,
  i.e. only the entries stock does not cover.

When **every** entry is short (the owner's reported case: next iron tier,
recipe chalcopyrite 30 / coal 15, fresh-save stock 0 — the spec describes it
as "13/30 gold, 0/15 ore"), both rows render identical chips. When only some
entries are short, the second row is a strict subset of the first — still
redundant, since the first row already color-codes the shortfall.

**Rationale**: grep-verified that `MaterialsRow`/`shortOnly`/`eq-craft-missing`
have no other consumers: `shortOnly` is used only by ToolPanel (~176–183,
kept — FR-004) and the deleted Equipment block; `eq-craft-missing` is
referenced only by the deleted JSX and its CSS rule (`styles.css` ~3061).

**Alternatives considered**: none needed — the defect is confirmed, not
hypothesized.

## 2. Which row goes

**Decision**: remove the below-button missing-materials row; keep the full
Materials stat row in the stat list.

**Rationale**: owner-confirmed (clarification 1). The stat row renders in
every affordability state (including craftable, where the below-button row
vanishes anyway) and already distinguishes covered from short entries —
FR-002 is satisfied by the surviving row alone.

**Alternatives considered**: keeping the below-button row and dropping the
stat row was rejected during specifying — the card would show no
requirements at all when the player can craft.

## 3. Scope boundary

**Decision**: the duplication is the only issue on the card (owner-confirmed,
clarification 2). ToolPanel and OpsColumn are out of scope and must not
change:

- **ToolPanel** (Shop tool list): its below-Craft `shortOnly` row is the
  only materials display for that tier on that surface — not a duplicate
  (FR-004). Its existing test (`ToolPanel.test.tsx` lines 74–92) asserts the
  row and stays green untouched.
- **OpsColumn**: renders a single full row (`ops-mats`, ~line 63) and no
  below-button row — already correct.

**Rationale**: owner scope guard; an over-broad "delete all
missing-materials rows" fix would regress shipped 028 FR-004 behavior (US2).

**Alternatives considered**: fixing at the shared `MaterialsRow` component
(e.g. dropping `shortOnly`) was rejected — it would silently change the Shop
surface and force a ToolPanel test rewrite for no benefit.

## 4. Test strategy

**Decision**: CI-only (GitHub Actions); no local Vitest runs per owner
policy. One NEW small test file (`tests/unit/ui/EquipmentScreen.test.tsx`)
encodes SC-001 by counting requirement chips in the next-tier card across
the three affordability states; no existing test changes.

**Rationale**: the change is a deletion, so the regression risk is someone
re-adding the row — a chip-count check is the smallest runnable guard
(constitution X: "lazy code without its check is unfinished", but YAGNI caps
it at one file / three small cases). Existing ToolPanel and smoke tests
already cover the untouched surfaces and must stay green as-is (SC-003).

**Alternatives considered**: extending `tests/smoke/app.test.tsx` was
rejected — the smoke suite is navigation-level; a dedicated per-screen test
file matches the `tests/unit/ui/` convention (FurnaceScreen, ToolPanel, …).