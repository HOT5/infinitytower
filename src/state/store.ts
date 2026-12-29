import { content, steamContent, veinContent } from "../content";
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
import type { Decimal } from "../lib/decimal";
import type { MiningState, SteamCommand, SteamState, Transition, VeinCommand, VeinState, VeinTransition } from "../engine/model";
import { createInitialMiningState } from "../engine/state";
import { createInitialSteamState, applySteamCommand, deltaFor } from "../engine/steam";
import { applyVeinCommand } from "../engine/vein";
import {
  exportSteamSave,
  importSteamSave,
  loadGame,
  loadSteamGame,
  loadVeinGame,
  resetGame,
  saveGame,
  saveSteamGame,
  saveVeinGame,
  startAutosave,
  startVeinAutosave,
} from "../engine/save/storage";
import { SAVE_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY } from "../engine/save/schema";
import type { SteamRecoveryView } from "./steam-selectors";

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;

export type SteamCommandInput = DistributiveOmit<SteamCommand, "nowMs">;

export interface SteamTransition extends Transition {
  gain: Record<string, Decimal>;
}

const STORAGE_PROBLEM = "Browser storage unavailable. Export to save this session.";
const NEW_PROFILE_NOTE = "New profile started. Original data is still available for export.";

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

export interface SteamRuntime {
  cohort: "steam" | "coal";
  state: SteamState | null;
  recovery: SteamRecoveryView | null;
  originalRaw: string | null;
  storageProblem: string | null;
}

function initSteamRuntime(nowMs: number): SteamRuntime {
  let steamRaw: string | null = null;
  let legacyRaw: string | null = null;
  try {
    steamRaw = localStorage.getItem(STEAM_SAVE_KEY);
    legacyRaw = localStorage.getItem(SAVE_KEY);
  } catch {
    return {
      cohort: "steam",
      state: null,
      recovery: { reason: "storage read failed" },
      originalRaw: null,
      storageProblem: STORAGE_PROBLEM,
    };
  }
  const result = loadSteamGame(nowMs, steamContent);
  if (!result.ok) {
    return {
      cohort: "steam",
      state: null,
      recovery: { reason: result.reason },
      originalRaw: typeof result.raw === "string" ? result.raw : (steamRaw ?? legacyRaw),
      storageProblem: result.raw === null ? STORAGE_PROBLEM : null,
    };
  }
  const migrated = result.state.legacy !== undefined;
  return {
    cohort: steamRaw !== null || migrated ? "steam" : "coal",
    state: result.state,
    recovery: null,
    originalRaw: migrated ? legacyRaw : null,
    storageProblem: null,
  };
}

export interface VeinRuntime {
  state: VeinState;
  storageProblem: string | null;
}

function initVeinRuntime(nowMs: number): VeinRuntime {
  let storageOk = true;
  try {
    localStorage.getItem(VEIN_SAVE_KEY);
  } catch {
    storageOk = false;
  }
  return { state: loadVeinGame(nowMs, veinContent), storageProblem: storageOk ? null : STORAGE_PROBLEM };
}

export interface Store {
  getState(): MiningState;
  subscribe(listener: () => void): () => void;
  dispatch(action: Action): void;
  reinitCoal(nowMs?: number): void;
  start(): () => void;
  getSteam(): SteamRuntime;
  dispatchSteam(command: SteamCommandInput): SteamTransition | null;
  toggleSteamLegacy(): void;
  exportSteam(): string | null;
  importSteam(text: string): { ok: true } | { ok: false; reason: string };
  startNewSteamProfile(): void;
  reinitSteam(nowMs?: number): void;
  getVein(): VeinRuntime;
  dispatchVein(command: VeinCommand): VeinTransition;
  reinitVein(nowMs?: number): void;
}

export function createStore(): Store {
  let state: MiningState = loadGame(content, Date.now());
  let steamRuntime = initSteamRuntime(Date.now());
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
  const dispatchSteam = (command: SteamCommandInput): SteamTransition | null => {
    const previous = steamRuntime;
    if (previous.state === null) return null;
    const nowMs = Date.now();
    const transition = applySteamCommand(previous.state, { ...command, nowMs }, steamContent);
    if (command.kind === "tick" && transition.state === previous.state) return null;
    steamRuntime = { ...previous, state: transition.state };
    if (command.kind !== "tick" && steamRuntime.storageProblem === null) {
      const saved = saveSteamGame(transition.state, nowMs);
      if (!saved) steamRuntime = { ...steamRuntime, storageProblem: STORAGE_PROBLEM };
    }
    emit();
    return { ...transition, gain: deltaFor(previous.state, transition.state, steamContent) };
  };
  const toggleSteamLegacy = (): void => {
    const current = steamRuntime.state;
    if (current?.legacy === undefined) return;
    const next: SteamState = { ...current, legacy: { ...current.legacy, enabled: !current.legacy.enabled } };
    steamRuntime = { ...steamRuntime, state: next };
    if (steamRuntime.storageProblem === null) {
      const saved = saveSteamGame(next, Date.now());
      if (!saved) steamRuntime = { ...steamRuntime, storageProblem: STORAGE_PROBLEM };
    }
    emit();
  };
  const importSteam = (text: string): { ok: true } | { ok: false; reason: string } => {
    const result = importSteamSave(text, Date.now(), steamContent);
    if (!result.ok) return { ok: false, reason: result.reason };
    steamRuntime = {
      ...steamRuntime,
      state: result.state,
      recovery: null,
      storageProblem: null,
    };
    emit();
    return { ok: true };
  };
  const startNewSteamProfile = (): void => {
    const fresh = createInitialSteamState(Date.now(), steamContent);
    const now = Date.now();
    const result = importSteamSave(exportSteamSave(fresh, now), now, steamContent);
    steamRuntime = result.ok
      ? {
          ...steamRuntime,
          state: result.state,
          recovery: null,
          storageProblem: NEW_PROFILE_NOTE,
        }
      : {
          ...steamRuntime,
          state: fresh,
          recovery: null,
          storageProblem: STORAGE_PROBLEM,
        };
    emit();
  };
  const reinitSteam = (nowMs: number = Date.now()): void => {
    steamRuntime = initSteamRuntime(nowMs);
    emit();
  };
  let veinRuntime = initVeinRuntime(Date.now());
  const dispatchVein = (command: VeinCommand): VeinTransition => {
    const inventory = steamRuntime.state?.inventory ?? {};
    const transition = applyVeinCommand(veinRuntime.state, command, veinContent, inventory);
    if (transition.state !== veinRuntime.state) {
      veinRuntime = { ...veinRuntime, state: transition.state };
      if (veinRuntime.storageProblem === null) {
        const saved = saveVeinGame(transition.state, Date.now());
        if (!saved) veinRuntime = { ...veinRuntime, storageProblem: STORAGE_PROBLEM };
      }
    }
    const gain = transition.gain ?? {};
    const spend = transition.spend ?? {};
    if (
      steamRuntime.state !== null &&
      (Object.keys(gain).length > 0 || Object.keys(spend).length > 0)
    ) {
      dispatchSteam({ kind: "adjust", gain, spend });
    } else {
      emit();
    }
    if (command.kind === "craftPickaxe" && transition.blockReason === null) {
      dispatchSteam({ kind: "pickaxeCrafted", tier: command.tier });
    }
    return transition;
  };
  const reinitVein = (nowMs: number = Date.now()): void => {
    veinRuntime = initVeinRuntime(nowMs);
    emit();
  };
  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch,
    reinitCoal: (nowMs: number = Date.now()) => {
      state = loadGame(content, nowMs);
      emit();
    },
    start: () => {
      const stopAutosave = startAutosave(() => state, () => Date.now());
      const stopVeinAutosave = startVeinAutosave(() => veinRuntime.state, () => Date.now());
      return () => {
        stopAutosave();
        stopVeinAutosave();
        saveGame(state, Date.now());
      };
    },
    getSteam: () => steamRuntime,
    dispatchSteam,
    toggleSteamLegacy,
    exportSteam: () => (steamRuntime.state !== null ? exportSteamSave(steamRuntime.state, Date.now()) : null),
    importSteam,
    startNewSteamProfile,
    reinitSteam,
    getVein: () => veinRuntime,
    dispatchVein,
    reinitVein,
  };
}

export const store = createStore();