# Contract — research engine, resolver seam, gates, and UI (M-013)

**Binding**: the implementation in `src/engine/research.ts`,
`src/engine/mining/`, `src/engine/{economy,furnace}.ts`, `src/state/store.ts`
and `src/ui/` MUST match these contracts; tests MUST cover the scenarios
named per section. All reducers follow the repo-wide **same-reference reject**
convention (research R11): a rejected action returns the input state
unchanged — no throws, no partial application.

## §1. `convertCreditsToResearch(state, content): MiningState`

FR-002, US1. Pure; no clock; no RNG.

1. Read `bundle = content.tuning.researchConversion`.
2. If `state.mine.research` is absent → treat as the seeded empty slice
   (runtime paths seed it; the reducer never writes through `undefined`).
3. If `state.mine.credits.lt(bundle.creditsCost)` → return `state`
   UNCHANGED (same reference; US1 sc.2 — nothing consumed).
4. Else return `{ ...state, mine: { ...state.mine,
   credits: credits.sub(bundle.creditsCost),
   research: { ...research, points: research.points.add(bundle.pointsGain) } } }`.
5. Repeatable: every dispatch converts exactly one bundle; there is NO
   passive-accrual path anywhere in the engine (US1 sc.3).

**Tests**: affordable convert moves the exact amounts; unaffordable convert
returns the same reference and consumes nothing; two converts stack; balance
never negative.

## §2. `buyResearchNode(state, content, nodeId): MiningState`

FR-004/FR-005, US2. Pure; no clock; no RNG. Reject order (each → same-ref):

1. Unknown `nodeId` (not in `content.researchNodes`).
2. Already researched (`nodeId ∈ researchedNodeIds`) — at most once (sc.4).
3. Any prerequisite NOT researched (sc.2).
4. `cost` not affordable: `research.points.lt(node.cost)` (sc.3).

Success: `points = points.sub(cost)`; `researchedNodeIds` appends `nodeId`
(order of ids is irrelevant to behavior — views sort by authored order).
Effects take hold IMMEDIATELY (FR-006) because every consumer reads the
researched set live: the swing enrichment (§4), the craft gate (§5.1), the
furnace gate (§5.2), and the screen (§6).

**Tests**: each reject path returns the same reference and consumes nothing;
success deducts exactly `cost` and appends the id; a two-prerequisite node
requires BOTH; buying is impossible without §1 income.

## §3. Helpers (pure; `src/engine/research.ts`)

### 3.1 `researchYieldFactor(research, content): Decimal`

Product of `multiplier` over researched `extractionBonus` nodes; `d(1)` when
`research` is undefined or no researched bonus node exists. Inline scan over
`content.researchNodes` (≤ dozens of nodes — no index; ponytail).

### 3.2 `researchUnlockState(content, researchedIds, kind, id)`

Returns `"ungated" | "locked" | "unlocked"`:

- `"ungated"` — NO node in `content` declares an effect unlocking
  (`kind`, `id`) → the target is ordinary existing content, always allowed /
  always visible (FR-009: research never gates existing tools/recipes).
- `"unlocked"` — a RESEARCHED node declares the unlock.
- `"locked"` — an unresearched node declares the unlock.

### 3.3 `researchNodeViews(state, content): NodeView[]`

`NodeView = { node: ResearchNodeDef; status: "researched" | "available" |
"locked"; missingPrereqIds: string[] }`, in AUTHORED order (display order).
`status`: `researched` if the id is in the researched set; else `locked` if
any prereq is unresearched (`missingPrereqIds` = those prereq ids); else
`available`. Affordability is NOT part of the view — the screen mirrors it
for button enablement (§6; `coversCost` precedent).

## §4. Resolver seam (extraction bonus) — FR-006/FR-007, Principle XI

Binding widen (the ONLY edits inside `src/engine/mining/` besides the new
stage file):

1. `MiningAction` gains `researchYieldFactor?: Decimal` (028 `toolDurability`
   precedent: the store enriches the action; `undefined` = no bonus).
2. `buildExtractable` accepts the factor and sets
   `Extractable.researchYieldFactor: Decimal` (default `d(1)`) — one-line
   widen in `resolve`'s context build (v6 precedent); the FOLD loop and
   `actionStages` fold semantics are byte-identical.
3. `actionStages.swing` becomes `[ensureRegen, hitExtract, researchBonus]`
   (registry append — the sanctioned seam).
4. NEW `stages/researchBonus.ts`: if `factor.eq(1)` return `ctx` unchanged;
   else multiply EVERY channel of `ctx.yields` by the factor (zeros stay
   zero; `KeyedYield` shape preserved). **0 RNG draws** — `rng` passes
   through untouched; the resolver's draw-accounting guarantee holds.

Known quirk (accepted, research R3): the bonus multiplies AFTER `hitExtract`
clamps to `site.remaining` — bonus ore is not consumed from the vein; the
site decrements by the base roll only. Deterministic; a future spec may move
the multiply inside the clamp.

Auto-miners are NOT touched (research R7): `autoMiner.ts` never calls
`resolve`; its 021 upgrade multipliers stay as they are.

**Tests** (in `tests/unit/mining/research.test.ts`, via `resolve`):

1. No research / factor 1 → yields byte-identical to today's behavior; RNG
   counter unchanged.
2. Researched `efficient-mining` → every breaking swing's yielded channel is
   exactly ×1.25 of the no-bonus result for the SAME state+seed; RNG counter
   identical to the no-bonus run (0 draws).
3. Both bonus nodes → ×1.875 stacked.
4. Replay: same state + seed twice → byte-identical `ResolveResult`
   (SC-003/FR-007); the bonus changes outcomes only as a function of state.
5. Depleted-guard path unchanged (stage sees zero yields; ×factor keeps them
   zero; RNG preserved).

## §5. Gate checks in existing reducers (additive only)

### 5.1 `craftPickaxe` (economy.ts)

After the existing rejects (unknown tier / starter recipe / already owned /
prereq tier / materials), add: if
`researchUnlockState(content, researchedIds, "tool", tierId) === "locked"` →
return `state` UNCHANGED. Success path is byte-identical to today (materials
down, `ownedPickaxeIds` append, no auto-equip). The appended neutronium tier
follows every existing craft rule once unlocked (US3 sc.1).

### 5.2 `queueBatch` (furnace.ts)

Same shape: after existing rejects (unknown recipe / full queue / ore stock),
add the `"locked"` recipe gate → same-ref reject. A researched recipe queues
under the EXISTING rules unchanged (US3 sc.2); `settleFurnace`, sell, and
upgrade paths are untouched.

**Tests**: locked tier/recipe rejects are same-reference and consume nothing;
after researching the unlocking node, craft/queue succeed with unchanged
economics; all 7 existing recipes + 7 existing tiers behave exactly as before
(FR-009 regression).

## §6. UI contract (AFTER the `/frontend-design` gate — Principle XII)

Behavior and affordances are binding here; layout/color/typography/tree
visuals are the gate's output, not this contract's.

### 6.1 Navigation + wallet (App.tsx)

- Local widen `type AppScreen = NavScreen | "furnace" | "research"` (029
  precedent — the exported union and legacy Sidebar stay untouched).
- `NAV_ENTRIES` gains `{ screen: "research", label: "Research" }`; conditional
  render in `.screen-area`.
- Wallet chips: a research-points chip beside the credits chip (FR-010:
  balance visible next to credits), formatted with the existing `formatInt`.

### 6.2 ResearchScreen

- Header: current `research.points` (and the conversion bundle rate).
- Conversion row: button "Convert — 10,000 cr → 25 RP" (labels from
  `tuning.researchConversion`, not hardcoded); DISABLED (mirrored predicate
  `credits.gte(creditsCost)`) when unaffordable — visible reason, nothing
  silently consumed (US1 sc.2, FR-010).
- Node list from `researchNodeViews` (authored order). Per node: displayName,
  cost, effect description, status badge — `researched` (no buy action, US4
  sc.3), `available` (Buy enabled iff also affordable), `locked` (names the
  missing prerequisites by displayName, US4 sc.2). Buy dispatches
  `{ type: "buyResearchNode", nodeId }`.
- SC-005: status + missing prereqs visible without extra clicks.

### 6.3 Gated rows in existing screens

- `ToolPanel` / `EquipmentScreen`: a tier whose `researchUnlockState` is
  `"locked"` is hidden from the craftable set until unlocked; `"ungated"` /
  `"unlocked"` tiers render exactly as today (R5).
- `FurnaceScreen`: a recipe whose state is `"locked"` is hidden from the
  recipe list until researched; existing recipes unaffected (R6).
- Rationale (US3): unlocked content "appears in the existing screens as if
  it had always been there"; before research it is simply not advertised.

### 6.4 Store wiring

Actions `convertCreditsToResearch` (no payload) and `buyResearchNode
{ nodeId }` added to the `Action` union; `reduceSwing` enriches the mining
action with `researchYieldFactor` (§3.1). No tick/settle/autosave changes
beyond the schema work in the migration contract.

**Tests** (`tests/unit/ui/ResearchScreen.test.tsx`,
`tests/unit/ui/research-gating.test.tsx`, smoke nav): nav pill + screen
render; node badges per status; locked node names missing prereqs; conversion
button enablement mirrors affordability; buy dispatches the action; gated
tier/recipe hidden before research and present after; wallet chip shows the
balance.