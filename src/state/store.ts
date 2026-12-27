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
import type { MiningState, ReplaySummary, SteamCommand, SteamState, VeinCommand, VeinState } from "../engine/model";
import { createInitialMiningState } from "../engine/state";
import { createInitialSteamState, applySteamCommand } from "../engine/steam";
import { applyVeinCommand } from "../engine/vein";
import { batchRecipeOf } from "../engine/utility";
import {
  exportSave as exportSaveString,
  exportSteamSave,
  importSave as importSaveString,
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
import { ZERO } from "../lib/decimal";
import type { SteamOfflineSummaryView, SteamRecoveryView } from "./steam-selectors";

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
  offlineSummary: SteamOfflineSummaryView | null;
  storageProblem: string | null;
}

function buildOfflineSummary(summary: ReplaySummary): SteamOfflineSummaryView | null {
  if (summary.simulatedTicks <= 0 || summary.elapsedMs < 5000) return null;
  const batchRecipeIds = new Set<string>();
  for (const def of steamContent.machines) {
    if (def.behavior !== "batch") continue;
    const recipe = batchRecipeOf(steamContent, def);
    if (recipe !== null) batchRecipeIds.add(recipe.id);
  }
  let repeatBatches = 0;
  let totalBatches = 0;
  for (const [recipeId, count] of Object.entries(summary.completedRecipeCounts)) {
    totalBatches += count;
    if (batchRecipeIds.has(recipeId)) repeatBatches += count;
  }
  return {
    elapsedMs: summary.elapsedMs,
    simulatedTicks: summary.simulatedTicks,
    repeatBatches,
    totalBatches,
    ingotDelta: summary.inventoryDelta["copper-ingot"] ?? ZERO,
    otherDeltas: Object.entries(summary.inventoryDelta)
      .filter(([resourceId, qty]) => resourceId !== "copper-ingot" && (qty.gt(ZERO) || qty.lt(ZERO)))
      .map(([resourceId, qty]) => ({ resourceId, qty })),
    won: summary.wonDuringReplay,
    machineBlockers: Object.entries(summary.machineBlockers).flatMap(([machineId, reason]) =>
      reason !== null ? [{ machineId, reason }] : [],
    ),
  };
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
      offlineSummary: null,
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
      offlineSummary: null,
      storageProblem: result.raw === null ? STORAGE_PROBLEM : null,
    };
  }
  const migrated = result.state.legacy !== undefined;
  return {
    cohort: steamRaw !== null || migrated ? "steam" : "coal",
    state: result.state,
    recovery: null,
    originalRaw: migrated ? legacyRaw : null,
    offlineSummary: buildOfflineSummary(result.summary),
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
  exportSave(): string;
  importSave(text: string): void;
  start(): () => void;
  getSteam(): SteamRuntime;
  dispatchSteam(command: SteamCommand): void;
  toggleSteamLegacy(): void;
  exportSteam(): string | null;
  importSteam(text: string): { ok: true } | { ok: false; reason: string };
  startNewSteamProfile(): void;
  reinitSteam(nowMs?: number): void;
  getVein(): VeinRuntime;
  dispatchVein(command: VeinCommand): void;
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
  const dispatchSteam = (command: SteamCommand): void => {
    if (steamRuntime.state === null) return;
    const transition = applySteamCommand(steamRuntime.state, command, steamContent);
    steamRuntime = { ...steamRuntime, state: transition.state };
    if (command.kind !== "tick" && steamRuntime.storageProblem === null) {
      const saved = saveSteamGame(transition.state, command.nowMs);
      if (!saved) steamRuntime = { ...steamRuntime, storageProblem: STORAGE_PROBLEM };
    }
    emit();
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
      offlineSummary: buildOfflineSummary(result.summary),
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
          offlineSummary: null,
          storageProblem: NEW_PROFILE_NOTE,
        }
      : {
          ...steamRuntime,
          state: fresh,
          recovery: null,
          offlineSummary: null,
          storageProblem: STORAGE_PROBLEM,
        };
    emit();
  };
  const reinitSteam = (nowMs: number = Date.now()): void => {
    steamRuntime = initSteamRuntime(nowMs);
    emit();
  };
  let veinRuntime = initVeinRuntime(Date.now());
  const dispatchVein = (command: VeinCommand): void => {
    const transition = applyVeinCommand(veinRuntime.state, command, veinContent);
    if (transition.state === veinRuntime.state) {
      emit();
      return;
    }
    veinRuntime = { ...veinRuntime, state: transition.state };
    if (veinRuntime.storageProblem === null) {
      const saved = saveVeinGame(transition.state, Date.now());
      if (!saved) veinRuntime = { ...veinRuntime, storageProblem: STORAGE_PROBLEM };
    }
    emit();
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
    exportSave: () => exportSaveString(state, Date.now()),
    importSave: (text) => {
      state = importSaveString(text, Date.now(), content);
      saveGame(state, Date.now());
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