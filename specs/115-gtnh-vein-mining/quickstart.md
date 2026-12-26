# Quickstart: GTNH Vein Mining Rewrite (115)

Validation guide for the implement step. Tests run in CI only (owner policy) — local gates
are typecheck and lint. See `data-model.md` for shapes and `contracts/` for the binding
tables; this file lists runnable checks and expected outcomes, not implementation code.

## Prerequisites

- `npm install` (npm only — never pnpm).
- Branch `HOT5/115-gtnh-vein-mining`; `/frontend-design` gate cleared before any UI edit.

## Local gates

```bash
npm run typecheck
npm run lint
```

Both must be green; no code comments anywhere (owner rule).

## CI test commands (new/changed files)

```bash
npx vitest run tests/unit/vein/content.test.ts
npx vitest run tests/unit/vein/engine.test.ts
npx vitest run tests/unit/mining/vein-save.test.ts
npx vitest run tests/smoke/steam-mvp.test.tsx
npx vitest run tests/smoke/app.test.tsx   # combat-regex gate stays green
```

## Scenario 1 — Content validator (US4 scenario 4)

`content.test.ts`: catalog matches the contract exactly (21 mixes / 60 materials / 3 tiers /
smelt source lists / exemption list); each of the 7 contract §7 validator rules rejects a
mutated fixture with a named problem string.

## Scenario 2 — Generation and determinism (US4 / SC-002 / SC-003)

`engine.test.ts`: generate fields from 100 seeds — every field has ≥ 2 cells of each of the
21 mixes and exactly 120 filled cells; two runs from one seed produce identical
cell-by-cell mixes and an identical yield sequence over a long scripted mining session.

## Scenario 3 — Respawn floor (US4 scenario 3 / SC-007)

Scripted depletion: mine a floor-protected mix's last 2 instances out → the same mix
respawns in the same cell as unknown; deplete a mix above the floor → a lottery mix
respawns; over a scripted 1 000-action session no mix drops below 2 and the world never
exceeds 120 instances.

## Scenario 4 — Discovery flow (US3 / SC-005)

Fixed seed + Flint pickaxe: `discover` walks to the first unknown cell; the first 9 blocked
attempts change nothing; the 10th successful block identifies the vein — a derived row
"<Mix display name> vein" appears with counter X incremented; `mineVein` on that row yields
per the current layer's role weights regardless of character position; tier-blocked mining
yields nothing with a `tool-gap` reason and consumes no block.

## Scenario 5 — Gathering, smelting, crafting (US1 / US2 / SC-004)

Fresh profile: forest gather adds wood/flint with no gate; each contract ore smelts 1:1 to
its ingot and a non-source ore is blocked with a reason; the three pickaxes craft in order
from smelted inputs (prerequisite denial before tier 1 is owned), owned permanently,
equipped = highest owned; tiers 4–9 absent.

## Scenario 6 — Save round-trip and migration (US5 / SC-006)

`vein-save.test.ts` per the save-migration contract §5:

1. real-shaped coal v21 envelope → carried coal/iron/copper/gold amounts identical, v21
   bytes unchanged, fresh field from the new mining-loop seed, playable in one interaction;
2. real-shaped steam v22 envelope (incl. `legacy` slice) → wood/copper/tin/iron/coal/gold
   carried identically, steam state unchanged;
3. both present → surviving ids equal the sum; neither envelope modified;
4. malformed garbage → fresh start, exactly one console warning, no throw;
5. re-save + reload → lossless round-trip (stock, rng, cells, progress, pickaxes).

## Scenario 7 — Playable session (SC-001 / SC-008)

`npm run dev`, fresh profile: Forest → Gather flint + Cut wood → Workshop → craft the Flint
pickaxe → Mine tab → Discover (character walks) → Mine block ×10 → the vein row appears →
mine via the row button → reload → state persisted. Power/Tower/Overview still render their
frozen mock state; the coal control room is not routed but its code and envelope remain.