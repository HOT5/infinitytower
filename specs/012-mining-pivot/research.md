# Phase 0 — Research: Mining Pivot MVP

**Feature**: `012-mining-pivot` · **Date**: 2026-06-21 · **Spec**: [spec.md](./spec.md)

This document resolves the open design questions before Phase 1 generates the
data-model + contracts. Every NEEDS CLARIFICATION from the plan's Technical
Context is addressed below as a *Decision / Rationale / Alternatives* triple.

## R1. Resolver shape and the "one stage today" seam (Principle XI)

**Decision**: A single pure function

```ts
resolve(action: MiningAction, site: SiteState, content: MiningContent, rng: RngState)
  → { yields: KeyedYield; nextSite: SiteState; rng: RngState }
```

folds an **ordered list of pure `EffectStage` functions** over an immutable
`ExtractionContext`. The MVP registers exactly ONE stage today:

```ts
const actionStages: Record<MiningAction["kind"], EffectStage[]> = {
  swing: [extract],
};
```

Adding a Tier-1 mechanic (refining, hazards, automation, depletion curves) MUST
be a *new file under `src/engine/mining/stages/`* + a new entry in `actionStages`
(or a new action kind) — **never an edit to `resolve` itself**.

**Rationale**: Direct application of Principle XI v2.0.0 and a near-verbatim
port of the pattern proven in feature 009's `src/engine/resolver.ts` (combat
resolver shipped as one pure `resolve` over `[strike, counter]` stages over an
immutable `CombatContext`). The shape is small, testable, and additive.

**Alternatives considered**:
- A method dispatched from a `Site` class — rejected (no OO in the pure engine
  layer; the resolver must be data-in / data-out so the same fn unit-tests).
- A switch over `action.kind` inside `resolve` — rejected (couples
  resolver shape to mechanics; the registry decouples them).
- Phase / priority slots in the stage registry — rejected as YAGNI (Principle
  X rung 1): MVP has one stage; phase ordering is a real concern only once two
  stages compete for a slot. Defer to the first spec that needs it.

## R2. Site state vs. content separation

**Decision**: 
- **Content** (declarative, `src/content/mining.ts`): `id`, `nodeTypeId`,
  `startingRemaining: Decimal`, `displayName`. Never mutates.
- **State** (persisted, `src/engine/model.ts → SiteState`): `{ remaining:
  Decimal }`. The only field that mutates per swing.

The runtime `Extractable` view used inside the resolver is **assembled** from
`(site, content)` at the call boundary — not stored.

**Rationale**: Mirrors the existing `EnemyTypeDef` (content) vs `GeneratedEnemy`
(state) separation from feature 005 — content is static authoring data, state
is the bit that changes. MVP has one site so the cost of separation is trivial,
but it pre-pays for Tier 1's "multiple shafts" where many sites share one node
type's `startingRemaining` template.

**Alternatives considered**:
- Cram `remaining` into content — rejected (content is supposed to be
  immutable; mutating it would corrupt the content singleton and break
  determinism on reload).
- Store the full content snapshot in state — rejected (bloats the save; defeats
  content-as-source-of-truth, Constitution II).

## R3. Yield channel keying — additive seam for future resources

**Decision**: Both `KeyedYield` (per-swing payout) and `Inventory` use the same
shape:

```ts
export type KeyedYield = { ore: Decimal };  // MVP — one channel
```

Adding a future channel (gas, crystal, isotope) is `{ ore: Decimal; gas?:
Decimal }` plus a migration that defaults the new key to `d(0)`. The merge
helper (`addYield(a, b)`) iterates `Object.entries` so it generalizes for
free.

**Rationale**: Principle XI mandates "extractable yield is a keyed, extensible
structure". MVP's `ore` is just the first channel. Using the same shape for
inventory eliminates a translation layer between resolver output and player
storage — a swing's `yields` is just added to `inventory` field-by-field.

**Alternatives considered**:
- `Map<string, Decimal>` — rejected (loses type safety; serialization is
  uglier; `Object.entries` on a plain object is enough for MVP and Tier 1).
- A discriminated union of single-channel objects — rejected (no reason to
  forbid multi-channel yields; Tier 1 refining literally produces multiple
  channels per swing).
- Native `number` per channel — rejected (Principle III).

## R4. RNG threading and determinism

**Decision**: Reuse `src/engine/rng.ts`'s `rollDecimal(rng, min, max)` and
`nextRng(rng)` unchanged. The resolver threads `rng` through the context just
like feature 009's combat resolver: every stage receives the current `rng` and
returns the next one; the outer caller persists the final `rng` to state.

**Rationale**: The seeded PRNG (`hashSeed` + `mix` over `(seed, counter)`) is
deterministic, bounded, and already unit-tested. `rollDecimal` accepts a luck
factor (`d(0)` for MVP — luck is a Tier 1+ concept). Reusing it satisfies
Principle IV at zero cost and keeps the dependency surface tiny (rung 4).

**Alternatives considered**:
- Roll yields as integers via `rollInt` — rejected (locks MVP into integer
  yields; rare-find Tier 1 mechanics may need fractional rolls; `rollDecimal`
  is the future-proof primitive and rounds to a Decimal naturally).
- New PRNG just for mining — rejected (no reason; the existing seam is
  exactly what's needed).

## R5. Migration aggressiveness — every legacy version routes to v5

**Decision**: All legacy versions (v1, v2, v3, v4) register the **same shared
`discardAndSeed` step** in `MIGRATIONS`. Each step:

```ts
function discardAndSeed(env: RawEnvelope): RawEnvelope {
  return {
    version: 5,
    savedAt: env.savedAt,
    state: seedFreshMiningState(env.savedAt),  // deterministic seed = `mine-${savedAt}`
  };
}
const MIGRATIONS = {
  1: discardAndSeed,
  2: discardAndSeed,
  3: discardAndSeed,
  4: discardAndSeed,  // exported as migrateV4toV5 per the plan's contract name
};
```

The chain `while (current.version < 5) step = MIGRATIONS[current.version]`
walks any legacy version to v5 in **one hop**. Intermediate combat shapes the
old v1→v2 / v2→v3 / v3→v4 used to produce are simply not built — they would
have been thrown away by v4→v5 anyway (Principle X rung 1: YAGNI).

**Rationale**: This is the smallest-working-diff interpretation of the spec's
"the migration chain MUST still accept v1, v2, v3, v4 saves and walk them
forward to v5 without crashing" (FR-018). The chain still accepts every legacy
version; it just doesn't waste work synthesizing combat intermediates that the
final step would discard. The semantics match FR-018 exactly: legacy combat
progress is discarded, only `version` and `savedAt` from the envelope are
carried, the load never throws.

**Alternatives considered**:
- Preserve the existing v1→v2 / v2→v3 / v3→v4 step bodies and add v4→v5 on
  top — rejected (the intermediate shapes reference combat types from the
  rewritten `model.ts`, forcing either fragile type imports or `Record<string,
  unknown>` casts; either way the work is wasted because v4→v5 throws it all
  out). One-hop is strictly fewer lines and strictly clearer.
- Skip the chain entirely and detect "any version < 5" in `loadGame` —
  rejected (breaks the migrate-chain abstraction; the registered chain is
  what unit tests can exercise version-by-version).

## R6. Hard reset boundaries — which files survive

**Decision**: See the plan's "Hard Reset Scope" section. To summarize the
keep/edit/delete decision rule:
- **KEPT verbatim**: `src/engine/rng.ts`, `src/lib/{decimal,format,viewport}.ts`,
  `src/ui/styles.css`. These have no combat coupling and are reused as-is.
- **REWRITTEN**: anything whose shape is fundamentally different in mining
  (`engine/model.ts`, `engine/state.ts`, `engine/save/{schema,migrate}.ts`,
  `content/index.ts`, `state/store.ts`).
- **EDITED**: `engine/save/storage.ts` (drop two combat imports; swap one
  `createInitialState` call), `ui/App.tsx` (replace the screen-switcher with
  `<MineScreen />` and drop NavRail / SettingsMenu mounts).
- **DELETED**: every file that exists *only* to serve combat
  (combat / encounters / resolver / leveling / progression / stats / skills /
  preview / tick / actions / validate from `engine/`; the five combat content
  files; the 11 combat UI components; the 4 combat screens; the
  combat-specific test files + fixtures).

**Rationale**: Hard reset is what the user mandated and Constitution X rewards
— the smallest active surface. Keeping legacy combat as inert "dead code on
disk" was offered as a fallback in `spec.md` Assumptions (line ~404), but the
user prompt explicitly chose the harder reset. Doing the cleanup atomically
with the pivot avoids two diffs where one suffices.

**Alternatives considered**:
- Park combat under `src/legacy/combat/` with no imports from the active
  shell — rejected per user prompt (the user explicitly said "combat code is
  removed, not kept side-by-side").
- Keep combat content files for Tier 1 prestige nostalgia — rejected (YAGNI;
  Tier 1's research tree is the prestige seam, not combat memorabilia).

## R7. UI gate — one `/frontend-design` invocation covers MVP UI

**Decision**: One `/frontend-design` invocation in Slice 1 covers MineScreen +
VeinPanel + SwingButton + Inventory + ToolPanel. Output captured **verbatim**
in `specs/012-mining-pivot/design-notes.md` and treated as binding for all UI
code in this feature.

**Rationale**: Principle XII says "any change that touches the visual or
interactive surface ... MUST invoke `/frontend-design` ... before any
implementation begins". It does not mandate one invocation *per component* —
feature 011 ran the gate once across three components in a single skill call.
The MVP's whole UI is small enough to design end-to-end in one pass; doing it
once also enforces visual coherence across the four panels (typography,
spacing, button affordance).

**Alternatives considered**:
- One gate per component (4 invocations) — rejected (overhead with no
  coherence benefit; the four panels share one screen and one design
  language).
- One gate per slice (3 invocations) — rejected (Slice 2's Sell + Buy buttons
  and Slice 3's "no UI" make a per-slice gate either redundant or empty).

## R8. Tick seam — keep inert for forward-compat with Tier 1 automation

**Decision**: Ship a pure `tick(state, content, nowMs) → state` that **returns
state unchanged** in MVP. Wire it into the store as an `Action = { type:
"tick" }` case but do **not** run a `setInterval` in `App.tsx` (drop the
existing 1000ms interval which only existed to settle skill XP).

**Rationale**: Spec Assumption: "engine ships an inert pure tick seam
(consistent with prior practice in spec 003) so future automation can attach
without rewriting the resolver". Reserving the seam costs ~5 lines of inert
code now; not reserving it costs a refactor of `store.ts` + `App.tsx` when
Tier 1 lands automation. The setInterval is dropped because there is nothing
to settle per-second in MVP — one click = one swing, no idle income.

**Alternatives considered**:
- Skip the tick seam entirely — rejected (Tier 1 automation needs it; adding
  it later is a wider refactor than reserving it now).
- Keep the 1000ms setInterval — rejected (it would dispatch a no-op every
  second; honest minimalism deletes it).

## R9. Inventory representation

**Decision**: `MiningState.mine.inventory: KeyedYield` (same shape as the
resolver's `yields` output). Merging a swing's yield into inventory is
field-by-field add over `Object.entries(yields)`.

**Rationale**: Principle XI explicitly calls out the inventory/yield shape
match as the seam that makes new resource types additive. R3 already settled
the shape; this just records the placement.

**Alternatives considered**: see R3.

## R10. Sell / upgrade purity

**Decision**: Both `sellAll(state, content)` and `buyUpgrade(state, content)`
live in `src/engine/economy.ts`. Both are **pure reducers** — no RNG, no
clock, no `Math.random()`. Reject paths return state unchanged (no throws):
- `sellAll` with `inventory.ore.lte(0)` → state returned as-is.
- `buyUpgrade` with no next tier OR `credits.lt(nextTier.upgradeCost)` →
  state returned as-is.

**Rationale**: No randomness is involved (yields are randomized; sell price
and upgrade cost are deterministic content). Pure reducers are the simplest
shape that satisfies Principle IV. Rejecting via "return unchanged" mirrors
the engine's existing pattern (feature 010's `allocateToken` does the same on
insufficient stones).

**Alternatives considered**:
- Throw on reject — rejected (couples UI to try/catch; the UI already disables
  the button in the reject case so the engine reject is a safety net, not a
  user-facing error).

## R11. Save graceful degradation

**Decision**: `src/engine/save/storage.ts`'s existing try/catch boundary is
reused unchanged. Any failure inside `validateEnvelope → migrate → deserialize`
is caught and falls back to `createInitialMiningState(content, nowMs)`. The
specific failures covered: corrupt JSON, missing `version` / `savedAt` /
`state` envelope fields, unknown future version (the chain throws "No
migration step from version N" for `N >= 5`), malformed Decimal strings, etc.

**Rationale**: The shape was proven on five preceding save migrations; no new
code is needed for graceful degradation. FR-019 and SC-009 are satisfied by
reuse.

**Alternatives considered**:
- Add a "future version" branch in `migrate` that explicitly returns a fresh
  state — rejected (the throw + outer catch is fewer lines and indistinguishable
  to the player).

## R12. Number formatting

**Decision**: Reuse `src/lib/format.ts` (`formatInt`, `formatDecimal`,
`formatPair`) **unchanged** for ore counts, credits, vein remaining, upgrade
costs, last-swing yield display. No inline `.toFixed()` or
`number.toLocaleString()` calls in UI components (FR-024).

**Rationale**: Principle III mandates UI-only formatting via the single helper.
The helper already handles `<1000` exact integers (so the ore counter reads
`"42"`, not `"42.00"`) and short-scale suffixes for larger values.

**Alternatives considered**: None — reuse is mandatory.

## R13. Content validation

**Decision**: MVP content is small (1 mine, 1 node type, 3 tiers). Validation
is **inline at load time** in `src/content/mining.ts`: a small
`validateMiningContent(content)` function checks (a) at least one tier, (b)
yieldMin ≤ yieldMax per tier, (c) tier chain has no cycles and forms a single
linear sequence, (d) upgradeCosts are monotonically increasing with each
ratio in `[2.0, 3.0]` (SC-007). Failures throw in dev, log + continue in prod
(matching the existing `validateTower` pattern).

**Rationale**: SC-007 is a constitutional-level guarantee; the cheapest way to
enforce it is at module-load. A dedicated `engine/validate.ts` would be
over-engineering for one ~30-line function — colocate with the content it
validates (Principle X rung 1).

**Alternatives considered**:
- Skip validation in MVP — rejected (SC-007 is binding; a typo in cost data
  could ship undetected).
- Mirror the existing `engine/validate.ts` shape — rejected (that file is
  combat-specific and is being deleted; reviving it for mining-only validation
  adds a layer for no benefit).

## R14. Per-second tick interval — drop in MVP

**Decision**: Remove the `setInterval(1000, dispatch({ type: "tick" }))`
currently in `App.tsx`. Restore in Tier 1 once auto-mining or settle-on-load
gives it work to do.

**Rationale**: MVP has nothing to settle per second — one click = one swing,
no idle income, no passive XP. A no-op interval is a code-smell and counts as
the "speculative scaffolding" Principle X rung 1 forbids. The store still
accepts a `tick` action (R8) so re-enabling the interval in Tier 1 is a
one-line change.

**Alternatives considered**:
- Keep the interval but lengthen it to 60s — rejected (still a no-op; honest
  minimalism deletes it).

---

**All NEEDS CLARIFICATION resolved.** Phase 1 (data-model, contracts,
quickstart) proceeds from the decisions above.
