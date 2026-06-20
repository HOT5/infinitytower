/**
 * Store wiring (state layer): holds the single GameState, dispatches pure action reducers,
 * and notifies subscribers. Framework-agnostic — the UI binds via subscribe/getState
 * (e.g. React useSyncExternalStore). Combat is event-driven (each `punch` is an intent),
 * so there is no passive income loop; the store only runs autosave.
 */
import { content } from "../content";
import {
  applyAllocate,
  applyAllocateToken,
  applyAscend,
  applyAutoAllocate,
  applyPunch,
  applyRemoveToken,
  applySelectZone,
  applyTick,
} from "../engine/actions";
import type { AttributeKey, GameState } from "../engine/model";
import { createInitialState } from "../engine/state";
import { loadGame, resetGame, saveGame, startAutosave } from "../engine/save/storage";
import {
  exportSave as exportSaveString,
  importSave as importSaveString,
} from "../engine/save/storage";

export type Action =
  | { type: "punch" }
  | { type: "tick" }
  | { type: "allocate"; attr: AttributeKey }
  | { type: "autoAllocate" }
  | { type: "selectZone"; floorIndex: number; zoneIndex: number }
  | { type: "ascend" }
  | { type: "allocateToken"; skillId: string }
  | { type: "removeToken"; skillId: string }
  | { type: "reset" };

type Listener = () => void;

export interface Store {
  getState(): GameState;
  subscribe(listener: Listener): () => void;
  dispatch(action: Action): void;
  /** Encode the current save as a portable string. */
  exportSave(): string;
  /** Load state from a portable save string; persists and notifies on success. */
  importSave(text: string): void;
  /** Start autosave. Returns a disposer that persists a final snapshot. */
  start(): () => void;
}

function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "punch":
      return applyPunch(state, content, Date.now());
    case "tick":
      return applyTick(state, content, Date.now());
    case "allocate":
      return applyAllocate(state, content, action.attr);
    case "autoAllocate":
      return applyAutoAllocate(state, content);
    case "selectZone":
      return applySelectZone(state, content, action.floorIndex, action.zoneIndex);
    case "ascend":
      return applyAscend(state, content);
    case "allocateToken":
      return applyAllocateToken(state, content, action.skillId, Date.now());
    case "removeToken":
      return applyRemoveToken(state, content, action.skillId, Date.now());
    default:
      return state;
  }
}

export function createStore(): Store {
  let state: GameState = loadGame(content, Date.now());
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const dispatch = (action: Action): void => {
    if (action.type === "reset") {
      resetGame();
      state = createInitialState(content, Date.now());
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
