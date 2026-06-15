/**
 * Store wiring (state layer): holds the single GameState, runs the simulation loop
 * (advanceTo), dispatches pure action reducers, and notifies subscribers. Framework-
 * agnostic — the UI binds via subscribe/getState (e.g. React useSyncExternalStore).
 */
import { content } from "../content";
import { applyClick, buyGenerator, unlockSkill } from "../engine/actions";
import type { GameState } from "../engine/economy";
import { createInitialState } from "../engine/state";
import { advanceTo } from "../engine/tick";
import {
  exportSave,
  importSave,
  loadGame,
  resetGame,
  saveGame,
  startAutosave,
} from "../engine/save/storage";

export type Action =
  | { type: "click" }
  | { type: "buy"; id: string }
  | { type: "unlock"; id: string }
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
  /** Start the simulation loop + autosave. Returns a disposer. */
  start(): () => void;
}

function reduce(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "click":
      return applyClick(state, content);
    case "buy":
      return buyGenerator(state, content, action.id);
    case "unlock":
      return unlockSkill(state, content, action.id);
    default:
      return state;
  }
}

/** Schedule one frame, preferring rAF but falling back to a timer (e.g. in jsdom). */
function scheduleFrame(cb: () => void): () => void {
  if (typeof requestAnimationFrame === "function") {
    const id = requestAnimationFrame(cb);
    return () => cancelAnimationFrame(id);
  }
  const id = setTimeout(cb, 16);
  return () => clearTimeout(id);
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
    // Settle pending passive production up to now (refreshing lastTick) BEFORE the
    // discrete action, so a purchase can't bank time accumulated while idle.
    state = advanceTo(state, Date.now(), content);
    state = reduce(state, action);
    emit();
  };

  const start = (): (() => void) => {
    let running = true;
    let cancelFrame: () => void = () => {};

    const loop = () => {
      if (!running) return;
      const next = advanceTo(state, Date.now(), content);
      // Only commit + notify when Essence actually changed (i.e. production > 0).
      // While idle (eps = 0) the state ref stays stable — no needless re-renders,
      // and dispatch() refreshes lastTick so no dt is ever banked.
      if (!next.essence.eq(state.essence)) {
        state = next;
        emit();
      }
      cancelFrame = scheduleFrame(loop);
    };
    cancelFrame = scheduleFrame(loop);

    const stopAutosave = startAutosave(() => state);

    return () => {
      running = false;
      cancelFrame();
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
    exportSave: () => exportSave(state),
    importSave: (text: string) => {
      state = importSave(text, content);
      saveGame(state, Date.now());
      emit();
    },
    start,
  };
}

/** App-wide singleton store. */
export const store = createStore();
