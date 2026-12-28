# Quickstart Validation: Admin Grant Catalog (202)

Validation guide only — implementation details live in `tasks.md`; contracts
in `contracts/admin-grant.md`; entities in `data-model.md`.

## Prerequisites

- Branch `202-admin-cheat-panel`, dependencies installed (`npm ci`).
- Owner policy: **tests run in CI only** — never run `npm run test` locally.
  Local gates are typecheck + lint; in-game verification uses
  `/web-game-playtest`.

## Local gates

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # ESLint
```

Expected: both green.

## Playtest scenarios (dev server + web-game-playtest)

1. **Entry point (FR-001, FR-012)**: `npm run dev`, open the Steam Age
   screen, open Settings → "Admin grants" button present; panel opens with
   all five categories listed. Confirm the dormant coal `MineScreen` has no
   such entry.
2. **Catalog completeness (FR-002/003, SC-003)**: page through categories —
   counts match content: 42 resources, 60 vein materials, 8 stations, 3
   pickaxes, 35 quests in 3 chapters; fresh profile shows zero/none owned.
3. **Category grant (US2)**: fresh profile → grant Resources → inventory
   panel shows 100 of each; grant Tutorial chapter quests → Quest Book shows
   the 7 tutorial quests completed and stone gathering unlocked; grant
   Stations with the workbench already installed → no duplicate, others
   installed.
4. **Grant everything (US3)**: fresh profile → confirm dialog appears on the
   bulk button, cancel changes nothing; re-run confirmed → 35 quests
   completed, 8 stations installed, 3 pickaxes owned (Flint → Copper →
   Iron), resources at 100; no console errors (SC-002).
5. **Idempotency (SC-005)**: run Grant everything twice on the same profile —
   quest/station/pickaxe state unchanged on the second run.
6. **Persistence (SC-004)**: after a grant, Export save → Reload → Import —
   granted state reproduces exactly; also plain page reload.
7. **Visual consistency (SC-006)**: panel sits inside the fixed 1280×720
   viewport with no overflow; chapter-nav/list/detail language matches the
   Quest Book.

## CI checks

- New unit tests in `tests/unit/steam/` (admin grant: fresh-state grant-all,
  idempotency, proof-quest consistency, legacy untouched) pass in the CI run.
- Existing suite stays green (combat-regex UI gate included — no forbidden
  words introduced by the panel).