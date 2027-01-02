import { content, steamContent } from "../content";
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
import { d, type Decimal } from "../lib/decimal";
import type {
  BlockReason,
  MiningState,
  SteamCommand,
  SteamState,
  Transition,
  VeinCommand,
  VeinState,
  VeinTransition,
} from "../engine/model";
import { createInitialMiningState } from "../engine/state";
import { loadGame, resetGame, saveGame } from "../engine/save/storage";
import { SAVE_KEY, STEAM_BACKUP_KEY, STEAM_SAVE_KEY, VEIN_SAVE_KEY, VEIN_SAVE_VERSION } from "../engine/save/schema";
import { encodeOuterSave, decodeOuterSave, type OuterSaveV1, type ModulePayload } from "../engine/next/codecs/envelope";
import { digest } from "../engine/next/codecs/digest";
import { moduleCodecs, decodeVeinModulePayload, encodeVeinPayload } from "../engine/next/codecs/payloads";
import type { RngState } from "../engine/next/model";
import { steamCatalog } from "../content/steam/catalog";
import { advanceSteam } from "../engine/next/modules/steam/production";
import { handleSteamCommand } from "../engine/next/modules/steam/commands";
import { createInitialSteamState, deltaFor, newlyFacts } from "../engine/next/modules/steam/state";
import { createInitialVeinSlice, equippedLevel, applyVeinCommand } from "../engine/next/modules/vein/simulation";
import { veinCatalog } from "../engine/next/modules/vein/content";
import type { VeinSlice } from "../engine/next/modules/vein/model";
import type { SteamRecoveryView } from "./steam-selectors";

type DistributiveOmit<T, K extends keyof T> = T extends unknown ? Omit<T, K> : never;

export type SteamCommandInput = DistributiveOmit<SteamCommand, "nowMs">;

export interface SteamTransition extends Transition {
  gain: Record<string, Decimal>;
}

const STORAGE_PROBLEM = "Browser storage unavailable. Export to save this session.";
const NEW_PROFILE_NOTE = "New profile started. Original data is still available for export.";
const PROFILE_ID = "infinity-tower";
const DEFAULT_AUTOSAVE_MS = 30_000;
export const NEXT_SAVE_KEY = "infinity-tower/next-save";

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

export interface VeinRuntime {
  state: VeinState;
  storageProblem: string | null;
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

function toVeinState(slice: VeinSlice): VeinState {
  return { version: VEIN_SAVE_VERSION, ...slice };
}

function toVeinSlice(state: VeinState): VeinSlice {
  return {
    rng: state.rng,
    cells: state.cells,
    pickaxesOwned: state.pickaxesOwned,
    characterCell: state.characterCell,
  };
}

function encodeBase64(text: string): string {
  return btoa(unescape(encodeURIComponent(text)));
}

function decodeBase64(text: string): string {
  return decodeURIComponent(escape(atob(text.trim())));
}

export function createStore(): Store {
  let coalState: MiningState | null = null;
  let steamRuntime: SteamRuntime | null = null;
  let veinRuntime: VeinRuntime | null = null;
  let envelope: OuterSaveV1 | null = null;
  let lastRaw: string | null = null;
  let sequence = 0;
  let autosaveId: number | null = null;
  const listeners = new Set<() => void>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const getState = (): MiningState => {
    coalState ??= loadGame(content, Date.now());
    return coalState;
  };

  const readEnvelope = (): OuterSaveV1 | null => {
    let raw: string | null;
    try {
      raw = localStorage.getItem(NEXT_SAVE_KEY);
    } catch {
      return null;
    }
    if (raw === null) return null;
    lastRaw = raw;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return null;
    }
    const decoded = decodeOuterSave(parsed, steamCatalog.digest);
    return decoded.ok ? decoded.value : null;
  };

  const commitEnvelope = (steamState: SteamState | null, veinState: VeinState | null, nowMs: number): boolean => {
    if (steamState === null && veinState === null) return false;
    const parentRevision = envelope?.revision ?? 0;
    const rng: Record<string, RngState> = {};
    if (steamState !== null) rng.steam = steamState.rng;
    if (veinState !== null) rng.vein = veinState.rng;
    const modules: Record<string, ModulePayload> = {};
    if (steamState !== null) modules.steam = { stateVersion: 1, payload: moduleCodecs.steam.encode(steamState) };
    if (veinState !== null) modules.vein = { stateVersion: 1, payload: encodeVeinPayload(toVeinSlice(veinState)) };
    const next = encodeOuterSave({
      profileId: PROFILE_ID,
      nowMs,
      remainderMs: steamState?.remainderMs ?? 0,
      sequence: sequence + 1,
      parentRevision,
      sourceDigest: digest(lastRaw ?? ""),
      catalogDigest: steamCatalog.digest,
      rng,
      jobs: [],
      modules,
    });
    try {
      const text = JSON.stringify(next);
      localStorage.setItem(NEXT_SAVE_KEY, text);
      lastRaw = text;
      envelope = next;
      sequence += 1;
      return true;
    } catch {
      return false;
    }
  };

  const loadSlices = (nowMs: number): { steam: SteamState | null; vein: VeinSlice } => {
    const stored = readEnvelope();
    if (stored !== null) {
      envelope = stored;
      const steamPayload = stored.modules.steam?.payload;
      const veinPayload = stored.modules.vein?.payload;
      let steamState: SteamState | null = null;
      let veinSlice: VeinSlice | null = null;
      if (steamPayload !== undefined) {
        try {
          steamState = moduleCodecs.steam.decode(steamPayload, steamCatalog) as SteamState;
        } catch {
          steamState = null;
        }
      }
      if (veinPayload !== undefined) {
        try {
          veinSlice = decodeVeinModulePayload(veinPayload) as VeinSlice;
        } catch {
          veinSlice = null;
        }
      }
      if (steamState !== null || veinSlice !== null) {
        return { steam: steamState, vein: veinSlice ?? createInitialVeinSlice(nowMs, veinCatalog) };
      }
    }
    return { steam: createInitialSteamState(nowMs, steamCatalog), vein: createInitialVeinSlice(nowMs, veinCatalog) };
  };

  const syncSteamPickaxeTier = (): void => {
    const steam = steamRuntime;
    if (steam === null || steam.state === null || veinRuntime === null) return;
    const tier = equippedLevel(veinRuntime.state);
    if (tier === steam.state.pickaxeTier) return;
    steamRuntime = { ...steam, state: { ...steam.state, pickaxeTier: tier } };
  };

  const corruptSteamRuntime = (raw: string): SteamRuntime => ({
    cohort: "steam",
    state: null,
    recovery: { reason: "invalid save data" },
    originalRaw: raw,
    storageProblem: null,
    slotProtected: true,
  });

  const initSteamRuntime = (nowMs: number): SteamRuntime => {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(NEXT_SAVE_KEY);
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
    if (raw !== null) {
      lastRaw = raw;
      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        return corruptSteamRuntime(raw);
      }
      const decoded = decodeOuterSave(parsed, steamCatalog.digest);
      if (!decoded.ok) return corruptSteamRuntime(raw);
      envelope = decoded.value;
      const steamPayload = decoded.value.modules.steam?.payload;
      if (steamPayload === undefined) return corruptSteamRuntime(raw);
      let steamState: SteamState;
      try {
        steamState = moduleCodecs.steam.decode(steamPayload, steamCatalog) as SteamState;
      } catch {
        return corruptSteamRuntime(raw);
      }
      const veinPayload = decoded.value.modules.vein?.payload;
      let storedVein: VeinState | null = null;
      if (veinPayload !== undefined) {
        try {
          storedVein = toVeinState(decodeVeinModulePayload(veinPayload) as VeinSlice);
        } catch {
          storedVein = null;
        }
      }
      const advanced = advanceSteam(steamState, nowMs, steamCatalog).state;
      const runtime: SteamRuntime = {
        cohort: "steam",
        state: advanced,
        recovery: null,
        originalRaw: null,
        storageProblem: null,
        slotProtected: false,
      };
      steamRuntime = runtime;
      commitEnvelope(advanced, veinRuntime?.state ?? storedVein, nowMs);
      return runtime;
    }
    const runtime: SteamRuntime = {
      cohort: "coal",
      state: createInitialSteamState(nowMs, steamCatalog),
      recovery: null,
      originalRaw: null,
      storageProblem: null,
      slotProtected: false,
    };
    steamRuntime = runtime;
    return runtime;
  };

  const getSteam = (): SteamRuntime => {
    steamRuntime ??= initSteamRuntime(Date.now());
    return steamRuntime;
  };

  const getVein = (): VeinRuntime => {
    if (veinRuntime === null) {
      let storageOk = true;
      try {
        localStorage.getItem(NEXT_SAVE_KEY);
      } catch {
        storageOk = false;
      }
      const slices = loadSlices(Date.now());
      veinRuntime = { state: toVeinState(slices.vein), storageProblem: storageOk ? null : STORAGE_PROBLEM };
    }
    syncSteamPickaxeTier();
    return veinRuntime;
  };

  const initialSteamState = (): SteamState => getSteam().state ?? createInitialSteamState(Date.now(), steamCatalog);

  const persistSteam = (runtime: SteamRuntime, state: SteamState, nowMs: number, save: boolean): SteamRuntime => {
    if (!save || runtime.storageProblem !== null) return runtime;
    const saved = !runtime.slotProtected && commitEnvelope(state, veinRuntime?.state ?? null, nowMs);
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
    const clockFree =
      command.kind === "gather" &&
      steamContent.sources.some((source) => source.id === command.sourceId && source.drops !== undefined);
    const settled = clockFree ? previous.state : advanceSteam(previous.state, nowMs, steamCatalog).state;
    const result = handleSteamCommand(settled, { ...command, nowMs }, { nowMs, modules: {} }, steamCatalog);
    const state = result.state as SteamState;
    const transition: SteamTransition = {
      state,
      blockReason: result.blockReason as BlockReason | null,
      facts: newlyFacts(previous.state, state),
      gain: deltaFor(previous.state, state, steamContent),
    };
    if (command.kind === "tick" && transition.state === previous.state) return null;
    steamRuntime = persistSteam({ ...previous, state }, state, nowMs, command.kind !== "tick");
    emit();
    return transition;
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
    let parsed: unknown;
    try {
      parsed = JSON.parse(decodeBase64(text));
    } catch {
      return { ok: false, reason: "invalid save text" };
    }
    const decoded = decodeOuterSave(parsed, steamCatalog.digest);
    if (!decoded.ok) return { ok: false, reason: decoded.reason };
    const payload = decoded.value.modules.steam?.payload;
    if (payload === undefined) return { ok: false, reason: "missing steam module" };
    let state: SteamState;
    try {
      state = moduleCodecs.steam.decode(payload, steamCatalog) as SteamState;
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : String(err) };
    }
    const advanced = advanceSteam(state, Date.now(), steamCatalog).state;
    steamRuntime = {
      ...getSteam(),
      state: advanced,
      recovery: null,
      storageProblem: null,
      slotProtected: false,
    };
    commitEnvelope(advanced, veinRuntime?.state ?? null, Date.now());
    emit();
    return { ok: true };
  };

  const startNewSteamProfile = (): void => {
    const now = Date.now();
    const fresh = createInitialSteamState(now, steamCatalog);
    const saved = commitEnvelope(fresh, veinRuntime?.state ?? null, now);
    steamRuntime = saved
      ? {
          ...getSteam(),
          state: fresh,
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
    const raw = applyVeinCommand(runtime.state, command, veinCatalog);
    let transition: { state: VeinSlice; blockReason: string | null; gain?: Record<string, Decimal>; spend?: Record<string, Decimal> } = raw;
    if (command.kind === "craftPickaxe" && raw.blockReason === null) {
      const def = veinCatalog.content.pickaxes.find((entry) => entry.tier === command.tier);
      if (def !== undefined) {
        for (const [id, qty] of Object.entries(def.inputs)) {
          if ((inventory[id] ?? d(0)).lt(qty)) {
            transition = { state: toVeinSlice(runtime.state), blockReason: "missing-input" };
            break;
          }
        }
      }
    }
    const nextState = toVeinState(transition.state);
    if (nextState !== runtime.state) {
      veinRuntime = { ...runtime, state: nextState };
      if (veinRuntime.storageProblem === null) {
        const saved = commitEnvelope(getSteam().state, nextState, Date.now());
        if (!saved) veinRuntime = { ...veinRuntime, storageProblem: STORAGE_PROBLEM };
      }
    }
    const gain = transition.gain ?? {};
    const spend = transition.spend ?? {};
    if (getSteam().state !== null && (Object.keys(gain).length > 0 || Object.keys(spend).length > 0)) {
      dispatchSteam({ kind: "adjust", gain, spend });
    } else {
      emit();
    }
    if (command.kind === "craftPickaxe" && transition.blockReason === null) {
      dispatchSteam({ kind: "pickaxeCrafted", tier: command.tier });
    }
    return {
      state: nextState,
      blockReason: transition.blockReason as BlockReason | null,
      gain: transition.gain,
      spend: transition.spend,
    };
  };

  const reinitVein = (nowMs: number = Date.now()): void => {
    let storageOk = true;
    try {
      localStorage.getItem(NEXT_SAVE_KEY);
    } catch {
      storageOk = false;
    }
    const slices = loadSlices(nowMs);
    veinRuntime = { state: toVeinState(slices.vein), storageProblem: storageOk ? null : STORAGE_PROBLEM };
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
      localStorage.removeItem(NEXT_SAVE_KEY);
    } catch {
      storageOk = false;
    }
    resetGame();
    coalState = createInitialMiningState(content, Date.now());
    envelope = null;
    lastRaw = null;
    sequence = 0;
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
      autosaveId = window.setInterval(() => {
        const steam = getSteam().state;
        const vein = veinRuntime?.state ?? null;
        if (steam !== null || vein !== null) commitEnvelope(steam, vein, Date.now());
      }, DEFAULT_AUTOSAVE_MS);
      return () => {
        if (autosaveId !== null) window.clearInterval(autosaveId);
        autosaveId = null;
        saveGame(getState(), Date.now());
      };
    },
    getSteam,
    initialSteamState,
    dispatchSteam,
    toggleSteamLegacy,
    exportSteam: () => {
      const runtime = getSteam();
      if (runtime.state === null) return null;
      return encodeBase64(
        JSON.stringify(
          encodeOuterSave({
            profileId: PROFILE_ID,
            nowMs: Date.now(),
            remainderMs: runtime.state.remainderMs,
            sequence: 0,
            parentRevision: envelope?.revision ?? 0,
            sourceDigest: digest(lastRaw ?? ""),
            catalogDigest: steamCatalog.digest,
            rng: { steam: runtime.state.rng },
            jobs: [],
            modules: { steam: { stateVersion: 1, payload: moduleCodecs.steam.encode(runtime.state) } },
          }),
        ),
      );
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

export function seedSteamSave(state: SteamState, nowMs: number): boolean {
  return commitSeed(state, loadStoredVein(), nowMs);
}

export function seedVeinSave(state: VeinState, nowMs: number): boolean {
  return commitSeed(loadStoredSteam(), state, nowMs);
}

function loadStoredSteam(): SteamState | null {
  const parsed = readStoredEnvelope();
  if (parsed === null) return null;
  const payload = parsed.modules.steam?.payload;
  if (payload === undefined) return null;
  try {
    return moduleCodecs.steam.decode(payload, steamCatalog) as SteamState;
  } catch {
    return null;
  }
}

function loadStoredVein(): VeinState | null {
  const parsed = readStoredEnvelope();
  if (parsed === null) return null;
  const payload = parsed.modules.vein?.payload;
  if (payload === undefined) return null;
  try {
    return toVeinState(decodeVeinModulePayload(payload) as VeinSlice);
  } catch {
    return null;
  }
}

function readStoredEnvelope(): OuterSaveV1 | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(NEXT_SAVE_KEY);
  } catch {
    return null;
  }
  if (raw === null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const decoded = decodeOuterSave(parsed, steamCatalog.digest);
  return decoded.ok ? decoded.value : null;
}

function commitSeed(steamState: SteamState | null, veinState: VeinState | null, nowMs: number): boolean {
  const rng: Record<string, RngState> = {};
  if (steamState !== null) rng.steam = steamState.rng;
  if (veinState !== null) rng.vein = veinState.rng;
  const modules: Record<string, ModulePayload> = {};
  if (steamState !== null) modules.steam = { stateVersion: 1, payload: moduleCodecs.steam.encode(steamState) };
  if (veinState !== null) modules.vein = { stateVersion: 1, payload: encodeVeinPayload(toVeinSlice(veinState)) };
  const next = encodeOuterSave({
    profileId: PROFILE_ID,
    nowMs,
    remainderMs: steamState?.remainderMs ?? 0,
    sequence: 0,
    parentRevision: 0,
    sourceDigest: digest(""),
    catalogDigest: steamCatalog.digest,
    rng,
    jobs: [],
    modules,
  });
  try {
    localStorage.setItem(NEXT_SAVE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export const store = createStore();