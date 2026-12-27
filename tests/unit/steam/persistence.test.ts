import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import {
  exportSteamSave,
  importSteamSave,
  loadSteamGame,
  saveSteamGame,
} from "../../../src/engine/save/storage";
import { resumeSteamSave } from "../../../src/engine/save/migrate";
import {
  SAVE_KEY,
  STEAM_BACKUP_KEY,
  STEAM_SAVE_KEY,
  STEAM_SAVE_VERSION,
  toSteamEnvelope,
} from "../../../src/engine/save/schema";
import { runSteamWalkthrough, snapshotState, stock, v21SteamFixture } from "./fixtures";

describe("v22 slot lifecycle", () => {
  beforeEach(() => {
    localStorage.clear();
    loadSteamGame(0, steamContent);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("imports the 87 s snapshot, replays to the 117 s win, and the 118 s tick adds no seventh batch or second win", () => {
    const at87 = runSteamWalkthrough(steamContent, 87000);
    const direct = runSteamWalkthrough(steamContent, 117000);
    expect(stock(at87, "copper-ingot")).toBe("2");
    const text = btoa(unescape(encodeURIComponent(JSON.stringify(toSteamEnvelope(at87, 87000)))));
    const imported = importSteamSave(text, 117000, steamContent);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.summary.simulatedTicks).toBe(30);
    expect(imported.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(6);
    expect(imported.summary.wonDuringReplay).toBe(true);
    expect(stock(imported.state, "copper-ingot")).toBe("14");
    expect(stock(imported.state, "copper")).toBe("0");
    expect(imported.state.facts["q-steam-proven"]).toBe(true);
    expect(imported.state.cursorMs).toBe(117000);
    expect(imported.state.remainderMs).toBe(0);
    expect(snapshotState(imported.state)).toBe(snapshotState(direct));

    expect(saveSteamGame(imported.state, 117000)).toBe(true);
    const reloaded = loadSteamGame(117000, steamContent);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(snapshotState(reloaded.state)).toBe(snapshotState(imported.state));

    const ticked = advanceSteam(reloaded.state, 118000, steamContent);
    expect(ticked.summary.simulatedTicks).toBe(1);
    expect(ticked.summary.completedRecipeCounts["steam-smelt-copper"]).toBeUndefined();
    expect(stock(ticked.state, "copper-ingot")).toBe("14");
    expect(ticked.state.facts["q-steam-proven"]).toBe(true);
    expect(ticked.summary.wonDuringReplay).toBe(false);
    expect(ticked.state.machines["steam-processor"].batchRecipeId).toBeNull();
    expect(ticked.summary.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(ticked.summary.machineBlockers["steam-boiler"]).toBe("no-order");
  });

  it("round-trips a mid-game v22 save through the slot", () => {
    const state = runSteamWalkthrough(steamContent, 68000);
    expect(saveSteamGame(state, 68000)).toBe(true);
    const loaded = loadSteamGame(68000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(snapshotState(loaded.state)).toBe(snapshotState(state));
    expect(loaded.state.manualBatch).toEqual({ recipeId: "alloy-bronze", ticksRemaining: 5 });
  });

  it("prefers the v22 slot over the v21 slot and never re-runs migration", () => {
    const v21Bytes = JSON.stringify(v21SteamFixture());
    localStorage.setItem(SAVE_KEY, v21Bytes);
    const first = loadSteamGame(61000, steamContent);
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    expect(stock(first.state, "coal")).toBe("9");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).not.toBeNull();

    const played = applySteamCommand(
      first.state,
      { kind: "gather", sourceId: "mine-coal", nowMs: 61000 },
      steamContent,
    );
    expect(played.blockReason).toBeNull();
    expect(stock(played.state, "coal")).toBe("10");
    expect(saveSteamGame(played.state, 61000)).toBe(true);

    const second = loadSteamGame(61000, steamContent);
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    expect(stock(second.state, "coal")).toBe("10");
    expect(localStorage.getItem(SAVE_KEY)).toBe(v21Bytes);
  });

  it("seeds a fresh profile without legacy access", () => {
    const result = loadSteamGame(61000, steamContent);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.legacy).toBeUndefined();
    expect(result.summary.simulatedTicks).toBe(0);
    for (const resourceId of steamContent.resources) {
      expect(stock(result.state, resourceId)).toBe("0");
    }
    const copper = applySteamCommand(
      result.state,
      { kind: "gather", sourceId: "mine-copper", nowMs: 61000 },
      steamContent,
    );
    expect(copper.blockReason).toBe("locked");
  });

  it("preserves damaged bytes and blocks autosave writes after a failed load", () => {
    localStorage.setItem(STEAM_SAVE_KEY, "{not json");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = loadSteamGame(61000, steamContent);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.raw).toBe("{not json");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe("{not json");
    expect(saveSteamGame(createInitialSteamState(61000, steamContent), 61000)).toBe(false);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe("{not json");
    expect(warn).toHaveBeenCalled();
  });

  it("rejects a malformed v21 slot without falling back or overwriting", () => {
    localStorage.setItem(SAVE_KEY, "garbage");
    const result = loadSteamGame(61000, steamContent);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.raw).toBe("garbage");
    expect(localStorage.getItem(SAVE_KEY)).toBe("garbage");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBeNull();
  });

  it("rejects unsupported versions and preserves the bytes", () => {
    const fresh = createInitialSteamState(61000, steamContent);
    const futureBytes = JSON.stringify({
      ...toSteamEnvelope(fresh, 61000),
      version: STEAM_SAVE_VERSION + 1,
    });
    localStorage.setItem(STEAM_SAVE_KEY, futureBytes);
    const future = loadSteamGame(61000, steamContent);
    expect(future.ok).toBe(false);
    if (!future.ok) expect(future.reason).toContain(String(STEAM_SAVE_VERSION + 1));
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(futureBytes);

    localStorage.clear();
    const staleBytes = JSON.stringify({ ...toSteamEnvelope(fresh, 61000), version: 7 });
    localStorage.setItem(SAVE_KEY, staleBytes);
    const stale = loadSteamGame(61000, steamContent);
    expect(stale.ok).toBe(false);
    if (!stale.ok) expect(stale.reason).toContain("7");
    expect(localStorage.getItem(SAVE_KEY)).toBe(staleBytes);
  });

  it("rejects malformed Decimal quantities", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    for (const bad of ["abc", "-1"]) {
      localStorage.clear();
      const envelope = toSteamEnvelope(createInitialSteamState(61000, steamContent), 61000);
      envelope.state.inventory.coal = bad;
      const bytes = JSON.stringify(envelope);
      localStorage.setItem(STEAM_SAVE_KEY, bytes);
      const result = loadSteamGame(61000, steamContent);
      expect(result.ok).toBe(false);
      expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(bytes);
    }
  });

  it("rejects unknown active recipes and machines", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const base = () => toSteamEnvelope(createInitialSteamState(61000, steamContent), 61000);

    const manualGhost = base();
    manualGhost.state.manualBatch = { recipeId: "ghost-recipe", ticksRemaining: 3 };
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(manualGhost));
    const manual = loadSteamGame(61000, steamContent);
    expect(manual.ok).toBe(false);
    if (!manual.ok) expect(manual.reason).toContain("ghost-recipe");

    localStorage.clear();
    const machineGhost = base();
    machineGhost.state.machines["steam-processor"].batchRecipeId = "ghost";
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(machineGhost));
    const machine = loadSteamGame(61000, steamContent);
    expect(machine.ok).toBe(false);
    if (!machine.ok) expect(machine.reason).toContain("ghost");

    localStorage.clear();
    const unknownMachine = base();
    unknownMachine.state.machines["ghost-machine"] = { ...unknownMachine.state.machines["steam-boiler"] };
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(unknownMachine));
    const unknown = loadSteamGame(61000, steamContent);
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.reason).toContain("ghost-machine");
  });

  it("round-trips unknown passive ids unchanged", () => {
    const migrated = resumeSteamSave(v21SteamFixture(), 61000, steamContent);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    expect(saveSteamGame(migrated.state, 61000)).toBe(true);
    const reloaded = loadSteamGame(61000, steamContent);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(stock(reloaded.state, "archiveOre")).toBe("2");
    expect(reloaded.state.legacy?.researchedIds).toContain("archiveResearch");
    expect(reloaded.state.legacy?.tapOreId).toBe("copper");
  });

  it("keeps progress playable and exportable when slot writes fail", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const state = createInitialSteamState(61000, steamContent);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    expect(saveSteamGame(state, 61000)).toBe(false);
    const decoded = JSON.parse(decodeURIComponent(escape(atob(exportSteamSave(state, 61000)))));
    expect(decoded.version).toBe(STEAM_SAVE_VERSION);
    expect(stock(state, "coal")).toBe("0");
    vi.restoreAllMocks();

    vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(state, 61000)));
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    const loaded = loadSteamGame(62000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.cursorMs).toBe(62000);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toContain('"cursorMs":61000');
  });

  it("imports preserve the previous slot bytes in the backup key", () => {
    const first = createInitialSteamState(1000, steamContent);
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(first, 1000)));
    const firstBytes = localStorage.getItem(STEAM_SAVE_KEY);
    const second = createInitialSteamState(2000, steamContent);
    const text = btoa(unescape(encodeURIComponent(JSON.stringify(toSteamEnvelope(second, 2000)))));
    const imported = importSteamSave(text, 2000, steamContent);
    expect(imported.ok).toBe(true);
    expect(localStorage.getItem(STEAM_BACKUP_KEY)).toBe(firstBytes);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toContain('"cursorMs":2000');
  });

  it("preserves the active slot when the backup write fails", () => {
    const state = createInitialSteamState(1000, steamContent);
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(toSteamEnvelope(state, 1000)));
    const before = localStorage.getItem(STEAM_SAVE_KEY);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const original = Storage.prototype.setItem.bind(localStorage);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation((key: string, value: string) => {
      if (key === STEAM_BACKUP_KEY) throw new Error("quota exceeded");
      original(key, value);
    });
    const text = btoa(
      unescape(encodeURIComponent(JSON.stringify(toSteamEnvelope(createInitialSteamState(2000, steamContent), 2000)))),
    );
    const imported = importSteamSave(text, 2000, steamContent);
    expect(imported.ok).toBe(false);
    if (!imported.ok) expect(imported.reason).toContain("active slot preserved");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(before);
    expect(warn).toHaveBeenCalled();
  });

  it("rejects undecodable import text without touching the slot", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(STEAM_SAVE_KEY, "keep-me");
    const result = importSteamSave("not base64 !!", 61000, steamContent);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("invalid save text");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe("keep-me");
  });
});