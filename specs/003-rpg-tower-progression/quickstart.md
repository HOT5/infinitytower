# Quickstart: RPG Tower Progression

**Feature**: `003-rpg-tower-progression` · **Phase**: 1

How to run, test, and manually verify the rework. Scenarios mirror [spec.md](./spec.md) acceptance
criteria and the frozen math in [contracts/formulas.md](./contracts/formulas.md). This is a
validation/run guide — implementation detail lives in `tasks.md` and the code.

## Prerequisites

- Node.js 18+ and npm
- A modern browser

## 1. Install & run

```powershell
npm install            # no new runtime deps vs. main
npm run dev            # open the printed http://localhost:5173
```

## 2. Test & static checks

```powershell
npm run test           # vitest: stats, combat, leveling, progression, content, migrate, smoke
npm run typecheck      # strict TS; no native number in engine gameplay math
npm run lint           # eslint
npm run build          # tsc --noEmit && vite build
```

Definition of done for this feature: **all green**, every formula table in `contracts/formulas.md`
covered by a unit test, and the manual scenarios below pass.

## 3. Validate by user story

### US1 — Begin the climb (P1, MVP)
1. Open a **fresh** game (clear `localStorage` key `infinity-tower/save` first).
2. Confirm the character shows **Level 1 · HP 100/100 · MP 10/10 · Attack 20 · Defence 10 ·
   STR 10 / AGI 10 / INT 10** (formulas §1).
3. The first enemy is **Floor 0 / Zone 1** with **HP 20 · ATK 4 · DEF 2** (formulas §4) and the
   only action is **Punch**.
4. Click **Punch** once → enemy takes `damage(20, 2) = 20` → enemy HP 0 → **defeated**; **+5 XP**
   and **+2 Spirit Stones** awarded (formulas §5); the next enemy appears.
5. Reload the page → Level, XP, attributes, current HP/MP, position, and enemy HP are restored.

✅ Maps to US1 scenarios 1–7 and SC-001 (first punch + reward within ~15 s).

### US2 — Level up & allocate (P1)
1. Defeat enemies until **cumulative XP ≥ XPreq(1) = 100** → **Level 2**, **+5 unspent points**;
   surplus XP carries over (formulas §2).
2. Allocate **+1 STR** → **Max HP +10** and **Attack +2**, MP/Defence unchanged. Allocate **+1
   AGI** → **Defence +1**. Allocate **+1 INT** → **Max MP +1**.
3. Use **Auto / even split** with points remaining → points spread evenly across STR/AGI/INT
   (remainder favors STR then AGI); derived stats recompute to match formulas §1.

✅ Maps to US2 scenarios 1–5.

### US3 — Climb floors & zones (P2)
1. Verify deeper enemies are stronger and reward more: a **Floor 0 / Zone 5 / L3** grunt is
   **HP 156 · ATK 24 · DEF 11** and gives **33 XP / 13 Stones**; a **Floor 1 / Zone 1 / L4** grunt
   is **HP 120 · ATK 22 · DEF 10 / 30 XP** (formulas §4–5, spec Tables C & E).
2. Clear the **last enemy of a zone** → the zone is marked cleared, the next zone unlocks, and the
   zone **respawns** for grinding.
3. Clear the **last zone of Floor 0** → **Floor 1 unlocks**; an explicit **Ascend** action moves you
   to Floor 1 / Zone 1 (never auto-forced).
4. Open the **Tower Map** → select any **unlocked** zone to grind; confirm **Floor 3 is locked**
   until Floors 0–2 are fully cleared (formulas §7).

✅ Maps to US3 scenarios 1–7 and SC-004/SC-008.

### US4 — Author content as data (P2)
1. In `content/tower.ts`, add a new `EnemyDef` to a zone (unique id, an existing `archetype`, a
   `level`) → reload → it appears in order with correct derived stats/rewards. **No engine edit.**
2. Add a floor with **1 zone** and another with **7 zones**; a zone with **2 enemies** and one with
   **30** → all load and play (no fixed cardinality).
3. Introduce a **duplicate id** or an **empty zone** → `validateTower` reports the problem at
   startup (it does not silently break the climb).

✅ Maps to US4 scenarios 1–4 and SC-003.

## 4. Edge cases to spot-check

- **Defeat**: let HP reach 0 on Floor 2 / Zone 5 / enemy 5 → you keep Level/attributes/XP/Stones,
  heal to full, and resume at **Floor 2 / Zone 5 / enemy 1** (FR-008a).
- **Multi-level XP**: grant a large XP enemy → crossing several levels at once awards
  `pointsPerLevel × levels` and leaves the correct banked remainder.
- **Mid-fight reload**: reload while an enemy is partly damaged → its remaining HP is restored.
- **Deep numbers**: jump position/level high (via a test) → all stats/XP/damage stay finite and
  formatted (never `Infinity`/`NaN`) past `1e15` (SC-006).

## 5. Save compatibility (SC-005)

1. With a **pre-rework (v1)** save present (has `essence`), load the game → no crash; the prior
   balance appears as **Spirit Stones**; a fresh Level-1 dao starts on Floor 0; legacy generator/
   skill data is parked (not shown).
2. Save → reload a **v2** game → Level, XP, attributes, HP/MP, Spirit Stones, `clearedZones`, and
   position are identical.

See [contracts/save-schema.md](./contracts/save-schema.md) for the envelope and migration details.
