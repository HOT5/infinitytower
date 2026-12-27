# Phase 1 Data Model: Mine — Always-Available Dig Stone

UI-only additive feature. No persisted state changes, no save-schema change (steam v22 / coal v21), no engine or content-shape change. All new structures are a screen-component row literal and one helper branch.

## Reused, unchanged

### `mine-stone` gather source (`src/content/steam.ts:119`)

```ts
{ id: "mine-stone", tab: "Mine", gain: { stone: d(1) }, requirement: EMPTY }
```

- Existing declarative data, reused as-is: no new source, no yield change, no requirement added.
- `requirement: EMPTY` is what makes the action unconditionally executable — `requirementMet` passes trivially, `applyGather` (`src/engine/steam.ts:365-379`) never blocks, so `onActionClick`'s blocker branch never fires.
- `stone` remains a Steam-resource inventory key (`Decimal` throughout — III); the vein-world stock is untouched by this path.

### `q-stone` goal (`src/content/steam.ts:304-306`)

- `events: [{ kind: "gather", sourceId: "mine-stone", target: 2 }]` — `bumpCounters` increments `counters["q-stone#0"]` per press; `settleFacts` flips `facts["q-stone"] = true` at 2. No quest-code change (144 contract preserved).

## New — screen-component row literal (`src/ui/screens/SteamMvpScreen.tsx`)

### `mineStoneVeinRows: VeinRow[]`

One entry against the existing `VeinRow` interface (`SteamMvpScreen.tsx:210-223`) — no interface change:

```ts
{
  id: "mine-stone",              // DOM id; equals the source id (riverbank precedent); globally unique
  noun: "Stone",
  detail: "Loose stone at the pit face",
  inputsText: "by hand",
  outputsText: "+1 Stone",
  verb: "Dig stone",
  primary: undefined,            // standard .action-row layout (research D4); reason slot stays empty
  onClick: onMineStonePress,
}
```

- `reason`/`complete`/`completeLabel`/`spriteId` unset — the rendered row is always-ready: no `aria-disabled`, empty `#mine-stone-reason`, `aria-label` "Dig stone".

### `onMineStonePress(): void`

- Sequence (verbatim riverbank idiom, `SteamMvpScreen.tsx:840-850`, minus the scene pulse): snapshot `inventory["stone"]` → `onActionClick(allTabAction("gather-mine-stone"))` → Decimal diff → if gain > 0, `setAnnouncement("Dug " + gain + " stone.")`.
- No local state, no new store fields, no timers.

### `veinRowIconName` — one added branch

- `if (id === "mine-stone") return "stone";` before the existing fallthroughs; maps the row to the existing `stone` mask in `PixelIcon.tsx:23`. `veinRowStampName` is untouched (falls through to `pick`, matching riverbank rows).

## State transitions

None. The Steam state transitions exclusively through the existing `applyGather` path; the only new reads are the pre/post inventory snapshot inside the press handler (pure, same-tick).