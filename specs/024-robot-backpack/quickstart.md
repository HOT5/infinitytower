# Quickstart: Robot Backpack

**Spec**: [spec.md](./spec.md) · **Plan**: [plan.md](./plan.md) · **Tasks**: [tasks.md](./tasks.md)

How to validate the feature once implemented. All behavioural verification is **CI-only** per owner policy — no local test runs. Local gates: typecheck, lint, build.

## 1. Build & static gates (local)

```bash
npm install           # if node_modules is absent
npm run typecheck     # tsc --noEmit
npm run lint          # ESLint
npm run build         # typecheck + vite build
```

All must be green before any behavioural check.

## 2. Engine behaviour (CI test suite)

```bash
npm run test          # Vitest — runs in CI
```

Key assertions (owning tests in `tasks.md`):

| Check | What must hold |
|---|---|
| Robot fills its own backpack | Ore lands in `miner.inventory`; `state.mine.inventory` unchanged (US1 scenario 1) |
| Full robot backpack blocks | Tick/catch-up: same state reference, no vein spend, no RNG consumed, `lastSwingMs` put (US1 scenario 2, FR-005) |
| Resume after Collect | Robot blocked → Collect → next tick mines again without re-assignment (US1 scenario 3) |
| Player backpack never gates robots | Player backpack full + robot space free ⇒ robot keeps mining (FR-006) |
| Collect conservation | `playerGain + robotRemainder == pre-collect load`, per channel (US2 scenario 2, SC-002) |
| Collect no-ops | Empty robot / zero player headroom / unknown tier ⇒ state unchanged by reference (FR-008) |
| Capacity upgrade | Level up ⇒ effective capacity += `capacityPerLevel`; refused at max / without credits (US3, SC-003) |
| Offline partial fill | Catch-up clamps to robot headroom; excess cut; `lastSwingMs` advances by formula (US1 scenario 4) |

## 3. Save migration (CI)

Load fixtures through `migrate()` / `loadGame()`:

- v12 with owned miners, no `inventory` → v13, every backpack `{}`, all other fields preserved (US4 scenario 1, SC-004)
- v1 → valid v13 via chain-collapse
- v13 malformed `inventory` → `{}` + warning, no throw (US4 scenario 2)
- `CURRENT_SAVE_VERSION === 13` pins updated in `save-migration-v12.test.ts` / `save-migration-v9.test.ts`
- Export → import round-trip keeps robot backpacks lossless

## 4. UI smoke (manual, after `/frontend-design` gate)

```bash
npm run dev
```

- Buy a robot (Shop) → assign a shaft → Equipment screen: card shows `Backpack 0 / {capacity}`, Collect disabled.
- Let it fill → readout rises; at capacity the card shows the blocked/full hint; robot stops producing.
- Collect with room in the player backpack → robot empties, player Inventory gains the ore.
- Fill the player backpack → Collect disables; selling frees headroom → Collect re-enables.
- Buy the robot's Backpack upgrade → capacity rises immediately; a full backpack resumes on the next tick.
- Confirm no forbidden combat vocabulary leaks (smoke gate).

## 5. Feature Ledger

After the story ships, update `.specify/memory/roadmap.md` (Current State header, ledger row, Decision Log) and claude-mem via `memory_add`. Do **not** open a PR without the owner's command; commit + push the feature branch only.