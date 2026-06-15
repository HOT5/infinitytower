# Quickstart: Validate the Tablet UI Restructure

**Feature**: 004-tablet-ui-restructure | **Date**: 2026-06-15 | **Plan**: [plan.md](./plan.md)

A runnable validation guide. It proves the landscape shell, navigation, settings gear, Tower
counts + zone preview, the compact-Home / full-Stats split, and — critically — that **no economy
or save behavior changed**. Details live in [contracts/ui-shell.md](./contracts/ui-shell.md) and
[contracts/preview-selectors.md](./contracts/preview-selectors.md); this file is the run/verify
checklist, not implementation.

## Prerequisites

- Node + repo deps installed (`npm install`).
- Commands (from repo memory): `npm run dev`, `npm run build`, `npm run test`, `npm run
  typecheck`, `npm run lint`.

## Setup

```pwsh
npm run dev      # Vite dev server (open the printed http://localhost:<port>/)
```

Validate in a **landscape** viewport (tablet/desktop width).

---

## Scenario 1 — Landscape shell + Home (US1, P1) 🎯 MVP

1. Load the app in a landscape viewport.
2. **Expect**: content is arranged **horizontally** — a persistent **icon nav** (Home · Tower ·
   Stats) beside the active screen, a **top bar** with the Spirit Stones balance and a top-right
   **gear**; **no** bottom Export/Import/Reset row.
3. **Expect**: **Home** is active by default, showing a **compact** player status (level, HP, MP)
   **next to** the mob-fighter (current enemy + **Punch**) — the core loop visible **without
   vertical scrolling** (SC-001).
4. Click **Punch** repeatedly. **Expect**: damage, counterattack, defeat → next enemy resolve
   exactly as before (existing combat behavior preserved).

✅ Pass: landscape shell renders; Home pairs compact status + fighter; punching works unchanged.

## Scenario 2 — Settings gear (US2, P2)

1. Click the top-right **gear**. **Expect**: a settings popover opens with **Export / Import /
   Reset**.
2. **Export** → the save code is revealed (as today). **Import** a valid code → progress loads;
   an invalid code → graceful error, existing progress preserved.
3. **Reset** → requires explicit confirmation; only on confirm is progress wiped.
4. Press **Escape** (or the close control). **Expect**: the popover closes and focus returns to
   the gear. Keyboard-only operation works throughout (SC-003, SC-009).

✅ Pass: all three actions live behind the gear and behave as before; no bottom bar.

## Scenario 3 — Tower screen counts (US3, P2)

1. Open **Tower**. **Expect**: all floors and zones with **locked / current / cleared** states.
2. **Expect**: each zone shows **defeated / remaining** (e.g., "1 defeated · 2 left") or a cleared
   badge (SC-004). On a fresh save, Floor 0 / Zone 1 shows `0` defeated · `3` left; cleared zones
   show full/`✓`.
3. Select an **unlocked** zone → the fight moves to its first enemy; return to **Home** to fight.
   A **locked** zone is visually distinct and **cannot** be selected.
4. Switch to another screen mid-fight and back. **Expect**: the in-progress fight (enemy,
   remaining HP, position) is **unchanged** (SC-010).

✅ Pass: floors/zones with correct states + per-zone counts; selection & state preservation work.

## Scenario 4 — Zone preview (US4, P2)

1. On **Tower**, **hover** a zone, then **keyboard-focus** it (Tab), then (touch) **tap** it.
   **Expect**: in all three input modes a preview shows **recommended stats** (target player
   Attack/Defence/HP), **average drop** (avg XP + Spirit Stones), and the **enemy roster** (each
   enemy type with **min–max** HP/Attack/Defence) (FR-017, FR-020, SC-005).
2. Preview the **same** zone again without changing state. **Expect**: **identical** values
   (deterministic — US4-2).
3. Fight through that zone. **Expect**: the rewards you actually receive match the previewed
   **average drop** model (same formulas — FR-019).
4. Preview a **locked** zone. **Expect**: stats/drop/roster still shown; the zone stays
   non-selectable.

✅ Pass: preview reachable by hover/focus/tap; values deterministic and consistent with combat.

## Scenario 5 — Stats screen + resource summary (US5, P2)

1. Open **Stats**. **Expect**: the **full** sheet — level, XP→next, STR/AGI/INT, HP, MP, Attack,
   Defence, unspent points, lifetime counters — **plus** a read-only **resource summary** (Spirit
   Stones + totals). There is **no** Inventory destination.
2. Allocate an attribute point (or **Auto**). **Expect**: derived stats recompute per the existing
   formulas (e.g., +1 STR ⇒ +10 Max HP, +2 Attack).
3. Compare any stat shown on **Home** with the same stat on **Stats**. **Expect**: they **agree**
   (Home is a strict subset — SC-006).

✅ Pass: full sheet + resource summary on Stats; Home subset agrees; allocation unchanged.

## Scenario 6 — Landscape-only fallback (FR-025)

1. Narrow the window / rotate to **portrait** below the supported width. **Expect**: a **"rotate
   your device"** hint; the shell stays mounted and no nav/action is permanently hidden. No full
   portrait reflow is expected.

✅ Pass: graceful landscape-only hint; nothing unusable.

---

## Automated checks

```pwsh
npm run typecheck   # strict TS: shell, screens, and engine/preview.ts type-clean
npm run lint        # eslint clean
npm run test        # Vitest: new preview.test.ts passes; engine/economy/save tests UNCHANGED;
                    #         updated smoke test asserts new shell (Home default → navigate to Stats)
npm run build       # tsc --noEmit && vite build succeed
```

### Zero-regression / save-compatibility (Constitution V; SC-007, SC-008)

1. Before building this feature, **Export** a save from the current (pre-restructure) app and keep
   the code.
2. After implementing, **Import** that code. **Expect**: it loads with **no migration** and **no
   data loss**; level/attributes/XP/position/Spirit Stones are intact and play continues
   identically.
3. Confirm **no** files changed under `src/content/`, `src/state/store.ts`, `src/engine/save/`,
   `src/lib/`, or any existing `src/engine/*` (only `src/engine/preview.ts` is **added**), and the
   save `version` is still **2** with no new migration.

✅ Pass: pre-restructure saves load unmigrated; all prior actions remain available and identical.

## Success-criteria coverage map

| Scenario | Success criteria |
|----------|------------------|
| 1 | SC-001, SC-007 |
| 2 | SC-003, SC-009 |
| 3 | SC-004, SC-010 |
| 4 | SC-005, SC-011 |
| 5 | SC-002, SC-006 |
| 6 | FR-025 |
| Automated / save-compat | SC-007, SC-008, SC-009, SC-011 |
