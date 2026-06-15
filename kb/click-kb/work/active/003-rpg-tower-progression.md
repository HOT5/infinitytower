---
date: "2026-06-15"
description: "Spec-driven development log for the RPG Tower Progression rework — reframes Infinity Tower from a passive Essence-clicker into a character-driven combat climb (attributes, leveling, Floors→Zones→Enemies). Tracks the Spec Kit specify, clarify, plan, tasks and implement lifecycle and links back to the source spec."
project: "RPG Tower Progression"
status: active
tags:
  - work-note
  - sdd
  - engine
  - gameplay
---

# RPG Tower Progression (Attributes, Combat & Content Restructure)

Spec-driven development log for the `003-rpg-tower-progression` feature. The source specification lives under `specs/003-rpg-tower-progression/`. A **concept rework**: you are a lone **dao** climbing an endless tower — punch enemies, earn XP + Spirit Stones, level up your STR/AGI/INT, and ascend a data-driven **Floors → Zones → Enemies** hierarchy. See [[Index]] for the work map of content.

<!-- SPECKIT:SDD START -->
## SDD Lifecycle

- **Specified** — 2026-06-15 · `specs/003-rpg-tower-progression/spec.md`
- **Clarified** — 2026-06-15 · 5 questions resolved (economy disposition · combat cadence · defeat consequence · attribute allocation · navigation/unlock)
- **Planned** — 2026-06-15 · `specs/003-rpg-tower-progression/plan.md` (+ research, data-model, quickstart, contracts/{formulas,engine-api,content-schema,save-schema})
- **Tasked** — 2026-06-15 · `specs/003-rpg-tower-progression/tasks.md` (51 tasks, US1→US4 + Setup/Foundational/Polish)
- **Implemented** — 2026-06-15 · all 51 tasks complete; 85/85 tests green, typecheck + lint clean; US1 validated live in-browser
<!-- SPECKIT:SDD END -->

## What shipped

- **Player model**: STR/AGI/INT → derived HP/MP/Attack/Defence via linear coefficients (`Max HP = STR×10`, `Attack = STR×2`, `Defence = AGI×1`, `Max MP = INT×1`). Base 10/10/10 ⇒ HP 100 / MP 10 / Attack 20 / Defence 10.
- **Leveling**: `XPreq(L) = round(100 × L^1.5)`; a single award may cross multiple levels; **+5 allocatable points** per level (manual +STR/+AGI/+INT or one-tap auto/even-split, remainder favors STR then AGI).
- **Combat**: active click-to-**Punch**; deterministic damage `max(1, round(atk×100/(100+def)))` (diminishing-returns mitigation, never below 1); a surviving enemy counterattacks exactly once; **defeat = no progression loss, heal to full, respawn at enemy 0 of the current zone**.
- **Content**: `Floors → Zones → Enemies` as ordered, arbitrary-length arrays + `EnemyArchetype` templates; effective enemy stats and XP/Stones rewards **derive** from floor×zone×level (multiplicative). New content = data edit, zero engine change (validated by `validateTower`).
- **Navigation**: sequential unlock (a zone needs its predecessor cleared; a floor needs all lower floors cleared); clearing a zone respawns it for grinding; **player-confirmed Ascend**; free re-selection of any unlocked zone.
- **Currency**: Essence **renamed to Spirit Stones**, dropped as loot, tracked + saved — **spending is out of scope** (future spec); legacy generators/skills parked.
- **Save**: bumped **v1 → v2** with a forward migration (`essence`→`spiritStones`, fresh dao seeded, legacy economy parked); `reconcileWithContent` clamps position/pools and restores enemy HP.

## Architecture notes

- Split the former monolithic `engine/economy.ts` into a type hub `engine/model.ts` + focused **pure** modules `stats` / `combat` / `leveling` / `progression` / `validate` — each independently unit-tested, framework-free, no RNG (Constitution IV).
- All balancing constants live in `content/tuning.ts` (FR-015) so re-tuning never touches engine code (Constitution II). `content/` = `tuning` + `archetypes` + `tower`.
- All unbounded gameplay numbers are `Decimal` (including **player level**); only `src/lib/decimal.ts` imports break_infinity.js (Constitution III). Position indices stay native `number`.
- Combat is event-driven (a `punch` intent); `engine/tick.ts` is kept as a pure **inert seam** so a future purchasable **idle auto-attack** reuses the same deterministic resolution (FR-007) — no re-architecture needed.
- UI recomposed into `CharacterPanel` + `CombatView` + `AttributeAllocator` + `TowerMap` + `SpiritStonesCounter`, themed with the spec-002 whiteboard tokens. Old Essence components removed.

## Gotchas / learnings

- The spec's worked enemy-stat example table (Table E) had arithmetic errors (F0/Z5/L3 and F1/Z1/L4) that contradicted the FR-014 formulas; corrected during planning so examples match the authoritative math (required by SC-002). Lesson: recompute every worked example against the formula before freezing a contract.
- `validateEnvelope` must do **version-agnostic** structural checks only, so a v1 save survives to `migrate`; version-specific shape is enforced by `migrate` + `deserialize`. Validating the v2 shape too early would reject (and wipe) v1 saves.
- ESLint (`@typescript-eslint/recommended`) flagged the intentionally-unused `tick`/`advanceTo` seam params; added `argsIgnorePattern: "^_"` so the documented seam signature is allowed.
- Browser validation gotcha: stale `localStorage` from a prior session made one punch *look* like many; clearing the save key and retrying confirmed one punch = exactly one exchange (XP +5, Stones +2, next enemy presented). Always reset local state before a manual single-action check.

## Related

- [[Index]]
- [[001-core-clicker-mvp]]
- [[002-whiteboard-ui-theme]]
