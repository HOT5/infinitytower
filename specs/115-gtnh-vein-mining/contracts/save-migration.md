# Contract: Save Migration — Mining-Loop Envelope Beside the Kept Mocks

**Feature**: 115-gtnh-vein-mining · **Binding for**: `src/engine/save/schema.ts`,
`src/engine/save/migrate.ts`, `src/engine/save/storage.ts`, and the App routing.

Governing invariants: Constitution V (version bump + forward migration on every breaking state
change; `loadGame()` never throws to the UI) and IX (player progress is sacred; forward-only,
no data loss of anything that survives). Owner Q1 reconciliation (binding): **the unified envelope
covers the mining loop; the kept mock screens keep their existing state.** Worker's recorded call:
the kept mocks stay **independent** — their envelopes are untouched by the mining loop. Key naming
and the exact version number are plan decisions; the mapping below is binding behavior.

## 1. The mining-loop envelope (new — target shape)

A new save key + version (plan decides naming) carrying the mining loop only:

- `rng` — the mining loop's own seed + counter, seeded **fresh** when the envelope is created
  (fresh profile or migration; the legacy RNGs stay in their own envelopes — the vein field is new
  for every profile and regenerates deterministically from this seed);
- vein field state — per cell: assigned mix, layer index, per-layer block remainders, discovery
  progress (0–10), unknown/identified state, discovered-list membership;
- stockpile — resource id → Decimal (materials per content-tables §2 + wood + flint + `copperIngot`
  / `ironIngot`);
- pickaxe state — owned tiers, equipped tier (derived: highest owned).

There is **no `lastTick`/offline slice**: the mining loop has no passive production — every action
(gathering, the discover walk, mining, smelting, crafting) is player-triggered.

A fresh field is generated only when no field state exists; migration never fabricates identified
veins or stock the player did not earn.

## 2. Kept mock envelopes — untouched, independent (owner Q1)

| Envelope | Disposition |
|---|---|
| Steam v22 (`STEAM_SAVE_KEY`) | **Untouched.** The steam economy state (inventory stock, machines, manualBatch, proof, counters, facts, cursorMs/remainderMs, legacy slice) stays exactly as it is; the kept Power/Tower tabs and boiler/processor mocks keep reading/writing it unchanged. Its inventory is frozen — no new gathering feeds it (Forest gathering feeds the mining loop; worker decision 5), so the mock build actions consume existing stock and stall once exhausted (documented consequence). |
| Coal v21 (`SAVE_KEY`) | **Untouched.** The coal control-room state (`mine.inventory`, `mine.power`: generators, drills, labs, science, village, research) stays exactly as it is; the control-room code stays unchanged. Every profile routes to the Steam shell (worker decision 6), so the coal screen is kept but not routed — a dormant mock whose state persists. |

Neither envelope is rewritten, cleared, or version-bumped by this feature; the mining loop never
reads or writes them beyond the one-time carry (§3).

## 3. Carry-over into the mining-loop stockpile (forward-only, no loss)

| Legacy source | Disposition |
|---|---|
| Coal v21 `mine.inventory.coal/iron/copper/gold` | **Carry 1:1** into the mining-loop stockpile (ids survive in content-tables §2) |
| Steam v22 `inventory.wood/copper/tin/iron/coal/gold` | **Carry 1:1** into the mining-loop stockpile |
| Both envelopes present | **Sum** surviving ids across both (worker decision 7) — nothing is lost |
| Any other legacy id (stone, charcoal, water, bronze, …) | Not carried — it stays in its untouched legacy envelope (frozen mock state), so nothing is dropped or destroyed; no warning needed beyond the existing migration log idiom |
| Legacy `rng` / `lastTick` / machines / facts / counters | Stay in their envelopes; the mining-loop envelope seeds its own fresh RNG |

Carrying does **not** deplete the legacy copies: a migrated player's ores appear in the mining-loop
stockpile while the frozen mock keeps its copy — a harmless duplication, documented (the mocks are
frozen and no longer the game; Constitution IX forbids loss, not duplication of frozen state).

## 4. Loader behavior (unchanged invariants)

- All three keys remain readable: the mining-loop envelope (precedence for the playable game) and
  the two legacy envelopes (read by the kept mocks / dormant control room). Legacy keys are not
  rewritten in place.
- Malformed, truncated, unknown-version, or foreign saves: start fresh with a console warning —
  never throw to the UI (existing invariant, existing test idiom).
- Forward-only: no migration writes a lower version; each migration step is a pure transform
  covered by a CI test with a real-shaped fixture (the 084 "real-shaped pre-084 save loads
  losslessly" precedent).
- Export/import (`store.exportSave`/`importSave`) keep working on the mining-loop envelope; legacy
  export codes still import via the same forward chain.

## 5. Migration test contract (CI)

1. A real-shaped coal v21 envelope (built from the live serializer shape) loads into the mining
   loop: coal/iron/copper/gold amounts identical in the carried stockpile, the v21 envelope bytes/
   state unchanged after load, field generated from the fresh mining-loop seed, no thrown error,
   playable within one interaction.
2. A real-shaped steam v22 envelope (including one with the `legacy` slice) loads: wood/copper/tin/
   iron/coal/gold amounts identical in the carried stockpile, the steam envelope state unchanged
   (Power/Tower mocks still read it), no thrown error.
3. Both envelopes present: surviving ids equal the sum of both sources; neither envelope modified.
4. Malformed garbage (non-JSON, wrong version, missing slices) starts fresh with exactly one
   console warning and no UI error.
5. Re-saving after migration produces the mining-loop version; reloading is lossless (round-trip
   equality on stockpile, rng, field state, discovered list, pickaxe state).