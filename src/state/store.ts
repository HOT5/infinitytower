import { content } from "../content";
import {
  applyTap,
  assignVillager,
  buyCoalResearch,
  buyDrill,
  buyGenerator,
  buyHouse,
  buyLab,
  setLabSharePercent,
  setTapTarget,
  settleProducers,
} from "../engine/power";
import type { MiningState } from "../engine/model";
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
  | { type: "tick"; nowMs: number }
  | { type: "buyGenerator" }
  | { type: "buyDrill"; oreId: string }
  | { type: "buyLab" }
  | { type: "buyCoalResearch"; itemId: string }
  | { type: "setLabSharePercent"; percent: number }
  | { type: "setTapTarget"; oreId: string }
  | { type: "assign"; job: "stoker" | "miner" | "researcher"; delta: 1 | -1 }
  | { type: "buyHouse" }
  | { type: "reset" };

export function reduceAction(state: MiningState, action: Action): MiningState {
  switch (action.type) {
    case "swing":
      return applyTap(state, content);
    case "tick": {
      const elapsedMs = action.nowMs - state.lastTick;
      return { ...settleProducers(state, content, elapsedMs), lastTick: action.nowMs };
    }
    case "buyGenerator":
      return buyGenerator(state, content);
    case "buyDrill":
      return buyDrill(state, content, action.oreId);
    case "buyLab":
      return buyLab(state, content);
    case "buyCoalResearch":
      return buyCoalResearch(state, content, action.itemId);
    case "setLabSharePercent":
      return setLabSharePercent(state, content, action.percent);
    case "setTapTarget":
      return setTapTarget(state, content, action.oreId);
    case "assign":
      return assignVillager(state, content, action.job, action.delta);
    case "buyHouse":
      return buyHouse(state, content);
    default:
      return state;
  }
}

export interface Store {
  getState(): MiningState;
  subscribe(listener: () => void): () => void;
  dispatch(action: Action): void;
  exportSave(): string;
  importSave(text: string): void;
  start(): () => void;
}

export function createStore(): Store {
  let state: MiningState = loadGame(content, Date.now());
  const listeners = new Set<() => void>();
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
    const next = reduceAction(state, action);
    if (next !== state) {
      state = next;
      emit();
    }
  };
  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch,
    exportSave: () => exportSaveString(state),
    importSave: (text) => {
      state = importSaveString(text, content);
      saveGame(state, Date.now());
      emit();
    },
    start: () => {
      const stopAutosave = startAutosave(() => state);
      return () => {
        stopAutosave();
        saveGame(state, Date.now());
      };
    },
  };
}

export const store = createStore();
