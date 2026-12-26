# Phase 0 Research: Mine Discoverability

Source grounding for plan.md — every finding verified against the live tree on
`HOT5/119-mine-discoverability` (tip 71c4521). No NEEDS CLARIFICATION remained open
from the specify step; this pass anchors the spec's named symbols to real code.

## R1 — The decor grid is baked, not drawn per frame

`VeinField.getBackdrop` (VeinField.tsx:64-77) bakes `buildBackdrop(bctx)` **and**
`buildCoinGrid(bctx)` once into a cached canvas; every frame blits it with a single
`drawImage`. `buildCoinGrid` (veinFieldArt.ts:331-343) walks the full 15×8 engine grid
and draws a coin per cell at `DECOR_TONE` (`#c59967`, line 163) with `COIN_HOST_TONES`
host alternation. Removing the call + the function + the constant makes the backdrop
plain slate (`buildBackdrop` only) with zero per-frame cost change. `drawScene`
(VeinField.tsx:22-49) already draws `oreCellArt` **only** for `cell.identified` cells
(lines 29-35) and overlays pickaxe + focus ring on the active cell (lines 36-47) — the
spec's active-cell edge case ("pickaxe + focus ring still draw on top") needs no change.

## R2 — Everything else in veinFieldArt.ts stays

`drawCoin` is shared by `oreCellArt` (identified-cell art, FR-001's "renders only for
identified cells") — stays. `COIN_HOST_TONES`, `HOST_OUTLINE`, `VEIN_PATH`, `mixTone`,
`GRID`, `CELL`, `CANVAS_W/H`, `FOCUS_COLOR` all have live consumers (VeinField layout +
identified art). Only `buildCoinGrid` and `DECOR_TONE` become dead — and
`noUnusedLocals` (tsconfig) makes leaving `DECOR_TONE` a typecheck error, so both go.

## R3 — The engine's bare-hands discover path today is the false "exhausted"

`applyVeinCommand` case `"discover"` (vein.ts:209-213): `nextUnknownCell(cells,
equippedLevel(state), content, skipIndex)` → with `equipped = 0`, `cellMinable` returns
false for every cell (vein.ts:99), the scan finds nothing, and the command returns
`blockReason: "exhausted"` — the misleading reason FR-009 targets. The fix is one guard
before the scan returning the **existing** `"tool-gap"` reason (already in `BlockReason`,
model.ts:57; already emitted by `breakBlock`, vein.ts:160). No new vocabulary, no
resolver fork. `nextUnknownCell` itself is unchanged (117 semantics frozen, FR-011); its
bare-hands null result stays true and its direct test (engine.test.ts:254-257) is
unaffected.

## R4 — The store discards blockReason; the UI pre-checks (shipped idiom)

`dispatchVein` (store.ts:273-285) applies the command, and on state identity (denials)
just emits — `blockReason` never reaches the UI. The shipped pattern is UI pre-check +
optimistic announcement: `handleMineBlock` (SteamMvpScreen.tsx:1021-1028) checks
`equippedTier <= 0` itself and announces "Bare hands move no rock."; the engine
double-checks in `breakBlock`. The prospect lock follows the same idiom (FR-008 UI
pre-check + FR-009 engine guard), so **no store change** is needed — SC-004's engine
denial is verified by a targeted engine test, not a UI flow. Side benefit: the denial
path structurally persists nothing (identity → no `saveVeinGame`), satisfying FR-010.

## R5 — The gate predicate: equippedTier > 0 ⟺ pickaxesOwned non-empty

`equippedLevel` (vein.ts:94-96) returns 0 for an empty `pickaxesOwned` list, else the
max tier. The spec's predicate ("owned-pickaxe list non-empty"; tier 1 Flint opens it —
first tier, `prerequisiteTier: null`, veins.ts:169) is equivalent to the
`equippedTier > 0` check already computed in the screen (line 980) and already used by
the mine-block control. Reuse it; no second predicate.

## R6 — The readout's data is all present and persisted

`VeinCell.discoveredProgress` (model.ts:131) is clamped to
`content.tuning.identificationThreshold` on every successful block (vein.ts:165-168) and
sets `identified` at the threshold (vein.ts:175). The threshold is content tuning
(`identificationThreshold: 10`, veins.ts:174) — the readout must read it, never hardcode
(spec Assumptions). It is persisted in vein-save v2 (schema.ts:331 serialize, 395-397
deserialize with integer 0–10 validation), survives migration, and the screen already
holds `veinState` + `veinContent` in scope — the derivation is
`cells[characterCell].discoveredProgress` + `tuning.identificationThreshold`. No new
state, no migration, no content entry. `characterCell` is load-validated to
0..gridCells-1 (schema.ts:426), so the target lookup is in bounds; `noUncheckedIndexedAccess`
is off (tsconfig), so no guard ceremony needed.

## R7 — Where the readout and lock land in the Mine panel

The `#mine` panel (SteamMvpScreen.tsx:1565-1599) renders: description `<p class="muted">`
(1570-1572), `#vein-counter` (1573-1575), `#mine-controls` with the discover button +
reason small (1576-1595), `#vein-list` rows (1596-1598). The readout goes between the
counter and the controls ("under the vein counter", coordinator binding). The lock
reuses the control's existing `aria-describedby` + `.reason` small (the exhausted reason
already lives there) — one more reason string with lock-first precedence. Styling:
`.steam-screen .muted` / `small` rules exist (styles.css:1029, 1094); `#vein-counter`
has its own rule (1235); the 365px block (1281-1285) touches only bar/wallet/settings —
a short wrapped text line cannot overflow it (spec edge case holds; `/frontend-design`
may refine placement at implement).

## R8 — The stale-test sweep is exactly four files (five verified non-hits)

Grep of `discover` (case-insensitive) over `tests/`:

1. `tests/smoke/steam-mvp.test.tsx` — **stale**: counter textContent asserted
   "discovered veins: X of max (120)" at lines 56, 72, 87; test title (line 31) uses
   "discovers" (CI-facing; optional). The `discover-vein` id lookups (57, 65) stay valid
   (ids kept, R9). Flow is lock-safe: it crafts the flint pickaxe (48-53) **before**
   visiting Mine (55).
2. `tests/unit/ui/SteamMvpScreen.test.tsx` — **stale**: line 50 asserts the mine-panel
   description "...Discovered veins can be mined from anywhere."
3. `tests/unit/vein/engine.test.ts` — **stale (behavior)**: "tier 0 discover reports
   honest exhaustion" (520-525) expects `"exhausted"` — exactly what FR-009 flips to
   `"tool-gap"`; "discover is blocked when every cell is identified" (664-671) builds
   its state **without** a pickaxe, so the new guard would preempt its exhausted
   assertion — it gains `pickaxesOwned: [1]`. Other discover tests (504, 527, 577-615)
   all carry `pickaxesOwned: [1]`/`[tier]` — unaffected.
4. `tests/unit/vein-field-art.test.ts` — **stale (art)**: the "decorates the whole field
   with the uniform coin grid" golden (93-115) tests the deleted function; its `CELL`/
   `GRID` imports become unused. The `shadeOf` goldens (43-48, incl. the `#c59967`
   designer value) test a surviving primitive with hardcoded hexes — they stay.

Verified **non-stale**: `tests/unit/mining/vein-save.test.ts` (its `discover` dispatch at
line 224 runs on a migrated state carrying `pickaxesOwned: [1]` — line 205 — guard inert;
`discoveredProgress` references are engine-internal field names, FR-006 allowance);
historical `specs/115|116|117` docs quoting old strings (history stays, 118 precedent);
`src/content/mining.ts:212` (unrouted coal-era copy, R10); `steam-selectors.ts` (no
occurrences); `docs/` (no occurrences).

## R9 — Rename boundary: rendered text yes, internal identifiers no

FR-006 + coordinator binding rename "button, counter, reasons, aria labels". DOM ids
(`discover-vein`, `discover-vein-reason`), the command kind `"discover"`, the stored
field `discoveredProgress`, and local handler/variable names are internal wiring: no
screen reader reads ids, the smoke gate sweeps `textContent` only, and renaming ids
would churn tests for zero user value. Boundary rule for implement: **if it is not
rendered or read aloud, it does not change.** Combat-regex gate (app.test.tsx:11:
`HP|attack|defen[cs]e|enemy|enemies|skill|dao|spirit stones|tower|floor|zone`) sweeps
the mine panel's textContent (48-57) — all new copy checked clean against it.

## R10 — App routes every profile to the Steam shell

`App.tsx:18` renders only `SteamMvpScreen`; `MineScreen.tsx` is unrouted (coal cohort
dormant since 115 — ledger row 2026-12-26/115). The SC-003 text sweep therefore covers
the six Steam tabs only; `mining.ts:212`'s "discover new resources" never renders and is
out of scope.

## R11 — Prior decisions this plan supersedes or completes

- **118 fix round 2** (ledger row 2026-12-26, line 324): the always-on decor grid —
  reversed here per FR-002 (owner discoverability rule wins over the mockup's grid fill;
  all other mockup chrome stays).
- **117** (ledger row 2026-12-26, line 321): "tier-0 reports honest exhaustion" —
  FR-009 reverses the tier-0 reason to tool-gap; and its recorded residual follow-up
  ("optional X/10 identification progress readout") becomes required here (US2).
  117's frozen-text note ("You walk toward an unknown cell." may stand) — the walk
  announcement keeps that wording (no "discover" in it; US3 scenario 2 satisfied).
- **116 frozen art contract**: backdrop ridgeline + geometry untouched (R1); only the
  decor-grid layer on top of it is removed.