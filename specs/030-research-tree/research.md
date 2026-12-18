# Phase 0 Research — M-013 Research tree (030-research-tree)

**Feature**: `030-research-tree` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

Decisions R1–R12 resolve every design unknown from the spec's Technical Context
and Assumptions (the spec fixes mechanics only; rate + initial node set are
authored here, per Assumptions §1).

## R1. Where research state lives

**Decision**: an OPTIONAL `research` slice on `MineState`
(`src/engine/model.ts`): `research?: { points: Decimal; researchedNodeIds: string[] }`.

**Rationale**: the 029 furnace/bars precedent is the newest and closest shape —
optional on the type so legacy fixtures and hand-edited saves degrade
gracefully, every runtime path seeds it, `parseResearch`-style graceful
deserialize. Credits (the conversion source, FR-002) live on `MineState` too,
so conversion reads one slice.

**Alternatives considered**: a top-level `MiningState.research` slice (the v6
market precedent) — rejected: top-level slices are for whole subsystems with
their own serializer section; research is one small record beside the economy
it converts from, and the optional-field pattern is what 029 just validated
against corrupt-save edge cases.

## R2. Conversion mechanics

**Decision**: a fixed bundle per click — `tuning.researchConversion =
{ creditsCost: Decimal, pointsGain: Decimal }` (authored: 10,000 cr → 25 RP,
R8). One dispatch converts exactly one bundle; repeatable, player-driven, no
passive accrual (US1 sc.3).

**Rationale**: simplest UI (one button, no amount input), no partial-amount
parsing or remainder edge cases; "research spending competes with upgrade
spending" (owner decision 2) holds because the bundle is paid from the same
`mine.credits` pool every other purchase draws from.

**Alternatives considered**: rate × player-chosen amount — rejected: more UI
surface and more edge cases (zero/partial amounts) for zero gameplay value at
this scale; the spec says "at an authored fixed rate", which a fixed bundle
satisfies exactly.

## R3. Extraction-bonus seam into the mining pipeline

**Decision**: a NEW additive stage `researchBonus` appended to
`actionStages.swing` (`src/engine/mining/resolver.ts` registry — the seam the
resolver header explicitly sanctions), reading a factor that travels
action → context exactly like 028's `toolDurability`:

1. `MiningAction` gains `researchYieldFactor?: Decimal` (028 precedent: the
   store enriches the action from state + content; `undefined` = no bonus).
2. `buildExtractable` puts `researchYieldFactor: Decimal` on `Extractable`
   (default `d(1)`) — same shape as 028's `effectiveHitsPerSwing`. This is a
   one-line widen inside `resolve`'s context build, the v6 precedent ("the
   fold function itself is byte-identical… this is the one-line widen the
   contract calls for"); the fold loop is untouched.
3. `stages/researchBonus.ts` (new file): multiplies the yielded channels of
   `ctx.yields` by the factor (zeros stay zero); **0 RNG draws**; returns
   `ctx` unchanged when the factor is 1 (no object churn for the common
   no-research case).

**Rationale**: Principle XI forbids resolver forks and per-mechanic edits to
existing stages; the registry + a new stage file is the documented way new
extraction mechanics land (v6 `ensureRegen`, 020 `hitExtract` both did). The
action-enrichment path already exists for 028 wear, so the store→resolver
channel needs no new plumbing concept.

**Alternatives considered**: (a) edit `hitExtract` to scale the roll —
rejected: modifies an existing stage, breaks the additive discipline; (b) pass
research state as a new `resolve` parameter — rejected: changes the resolver
signature for every caller when one optional action field already carries the
same information; (c) mutate a per-swing content view — rejected: `content`
is the shared singleton, mutation is forbidden.

**Known quirk (accepted)**: the bonus multiplies AFTER `hitExtract` clamps the
roll to `site.remaining`, so bonus ore is not consumed from the vein (the site
decrements by the base roll only). Deterministic, player-friendly, and a
tuning knob if it ever matters (move the multiply inside the clamp = a future
stage edit, not a seam change).

## R4. FR-007 determinism reading

**Decision**: "identical whether or not the bonus is researched" means the
bonus introduces NO hidden randomness: the stage draws 0 RNG (counter
accounting unchanged, resolver purity guarantees hold), the factor is a pure
function of `(researched set, content)`, and replay from the same state + seed
is byte-identical (SC-003). The bonus deterministically SCALES outcomes as a
function of state — researched vs not are different states, and each replays
identically.

**Rationale**: Constitution IV + the resolver's binding purity guarantees;
`rollDecimal`'s unused `luck` parameter was NOT used — adding a draw would
shift the RNG stream and break existing replay tests.

## R5. Tool-tier unlock

**Decision**: the unlocked tier is a NEW entry appended to `content.pickaxes`
with `prereqTierId: "quantum"` — the linear-chain validator invariant (6)
(starter + single `prereqTierId` chain, no orphans) stays satisfied because
the chain simply grows by one link. The gate lives in the RESEARCH NODE's
effect (`{ kind: "unlockToolTier", tierId }`), not on the tier: a pure helper
`researchUnlockState(content, researchedIds, kind, id)` returns
`"ungated" | "locked" | "unlocked"` (no node references the target → ungated;
a researched node does → unlocked; otherwise locked). `craftPickaxe` rejects a
locked tier (same-reference convention); the UI craftable-set predicates
(`ToolPanel.isNextUp`, `EquipmentScreen.nextPick`) add the helper check and
HIDE a locked tier until researched (US3: unlocked content "appears as if it
had always been there").

**Rationale**: single source of truth (the node declares what it unlocks); no
new field on `PickaxeTier`; existing tiers are untouched (FR-009 — research
gates only NEW content). The craftable set is already UI-derived (028), so
the gate is one predicate addition, not a state change.

**Alternatives considered**: `researchNodeId?` field on `PickaxeTier` —
rejected: second source of truth, two places to keep in sync, and it would
gate an EXISTING-tier shape for new content anyway.

## R6. Recipe unlock

**Decision**: same pattern as R5 — new `BarDef` + `SmeltRecipeDef` entries
appended to `content.bars` / `content.smeltRecipes`; the node effect
`{ kind: "unlockRecipe", recipeId }` is the single gate source; `queueBatch`
rejects a locked recipe (same-reference); `FurnaceScreen` filters gated
recipe rows out until researched. All 7 existing recipes stay ungated and
unchanged (FR-009).

**Rationale**: mirrors R5 exactly (one helper, two consumers); the furnace
engine itself (`settleFurnace`, queue mechanics) is untouched — a gated
recipe is a data-level addition, and once researched it queues under the
existing rules (US3 sc.2).

## R7. Auto-miners are NOT touched

**Decision**: the research extraction bonus folds only into the player-swing
`resolve` pipeline. `autoMiner.ts` has its own rate/yield path
(`effectiveYieldMultiplier`, 021 miner-upgrade content) and does not call
`resolve`; it stays exactly as it is.

**Rationale**: US2 sc.5 scopes the bonus to "the player mines"; FR-009 forbids
modifying existing flows — the miner upgrade ladder is existing content with
its own multiplier system. Doubling the bonus into miner rates would be a
balance rewrite, not an additive unlock. (If research bonuses should later
reach robots, that is a new spec decision, not a plan-time extension.)

## R8. Authored first content set + tuning (spec Assumptions §1)

**Conversion**: `researchConversion = { creditsCost: d(10_000), pointsGain: d(25) }`
(400 cr per RP). Grounding: the first bundle costs about one Industrial Rig
(6,000 cr) — research is a mid-game system on the "ore funds upgrades,
upgrades fund research" arc; the full tree (365 RP ≈ 146,000 cr at rate) is
in the range of a Quantum Array (100,000 cr), so research competes honestly
with upgrade spending.

**Nodes (5, authored order = UI display order, 026 R7 precedent)**:

| id | prereqs | cost (RP) | effect | displayName |
|---|---|---|---|---|
| `efficient-mining` | — | 25 | extractionBonus ×1.25 | Efficient Mining |
| `gold-smelting` | efficient-mining | 50 | unlockRecipe `smelt-gold` | Gold Smelting |
| `deep-drilling` | efficient-mining | 60 | extractionBonus ×1.5 | Deep Drilling |
| `redstone-smelting` | gold-smelting | 80 | unlockRecipe `smelt-redstone` | Redstone Smelting |
| `neutronium-forging` | deep-drilling + gold-smelting | 150 | unlockToolTier `neutronium` | Neutronium Forging |

The tree reads as branches (extraction branch A, industry branch B) converging
at `neutronium-forging` (a two-prerequisite node exercises FR-012 multi-prereq
resolution). Stacked extraction product: ×1.875 when both A nodes are
researched.

**New tool tier `neutronium`** (appended after `quantum`, chain stays linear):
tier 8, thresholds 8/8 (covers every authored ore), yield 96–120,
hitsPerSwing 8, durabilityMax 2,000, wearPerSwing 1, recipe gold 100 +
redstone 100, repair gold 40 + redstone 40, prereqTierId `quantum`. Validator
check: top-tier yieldMax 120 ≤ max backpack capacity 3,100 (FR-011 invariant).

**New bars + recipes (SC-003 margin vs band MAX, validator-enforced)**:
- `gold-bars` sellPrice d(1,700); `smelt-gold`: gold 10 → 1 bar, 150,000 ms.
  Margin: 1,700 > 10 × 160 (gold band max) ✓.
- `redstone-bars` sellPrice d(850); `smelt-redstone`: redstone 10 → 1 bar,
  150,000 ms. Margin: 850 > 10 × 80 (redstone band max) ✓.
  Durations match the ruby recipe (both are late-vein materials).

All numbers are first-pass tuning (028 §1.5 precedent) — the validator and
CI tests pin the invariants, not the exact values.

## R9. Save migration v17 → v18

**Decision**: `migrateV17toV18` registered as `MIGRATIONS[17]`;
`CURRENT_SAVE_VERSION` → 18. Seeds `mine.research = { points: 0,
researchedNodeIds: [] }` when absent; everything else rides the spreads 1:1.
`parseResearch` on deserialize never throws: missing/malformed slice → seed +
warn; non-string or UNKNOWN node ids in `researchedNodeIds` are dropped with a
warn (content-desync precedent: 029 drops unknown `recipeId` queue entries);
non-finite `points` → ZERO + warn. The walker chains every older save (v1–v17)
through to v18 automatically; no earlier migration is edited.

**Rationale**: exact 029 furnace/bars checklist (contract
`save-migration-v18.md` mirrors `save-migration-v17.md`); FR-008 + edge cases
(older save, corrupt research data) are covered by the seed + graceful parse.

## R10. UI integration

**Decision**: 029's nav precedent — widen `AppScreen` locally
(`| "research"`), add a `NAV_ENTRIES` pill "Research", conditional render in
`.screen-area`. New `ResearchScreen.tsx`: balance header, conversion row
(button disabled when credits < bundle cost, mirror-predicate enablement
per `coversCost`/`selectRefreshQuote` precedent), node list rendered from the
pure `researchNodeViews` helper (state badge researched/available/locked,
locked nodes name their missing prerequisites by displayName, cost, effect
description, Buy enabled only when available AND affordable). A research-points
wallet chip goes beside the credits chip in `App.tsx` `.wallet-chips`
(FR-010: balance visible next to credits). Gated craft/furnace rows hide until
researched (R5/R6). Layout, color, and tree-visual treatment are decided by
the `/frontend-design` gate (Principle XII) BEFORE any UI task; the contracts
fix behavior and affordances only.

**Rationale**: every screen idiom in this repo is established (029 FurnaceScreen
is the template); the gate keeps the visual language coherent as the nav grows.

## R11. Rejection convention

**Decision**: every new reducer (`convertCreditsToResearch`, `buyResearchNode`,
plus the gate checks added to `craftPickaxe` / `queueBatch`) returns the SAME
state reference on reject — no throws, no partial application; the store's
`next === state` no-op convention skips the re-render; UI mirrors the
affordance predicates so disabled actions are visibly unavailable (FR-002,
FR-004, FR-005, US1 sc.2, US2 sc.2–4).

**Rationale**: binding repo-wide convention (`buyBackpackUpgrade`,
`queueBatch`, `craftPickaxe` all do this); deviates nowhere.

## R12. Node view state is computed, not rendered

**Decision**: a pure helper `researchNodeViews(state, content)` returns per
node `{ node, status: "researched" | "available" | "locked",
missingPrereqIds }`; the screen renders it. Prerequisite satisfaction is
"every id in `researchedNodeIds`" (FR-004); an already-researched node reports
`researched` and offers no buy action (US2 sc.4, US4).

**Rationale**: Principle IV — UI renders, engine computes; the same helper
feeds both the screen and any future test of tree state, and the locked-state
naming (US4 sc.2) needs the missing ids resolved to displayNames in one place.