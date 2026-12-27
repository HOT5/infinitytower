# Phase 1 Quickstart: Validation Guide

How to prove item 175 works end-to-end. References
[data-model.md](./data-model.md), [contracts/vein-save-migration.md](./contracts/vein-save-migration.md),
and [contracts/vein-row-feedback.md](./contracts/vein-row-feedback.md) rather than repeating them.

## Prerequisites

- npm (not pnpm) with `node_modules` present in the worktree.
- Dev server for this worktree on **http://localhost:5174** (5173 is occupied by another
  server serving unknown code). Detached log: `%TEMP%\it-dev.log`.
- Playwright + Chromium available (web-game-playtest runner).

## 1. Targeted automated checks (FR-011)

Per owner policy the full suite runs in CI only. Run **only** the files touched by this
feature locally:

```bash
npx vitest run tests/unit/mining/vein-save.test.ts tests/unit/vein/simulation.test.ts
```

Expected:
- v2 envelope with pre-x5 remainders → loads to v3, reachable layers refilled to
  `layerBlockBudget`, preserved fields intact (migration contract invariants 1–3).
- v3 envelope → remainders unchanged (no refill on a current save).
- v1 envelope → regenerates to a healthy v3 field.
- Malformed / unknown-version / corrupt → fresh + one warn, no throw.
- Tool-gap `mineVein` → block message, remainders/depth/stock unchanged (feedback contract).
- Simulation session invariants still hold.

## 2. Local gates

```bash
npm run typecheck
npm run lint
```

Expected: both green (no new errors; the diff adds no code comments).

## 3. Manual playtest (web-game-playtest skill)

Drive the running build at http://localhost:5174 with real inputs. Verify at **1116px**
(desktop) and **390px** (phone):

| Case | Steps | Expected |
|------|-------|----------|
| Dig flow | Open Mine, prospect/discover a vein, mine blocks | blocks decrement, stock grows, no console errors |
| Vein depletion | Mine a vein to the final layer | descends/respawns to a **fresh full-budget** cell (never "spawns depleted") |
| Layer switching | Use depth marks to preview layers | preview updates; Mine state correct; no misleading note |
| Regrow / respawn | Deplete the last layer | respawn is fresh at current budget |
| Discovery flow | Sample an unknown vein to threshold | identifies at 10 samples |
| Save/load roundtrip | Play, reload | state persists; **old (pre-x5) save loads with refilled veins** |
| Tool-gap feedback | Equip a weak pickaxe, mine a harder vein | honest block message, blocks do **not** move, no false success |
| Text cleanup | Inspect Mine UI | no "Layer depleted.", no "· equipped", no "You mine the … vein." |

Capture console errors/warnings and screenshots; delegate image inspection to a subagent
for a text-only verdict (never read screenshots in the main context).

## 4. Post-implement obligations

- `/ponytail-debt` — resolve/remove any `ponytail:` comments introduced (Principle X).
- Update the Feature Ledger `.specify/memory/roadmap.md` (quality gate #4).
- Commit + push branch `175-mine-bugs`, open PR to `main` titled "175 …", add an honest
  `confidence:` label, do **not** merge.

## Expected end state

A player with an old save no longer sees "already depleted" veins; a tool-gap strike
reports honestly instead of falsely succeeding; the Mine row reads clean at both widths.