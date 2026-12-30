# Contract deltas: content schema, engine, save schema, state/UI, tests

**Feature**: specs/238-hand-tab | **Date**: 2026-12-30

The spec's Key Entities name five contracts. This file records the exact delta to each.
The gather-source seam and the seeded-RNG helpers are reused, not replaced; the only new
engine surface is one optional field on `SourceDef` and one pure roll branch inside the
existing `applyGather`.

## 1. content-schema (`src/content/steam.ts`, `src/content/validate.ts`)

| Contract point | Delta | Consumer contract preserved |
|---|---|---|
| `DropEntry` (new interface) | `{ resource: ResourceId; min: Decimal; max: Decimal; chance: number }` | authored-data contract: amounts are Decimals (Principle III), chance is a bounded ratio (Principle IV bounds) |
| `SourceDef.drops?: readonly DropEntry[]` | new optional field; **presence** (not length) selects the probabilistic path; `drops: []` = hittable, zero-yield (bat) | `SourceDef` stays backward compatible — every existing source is untouched and keeps the fixed-gain path |
| `SourceDef.toughness?: number` | new optional field; recorded research-note HP, **never rendered** | data-only; no consumer contract (FR-002: does not gate drops this item) |
| `resources` | + `rawBeef`, `rawPorkchop`, `rawMutton`, `rawChicken`, `feathers`, `egg`, `slimeball` (appended after `"wool"`) | validator resource set, `createInitialSteamState` inventory seeding, `seedCatalogResources` old-save seeding, admin grant/catalog, inventory rows — all derive from the list |
| `sources` | + six rows `hand-cow`…`hand-bat` (`tab: "Hand"`, `gain: {}`, `requirement: EMPTY`, drops per data-model.md), appended after `"spring-water"` | gather command keyed by source id unchanged; quest gather-event validation unchanged (no quest references hand sources yet — FR-011); `steamInputJumpTarget` still resolves leather/wool to `field-scavenge` (empty gain maps never match) |
| `validate.ts` source loop | + drops-entry checks (known resource, `0 ≤ min ≤ max` finite, `chance ∈ (0,1]`, gain/drops exclusivity, toughness integer ≥ 1 when present) | existing generic checks unchanged; `validateSteamContent(steamContent)` must still return `[]` |

`src/content/quest-book.ts`: **no delta** (FR-011 — ids, targets, events, titles all
untouched; `questEvents`/`validateQuestRegistry` unchanged).

## 2. engine (`src/engine/model.ts`, `src/engine/steam.ts`)

| Contract point | Delta | Invariant preserved |
|---|---|---|
| `SteamState.rng: RngState` | new required field; seeded `createRng(\`steam-${nowMs}\`)` in `createInitialSteamState` | Principle IV: seeded PRNG threaded through state; time enters only as the `nowMs` input at creation, never inside a roll |
| `applyGather` | one branch: `source.drops !== undefined` → pure roll (`nextRng` chance roll per entry + `rollDecimal(rng, min, max)`), gains via existing `addOutputs`, rng state written back; fixed-gain path byte-identical otherwise | Principle XI: no resolver fork, no combat vocabulary, one small pure handler; quest `bumpCounters`/`settleFacts` run identically for both paths |
| `rollDecimal`/`nextRng` (`src/engine/rng.ts`) | **no delta** — reused as-is | bounds clamping and rounding are the existing helpers' contract (FR-006) |
| purity | the roll is a pure function of `(state.rng, source.drops)`; no `Math.random()`, no `Date.now()` under `src/engine/` | Principle IV holds; replay determinism (SC-002) |

No other engine file changes: `advanceSteam`, furnace, utility, legacy, vein, power are
untouched; `deltaFor` (announcement gains) picks up the new resources automatically.

## 3. save-schema (`src/engine/save/schema.ts`, `src/engine/save/migrate.ts`)

| Contract point | Delta | Compatibility preserved |
|---|---|---|
| `STEAM_SAVE_VERSION` | 29 → **30** | Principle V: breaking state change bumps + ships forward migration (FR-012) |
| `SerializedSteamState` | `+ rng: SerializedRngState` | plain-JSON serializable (Principle V) |
| `serializeSteam` | `+ rng: { ...state.rng }` | export/import round-trip carries rng |
| `resumeSteamSave` accepted chain | `STEAM_SAVE_VERSION \|\| 29 \|\| 28 \|\| 27` | v29 saves load through the existing deserialize path — the migration is the defaulting read |
| `deserializeSteamState` | `rng`: absent → base default (`"steam-0"`, counter 0); present → `parseRng` strict (malformed throws → slot-protected recovery, bytes preserved) | **no data loss**: inventory/machines/furnaces/furnaceWork/manualBatch/proof/facts/counters/cursor/remainder/pickaxeTier/legacy all preserved; `loadSteamGame` never throws to the UI (Principle IX/FR-012) |
| coal v21 / vein v4 | **no delta** | `CURRENT_SAVE_VERSION` 21, `VEIN_SAVE_VERSION` 4 unchanged; `migrateV21ToSteam` rides `createInitialSteamState` and gets rng free |

Migration note: all migrated v29 profiles share seed `"steam-0"`/counter 0 and diverge as
hits accumulate — single-player local saves, acceptable and documented (research R3).

## 4. state/UI (`src/state/steam-selectors.ts`, `src/ui/**`)

| Surface | Delta | Mechanism |
|---|---|---|
| `SteamTabId` / `STEAM_TAB_LABELS` | + `"hand"` / `hand: "Hand"` | exhaustive `Record` stays total; `sourceTab()` cast becomes honest |
| `RESOURCE_NAMES` | + seven names | inventory rows, name filter, admin catalog, tooltips derive automatically |
| `SOURCE_LABELS` | + six "Hit the …" labels | button `aria-label`s, `steamJumpLabel` for future quest jumps |
| `LOCATIONS` (`steam/shared.ts`) | + `{ id: "hand", label: "Hand" }` after Mine | rail renders the third plate; `LocationId`/`TopTab` types adapt |
| ForestPanel rail keydown | index-based over `LOCATIONS`, wrap-around; Home → Forest, End → Hand | FR-009; matches top-rail wrap behavior; fixes the two-location dead-end (spec edge case) |
| `SteamMvpScreen.tsx` | `SOURCE_TABS` += `"hand"`; `setTab` location test → `LOCATIONS` membership; render `<HandPanel>` as a ForestPanel child (MinePanel's slot) | `allTabAction`/`selectSteamView` see hand sources; jumping to `gather-hand-*` controls resolves |
| **new** `src/ui/screens/steam/HandPanel.tsx` | Forest-order panel: title → scene strip → `compact-actions` group "Friendly animals"; six `CompactAction` rows built from `steamContent.sources` (`tab === "Hand"`); row/button id `gather-<sourceId>`; direct `store.dispatchSteam({ kind: "gather", sourceId })`; announcement from `transition.gain` (gains " · "-joined, or the nothing-line) | FR-001/007; button ids match selector `controlId`s for future quest jumps |
| `stockPixels.ts` | + 13 entries (six animals, seven resources; 8-char rows, existing palette) | FR-008; `ResourceIcon` fallback renders resource icons with no atlas cell |
| `PixelIcon.tsx` | + `pixelMasks.hand` (12-row rail icon) | rail plate `<PixelIcon name="hand" />` stops falling back to the stone mask |
| CSS (`production.css`/`styles.css`) | one small rule: `.scene-surface` hand strip (flex, centered, icon size, `image-rendering: pixelated`) | existing `.scene-surface` chrome reused; no layout drift |
| combat gate (`tests/smoke/app.test.tsx`) | `VEIN_PANEL_IDS` += `"hand"` | FR-010; rendered copy avoids the forbidden vocabulary (data-model.md copy table) |

`/frontend-design` gate: consulted at plan time (research R4-R8, R6 scene decision);
**binding re-invocation required before implement touches any component** (Constitution
XII). The gate owns final icon strings, strip styling, and copy polish.

## 5. tests

| Contract point | Delta |
|---|---|
| new `tests/unit/steam/hand-drops.test.ts` | FR-013: bounds, determinism, bat/egg zero cases, rng persistence round-trip, fixed-source invariance |
| `tests/unit/content/steam-content.test.ts` | source-id list += six; drops-shape assertions; validator-equality stays `[]` |
| `tests/unit/steam/persistence.test.ts` | version literal 29→30; v29-no-rng load test; v30 rng round-trip |
| `tests/unit/ui/SteamMvpScreen.test.tsx` | rail keyboard test updated for three locations + wrap; Hand row/announcement/inventory-filter coverage |
| `tests/unit/steam/resource-names.test.ts` | extend to every `steamContent.resources` id |
| `tests/smoke/app.test.tsx` | `VEIN_PANEL_IDS` += `"hand"` |
| all | stale assertions encoding the two-location rail or exact source-id lists updated in the same change (FR-013); tests run in **CI only** (owner rule) |