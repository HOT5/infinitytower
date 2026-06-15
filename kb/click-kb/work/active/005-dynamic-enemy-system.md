---
id: 005-dynamic-enemy-system
status: implemented
spec: ../../../../specs/005-dynamic-enemy-system/spec.md
plan: ../../../../specs/005-dynamic-enemy-system/plan.md
updated: 2026-06-15
---

# 005 Dynamic Enemy System

## Shipped

- Replaced fixed zone enemy lists with reusable enemy identities and per-zone encounter rules.
- Added exact min/max quantity, HP, Attack, Defence, XP, and Spirit Stone ranges for the current seed tower content, preserving existing balance while enabling future variability.
- Added deterministic seeded RNG helpers and dynamic roster generation.
- Persisted generated active runs and RNG state in save v3 so reload/export/import cannot reroll current enemies or pending rewards.
- Added v2 -> v3 migration and reconciliation repair for missing/stale active runs.
- Updated previews and combat UI to show generated roster count, quantity ranges, stat ranges, and reward ranges.

## Validation

- `npm run typecheck` passed.
- `npm run lint` passed with the existing TypeScript support warning from `@typescript-eslint`.
- `npm run test` passed: 119 tests.
- `npm run build` passed.

## Notes

- Current content uses exact ranges first; widening ranges is now a data/balance change.
- Luck plumbing is neutral for this feature, but bounded reward roll helpers already clamp favorable outcomes inside authored min/max ranges.
