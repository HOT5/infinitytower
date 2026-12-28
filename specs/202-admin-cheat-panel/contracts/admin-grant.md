# Contracts: Admin Grant (202)

## C1 — Engine command contract (`SteamCommand`, `src/engine/model.ts`)

```ts
| { kind: "adminGrant"; scope: AdminGrantScope; nowMs: number }
// AdminGrantScope = "resources" | "materials" | "stations" | "quests" | "all"
```

Contract, identical in shape to every existing steam command:

- Input: current `SteamState` + `SteamContent`; `scope`; integer `nowMs`.
- Output: `Transition { state, blockReason: null, facts }` — the grant never
  blocks; `facts` lists newly completed goal ids (existing `newlyFacts`
  wrapper applies).
- Purity (FR-013, PR IV): no RNG, no clock reads, no I/O; identical input →
  identical output. Runs inside `applySteamCommand` after the shared
  `advanceSteam` settle, so a running machine/furnace batch is untouched by
  the grant itself (spec edge case).
- Autosave: `dispatchSteam` already persists on dispatch (FR-010) — the
  store is unchanged.

## C2 — Vein command reuse (no contract change)

Pickaxe grant dispatches the existing `{ kind: "craftPickaxe"; tier: 1..3 }`
vein commands in tier order. Existing contract holds: owned tier →
`already-installed` (no-op, idempotent); missing prerequisite → `locked`;
inputs spent from steam inventory via the store's existing `adjust` mirror.

## C3 — UI contract (`src/ui/screens/SteamMvpScreen.tsx`, `src/ui/components/AdminPanel.tsx`)

- Settings popover gains one button `#admin-grants` ("Admin grants") that
  opens the panel overlay; button exists only on the routed Steam Age screen
  (FR-012 — coal `MineScreen` untouched).
- `AdminPanel` props: `{ steam: SteamRuntime; vein: VeinRuntime; onClose:
  () => void }`. Behavior:
  - Category nav (Resources, Vein Materials, Stations, Pickaxes, Quests —
    quests grouped by chapter) + entry list with owned state + detail pane,
    quest-book visual language (FR-011).
  - Per category: one "Grant" button → the C1/C2 dispatch sequence for that
    scope. No confirmation (D7).
  - One "Grant everything" button → inline two-click confirmation (first
    click arms, second confirms; any other interaction cancels) →
    `adminGrant("all")` + `craftPickaxe` 1→2→3 (FR-005, D7).
  - Escape closes the panel (same as Quest Book).
- No new dependency; no new route; state lives in `SteamMvpScreen`
  (`adminOpen`) mirroring the existing `bookOpen` pattern.

## C4 — Content contract (`src/content/steam.ts`)

- `ADMIN_GRANT_AMOUNT: Decimal = d(100)` — the single tunable grant bundle.
  Catalog contents are never hardcoded in the panel: they derive from
  `steamContent.resources`, `veinContent.materials`, `steamContent.machines`,
  `veinContent.pickaxes`, `QUESTS` (FR-014, SC-003).