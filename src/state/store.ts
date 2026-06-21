/**
 * Store wiring (state layer): holds the single MiningState, dispatches pure
 * action reducers, and notifies subscribers. Framework-agnostic — the UI
 * binds via `subscribe` / `getState` (React `useSyncExternalStore`).
 *
 * MVP has no idle accumulation (`tick` is a no-op; research §R8 — the seam
 * is kept for Tier 1 automation but App.tsx does not schedule it today).
 * Every state change comes from a player action.
 *
 * Action union (FR-001/008/009/011/030):
 *   - `swing`        — extract from the active site via the pure resolver
 *   - `sellAll`      — convert all ore to credits at content.tuning.sellPrice
 *   - `buyUpgrade`   — spend credits to switch equipped pickaxe one tier up
 *   - `tick`         — reserved for Tier 1 automation; currently no-op
 *   - `reset`        — clear save + re-seed a fresh starter mine
 *
 * The store reducer is the seam where UI intents meet pure engine functions:
 * it enriches the bare `swing` intent with the equipped-pickaxe id and the
 * active site's node-type id (both looked up from state + content) so the
 * resolver's signature stays `(action, site, content, rng)`.
 */
import { content } from "../content";
import { sellAll, buyUpgrade } from "../engine/economy";
import { resolve, type MiningAction } from "../engine/mining/resolver";
import type { KeyedYield, MiningState, SiteState } from "../engine/model";
import { createInitialMiningState } from "../engine/state";
import {
  exportSave as exportSaveString,
  importSave as importSaveString,
  loadGame,
  resetGame,
  saveGame,
  startAutosave,
} from "../engine/save/storage";

export type Action =
  | { type: "swing" }
  | { type: "sellAll" }
  | { type: "buyUpgrade" }
  | { type: "tick" }
  | { type: "reset" };

type Listener = () => void;

export interface Store {
  getState(): MiningState;
  subscribe(listener: Listener): () => void;
  dispatch(action: Action): void;
  /** Encode the current save as a portable string. */
  exportSave(): string;
  /** Load state from a portable save string; persists and notifies on success. */
  importSave(text: string): void;
  /** Start autosave. Returns a disposer that persists a final snapshot. */
  start(): () => void;
}

/** Pick the first (MVP: only) site of the active mine in deterministic order. */
function activeSiteId(state: MiningState): string {
  const mine = content.mines.find((m) => m.id === state.mine.activeMineId);
  if (!mine || mine.sites.length === 0) {
    throw new Error(`active mine "${state.mine.activeMineId}" has no sites`);
  }
  return mine.sites[0].id;
}

/** Look up the SiteDef (for nodeTypeId) for a given site id under the active mine. */
function siteNodeTypeId(state: MiningState, siteId: string): string {
  const mine = content.mines.find((m) => m.id === state.mine.activeMineId);
  const def = mine?.sites.find((s) => s.id === siteId);
  if (!def) throw new Error(`site "${siteId}" missing from active mine`);
  return def.nodeTypeId;
}

/** Pure swing reducer — calls resolver and folds yields into inventory. */
function reduceSwing(state: MiningState): MiningState {
  const siteId = activeSiteId(state);
  const site = state.mine.sites[siteId];
  if (!site) throw new Error(`site "${siteId}" missing from state.mine.sites`);
  const action: MiningAction = {
    kind: "swing",
    equippedPickaxeId: state.mine.equippedPickaxeId,
    siteNodeTypeId: siteNodeTypeId(state, siteId),
  };
  const result = resolve(action, site, content, state.rng);
  const inventory: KeyedYield = {
    ore: state.mine.inventory.ore.add(result.yields.ore),
  };
  const sites: Record<string, SiteState> = {
    ...state.mine.sites,
    [siteId]: result.nextSite,
  };
  return {
    ...state,
    rng: result.rng,
    mine: { ...state.mine, inventory, sites },
  };
}

/**
 * Dispatch reducer. `sellAll` + `buyUpgrade` are stubbed for US1 — US2 wires
 * them to `engine/economy.ts` (T028/T029). `tick` is a no-op (research §R8).
 */
function reduce(state: MiningState, action: Action): MiningState {
  switch (action.type) {
    case "swing":
      return reduceSwing(state);
    case "sellAll":
      return sellAll(state, content);
    case "buyUpgrade":
      return buyUpgrade(state, content);
    case "tick":
      // Reserved for Tier 1 automation (research §R8); MVP has nothing to settle.
      return state;
    default:
      return state;
  }
}

export function createStore(): Store {
  let state: MiningState = loadGame(content, Date.now());
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const dispatch = (action: Action): void => {
    if (action.type === "reset") {
      resetGame();
      state = createInitialMiningState(content, Date.now());
      emit();
      return;
    }
    const next = reduce(state, action);
    if (next !== state) {
      state = next;
      emit();
    }
  };

  const start = (): (() => void) => {
    const stopAutosave = startAutosave(() => state);
    return () => {
      stopAutosave();
      saveGame(state, Date.now()); // persist a final snapshot on teardown
    };
  };

  return {
    getState: () => state,
    subscribe: (listener: Listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch,
    exportSave: () => exportSaveString(state),
    importSave: (text: string) => {
      state = importSaveString(text, content);
      saveGame(state, Date.now());
      emit();
    },
    start,
  };
}

/** App-wide singleton store. */
export const store = createStore();
