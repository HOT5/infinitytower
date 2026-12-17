# Phase 0 Research: GTNH-Style Ore Deposit Generation

**Feature**: 025-gtnh-ore-deposits · **Date**: 2026-12-17 · **Spec**: [spec.md](./spec.md)

No NEEDS CLARIFICATION markers remained in the Technical Context — the spec was
settled by owner answers on 2026-12-17 (mechanics-only derivation, hidden vein
identity, full-scope reference doc). This phase resolves the *design* unknowns:
where the vein model hooks into the shipped engine, what content/state shapes
change, and how the GTNH data reaches the repository.

---

## R1 — GTNH vein model → game mapping

**Decision**: Adapt the GTNH ore-vein *model* (weighted vein set per layer,
4-slot material mix, per-vein weight/density/size, sporadic rare materials) to
the game's 4 shafts and 15-ore set. No direct port of GTNH's 122 veins / 55
small ores / Minecraft dimensions / Y-coordinates (FR-004, owner decision).

**Mapping table** (GTNH concept → game concept):

| GTNH (2.9.3) | Game adaptation |
|---|---|
| Dimension / Y-band | Shaft (`MineDef`) — surface → mythic (4 shafts) |
| Ore vein (122) | `VeinDef` — authored per shaft, ~3–4 veins each |
| Per-vein spawn `weight` | `VeinDef.spawnWeight` — relative weight for the vein-pick draw |
| Per-vein `density` / `size` | Deposit total-size band — per-material `startMin`/`startMax` scaled so a vein's deposit total stays in the shaft's current depletion band (~125 ore for the starter shaft, keeping FR-006 pacing) |
| 4-slot material mix (primary / secondary / inBetween / sporadic) | `VeinMaterialDef.slot` — same four categories, same semantics: primary = dominant body (always present), secondary / in-between = smaller authored shares, sporadic = rare gated roll |
| Material weight inside a slot | Share of the vein's deposit total (authored `startMin`/`startMax` bands, derived from GTNH material weights) |
| Sporadic "any layer" chance | `rareFreq` percent roll — deposit contains the material only when the roll hits (authored ≤ 25% per SC-002 unless explicitly higher) |

**Rationale**: The spec's Assumptions fix this mapping (GTNH dimensions/Y-bands
→ 4 shafts; vein weight → spawn weight; slot categories → mix shares; sporadic
→ rare-find frequency). The GTNH model's *shape* — variety within a layer,
dominant body + traces + rare finds — is exactly what US1/US3 describe; the
numbers are re-derived for the game's ore set, never cloned.

**Alternatives considered**:
- *Port GTNH veins 1:1* — rejected by owner (FR-004) and infeasible: GTNH
  materials (55+ small ores, dozens of vein materials) have no counterpart in
  the 15-ore set; prices/pickaxe ladder would regress (FR-006).
- *Keep flat per-ore ranges, add rarity multipliers* — rejected: does not
  produce the slot semantics (primary body / trace secondary / sporadic rare)
  the spec requires; it is the status quo the spec replaces.

## R2 — Where generation hooks into the engine

**Decision**: One new pure helper module `src/engine/mining/veins.ts` exposing
three pure functions — `selectVein(veins, rng)`, `rollDeposit(vein, rng)`,
`expectedDeposit(veins)` (no RNG) — consumed by the *existing* generation
call sites. **No resolver rewrite, no new `EffectStage`, no changes to the
`actionStages` registry** (`swing: [ensureRegen, hitExtract]` stays).

Call sites that draw or weight deposit composition today (all read
`NodeTypeDef.regenMix`; all switch to the vein model):

| Call site | Today | After |
|---|---|---|
| `engine/state.ts::rollFreshRemaining` (initial seeding + `refreshMineRuntimeState` / paid Resurvey) | per-channel `rollDecimal` over `regenMix` | `selectVein` + `rollDeposit` |
| `engine/mining/stages/ensure-regen.ts` (free-unlimited auto-regen) | same draws, C per entry | same stage, delegates to the helper |
| `engine/mining/resolver.ts::buildExtractable` (`allowedInMine`, `missingThresholds`) | `Object.keys(regenMix)` | union of vein material ids (2 small edits; the fold is untouched) |
| `engine/economy.ts::computeMineStockValue` (refresh-cost quote) | regenMix midpoints × price | `expectedDeposit` midpoints × price |
| `engine/autoMiner.ts::robotFillRates` (robot channel shares) | regenMix midpoints as weights | `expectedDeposit` as weights |
| `state/store.ts::selectActiveMineOreRows` (UI row list) | `regenMix` keys | union of vein material ids |

**Rationale**: Constitution XI makes content data + small pure functions the
seam; the resolver fold never changes. `ensureRegen` already *is* the regen
stage — upgrading its internals to vein-based draws is a content-model change
inside an existing stage, not a new mechanic. `rollFreshRemaining` keeps its
signature (`nodeType, rng`), so seeding and Resurvey stay byte-compatible in
shape. One shared helper means first-spawn, auto-regen, paid Resurvey, robot
rates, and the stock quote all derive from the *same* vein content — the spec
edge case "offline / auto-miner paths never bypass the generation model".

**Alternatives considered**:
- *New `veinSelect` EffectStage prepended to `swing`* — rejected: vein
  selection is part of deposit *composition* (data), not a new action
  mechanic; a stage would run even when regen short-circuits (wasted draws,
  changed RNG accounting for no benefit).
- *Inline the draws in each call site* — rejected: duplicates the algorithm
  5×, guarantees drift (the exact thing R6 single-source-of-truth prevented
  when `startingRemaining` was removed in v6).

## R3 — Content schema: replace `regenMix` with `veins`

**Decision**: `NodeTypeDef` loses `regenMix` and gains `veins: VeinDef[]`.
Each `VeinDef` authors `spawnWeight` (native number > 0 — bounded tuning
ratio, precedent: `costGrowth`, `effectPerLevel`) and a `materials` list;
each material authors `oreId`, `slot`, `startMin`/`startMax` (Decimal —
gameplay quantity, Principle III) and, for sporadic only, `rareFreq`
(native percent, 0 < rareFreq ≤ 100).

**Rationale**: `regenMix` already carries the per-channel Decimal bounds; the
vein model adds slot categories + selection weights + rare gating on top.
Keeping both shapes would be two sources of truth for the same quantity —
the v6 changelog explicitly removed `startingRemaining` to kill a duplicate
source. Validation invariants 12/13 (`regenMix` key bounds) are replaced by
vein invariants (see contracts/vein-generation.md §5): material ids resolve,
≥ 1 primary per vein, spawnWeight > 0, sporadic rareFreq > 0, every shaft's
vein set non-empty (spec edge case: zero-weight material / empty vein set is
rejected at load).

**Alternatives considered**:
- *Extend `regenMix` entries with slot/weight fields* — rejected: `regenMix`
  is per-channel (one entry per ore), but GTNH semantics are per-vein
  (the same ore can be primary in one vein, sporadic in another). Channel-
  keyed shape cannot express that without a second structure anyway.
- *A separate top-level `veins[]` array referenced by id from `SiteDef`* —
  rejected: veins belong to a node type (shaft), same ownership as today;
  an extra indirection level adds nothing.

## R4 — Save migration: v13 → v14, deposits re-seeded

**Decision**: Bump `CURRENT_SAVE_VERSION` 13 → 14. New `migrateV13toV14`
follows the established per-step walker pattern (`MIGRATIONS[13]`): for every
site the save carries, replace `remaining` with a fresh vein-model draw
(threading the save's own `rng` — deterministic, matches how all generation
works), set `blockProgress: null`, keep `regenCount`; everything else
(inventory, credits, upgrades, unlocks, market, ownedMiners, backpack)
preserved 1:1. Never throws; unknown site ids keep their old map (dead
state, harmless).

**Rationale**: The *serialized* `SiteState` shape does not change (keyed
Decimal map + counter + nullable block), so this is a content-driven
re-seed, not a structural migration — but the spec's edge case and SC-004
both state deposits re-seed on load of a pre-feature save, and there is a
real correctness reason: an old `remaining` may carry channels that are not
in any authored vein of that shaft anymore (ghost ore — never mineable, and
a composition that came from no vein model). Re-seeding on migration is the
cheapest way to satisfy the spec exactly. `migrate.ts` already imports
`createRng`/`rollDecimal` (market-seed precedent), and `migrateV8toV9` is
precedent for site-patching steps.

**Alternatives considered**:
- *No version bump; leave old deposits until depleted* — rejected: violates
  the spec edge case ("deposits re-seed") and SC-004 ("deposits re-seeded,
  no errors"); ghost channels from the old mix would linger until first
  regen.
- *Zero out `remaining` on migration (regen draws fresh on next swing)* —
  rejected: paid shafts would force a Resurvey before the player can mine
  again (SC-004 "mine again immediately"); a free re-seed draw is strictly
  kinder and equally lazy.

## R5 — Robot / offline path reconciliation

**Decision**: Robots keep the shipped 024 semantics — continuous
`rate × elapsed` fill, **no vein decrement, no RNG draw** (owner-approved,
roadmap M-014.1). `robotFillRates` switches its channel weights from
`regenMix` midpoints to `expectedDeposit(veins)` — the RNG-free expected
composition of the shaft's vein set (Σ spawn-weight-normalized × presence
probability × midpoint). The spec edge case "offline / auto-miner paths
consume deposits through the same generation model — they never bypass it or
hold stale compositions" is satisfied in the only consistent sense: rates
derive from the *same authored vein content* the player-side generator uses,
and can never hold a stale composition (they hold no composition at all).

**Rationale**: Coupling robots to discrete vein draws would contradict the
024 owner override (continuous fill was that feature's bug fix) and the
ledger's flagged "vein-coupling = tuning follow-up if the owner wants it".
Re-deriving rates from the same data is the lazy, consistent reading.

**Alternatives considered**:
- *Robot swings consume vein state via `resolve()`* — rejected: reintroduces
  the chunked/backlog semantics 024 explicitly removed; out of spec scope
  (FR-006: progression semantics unchanged).

## R6 — GTNH reference document: source, location, structure

**Decision**: `docs/gtnh-2.9.3-ore-reference.md` — plain Markdown + data
tables (FR-009), stamped **GTNH 2.9.3** + upstream source commit
**98f5fee** (`github.com/GTNewHorizons/GT5-Unofficial`, master == release
2.9.3) + extraction date; editable as a normal repo file. Sections: (1) ore
veins — vein → weighted material list with slot categories; (2) small
surface ores (55); (3) smelting routes (direct dust→ingot, sulfide roasting +
carbothermic, blast-furnace specials); (4) alloys (Alloy Smelter 21, Mixer
~38, ABS percentage compositions 53, fusion); (5) elements/isotopes; plus an
**adaptation-notes** section recording every game-specific divergence
(FR-010 traceability anchor).

**Data sources** (primary → backup):
1. *Authoritative*: upstream source at commit 98f5fee —
   `src/main/java/gregtech/api/enums/OreMixes.java` (vein definitions:
   materials, weights, slots, dimensions, Y-ranges), `SmallOres.java`
   (55 small ores), `MaterialsInit.java` (ore→product mapping for smelting).
2. *Backup (in-repo since 2026-12-17, owner decision)*: `docs/gtnh-research/gtnh-ores-and-alloys.html`
   (was `%TEMP%\gtnh-research-backup\`; verified present 2026-12-17, 332 KB); embedded `DATA` JSON carries
   `veins` (269 vein-name → material-list entries; repetition approximates
   material weight), `produces` (178 alloy/smelting recipes), `uses` (133).
   Russian annotations ("мелкая руда" = small ore) mark the 55 small-ore
   entries. The research chat is closed; this file is the extraction source
   for tables 2–4 where upstream parsing is impractical, cross-checked
   against upstream files where numbers must be exact.

**Location rationale**: `docs/` at repo root (new directory) — the doc is a
durable project reference outliving this feature (future smelting M-012,
alloy content, and any GTNH-derived tier cite it); `kb/click-kb` is the
removed Obsidian vault (stale, do not reuse); the spec folder is for SDD
artifacts, not a living reference.

**Rationale**: FR-009/FR-010 make the doc a deliverable with a hard test
(US2: reviewer traces any authored value to the doc or an adaptation note).
Authoring it from the verified local backup + upstream cross-check keeps the
extraction offline-capable and reviewable.

**Alternatives considered**:
- *Embed the research HTML page in the repo* — originally rejected by FR-009;
  owner reversed this 2026-12-17 (the HTML is working source data for future
  smelting/alloy work); now lives in `docs/gtnh-research/`, Markdown stays
  the source of truth.
- *Doc inside `specs/025-gtnh-ore-deposits/`* — rejected: feature folders
  archive with the feature; the reference must survive independently
  (spec: "must survive independently of any chat or research page").

## R7 — RNG draw protocol (determinism accounting)

**Decision**: Documented exactly in contracts/vein-generation.md §4. Per
fresh deposit: `selectVein` draws **1** (`nextRng`, cumulative-weight pick);
each always-present material draws **1** (`rollDecimal` over its band); each
sporadic material draws **1** rare-check (`rollInt`-style percent roll) plus
**1** band roll only when the check hits. Draw order = authored order
(veins array order; materials array order) — V8/SpiderMonkey deterministic
for object-key iteration, same convention as `rollFreshRemaining` today.
`expectedDeposit` draws **0**. The resolver's purity guarantees (same
inputs → byte-identical output; `rng.counter` advances by exactly the draws
performed) are preserved; existing tests asserting exact draw counts
(`stages.ensure-regen.test.ts` — 11 `regenMix` references,
`resolver.test.ts`, `migrate.v4tov5.test.ts`) are updated in the same change.

**Rationale**: Constitution IV + SC-003 (zero divergence) require the draw
protocol to be stated, not emergent. Bounded random rewards (IV): every roll
stays inside its authored inclusive band — `rollDecimal` already enforces
this; the rare-check is a bounded percent roll.

---

## Resolved unknowns summary

| Unknown | Resolution |
|---|---|
| Vein model shape | R1, R3 — `VeinDef` with 4 slot categories, spawn weight, Decimal bands, sporadic rareFreq |
| Engine hook point | R2 — shared pure helper `veins.ts`; no resolver/stage-registry change |
| `regenMix` fate | R3 — replaced by `veins` (single source of truth) |
| Save migration | R4 — v13→v14 re-seed, walker pattern, never throws |
| Robot/offline paths | R5 — same vein content via `expectedDeposit`; 024 continuous-fill semantics kept |
| Reference doc | R6 — `docs/gtnh-2.9.3-ore-reference.md`, backup verified present, upstream commit pinned |
| RNG accounting | R7 — exact draw protocol in the contract |