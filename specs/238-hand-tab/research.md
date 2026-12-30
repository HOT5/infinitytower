# Phase 0 Research: Gathering Screen "Hand" Tab — Friendly Animal Units

**Feature**: specs/238-hand-tab | **Date**: 2026-12-30

The drop table itself is settled by the owner-sanctioned research note
(`item238-research.md`, from Obsidian `Animals - MC 1.7.10 & GTNH.md`, dated 2026-12-29);
the gtnh-recipe-browser cross-check was performed at specify time (no animal-drop data in
the 2.9.3 store files or the GTNL questbook archive), so the note governs. Every unknown
below was resolved by reading the current code on `HOT5/238-specify`. No open questions
remain; each decision is the rationale the tasks step builds on.

## R1. Where do animal drop tables live?

**Decision**: extend `SourceDef` (`src/content/steam.ts`) with two optional fields —
`drops?: readonly DropEntry[]` and `toughness?: number` — and author the six animals as
regular gather sources `{ id: "hand-<animal>", tab: "Hand", gain: {}, drops: [...],
toughness: N, requirement: EMPTY }`. No separate `handUnits` table.

**Rationale** (verified in code):
- An "animal unit" is exactly a gather source plus display metadata. Every existing source
  (forest-*, mine-*, field-scavenge) already carries id/tab/gain/requirement and flows
  through `applyGather` (`src/engine/steam.ts:377-387`), the quest gather-event machinery
  (`bumpCounters` matches `event.kind === "gather" && event.sourceId === source.id`,
  `steam.ts:381-385`), the admin grant, and the validator. FR-011's "future quest can
  target hand-* sources by source id" then works with zero new machinery: a quest objective
  `{ kind: "gather", sourceId: "hand-cow", target: N }` validates
  (`src/content/validate.ts:248-255`) and counts like any other.
- Display names follow the house derivation precedent `stationLabel()`
  (`src/state/steam-selectors.ts:1173-1178`): `"hand-cow"` → "Cow" — no new name table.
  Icons are `stockPixels` entries keyed by animal id (R7). Toughness is recorded on the
  source entry as data and never rendered (FR-002; the combat gate forbids the word "HP"
  in rendered text, `tests/smoke/app.test.tsx:11`).
- `gain: {}` keeps `SourceDef.gain` required, so every existing `source.gain` consumer
  (`sourceAction`, `rowNoun`, `rowIconName`, `steamInputJumpTarget`, validator
  `checkAmountMap`) type-checks untouched; empty maps are inert in each of them.
  `steamInputJumpTarget` (`steam-selectors.ts:451-455`) matches on `gain[resourceId]`, so
  leather/wool jump targets keep pointing at `field-scavenge` — quest proof is untouched.

**Alternatives considered**: a dedicated `handUnits: HandUnitDef[]` content array with
derived sources (rejected: duplicates the source concept, adds derivation code, and splits
one concept across two tables — violates the ponytail ladder rung 2 and Principle II's
"one data entry" spirit); a per-animal engine branch (rejected: Principle XI forbids
bespoke resolver branches).

## R2. How does randomness enter the steam engine?

**Decision**: thread a seeded `RngState` through `SteamState` — new field
`rng: RngState` — seeded `createRng(\`steam-${nowMs}\`)` in `createInitialSteamState`
(exactly the house pattern of `createInitialVeinState`'s `vein-${nowMs}` seed,
`src/engine/vein.ts:59-62`, and `createInitialMiningState`'s `mine-${nowMs}`,
`src/engine/state.ts:13`). Drop resolution consumes it through the existing pure helpers
`nextRng` / `rollDecimal` (`src/engine/rng.ts`): one `nextRng` chance roll per entry, then
`rollDecimal(rng, d(min), d(max))` for the amount (clamped to [min, max], rounded to a
whole Decimal — FR-006 holds structurally).

**Rationale**:
- Constitution XI: "any variance … comes only from the seeded PRNG threaded through state".
  Every other random system in the repo (vein mining, coal mine, legacy steam) threads an
  `RngState`; steam is the only cohort without one. Threading it is the consistent,
  generic seam — the next random mechanic (hazards, rare finds) reuses the same field.
- `rollDecimal` already implements "bounded by authored min–max ranges; luck factors bias
  within bounds but never exceed them" (the Constitution III/IV contract); no new roll
  helper is needed. Chances are authored ratios (`number`, bounded [0,1], like `paidTicks`
  and quest targets); gained amounts are whole `Decimal`s via `d()`.
- Determinism: rolls are a pure function of `(state.rng, source.drops)`; `nowMs` only feeds
  `advanceSteam` settling, never a roll. No `Math.random()`, no clock read under
  `src/engine/`.

**Alternatives considered**: per-source hit counters with derived seeds
(`\`${sourceId}#${hits}\``) — rejected only because it needs the same new persisted state
as R3 (see R3's finding that `counters` cannot host it) while coupling seeds to a key
namespace instead of the house `RngState` pattern; a module-level PRNG — rejected: impure,
non-replayable.

## R3. Does the save version bump? (FR-005 decision — it does)

**Decision**: bump `STEAM_SAVE_VERSION` 29 → 30 and ship the forward migration as part of
the same deserialize path: `resumeSteamSave` accepts version 29 alongside 27/28/30
(`src/engine/save/migrate.ts:451`), and `deserializeSteamState` defaults a missing `rng`
to the base state's rng (`createInitialSteamState(0, content)` → seed `"steam-0"`) while a
present-but-malformed `rng` throws into the existing slot-protected recovery path
(house strictness, same as `parseRng` callers). No data loss: inventory, machines, facts,
counters, proof, furnaces are all preserved; the only added field is the fresh rng.

**Rationale** — the spec's "reuse existing persisted state avoids the bump" branch turned
out to be **infeasible**, verified in code:
- `SteamState.counters` is the only per-action counter map, but its deserialize is
  strict-quest-scoped: `migrate.ts:286-296` throws `unknown goal "<key>"` for any counter
  key whose goal-id prefix is not in `content.goals`. A hit counter for `hand-cow` would
  make **every** save written after the first hit fail to load (recovery screen, bytes
  preserved). So hit/randomness state cannot ride `counters` without loosening a
  corruption guard — a worse trade than the bump.
- Principle V requires the bump for any new persisted state; FR-012 sanctions exactly this
  ("if and only if new persisted state is introduced … a forward migration MUST ship").
- The v29→v30 migration is the cheapest shape in the repo: the accepted-version chain plus
  a defaulting read — the same pattern v27/v28 already use.
- `seedCatalogResources` (`migrate.ts:127-133`, called at `migrate.ts:206`) seeds any
  missing catalog resource to ZERO on load, so old saves pick up the 7 new resources at 0
  automatically — the lenient-inventory half of FR-012 needs no work.

**Alternatives considered**: relaxing counter validation to skip unknown keys (rejected:
weakens the corruption guard that routes malformed saves to the slot-protected recovery
UI); a separate `gatherHits: Record<string, number>` field (rejected as redundant once
`rng` exists — R2's threaded rng subsumes per-source counters).

## R4. Tab plumbing: "hand" joins `SteamTabId`, not just `LocationId`

**Decision**: add `"hand"` to the `SteamTabId` union (`steam-selectors.ts:36`),
`STEAM_TAB_LABELS`, `SOURCE_TABS` (`SteamMvpScreen.tsx:50`), and `LOCATIONS`
(`src/ui/screens/steam/shared.ts:14-17`). The location rail's keyboard handler becomes
index-based over `LOCATIONS` with wrap-around (matching the top rail's wrap behavior,
`SteamMvpScreen.tsx:617-618`): Home → first, End → last, arrows cycle. `setTab`'s
location branch (`SteamMvpScreen.tsx:108-113`) becomes a `LOCATIONS` membership test.

**Rationale**:
- `sourceTab()` casts `source.tab.toLowerCase()` to `SteamTabId`
  (`steam-selectors.ts:402-404`) — with `tab: "Hand"` sources, `"hand"` must be in the
  union for the cast to be honest and for `baseTab` (`SteamMvpScreen.tsx:162`) to typecheck
  when the Hand location is active.
- `allTabAction` searches `allTabViews` built from `SOURCE_TABS`
  (`SteamMvpScreen.tsx:172-175,239-245`); without `"hand"` in `SOURCE_TABS`,
  `selectSteamView(state, content, "hand")` never runs and hand gather actions are
  invisible to the shared action plumbing (and to future quest jumps, whose
  `controlTab` resolves `gather-hand-*` → `"hand"`).
- `TopTab = Exclude<ScreenTab, LocationId> | "gathering"` (`shared.ts:19`) adapts
  automatically; the five top tabs (`SCREEN_TABS`) are unchanged.
- The two-location rail handler (`ForestPanel.tsx:163-174`) dead-ends at three locations
  (spec edge case "Rail keyboard wrap") — index-based nav fixes it generically; FR-009's
  ARIA contract (tablist/panel, `aria-controls`, roving tabindex) is already produced by
  the `LOCATIONS.map` render and needs no change beyond the new entry.

## R5. HandPanel: a Forest-pattern panel, rows built from content

**Decision**: new `src/ui/screens/steam/HandPanel.tsx`, rendered by `SteamMvpScreen` as a
sibling child of `ForestPanel` (exactly where `MinePanel` is passed,
`SteamMvpScreen.tsx:478-505`). Structure follows the Forest order (FR-007):
`section#hand` (tabpanel, `aria-labelledby="tab-hand"`, `hidden={tab !== "hand"}`,
`data-requirements="M01 M02"` like Forest) → `h2.screen-title` "Hand" → `div.scene-surface`
animal strip (rendered only while active, like Forest/Mine scenes) →
`div#hand-actions.panel.compact-actions` with one `compact-group` ("Friendly animals") of
six `CompactAction` rows.

**Rationale**:
- Rows are built directly from `steamContent.sources.filter((s) => s.tab === "Hand")` and
  dispatch via `store.dispatchSteam({ kind: "gather", sourceId })` — the same direct
  dispatch ForestPanel uses (`ForestPanel.tsx:56-62`). Hand sources carry `EMPTY`
  requirements, so there is no blocker plumbing to copy; `allTabAction` adds nothing here.
- Row/button id is `gather-${source.id}` (e.g. `gather-hand-cow`) — it matches the
  selector `controlId` convention (`steam-selectors.ts:567`), so future quest-book jumps
  (`focusById(target.controlId)`, `SteamMvpScreen.tsx:259-275`) land on the real button
  with zero extra work.
- `store.dispatchSteam` returns `{ ...transition, gain: deltaFor(...) }`
  (`src/state/store.ts:217-226`) — the announcement reads per-resource gains off the
  transition, the pattern MinePanel already uses (`MinePanel.tsx:47-53`). A gather always
  changes state (rng advances), so the transition is never null on a loaded profile.
- Props mirror the Forest/Mine minimal set: `{ tab, announce, result, message }`.

## R6. Scene: icon strip, not a new canvas renderer

**Decision**: the Hand scene is a `div.scene-surface` containing the six animal icons
(`PixelIcon` with `pixels={stockPixels[animalId]}`) in a centered flex strip; one small
CSS rule (strip layout + icon size + `image-rendering: pixelated`). No canvas scene, no
`/pixelfx` or `/pixelorama` work.

**Rationale**: FR-007 requires "the scene presents the animal units visually" — a strip of
the six stock-style icons does exactly that and reuses rung-2 assets (PixelIcon +
stockPixels + the existing `.scene-surface` chrome, `styles.css:1116-1118`). Forest/Mine
scenes are heavy code-drawn canvases (309/173 lines); a static animal gallery earns no
renderer. **Upgrade path** (ponytail ceiling): if the owner wants an animated meadow
scene, that is a future item under `/pixelorama` + `/pixelfx`, not a scope expansion here.
The `/frontend-design` gate (consulted at plan time; binding re-invocation required at
implement) owns the final art, spacing, and copy.

## R7. Icons: 13 `stockPixels` entries + one rail mask

**Decision**: add 13 `stockPixels` entries — animals `cow`, `pig`, `sheep`, `chicken`,
`slime`, `bat`; resources `rawBeef`, `rawPorkchop`, `rawMutton`, `rawChicken`, `feathers`,
`egg`, `slimeball` — as 8-char-row pixel strings in the existing 15-char palette
(`a b s l h w t o y g f v c d r`, `PixelIcon.tsx:3-19`). Add one `pixelMasks.hand`
(12-row rail icon, hand/paw silhouette) because rail plates render `<PixelIcon name={id} />`
from masks (`ForestPanel.tsx:181`), not from `stockPixels`. Resource icons need no wiring:
`ResourceIcon` falls back to `PixelIcon name={id} pixels={stockPixels[id]}` when the vein
atlas has no cell (`ResourceIcon.tsx:6-9`), and the atlas holds no colliding ids —
verified: `mine-vein-cells.json` contains no animal/meat-related entries. Leather and wool
already have stock entries and are reused as-is (FR-003).

**Rationale**: matches FR-008 and the 229 precedent (cobblestone icon = one stockPixels
entry). The `hand` mask is required, not optional: without it the rail plate silently
falls back to the stone mask (`PixelIcon.tsx:85`). Palette coverage is sufficient for all
thirteen subjects (slime → g/f/v greens, bat → a/b/s darks, pig → r/o pinks, chicken →
y/o/h with r comb, egg → h/y/o, feathers → l/h/s, meats → w/t/o/r family); the gate owns
the actual strings.

## R8. Copy: announcements, bat row, combat-gate safety

**Decision**: announcement text comes from the transition gains: gains present →
`+N <resource name>` entries joined with " · " (e.g. "+2 raw beef · +1 leather"); zero
gains → a clear nothing-line per row (default table in data-model.md, gate owns final
wording). The bat row renders a valid measure ("No drops") and a working Hit button whose
announcement states nothing was gained — never a disabled or error-looking row (spec edge
case). Toughness is never rendered anywhere. All Hand-surface copy avoids the combat-regex
vocabulary (`HP`, `attack`, `defen[cs]e`, `enemy`, `skill`, `dao`, `tower`, `floor`,
`zone`, `spirit stones` — `tests/smoke/app.test.tsx:11`); "Hit" and animal names are safe.

**Rationale**: FR-010 requires the smoke gate's panel list (`VEIN_PANEL_IDS`,
`app.test.tsx:12`) to gain `"hand"` — the gate scans `panel.textContent`, which includes
hidden panels, so every string the panel can render must be clean. The existing announce
patterns ("Dug 1 cobblestone.", "Collected 1 clay.") are the register to match; the
zero-drop edge case is why the announcement must never be empty-on-success.

## R9. Stale-test sweep inventory (verified anchors)

**Decision**: the sweep list (full anchors in data-model.md §Test ledger) is:
- `tests/unit/content/steam-content.test.ts:124-141` — exact source-id list gains the six
  `hand-*` ids (appended after `"spring-water"`).
- `tests/unit/steam/persistence.test.ts:315` — `expect(STEAM_SAVE_VERSION).toBe(29)` → 30;
  the "loads a v29 save written before cobblestone existed" test (~552) builds its envelope
  via `toSteamEnvelope`, which will now emit v30 — rework it into the true FR-012 test
  (explicit `version: 29`, no `rng` field) and add a v30 rng round-trip test.
- `tests/unit/ui/SteamMvpScreen.test.tsx:45-62` — rail keyboard test asserts `End` →
  `tab-mine`; with three locations `End` → `tab-hand`. Update and extend (Hand row
  assertions). Line 113's five-top-tab list is unchanged (top rail).
- `tests/smoke/app.test.tsx:12` — `VEIN_PANEL_IDS` += `"hand"` (FR-010).
- Grep sweep for full-`SteamState` equality assertions (the new `rng` field breaks
  literal-equality checks) and for any other `End`/rail assumptions; `admin-grant.test.ts`,
  `fixtures.ts`, walkthrough/budget/quest-book tests were checked and adapt automatically
  (resource loops derive from `steamContent.resources`; fixtures use fixed `nowMs`).

**Rationale**: the recurring CI class in this repo is stale assertions encoding old
mechanics (229's plan swept the same files for the same reason); FR-013 requires the sweep
in the same change. Every anchor above was read against current code on this branch.