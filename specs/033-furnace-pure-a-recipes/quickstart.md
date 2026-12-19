# Quickstart: validating 033 — Furnace Pure-A Recipe Rows

Validation guide for the implementer and the owner. References:
[contracts/ui-contract.md](./contracts/ui-contract.md),
[data-model.md](./data-model.md), spec acceptance scenarios.

## Prerequisites

- Branch `033-furnace-pure-a-recipes` checked out, fresh
  (`git fetch --all --prune`), `npm install` done if `node_modules` missing.
- Tests run in **CI only** (owner policy) — never run Vitest locally.

## Run it

1. Start the dev server (agent rule: detached, via WMI — see
   `.specify/memory` owner notes; log to `%TEMP%\it-dev.log`).
2. Open http://localhost:5173/ → **Furnace** tab (a fresh save shows the
   ungated recipes; grant copper via the admin panel to see the enabled state).

## Scenarios (map to spec stories)

| # | Do this | Expect | Story |
|---|---------|--------|-------|
| 1 | Look at the copper row | Main line: copper ore icon → bold arrow → copper ingot icon (same size); **no** recipe title; small "10 Copper → 1 Copper Bar" under the flow | US1 (SC-001) |
| 2 | Compare the ingot against the copper ore dots | Same copper palette; reads as a 3D ingot (top face + highlight), not a coin/flat rect | US2 |
| 3 | With ≥10 copper: click **Queue**; without: check the button | Orange "Queue" when affordable; disabled reason ("Queue full" / "Need N more Copper") otherwise — both exactly as before; aria-label still names the recipe | US1 sc.3–4, FR-010 |
| 4 | Read every visible recipe name | None starts with "Smelt" ("Copper", "Iron", "Magnetite", …) | US3 (SC-002) |
| 5 | Look at the iron row and one other row | Layout unchanged (icon + name + conversion text), only the name shortened; no ingot icon anywhere but copper | US3 sc.2 (SC-004) |
| 6 | Queue a batch, watch the Queue section | Timer/held/needed/progress behave as before; queue rows keep their text conversion | FR-009 (SC-003) |
| 7 | Resize to the standard 1280×720 stage | Flow + right cluster never overlap or wrap | Edge case |

## Local gates + CI

- Local: `npm run typecheck` and `npm run lint` green.
- CI (GitHub Actions on the PR): `test` green — includes the updated
  `FurnaceScreen.test.tsx` / `research-gating.test.tsx` locators and the new
  no-"Smelt"-prefix content guard.

## Done means

SC-001…SC-005 all hold, quality gates 1–7 of the constitution pass
(`.specify/memory/constitution.md`), Feature Ledger updated.