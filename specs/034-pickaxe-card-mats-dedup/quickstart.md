# Quickstart Validation: 034 — Pickaxe Card Duplicate Materials Row

Validation guide for the implement phase. Tests run in **CI only** (owner
policy — GitHub Actions); local commands are typecheck/lint and the dev
server for the owner's visual check.

## Prerequisites

- Branch `034-pickaxe-card-mats-dedup` up to date with its remote and
  standing on latest `main` (`git fetch --all --prune`; verified
  2026-12-19: tip `4753e22`, 0 behind `origin/main`).
- `/frontend-design` gate invoked before any code task (Principle XII).

## Automated validation (CI)

| Gate | Command (CI) | Expected |
|---|---|---|
| Typecheck | `npm run typecheck` | green |
| Lint | `npm run lint` | green |
| Test suite | `npm run test` | green, including NEW `tests/unit/ui/EquipmentScreen.test.tsx` (chip-count cases per `contracts/ui-contract.md` §1) and UNCHANGED `ToolPanel.test.tsx` / `tests/smoke/app.test.tsx` (SC-003 evidence) |

## Manual validation (owner visual check)

`npm run dev`, open the game, Equipment screen with the rusty pickaxe
equipped (fresh save → iron next tier, recipe chalcopyrite 30 / coal 15):

1. **All short (the reported case)**: card shows the requirements exactly
   once in the stat list, both chips red (`0/30`, `0/15` style), Craft
   disabled, and **no** second row under the Craft button.
2. **Partially short**: mine/grant chalcopyrite ≥ 30 (Admin grant or
   dev-tools) → single row now shows chalcopyrite green, coal red; still no
   below-button row.
3. **Fully covered**: grant coal ≥ 15 too → single all-green row, Craft
   enabled.
4. **Unchanged surfaces**: Shop tool list still shows its below-Craft
   missing-materials row when short; Ops column still shows its single
   materials row.
5. **Grep guard**: `eq-craft-missing` has zero references repo-wide after
   the change.

## Done signal

All CI gates green + owner confirms scenarios 1–4 on the running game +
Feature Ledger (`.specify/memory/roadmap.md`) updated. PR only after asking
the owner.