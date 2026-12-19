# Quickstart: Validation Guide (feature 036)

How to validate the shipped feature. Owner policy: **tests run in CI only** —
never run vitest locally in workers. Manual checks use the dev server
(detached per owner rule: WMI `Win32_Process Create`, cwd
`C:/Users/danii/orca/infinitytower`, log `%TEMP%\it-dev.log`,
http://localhost:5173/). Programmatic checks first (Playwright MCP DOM
assertions, no screenshots) per owner rule; screenshots are a last resort
(≤ 2, fresh subagent, text verdict only).

## 0. Prerequisites

```bash
cd C:/Users/danii/orca/infinitytower
git checkout 036-tier-shafts-mining-exp && git pull
npm install            # npm, NOT pnpm (owner rule — pnpm absent)
npm run typecheck && npm run lint    # local gates allowed; tests are CI-only
```

## 1. Content loads clean (FR-007)

- Module-load validation throws in dev on any problem → simply starting the
  dev server proves `validateMiningContent` returns [] on the reshape.
- Playwright check: load http://localhost:5173/ → mine screen renders,
  console has no `[content] Invalid mining content` error, shaft selector
  lists exactly **3** shafts: Surface Shafts (unlocked), Iron Shafts (locked,
  "Earn 75 cr to unlock"), Gold Shafts (locked, "Earn 2500 cr to unlock")
  (SC-001).

## 2. Pool draws vary and respect weights (FR-002/FR-003, SC-002)

- Dev-only: use the admin grant path (ADMIN_ENABLED) to unlock tier-2, then
  Resurvey repeatedly (deplete → resurvey) and watch the VeinPanel title/ore
  rows: bodies come only from the pool; Copper-family (tier-1) and
  Magnetite/Iron (tier-2 bulk) appear visibly more often than Mica/Oil Sand
  (tier-2 rare tail). Exact weighted-draw assertions live in CI tests
  (seeded RNG, contract shaft-consolidation §4.5).

## 3. XP accrual + feedback (FR-009…FR-013, SC-003/SC-004)

- Swing repeatedly on the starter shaft → left-rail stamp shows "MINING / Lv
  1" with the XP bar filling; at 83 XP the level flips to 2 and ONE
  "Mining Level 2" toast rises (R6: one per gain).
- Buy/grant an auto-miner, let it extract (online + after a reload for
  offline catch-up) → player XP does NOT move (SC-003).
- Reload → XP persisted, level identical (derived, never persisted —
  SC-004). Curve checkpoints are CI-pinned (83 / 13,034,431).

## 4. Migration (FR-008, SC-005)

- Take a pre-036 save (any v18 localStorage export, or the CI v18 fixture):
  load → no crash, credits/inventory/pickaxes/miners/furnace/research
  preserved, unlocked shafts mapped onto consolidated ids, active shaft
  resolved (mica → Iron Shafts), mining XP starts 0. Automated in CI
  (contract save-migration-v19 §4).

## 5. No gameplay drift (SC-006)

- CI: identical state+seed runs with and without XP deltas → yields, prices,
  unlocks bit-identical. Manual spot-check: same seed, same swings before/
  after a level-up → identical ore gains.

## 6. CI gate

Push the branch → PR (created at IMPLEMENT step, pre-approved within the
flow) → GitHub Actions runs typecheck/lint/test; watch via
`orca automations watch-pr`. Tests map 1:1 to the acceptance scenarios
(contract mining-xp §5, save-migration-v19 §4, shaft-consolidation §4).