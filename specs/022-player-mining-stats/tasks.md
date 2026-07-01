# Tasks: Player Base Stats & Upgrade Bonuses

**Input**: Design documents from `specs/022-player-mining-stats/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md), [research.md](./research.md),
[data-model.md](./data-model.md), [contracts/player-stats.md](./contracts/player-stats.md),
[contracts/save-migration-v12.md](./contracts/save-migration-v12.md),
[design-brief.md](./design-brief.md) (Principle XII gate — **approved**).

**Tests**: Included. The constitution (IV, X) mandates a runnable check for
non-trivial engine logic, and the plan/contracts name specific unit tests.

**Organization**: Tasks are grouped by user story. This is a **re-architecture**:
inverting "pickaxe *is* the stats" → "player base stats + stacking upgrade
bonuses". The engine seam is monolithic, so Phase 2 (Foundational) is heavy —
every consumer of raw pickaxe fields must move to the stat model in one change-set
to keep the build green. Once it lands, each story is a thin, provable increment.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no ordering dependency).
- **[Story]**: US1–US4 (Foundational/Setup/Polish carry no story label).

## Path Conventions

Single project, four layers `content/ → engine/ → state/ → ui/`. Paths are
repo-root-relative.

---

## Phase 1: Setup

**Purpose**: Establish the pre-change baseline. Ponytail mode is active; the
frontend-design gate is already cleared (`design-brief.md`).

- [x] T001 Confirm baseline quality gates are green before changing anything: run `npm run typecheck`, `npm run lint`, `npm run test` and record the pass count (currently ~75 tests). This is the regression baseline for the re-architecture.

**Checkpoint**: Known-good baseline; design gate cleared.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: The shared stat engine seam. Every user story depends on this. It
removes the raw pickaxe stat fields and routes extraction through **effective
stats** (base + modifiers), so all consumers (engine + the 3 UI files that read
raw fields) must migrate together to keep `tsc`/`vite build` green.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T002 Add stat vocabulary + new content shapes to `src/content/mining.ts` (types only): `StatKey`, `StatOp`, `StatModifier`, `BaseStats`, `StatUpgradeDef`; extend `MiningContent` with `baseStats` and `statUpgrades`; change `PickaxeTier` to carry `modifiers: StatModifier[]` (remove `yieldMin/yieldMax/hitsPerSwing/maxHardnessTier/maxDensityTier`). Per [data-model.md](./data-model.md) §1.
- [x] T003 Author the content data in `src/content/mining.ts` (same file, after T002): `baseStats` functional at zero upgrades (hitPower ≥ 1, yieldMin ≤ yieldMax > 0, luck 0, luckCap, hardness/density caps ≥ starter copper); convert each `PickaxeTier` to `modifiers` expressing **bonuses over base** (rusty = first small bonus; preserve the ~50–100-swing depletion feel); author ≥ 2 `statUpgrades` (e.g. luck charm `+luck/level`, hit hone `+hitPower/level`). Per [research.md](./research.md) D6/D7/D5.
- [x] T004 Add validation invariants to `validateMiningContent` in `src/content/mining.ts` (same file, after T003): base-stat bounds, capability stats use op `cap` only / additive stats use `flat`|`pct` only, non-empty pickaxe modifiers, statUpgrade fields (`valuePerLevel>0`, `baseCost>0`, `costGrowth>1`, `maxLevel≥1`, additive stat, unique ids). Per [data-model.md](./data-model.md) §5.
- [x] T005 [P] Create `src/engine/mining/stats.ts`: `PlayerStats` interface + pure `computePlayerStats(content, { equippedPickaxeId, statUpgradeLevels })` implementing the combination rules (additive `(base+Σflat)×(1+Σpct)`, hitPower floor 1, luck clamp `[0,luckCap]`, capability best-of, zero-modifier identity). Per [contracts/player-stats.md](./contracts/player-stats.md) §1–2.
- [x] T006 [P] Add `statUpgradeLevels: Record<string, number>` to `MineState` in `src/engine/model.ts`. Per [data-model.md](./data-model.md) §3.1.
- [x] T007 Change `Extractable.pickaxe: PickaxeTier` → `Extractable.stats: PlayerStats` in `src/engine/mining/extractable.ts` (import `PlayerStats` from `./stats`).
- [x] T008 Update `src/engine/mining/resolver.ts`: `MiningAction` gains `stats: PlayerStats` and drops `equippedPickaxeId`; `buildExtractable` computes `eligibleOreIds` + `missingThresholds` from `stats.hardnessCap/densityCap` (not pickaxe fields); the fold loop stays byte-identical. Depends on T005, T007.
- [x] T009 Update `src/engine/mining/stages/hitExtract.ts` and `src/engine/mining/stages/extract.ts` to read `stats.hitPower / yieldMin / yieldMax` (via `ctx.extractable.stats`). **Do NOT pass luck yet** — `rollDecimal` is called without the luck arg (reserved for US3). Depends on T007, T008.
- [x] T010 Update `src/state/store.ts`: in `reduceSwing`, compute `stats = computePlayerStats(content, { equippedPickaxeId, statUpgradeLevels })` and pass on the action; add an exported `selectPlayerStats(state)` selector; migrate `selectActiveMineOreRows` and `isMineDepleted` off `pickaxe.maxHardnessTier/maxDensityTier` onto computed caps. Depends on T005, T008.
- [x] T011 Update `src/engine/autoMiner.ts`: compute a miner `PlayerStats` from `tier.pickaxeId` + upgrade-level→modifier mapping (`hits-per-swing`→hitPower flat, `yield-bonus`→yield pct; `swing-speed` stays timing), pass it via `MiningAction.stats`, and **delete the inline pickaxe-patch `ponytail:` hack** (line ~62); update `offlineCatchUpMiner` raw-field reads to the computed block. Depends on T005, T008.
- [x] T012 [P] Bump `CURRENT_SAVE_VERSION` 11 → 12 and (de)serialize `statUpgradeLevels` (default `{}` when absent) in `src/engine/save/schema.ts`. Per [contracts/save-migration-v12.md](./contracts/save-migration-v12.md) §2.
- [x] T013 Add `migrateV11toV12(env)` and register `MIGRATIONS[11]` in `src/engine/save/migrate.ts` (shallow-add `statUpgradeLevels: {}`, preserve everything else). Depends on T012. Per [contracts/save-migration-v12.md](./contracts/save-migration-v12.md) §3.
- [x] T014 Migrate the raw-pickaxe-field UI consumers to compile against the new model (interim, keeps the build green): in `src/ui/screens/EquipmentScreen.tsx`, `src/ui/components/ToolPanel.tsx`, and `src/ui/screens/ShopScreen.tsx`, replace `pick.yieldMin/yieldMax/maxHardnessTier/maxDensityTier` reads with values derived from `computePlayerStats`/`selectPlayerStats` (effective yield + caps). Full design-brief treatments layer on in US1/US2/US4. Depends on T005, T010.
- [x] T015 Update existing engine tests that construct a raw `PickaxeTier` or `MiningAction` to build `PlayerStats`/the new action shape so the suite compiles and passes: `tests/unit/mining/resolver.test.ts`, `resolver.thresholds.test.ts`, `hitExtract.test.ts`, `extract.stage.test.ts`, `deeper-node-behavior.test.ts`, `autoMiner.test.ts`. Depends on T008–T011.

**Checkpoint**: Project typechecks, lints, and the existing suite passes; base +
equipped-pickaxe mining now flows through effective stats; saves migrate 11→12.

---

## Phase 3: User Story 1 - Mine from a base baseline (Priority: P1) 🎯 MVP

**Goal**: A zero-upgrade player breaks blocks and collects ore using **base stats
alone**; every effective stat equals its base value (bonus = 0).

**Independent Test**: Fresh game, no upgrades — swing repeatedly, ore accumulates;
the Equipment stat table shows effective == base and every bonus cell as `—`.

- [x] T016 [P] [US1] Create `tests/unit/mining/stats.test.ts`: zero-modifier identity (effective === base for every stat), `hitPower` floored at 1 when base+mods < 1, capability best-of `max(base, sources)`. Per [contracts/player-stats.md](./contracts/player-stats.md) §5.
- [x] T017 [US1] Build the base/bonus/effective **stat table** on `src/ui/screens/EquipmentScreen.tsx` (replace the interim T014 display): one row per stat (Hit Power · Yield · Luck · Hardness · Density) with Label · Base · Bonus · Effective columns; effective is the ink-bold anchor (green when bonus>0), bonus renders `—` at zero. Per [design-brief.md](./design-brief.md) §5a. **Design-gated (cleared).**
- [x] T018 [US1] Add stat-table styles to `src/ui/styles.css` using the existing sketch vocabulary (sketch-card frame, tabular-nums via `--num-features`, AA contrast). Per [design-brief.md](./design-brief.md) §5a.
- [x] T019 [US1] Prove SC-001 end-to-end: add a resolver/store check that a fresh state with zero upgrades breaks the starter block and increments inventory using base stats only (extend `tests/unit/mining/resolver.test.ts` or a small new case), and tune `baseStats` in `src/content/mining.ts` only if the check reveals a non-functional baseline.

**Checkpoint**: Base-only mining works and is proven; the stat sheet reads
effective == base at zero upgrades. **This is the MVP.**

---

## Phase 4: User Story 2 - Pickaxes add bonuses on top of base (Priority: P1)

**Goal**: Equipping a pickaxe raises effective stats by exactly its contribution;
only the equipped pickaxe contributes; the player previews the bonus before buying.

**Independent Test**: With base known, equip a pickaxe with known modifiers — the
stat table's effective = base + pickaxe bonus; equip a higher tier → prior tier no
longer contributes; unequip → back toward base.

- [x] T020 [P] [US2] Extend `tests/unit/mining/stats.test.ts`: a pickaxe with flat+pct on one stat yields `(base+flat)×(1+pct)` (SC-002); only the **equipped** pickaxe contributes and equipping a higher tier replaces the prior contribution (US2 scenario 2); each source counted exactly once (FR-007).
- [x] T021 [US2] Add per-pickaxe **modifier delta preview** to `src/ui/components/ToolPanel.tsx` (adapt `deltaLine` to the modifier vocabulary: `+N hit · +N% yield · H2→H3`; capability as `cap→newcap`). Per [design-brief.md](./design-brief.md) §5b. **Design-gated (cleared).**
- [x] T022 [US2] Show the pickaxe's contributed modifiers + a **before-buy preview** in `src/ui/screens/ShopScreen.tsx` pickaxe rows and the `src/ui/screens/EquipmentScreen.tsx` "Next Upgrade" card (what equipping changes on the stat table). Per [design-brief.md](./design-brief.md) §5b + FR-008. **Design-gated (cleared).**

**Checkpoint**: Pickaxes visibly stack on the base; effective updates correctly on
equip/replace; purchase previews the bonus. US1 + US2 both independently pass.

---

## Phase 5: User Story 3 - Luck biases yield within bounds (Priority: P2)

**Goal**: Luck biases the yield roll toward the top of its range; no roll ever
exceeds the authored maximum.

**Independent Test**: Same seed, ≥ 1000 breaks at luck = luckCap vs luck = 0 —
higher average at higher luck, and no single yield above `yieldMax`.

- [x] T023 [US3] Wire luck consumption: pass `stats.luck` to `rollDecimal(rng, stats.yieldMin, stats.yieldMax, stats.luck)` in `src/engine/mining/stages/hitExtract.ts` (the one-line seam; `rollDecimal` already clamps and bounds luck). Per [contracts/player-stats.md](./contracts/player-stats.md) §3.
- [x] T024 [P] [US3] Create `tests/unit/mining/stats.luck.test.ts`: fixed-seed replay comparing average yield over ≥ 1000 breaks at `luck = luckCap` vs `luck = 0`; assert no roll > `yieldMax` and average(luckCap) > average(0). Per [contracts/player-stats.md](./contracts/player-stats.md) §5 (SC-004).

**Checkpoint**: Luck measurably raises average yield within authored bounds;
deterministic under seed. US1–US3 independently pass.

---

## Phase 6: User Story 4 - Non-pickaxe upgrades also add bonuses (Priority: P3)

**Goal**: A non-pickaxe stat upgrade contributes modifiers through the same
mechanism as pickaxes; multiple heterogeneous sources stack on one stat; upgrades
are purchasable (leveled) and previewable.

**Independent Test**: Own a pickaxe and a stat upgrade that both raise one stat —
effective = base + both; removing one leaves the other's contribution; a luck stat
upgrade biases yield exactly like a pickaxe-sourced luck.

- [x] T025 [US4] Add a `buyStatUpgrade` action + reducer to `src/state/store.ts` (cost = `baseCost × costGrowth^currentLevel`, clamp `maxLevel`, spend credits, bump `statUpgradeLevels[id]`; no-op if unaffordable/maxed) and an exported `selectStatUpgradeRows(state)` selector (id, name, effect line, level `c/max`, next cost, affordable/maxed). Depends on Phase 2.
- [x] T026 [P] [US4] Extend `tests/unit/mining/stats.test.ts`: a pickaxe + a stat upgrade on the same stat stack to base + both (SC-003); removing/zeroing one drops to base + the remaining source; a stat-upgrade luck modifier reaches `stats.luck` (US4 scenario 3).
- [x] T027 [US4] Add the **Stat Upgrades** third column to `src/ui/screens/ShopScreen.tsx` (existing `shop-col`/`shop-row` structure): icon + name + per-level effect, `Lv c / max` pip, next-level cost or `Maxed`, Buy button wired to `buyStatUpgrade`. Per [design-brief.md](./design-brief.md) §5c. **Design-gated (cleared).**
- [x] T028 [US4] Add stat-upgrade + three-column styles to `src/ui/styles.css` (columns flex-equal; effect line wraps under the name at the smallest UI-size preset rather than truncating price/level). Per [design-brief.md](./design-brief.md) §5c.

**Checkpoint**: Pickaxes and stat upgrades stack heterogeneously; the non-pickaxe
source is buyable and updates the Equipment stat table live. All four stories pass.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Save-compat proof, gates, and the mandated post-implementation
knowledge/debt steps.

- [x] T029 [P] Create `tests/unit/mining/save-migration-v12.test.ts`: a synthetic v11 envelope (credits, inventory, non-starter equipped pickaxe, unlocked shafts, an owned miner) migrates to v12 with all fields intact and `statUpgradeLevels === {}`; the migrated state deserializes to a live `MiningState`; a v12 save with populated levels round-trips equal. Per [contracts/save-migration-v12.md](./contracts/save-migration-v12.md) §6 (SC-006 / FR-010).
- [x] T030 [P] Confirm the smoke suite `tests/smoke/app.test.tsx` still passes, including the **combat-regex gate** (no combat vocabulary leaked); update rendered labels in the test only if the new stat UI changed on-screen text it asserts.
- [x] T031 Run the full gates (`npm run typecheck`, `npm run lint`, `npm run test`) and walk `quickstart.md` (US1–US4 + save compatibility + determinism). Confirm `.design-sync/previews/AppShell.tsx` is excluded from the build or update its mock pickaxe shape if the build includes it.
- [x] T032 Update the Feature Ledger in `.specify/memory/roadmap.md` (state + decision log for 022) and add claude-mem memories for the base+bonus stat architecture decision, the resolver-stats-seam pattern, and any gotchas (Constitution VIII — non-negotiable).
- [x] T033 Run `/ponytail-debt`: resolve and remove any `ponytail:` comments introduced by this feature (and confirm the deleted auto-miner hack left none behind).

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: no dependencies.
- **Foundational (Phase 2)**: after Setup — **BLOCKS all user stories**. This is the bulk of the engine work.
- **User Stories (Phase 3–6)**: all require Phase 2. After it, US1 → US2 → US3 → US4 in priority order; US3 and US4 are additive and could run in parallel with US2 once Phase 2 is done (different primary files).
- **Polish (Phase 7)**: after the desired stories.

### Key task dependencies (within Phase 2)

- T002 → T003 → T004 (same file `content/mining.ts`, sequential).
- T005 (stats.ts) and T006 (model.ts) are `[P]`.
- T007 → T008 → T009 (extractable → resolver → stages).
- T008 + T005 → T010 (store), T011 (autoMiner).
- T012 → T013 (schema version before migration).
- T005 + T010 → T014 (UI compile-migration).
- T008–T011 → T015 (existing-test fixups).

### Within each user story

- Tests may be written alongside implementation; the seeded engine tests (T016, T020, T024, T026) are the acceptance proof for their story.
- UI tasks are **design-gated** and reference `design-brief.md` (gate already cleared).

### Parallel Opportunities

- Foundational `[P]`: T005 + T006 (then T012 alongside the engine edits).
- Story tests `[P]` within their phase: T016, T020, T024, T026.
- Polish `[P]`: T029 + T030.
- With capacity, US3 (T023–T024) and US4 (T025–T028) can proceed in parallel with US2 once Phase 2 lands.

---

## Parallel Example: Foundational kickoff

```bash
# After T002–T004 (content types + data), launch the independent seam files:
Task: "Create src/engine/mining/stats.ts with computePlayerStats"   # T005 [P]
Task: "Add statUpgradeLevels to MineState in src/engine/model.ts"    # T006 [P]
Task: "Bump save version + statUpgradeLevels in save/schema.ts"      # T012 [P]
```

## Parallel Example: Story acceptance tests

```bash
# Each story's proof test lives in its phase and is [P] within it:
Task: "stats.test.ts identity/floor/best-of"     # T016 [US1]
Task: "stats.test.ts SC-002 + equipping-replaces" # T020 [US2]
Task: "stats.luck.test.ts SC-004"                 # T024 [US3]
Task: "stats.test.ts SC-003 stacking"             # T026 [US4]
```

---

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 Setup → 2. Phase 2 Foundational (the heavy shared seam) → 3. Phase 3 US1
→ **STOP and validate**: a zero-upgrade player mines from base and the stat sheet
reads effective == base. That is a shippable, honest baseline.

### Incremental Delivery

Foundational → US1 (base baseline, MVP) → US2 (pickaxes as bonuses) → US3 (luck) →
US4 (non-pickaxe stat upgrades). Each story adds a provable increment without
breaking the previous, then Phase 7 proves save-compat and closes out
knowledge/debt.

### Notes

- `[P]` = different files, no ordering dependency.
- The re-architecture makes Phase 2 unusually large — that is the honest cost of
  inverting the stat model without leaving a dual-source-of-truth shim (ponytail).
- Design gate (Principle XII) is cleared in `design-brief.md`; UI tasks cite it.
- Commit after each task or logical group; run gates at each checkpoint.
