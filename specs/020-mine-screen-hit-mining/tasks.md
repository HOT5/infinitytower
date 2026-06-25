# Tasks: Mine Screen Overhaul & Hit-Based Mining (020)

**Input**: Design documents from `specs/020-mine-screen-hit-mining/`

**Spec**: [spec.md](spec.md) | **Plan**: [plan.md](plan.md) | **Model**: [data-model.md](data-model.md) | **Contract**: [contracts/hit-extract.md](contracts/hit-extract.md)

**Tests**: Unit tests included for the new `hitExtract` stage and `migrateV8toV9` (the core logic paths).

**Organization**: Two independently shippable stories — P1 (engine, no UI) and P2 (UI, gated behind `/frontend-design`).

---

## Phase 1: Setup (Shared Content + Model Changes)

**Purpose**: Add the new content fields and model field that all subsequent tasks depend on. Both can run in parallel — different files.

- [x] T001 [P] Add `hitsPerSwing: number` to `PickaxeTier` interface and `hitsPerDensityTier: number` to `MiningTuning` interface in `src/content/mining.ts`; author values (Rusty=1, Iron=2, Steel=3, tuning=3); add load-time validation: throw/warn if any `hitsPerSwing < 1` or `hitsPerDensityTier < 1`
- [x] T002 [P] Add `blockProgress: { oreId: string; hitsLanded: number } | null` to `SiteState` interface in `src/engine/model.ts`

**Checkpoint**: TypeScript compiles (run `npm run typecheck`) — new fields present, no regressions.

---

## Phase 2: Foundational (Save Schema + Migration)

**Purpose**: Bump save schema to v9 and add the migration. Must complete before the new stage can be safely wired, since the engine will read `site.blockProgress` from deserialized state.

**⚠️ CRITICAL**: No US1 stage work starts until this phase is complete.

- [x] T003 Add `blockProgress: { oreId: string; hitsLanded: number } | null` to `SerializedSiteState`; update `deserializeSites` to read and default `blockProgress` (absent = `null`); update `serialize` to write it in `src/engine/save/schema.ts`; bump `CURRENT_SAVE_VERSION` to `9`
- [x] T004 Add `migrateV8toV9(env: RawEnvelope): RawEnvelope` — sets `blockProgress: null` on every site in `mine.sites`; register at `MIGRATIONS[8]` in `src/engine/save/migrate.ts`

**Checkpoint**: `npm run typecheck` green; existing test suite passes (`npm run test`).

---

## Phase 3: User Story 1 — Hit-Based Ore Breaking (Priority: P1) 🎯 MVP

**Goal**: Each swing accumulates hits on the current ore block; ore drops only when the block breaks. Dense ores take more swings; stronger pickaxes break blocks faster. Save/reload preserves mid-block progress.

**Independent Test**: Mine copper 3 times without seeing an inventory increment; on the 3rd swing (Rusty, densityTier 1 × 3) the block breaks and copper appears in inventory. Reload mid-block and confirm hits are preserved.

- [x] T005 [US1] Create `src/engine/mining/stages/hitExtract.ts`: pure `hitExtract: EffectStage` per [contracts/hit-extract.md](contracts/hit-extract.md) — (a) depleted guard returns ctx unchanged; (b) `blockProgress === null` → `pickChannel` from `extract.ts` (re-use the exported function); (c) advance `hitsLanded += pickaxe.hitsPerSwing`; (d) if `hitsLanded >= ore.densityTier × content.tuning.hitsPerDensityTier` → roll yield, decrement `remaining`, set `blockProgress = null`; else no yield; no `Math.random()`, no `Date.now()`
- [x] T006 [US1] Update `src/engine/mining/resolver.ts`: check if `src/engine/mining/stages/ensureRegen.ts` exists — if yes, update `actionStages.swing` to `[ensureRegen, hitExtract]` importing both; if `ensureRegen.ts` does not exist, set `actionStages.swing = [hitExtract]` (hitExtract has its own depleted guard); remove old `import { extract }` from the pipeline entry (keep the file — existing tests import it directly)
- [x] T007 [P] [US1] Create `tests/unit/mining/hitExtract.test.ts`: seed RNG; test (a) first swing sets `blockProgress.oreId`; (b) continues accumulating; (c) final swing at threshold breaks block → `yields[oreId] > 0`, `blockProgress = null`; (d) Iron pickaxe (hitsPerSwing=2) breaks Copper in 2 swings; (e) depleted guard; (f) RNG determinism
- [x] T008 [P] [US1] Create `tests/unit/mining/save-migration-v9.test.ts`: construct a raw v8 envelope with sites lacking `blockProgress`, run migration, assert `CURRENT_SAVE_VERSION === 9` and every site has `blockProgress: null`; loadGame end-to-end
- [x] T009 [US1] Run `npm run typecheck && npm run lint && npm run test` — all 239 tests green; hitExtract.test.ts + save-migration-v9.test.ts passing; combat-regex smoke gate green

**Checkpoint**: P1 is complete and independently playable. Swing the mine in dev — no ore drops until a block breaks; Copper breaks ~3 clicks with Rusty; reload mid-block and progress is preserved.

---

## Phase 4: User Story 2 — Mine Screen Redesign (Priority: P2)

**Goal**: The mine screen communicates the hit-based loop at a glance: hit progress visible, mine action feels physical, active pickaxe tier shown. Block break has clear visual feedback.

**⚠️ GATE**: T010 MUST complete before ANY React or CSS in this phase is written (Constitution Principle XII).

**Independent Test**: A tester with no tutorial identifies "I need to keep hitting this block" and "I'm using [pickaxe name]" within 10 seconds of opening the mine screen.

- [x] T010 [US2] GATE — run `/frontend-design` with spec 020 P2 context: hit progress indicator (bar or counter), physical mine action button, active pickaxe tier label, block-break feedback; design gate output is binding before T011/T012 begin
- [x] T011 [P] [US2] Redesign `src/ui/components/SwingButton.tsx` per design gate output: surface hit progress (props: `hitsLanded: number`, `hitsRequired: number`); keep float-pop (+N ORE) on block break; update `SwingButtonProps` interface and `aria-label`
- [x] T012 [P] [US2] Update `src/ui/screens/MineScreen.tsx`: compute `hitsRequired = ore.densityTier × content.tuning.hitsPerDensityTier` for `site.blockProgress?.oreId`; pass `hitsLanded` and `hitsRequired` to `SwingButton`; display `state.mine.equippedPickaxeId` label (pickaxe `displayName`) somewhere on screen
- [x] T013 [US2] Run `npm run typecheck && npm run lint && npm run test` (smoke + combat-regex gate green); manual visual check per [quickstart.md](quickstart.md) — hit progress resets on block break, float-pop appears, pickaxe name visible

**Checkpoint**: Mine screen redesign complete and visually verified.

---

## Phase 5: Polish & Quality Gates

**Purpose**: Resolve all deferred cleanup, update project knowledge.

- [x] T014 Run `/ponytail-debt` over all changed files — no new `ponytail:` comments introduced in spec 020 P1
- [x] T015 [P] Update `.specify/memory/roadmap.md` Feature Ledger: spec 020 P1 shipped; save version v9; 239 tests green
- [x] T016 [P] Update claude-mem (file-based memory): decisions, patterns, gotchas recorded in `memory/project_hit_mining_020.md`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately; T001 and T002 run in parallel
- **Phase 2 (Foundational)**: Depends on T002 (needs `SiteState.blockProgress` type); T003 then T004 sequential
- **Phase 3 (US1)**: Depends on Phase 2 complete; T005 depends on T001+T002; T006 depends on T005; T007+T008 parallel after their deps; T009 last
- **Phase 4 (US2)**: T010 depends on Phase 3 complete; T011+T012 parallel after T010; T013 last
- **Phase 5 (Polish)**: Depends on Phase 4 complete (or Phase 3 if skipping P2 for now)

### User Story Dependencies

- **US1 (P1)**: Independent — can ship without P2
- **US2 (P2)**: Depends on US1 (UI reads `blockProgress` written by `hitExtract`); hard-gated by `/frontend-design`

### Within Each Story

- Content/model changes (T001, T002) before schema/migration (T003, T004) before stage (T005)
- Stage (T005) before resolver wiring (T006)
- Stage + resolver (T005, T006) before unit tests (T007) and before UI wiring (T011, T012)
- Design gate (T010) before any UI code (T011, T012)

### Parallel Opportunities Within US1

```
# T001 and T002 together:
- T001: src/content/mining.ts  (hitsPerSwing, hitsPerDensityTier)
- T002: src/engine/model.ts    (blockProgress on SiteState)

# T007 and T008 together (after T005/T004):
- T007: tests/unit/hitExtract.test.ts
- T008: tests/unit/migrate.test.ts  (v8→v9 case)
```

### Parallel Opportunities Within US2

```
# T011 and T012 together (after T010 design gate):
- T011: src/ui/components/SwingButton.tsx
- T012: src/ui/screens/MineScreen.tsx
```

---

## Implementation Strategy

### MVP First (P1 only — no UI changes)

1. Complete Phase 1 (T001, T002)
2. Complete Phase 2 (T003, T004)
3. Complete Phase 3 (T005–T009)
4. **STOP and VALIDATE**: hit-based mining works, save/reload preserves progress, all tests green
5. Ship P1 — the game is playable with the new mechanic on the existing (unchanged) button

### Incremental Delivery

1. P1 ships → hit-based mining works, existing UI still functions (Mine button still works, just yields less frequently)
2. `/frontend-design` gate runs → visual design locked
3. P2 ships → mine screen redesigned to surface the new mechanic

### Notes

- `[P]` = different files, no blocking dependency — safe to run in parallel
- `[USN]` = maps to User Story N in spec.md for traceability
- T010 is a **hard gate** (non-code) — no exceptions per Constitution XII
- Ponytail mode stays active throughout; run `/ponytail-debt` at T014 before marking done
- Do NOT write `Math.random()` or `Date.now()` inside `hitExtract.ts` — pure only (Constitution IV)
