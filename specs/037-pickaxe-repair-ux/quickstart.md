# Quickstart: Validating the Pickaxe Repair Discoverability Fix (037)

**Feature**: 037-pickaxe-repair-ux | **Date**: 2026-12-19

Runnable validation scenarios proving the feature works end-to-end. Per owner
policy: **no local Vitest runs** (CI only), **no screenshots** — programmatic
DOM/state checks (Playwright) only.

## Prerequisites

- Repo on branch `037-pickaxe-repair-ux` with the implement step applied.
- Dev server: **reuse a running one if present** at http://localhost:5173
  (the owner may be playing — never restart or kill it). Otherwise start it
  detached per the owner rule (WMI `Win32_Process` Create, `cmd /c npm run dev`,
  cwd `C:/Users/danii/orca/infinitytower`, log `%TEMP%\it-dev.log`).
- Local gates before push: `npm run typecheck` && `npm run lint` (both green).
- Seeding idiom for state: the dev-only admin panel (Settings → Admin panel,
  localhost-gated) or `adminGrant` store dispatches — the established test
  idiom. Durability is NOT grantable via admin; wear it by swinging or set
  `pickaxeDurability` in the localStorage save and reload (dev-only validation).

## Scenarios

### 1. Fresh save — full durability is visible everywhere (US1 s1/s3, US2 s1–2)

1. Reset progress (fresh starter: Wooden Pickaxe, `200/200`).
2. **Mine screen**: DOM check — the equipped row shows the pickaxe name AND a
   durability indication reading `200 / 200`; NO worn chip/warning element.
3. **Equipment screen**: the equipped hero card shows the Repair control
   **visible and disabled** (full durability), and an owned ladder card for the
   Wooden Pickaxe does the same.

### 2. Swings update the display live (US1 s4, FR-002)

1. On the Mine screen, swing ≥ 5 times; DOM check — the equipped indication
   reads `195 / 200` (or the post-swing value) with **no page reload**.
2. Still no worn chip (band starts below 50 for the starter tier).

### 3. Shortfall is explicit (US2 s4, SC-002)

1. With zero lignite held: the Repair control is visible + disabled and the
   materials row beside it shows a red `0/5` lignite chip (have/need).
2. Grant 3 lignite → chip shows `3/5`, still red, still disabled.

### 4. Repair works end-to-end (US2 s3/s5, FR-007 regression)

1. Grant enough lignite (≥ 5) with the pickaxe worn (scenario 2 state or a
   save-set durability): Repair becomes **enabled**; chips turn green (`5/5`).
2. Click Repair → DOM/state check: durability back to `200 / 200`, worn chip
   gone, lignite reduced by exactly 5, nothing else consumed.

### 5. Worn band styling (spec edge case — gate output)

1. Set durability below `50` (25% of 200) via the save; reload.
2. Mine screen indication shows the worn state (chip/escalated styling per the
   `/frontend-design` gate record); yield penalty behavior is UNCHANGED
   (engine untouched — `wornHitsFactor` still applies; no DOM check needed
   beyond the visual state).

### 6. Auto-miners do not wear (FR-003 / US1 s5)

1. Record the equipped durability, run only an assigned auto-miner for a few
   seconds of production; DOM check — the indication value is unchanged.

### 7. Save round-trip (spec edge case "save/load")

1. With a partially worn pickaxe, reload the page (or import the save); the
   displays reflect the persisted durability (fallback `?? durabilityMax` for
   missing entries never crashes).

## Regression guard (FR-007/FR-009)

- `git diff --stat` vs the plan commit must show **zero** files under
  `src/engine/`, `src/content/`, `src/state/`, and no save-schema change
  (schema stays v19).
- CI runs the existing reducer/migration/toolWear suites unchanged plus the new
  UI tests (contract §3 mapping).