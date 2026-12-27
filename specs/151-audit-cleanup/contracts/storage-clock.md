# Contract: Storage Clock Injection (151)

Contract for the six `src/engine/save/storage.ts` entry points after FR-003. Engine layer must not read the wall clock (Constitution IV); time is a caller-supplied input.

## Call contract

```ts
startAutosave(getState: () => MiningState, now: () => number, intervalMs?: number): () => void
startSteamAutosave(getState: () => SteamState, now: () => number, intervalMs?: number): () => void
startVeinAutosave(getState: () => VeinState, now: () => number, intervalMs?: number): () => void
exportSave(state: MiningState, nowMs: number): string
importSave(text: string, nowMs: number, content: MiningContent): MiningState
exportSteamSave(state: SteamState, nowMs: number): string
```

- `now` is invoked per tick of the autosave lifecycle (interval fire, visibility-hidden, pagehide) — it must return the current wall-clock ms when called, never a value captured at registration.
- `nowMs` is read once per invocation; semantics identical to today's inline `Date.now()`.
- Untouched siblings (already `nowMs: number`, unchanged): `loadGame`, `saveGame`, `loadSteamGame`, `saveSteamGame`, `importSteamSave`, `loadVeinGame`, `saveVeinGame`, `resetGame`.
- Store public API (`store.exportSave()`, `store.importSave(text)`, `store.exportSteam()`) is unchanged — the clock is supplied inside `store.ts`.

## Invariants

1. `grep -rn "Date.now(" src/engine/` returns zero call sites after the change.
2. No change to `schema.ts`, `migrate.ts`, `SAVE_KEY`/`STEAM_SAVE_KEY`/`VEIN_SAVE_KEY`, or any `*_VERSION` constant; no migration added.
3. For equal timestamps, serialized envelopes are byte-identical to the pre-change output.
4. `startSteamAutosave` keeps its export (signature consistency; removal is out of scope).