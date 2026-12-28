# Phase 1 Data Model: Admin Grant Catalog (202)

No new persisted state. Every entity below is either derived content data or
an in-memory view over already-persisted `SteamState` / `VeinState` fields.

## Content additions (`src/content/steam.ts`)

- **`ADMIN_GRANT_AMOUNT`**: `Decimal`, value `d(100)`. The standard per-entry
  grant bundle (spec Assumptions). Exported const, the only content addition.

## Engine additions (`src/engine/model.ts`, `src/engine/steam.ts`)

- **`AdminGrantScope`** (type alias in `model.ts`):
  `"resources" | "materials" | "stations" | "quests" | "all"`.
- **`SteamCommand` variant**: `{ kind: "adminGrant"; scope: AdminGrantScope;
  nowMs: number }` — joins the existing union; `nowMs` follows the same
  integer-ms validation as every other command.
- **`applyAdminGrant(state, scope, content) → Transition`** (pure, in
  `steam.ts`): writes only existing persisted fields:
  - `resources` scope: `inventory[id] += ADMIN_GRANT_AMOUNT` for every id in
    `content.resources`.
  - `materials` scope: same add for every id in `veinContent.materials`
    (ids outside `content.resources` are legal — inventory is an open
    `Record<string, Decimal>`, serialized without a whitelist).
  - `stations` scope: for each machine in `content.machines` — skip when
    already installed; else `machines[id] = { ...machineDefaults(def),
    installed: true, placement }`; furnace additionally appends one `null`
    slot when `furnaces.length < def.maxCount`.
  - `quests` scope: for each quest in `QUESTS` — `facts[quest.id] = true`;
    for each goal event `counterKey(goal.id, index)` raised to
    `event.target` (max of current and target); for proof events
    `proof.batches` / `proof.ticks` / `proof.output[resourceId]` raised to
    the event's required values.
  - `all` scope = the four above.
  - Finishes with the existing `settleFacts` pass. Never writes
    `state.legacy`, `state.manualBatch`, `state.furnaceWork`, or vein cells.

### Validation rules

- `scope` must be one of the five literals; `nowMs` must be an integer
  ≥ `state.cursorMs`-safe path (existing `applySteamCommand` pre-checks
  handle it: `advanceSteam` no-ops on stale clocks).
- Idempotency: stations already installed are skipped; counters/proof only
  rise to target (max, never reset); quests already true stay true;
  resources/materials add again by design (D6 — additive is harmless).

## UI view model (`src/state/steam-selectors.ts`)

- **`AdminCatalogEntry`**:
  `{ id: string; label: string; category: AdminCategory; owned: string }` —
  `owned` is a display string: amount for resources/materials
  (`formatValue`-style), `Installed` / `Not installed` for stations,
  `Owned` / `Not owned` for pickaxes, `Completed` / `Not completed` for
  quests.
- **`AdminCategory`**: `"resources" | "materials" | "stations" |
  "pickaxes" | "quests"` (quests entries carry `chapter` for the
  chapter-grouped nav; derived from `QUEST_CHAPTERS`).
- **`AdminCatalog`**: `readonly AdminCategory[]`, each
  `{ id, label, entries: readonly AdminCatalogEntry[] }`.
- **`selectAdminCatalog(steam, vein) → AdminCatalog`**: pure derivation from
  `steamContent`, `veinContent`, `QUESTS`, `QUEST_CHAPTERS` + live state —
  content additions appear automatically (FR-014, SC-003).

## Relationships / state transitions

- Grant flow per category:
  - Resources / Vein Materials / Stations / Quests → one
    `dispatchSteam({ kind: "adminGrant", scope, nowMs })`.
  - Pickaxes → UI dispatches `store.dispatchVein({ kind: "craftPickaxe",
    tier })` for tiers 1 → 3 in order (existing command; prerequisite chain,
    owned-skip, input spend, and `pickaxeCrafted` quest mirroring all live
    in `src/engine/vein.ts` + `src/state/store.ts`).
  - Grant everything (confirmed) → `adminGrant(scope: "all")` then the
    three `craftPickaxe` dispatches.
- Persisted-state transitions are the same ones normal play already writes
  (inventory add, machine install, fact/counter/proof raise) — save schema
  steam v28 / coal v21 / vein unchanged; no migration.