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
import { applyVeinCommand, equippedLevel } from "../engine/vein";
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
  startVeinAutosave,
} from "../engine/save/storage";
import { SAVE_KEY, STEAM_BACKUP_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY } from "../engine/save/schema";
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
  slotProtected: boolean;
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
      slotProtected: true,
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
      slotProtected: result.slotProtected === true,
    };
  }
  const migrated = result.state.legacy !== undefined;
  return {
    cohort: steamRaw !== null || migrated ? "steam" : "coal",
    state: result.state,
    recovery: null,
    originalRaw: migrated ? legacyRaw : null,
    storageProblem: null,
    slotProtected: false,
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
  initialSteamState(): SteamState;
  dispatchSteam(command: SteamCommandInput): SteamTransition | null;
  toggleSteamLegacy(): void;
  exportSteam(): string | null;
  importSteam(text: string): { ok: true } | { ok: false; reason: string };
  startNewSteamProfile(): void;
  resetSteamProfile(): boolean;
  reinitSteam(nowMs?: number): void;
  getVein(): VeinRuntime;
  dispatchVein(command: VeinCommand): VeinTransition;
  reinitVein(nowMs?: number): void;
}

export function createStore(): Store {
  let coalState: MiningState | null = null;
  let steamRuntime: SteamRuntime | null = null;
  let veinRuntime: VeinRuntime | null = null;
  const listeners = new Set<() => void>();
  const emit = () => {
    for (const listener of listeners) listener();
  };
  const getState = (): MiningState => {
    coalState ??= loadGame(content, Date.now());
    return coalState;
  };
  const syncSteamPickaxeTier = (): void => {
    const steam = steamRuntime;
    if (steam === null || steam.state === null || veinRuntime === null) return;
    const tier = equippedLevel(veinRuntime.state);
    if (tier === steam.state.pickaxeTier) return;
    steamRuntime = { ...steam, state: { ...steam.state, pickaxeTier: tier } };
  };
  const getSteam = (): SteamRuntime => {
    steamRuntime ??= initSteamRuntime(Date.now());
    return steamRuntime;
  };
  const getVein = (): VeinRuntime => {
    veinRuntime ??= initVeinRuntime(Date.now());
    syncSteamPickaxeTier();
    return veinRuntime;
  };
  const initialSteamState = (): SteamState => getSteam().state ?? createInitialSteamState(Date.now(), steamContent);
  const persistSteam = (runtime: SteamRuntime, state: SteamState, nowMs: number, save: boolean): SteamRuntime => {
    if (!save || runtime.storageProblem !== null) return runtime;
    const saved = !runtime.slotProtected && saveSteamGame(state, nowMs);
    return saved ? runtime : { ...runtime, storageProblem: STORAGE_PROBLEM };
  };
  const dispatch = (action: Action): void => {
    if (action.type === "reset") {
      resetGame();
      coalState = createInitialMiningState(content, Date.now());
      emit();
      return;
    }
    const current = getState();
    const next = reduceAction(current, action);
    if (next !== current) {
      coalState = next;
      emit();
    }
  };
  const dispatchSteam = (command: SteamCommandInput): SteamTransition | null => {
    const previous = getSteam();
    if (previous.state === null) return null;
    const nowMs = Date.now();
    const transition = applySteamCommand(previous.state, { ...command, nowMs }, steamContent);
    if (command.kind === "tick" && transition.state === previous.state) return null;
    steamRuntime = persistSteam({ ...previous, state: transition.state }, transition.state, nowMs, command.kind !== "tick");
    emit();
    return { ...transition, gain: deltaFor(previous.state, transition.state, steamContent) };
  };
  const toggleSteamLegacy = (): void => {
    const runtime = getSteam();
    const current = runtime.state;
    if (current?.legacy === undefined) return;
    const next: SteamState = { ...current, legacy: { ...current.legacy, enabled: !current.legacy.enabled } };
    steamRuntime = persistSteam({ ...runtime, state: next }, next, Date.now(), true);
    emit();
  };
  const importSteam = (text: string): { ok: true } | { ok: false; reason: string } => {
    const result = importSteamSave(text, Date.now(), steamContent);
    if (!result.ok) return { ok: false, reason: result.reason };
    steamRuntime = {
      ...getSteam(),
      state: result.state,
      recovery: null,
      storageProblem: null,
      slotProtected: false,
    };
    emit();
    return { ok: true };
  };
  const startNewSteamProfile = (): void => {
    const now = Date.now();
    const fresh = createInitialSteamState(now, steamContent);
    const result = importSteamSave(exportSteamSave(fresh, now), now, steamContent);
    steamRuntime = result.ok
      ? {
          ...getSteam(),
          state: result.state,
          recovery: null,
          storageProblem: NEW_PROFILE_NOTE,
          slotProtected: false,
        }
      : {
          ...getSteam(),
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
  const dispatchVein = (command: VeinCommand): VeinTransition => {
    const runtime = getVein();
    const inventory = getSteam().state?.inventory ?? {};
    const transition = applyVeinCommand(runtime.state, command, veinContent, inventory);
    if (transition.state !== runtime.state) {
      veinRuntime = { ...runtime, state: transition.state };
      if (veinRuntime.storageProblem === null) {
        const saved = saveVeinGame(transition.state, Date.now());
        if (!saved) veinRuntime = { ...veinRuntime, storageProblem: STORAGE_PROBLEM };
      }
    }
    const gain = transition.gain ?? {};
    const spend = transition.spend ?? {};
    if (
      getSteam().state !== null &&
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
    syncSteamPickaxeTier();
    emit();
  };
  const resetSteamProfile = (): boolean => {
    let storageOk = true;
    try {
      localStorage.removeItem(VEIN_SAVE_KEY);
      localStorage.removeItem(SAVE_KEY);
      localStorage.removeItem(STEAM_SAVE_KEY);
      localStorage.removeItem(STEAM_BACKUP_KEY);
    } catch {
      storageOk = false;
    }
    resetGame();
    coalState = createInitialMiningState(content, Date.now());
    emit();
    reinitVein();
    reinitSteam();
    return storageOk;
  };
  return {
    getState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatch,
    reinitCoal: (nowMs: number = Date.now()) => {
      coalState = loadGame(content, nowMs);
      emit();
    },
    start: () => {
      getState();
      getSteam();
      getVein();
      emit();
      const stopVeinAutosave = startVeinAutosave(() => getVein().state, () => Date.now());
      return () => {
        stopVeinAutosave();
        saveGame(getState(), Date.now());
      };
    },
    getSteam,
    initialSteamState,
    dispatchSteam,
    toggleSteamLegacy,
    exportSteam: () => {
      const runtime = getSteam();
      return runtime.state !== null ? exportSteamSave(runtime.state, Date.now()) : null;
    },
    importSteam,
    startNewSteamProfile,
    resetSteamProfile,
    reinitSteam,
    getVein,
    dispatchVein,
    reinitVein,
  };
}

export const store = createStore();