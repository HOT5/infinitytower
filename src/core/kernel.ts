import type { ContentCatalog, CoreAction, CoreStage, StageContext } from "./contracts";
import { craftingStages } from "./crafting";
import { furnaceStages } from "./furnace";
import { inventoryStages } from "./inventory";
import { miningStages } from "./mining";
import { createRng } from "./rng";
import { createFreshProfile, type CoreProfileState } from "./state";

export interface CoreKernel {
  getState(): CoreProfileState;
  dispatch(action: CoreAction): void;
  subscribe(listener: () => void): () => void;
}

const timeStage: CoreStage = {
  id: "core.time",
  applies: (action) => action.type === "time:advance",
  apply: (state, action) => {
    if (action.type !== "time:advance") return state;
    return { ...state, elapsedMs: state.elapsedMs + action.dtMs, ticks: state.ticks + 1 };
  },
};

const profileStage: CoreStage = {
  id: "core.profile",
  applies: (action) => action.type === "profile:reset",
  apply: (state, action) => {
    if (action.type !== "profile:reset") return state;
    return createFreshProfile(action.seed);
  },
};

export const coreStages: readonly CoreStage[] = [timeStage, profileStage, ...inventoryStages, ...miningStages, ...craftingStages, ...furnaceStages];

export function createKernel(input: {
  content: ContentCatalog;
  state: CoreProfileState;
  stages?: readonly CoreStage[];
}): CoreKernel {
  const stages = input.stages ?? coreStages;
  let state = input.state;
  const listeners = new Set<() => void>();

  const dispatch = (action: CoreAction): void => {
    const rng = createRng(state.rngState);
    let consumed = false;
    const ctx: StageContext = {
      content: input.content,
      rng: {
        next: () => {
          consumed = true;
          return rng.next();
        },
        state: () => rng.state(),
      },
    };
    let next = state;
    for (const stage of stages) {
      if (stage.applies(action)) next = stage.apply(next, action, ctx);
    }
    if (consumed) next = { ...next, rngState: rng.state() };
    if (next === state) return;
    state = next;
    for (const listener of listeners) listener();
  };

  return {
    getState: () => state,
    dispatch,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}