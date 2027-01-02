import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { d, Decimal } from "../../../src/lib/decimal";
import { steamContent } from "../../../src/content/steam";
import { veinContent } from "../../../src/content/veins";
import { QUESTS, REMOVED_GOAL_IDS } from "../../../src/content/quest-book";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { bridgeModule, stockModule, steamModule, veinModule } from "../../../src/engine/next/builtins";
import { createHost, dispatch, type HostState } from "../../../src/engine/next/host";
import type { HostTransition } from "../../../src/engine/next/model";
import { createRegistry, type Registry } from "../../../src/engine/next/registry";
import type { VeinSlice } from "../../../src/engine/next/modules/vein/model";
import type { StockState } from "../../../src/engine/next/modules/stock/model";
import type { SteamState, VeinCommand, VeinState } from "../../../src/engine/model";
import {
  exportSteamSave,
  importSteamSave,
  loadSteamGame,
  loadVeinGame,
  saveSteamGame,
  saveVeinGame,
} from "../../../src/engine/save/storage";
import { resumeSteamSave } from "../../../src/engine/save/migrate";
import { createStore } from "../../../src/state/store";
import {
  SAVE_KEY,
  STEAM_BACKUP_KEY,
  STEAM_SAVE_KEY,
  STEAM_SAVE_VERSION,
  toSteamEnvelope,
} from "../../../src/engine/save/schema";
import { runSteamWalkthrough, snapshotState, stock, v21SteamFixture } from "./fixtures";

describe("v25 slot lifecycle", () => {
  beforeEach(() => {
    localStorage.clear();
    loadSteamGame(0, steamContent);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("imports the 637 s snapshot, replays to the 667 s win, and the 668 s tick adds no seventh batch or second win", () => {
    const at637 = runSteamWalkthrough(steamContent, 637000);
    const direct = runSteamWalkthrough(steamContent, 667000);
    expect(stock(at637, "copperIngot")).toBe("14");
    const text = btoa(unescape(encodeURIComponent(JSON.stringify(toSteamEnvelope(at637, 637000)))));
    const imported = importSteamSave(text, 667000, steamContent);
    expect(imported.ok).toBe(true);
    if (!imported.ok) return;
    expect(imported.summary.simulatedTicks).toBe(30);
    expect(imported.summary.completedRecipeCounts["steam-smelt-copper"]).toBe(6);
    expect(imported.summary.wonDuringReplay).toBe(true);
    expect(stock(imported.state, "copperIngot")).toBe("26");
    expect(stock(imported.state, "copper")).toBe("0");
    expect(imported.state.facts["q-steam-proven"]).toBe(true);
    expect(imported.state.cursorMs).toBe(667000);
    expect(imported.state.remainderMs).toBe(0);
    expect(snapshotState(imported.state)).toBe(snapshotState(direct));

    expect(saveSteamGame(imported.state, 667000)).toBe(true);
    const reloaded = loadSteamGame(667000, steamContent);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(snapshotState(reloaded.state)).toBe(snapshotState(imported.state));

    const ticked = advanceSteam(reloaded.state, 668000, steamContent);
    expect(ticked.summary.simulatedTicks).toBe(1);
    expect(ticked.summary.completedRecipeCounts["steam-smelt-copper"]).toBeUndefined();
    expect(stock(ticked.state, "copperIngot")).toBe("26");
    expect(ticked.state.facts["q-steam-proven"]).toBe(true);
    expect(ticked.summary.wonDuringReplay).toBe(false);
    expect(ticked.state.machines["steam-processor"].batchRecipeId).toBeNull();
    expect(ticked.summary.machineBlockers["steam-processor"]).toBe("missing-input");
    expect(ticked.summary.machineBlockers["steam-boiler"]).toBe("no-order");
  });

  it("round-trips a mid-game v25 save through the slot", () => {
    const state = runSteamWalkthrough(steamContent, 341000);
    expect(saveSteamGame(state, 341000)).toBe(true);
    const loaded = loadSteamGame(341000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(snapshotState(loaded.state)).toBe(snapshotState(state));
    expect(loaded.state.furnaces[0]).toEqual({ recipeId: "alloy-bronze", ticksRemaining: 5 });
  });

  it("prefers the v25 slot over the v21 slot and never re-runs migration", () => {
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

  it("preserves damaged bytes and reports the slot protected after a failed load", () => {
    localStorage.setItem(STEAM_SAVE_KEY, "{not json");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const result = loadSteamGame(61000, steamContent);
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.raw).toBe("{not json");
    expect(result.slotProtected).toBe(true);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe("{not json");
    expect(warn).toHaveBeenCalled();
  });

  it("carries the protected flag into the steam runtime and blocks store writes", () => {
    localStorage.setItem(STEAM_SAVE_KEY, "{not json");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const testStore = createStore();
    testStore.reinitSteam(61000);
    expect(testStore.getSteam().slotProtected).toBe(true);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe("{not json");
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

  it("drops prototype-pollution keys from the inventory map without re-prototyping", () => {
    const envelope = toSteamEnvelope(createInitialSteamState(61000, steamContent), 61000);
    const hostile = {
      ...envelope,
      state: { ...envelope.state, inventory: JSON.parse('{"__proto__":"1","constructor":"2","coal":"5"}') },
    };
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(hostile));
    const loaded = loadSteamGame(61000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    const inventory = loaded.state.inventory;
    expect(Object.getPrototypeOf(inventory)).toBe(Object.prototype);
    for (const key of ["__proto__", "constructor", "prototype"]) {
      expect(Object.prototype.hasOwnProperty.call(inventory, key)).toBe(false);
    }
    expect(stock(loaded.state, "coal")).toBe("5");
    expect(localStorage.getItem(STEAM_SAVE_KEY)).not.toContain("__proto__");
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

  it("loads a pre-tutorial v23 save losslessly with tutorial facts defaulting false", () => {
    expect(STEAM_SAVE_VERSION).toBe(30);
    let seeded = createInitialSteamState(60000, steamContent);
    seeded = {
      ...seeded,
      facts: { ...seeded.facts, "q-t0-sand": true, "q-t0-clay": true },
      inventory: { ...seeded.inventory, wood: d(7), sand: d(20) },
    };
    const envelope = toSteamEnvelope(seeded, 60000);
    const facts = { ...envelope.state.facts };
    for (const quest of QUESTS) {
      if (quest.chapter === "Tutorial") delete facts[quest.id];
    }
    const inventory = { ...envelope.state.inventory };
    delete inventory["wool"];
    localStorage.setItem(
      STEAM_SAVE_KEY,
      JSON.stringify({ ...envelope, version: 23, state: { ...envelope.state, facts, inventory } }),
    );
    const loaded = loadSteamGame(60000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.facts["q-t0-sand"]).toBe(true);
    expect(loaded.state.facts["q-t0-clay"]).toBe(true);
    for (const quest of QUESTS) {
      if (quest.chapter !== "Tutorial") continue;
      expect(loaded.state.facts[quest.id]).toBe(false);
    }
    expect(stock(loaded.state, "wood")).toBe("7");
    expect(stock(loaded.state, "sand")).toBe("20");
    expect(stock(loaded.state, "wool")).toBe("0");
  });

  it("loads a v28 save without the pickaxe tier field as tier 0 and round-trips the field losslessly", () => {
    const fresh = createInitialSteamState(60000, steamContent);
    const envelope = toSteamEnvelope(fresh, 60000);
    const legacy = JSON.parse(JSON.stringify(envelope)) as Record<string, unknown>;
    const legacyState = legacy.state as Record<string, unknown>;
    delete legacyState.pickaxeTier;
    legacy.version = 28;
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(legacy));
    const loaded = loadSteamGame(60000, steamContent);
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.state.pickaxeTier).toBe(0);

    const kept = JSON.parse(JSON.stringify(envelope)) as Record<string, unknown>;
    (kept.state as Record<string, unknown>).pickaxeTier = 2;
    kept.version = 28;
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(kept));
    const withField = loadSteamGame(60000, steamContent);
    expect(withField.ok).toBe(true);
    if (!withField.ok) return;
    expect(withField.state.pickaxeTier).toBe(2);

    const tiered: SteamState = { ...fresh, pickaxeTier: 2 };
    expect(saveSteamGame(tiered, 60000)).toBe(true);
    const reloaded = loadSteamGame(60000, steamContent);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.state.pickaxeTier).toBe(2);
  });

  it("backfills the steam pickaxe tier from the vein save without double-counting quest counters", () => {
    const now = Date.now();
    saveVeinGame({ ...loadVeinGame(0, veinContent), pickaxesOwned: [1] }, 0);
    const envelope = toSteamEnvelope(createInitialSteamState(now, steamContent), now);
    const legacy = JSON.parse(JSON.stringify(envelope)) as Record<string, unknown>;
    delete (legacy.state as Record<string, unknown>).pickaxeTier;
    legacy.version = 28;
    localStorage.setItem(STEAM_SAVE_KEY, JSON.stringify(legacy));

    const testStore = createStore();
    testStore.getSteam();
    testStore.getVein();
    const steam = testStore.getSteam().state;
    expect(steam?.pickaxeTier).toBe(1);
    expect(steam?.counters["q-tut-tools#0"]).toBeUndefined();
    expect(steam?.facts["q-tut-tools"]).toBe(false);

    const gathered = testStore.dispatchSteam({ kind: "gather", sourceId: "mine-stone" });
    if (gathered === null) throw new Error("expected a gather transition");
    expect(gathered.blockReason).toBeNull();
    expect(stock(gathered.state, "cobblestone")).toBe("1");
    expect(stock(gathered.state, "stone")).toBe("0");

    let notifications = 0;
    const unsubscribe = testStore.subscribe(() => {
      notifications += 1;
    });
    const stopStart = testStore.start();
    expect(notifications).toBe(1);
    stopStart();
    unsubscribe();
  });
});

describe("v22 to v26 migration", () => {
  beforeEach(() => {
    localStorage.clear();
    loadSteamGame(0, steamContent);
  });

  function v22Raw(): Record<string, unknown> {
    const envelope = toSteamEnvelope(createInitialSteamState(50000, steamContent), 50000);
    return {
      version: 22,
      savedAt: 50000,
      state: {
        ...envelope.state,
        inventory: { ...envelope.state.inventory, wood: "5", copper: "3", charcoal: "2" },
        machines: {
          ...envelope.state.machines,
          furnace: { ...envelope.state.machines.furnace!, installed: true },
        },
        proof: { batches: 2, ticks: 8, output: { "copper-ingot": "4" } },
        facts: {
          ...envelope.state.facts,
          "q-pick": true,
          "q-bronze": true,
          "q-wood": true,
          "q-boiler": true,
          "q-first-steam": true,
        },
        counters: { "q-pick#0": 1, "q-wood#0": 8, "q-boiler#0": 1 },
        legacy: {
          enabled: true,
          generatorCount: 1,
          drillCounts: { coal: 1 },
          labCount: 1,
          science: "5",
          labSharePercent: 50,
          tapOreId: "copper",
          researchedIds: ["archiveResearch"],
          rng: { seed: "v22-migration", counter: 3 },
        },
      },
    };
  }

  it("strips removed quest tracking and passes everything else through", () => {
    const migrated = resumeSteamSave(v22Raw(), 50000, steamContent);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    for (const goalId of REMOVED_GOAL_IDS) {
      expect(migrated.state.facts[goalId]).toBeUndefined();
      for (const key of Object.keys(migrated.state.counters)) {
        expect(key.startsWith(`${goalId}#`)).toBe(false);
      }
    }
    expect(stock(migrated.state, "wood")).toBe("5");
    expect(stock(migrated.state, "copper")).toBe("3");
    expect(stock(migrated.state, "charcoal")).toBe("2");
    expect(migrated.state.machines["furnace"]?.installed).toBe(true);
    expect(migrated.state.proof.batches).toBe(2);
    expect(migrated.state.proof.ticks).toBe(8);
    expect(migrated.state.proof.output["copperIngot"]?.toString()).toBe("4");
    expect(migrated.state.facts["q-boiler"]).toBe(true);
    expect(migrated.state.facts["q-first-steam"]).toBe(true);
    expect(migrated.state.counters["q-boiler#0"]).toBe(1);
    expect(migrated.state.legacy?.enabled).toBe(true);
    expect(migrated.state.legacy?.tapOreId).toBe("copper");
    expect(migrated.state.legacy?.researchedIds).toContain("archiveResearch");

    expect(saveSteamGame(migrated.state, 50000)).toBe(true);
    const stored = JSON.parse(localStorage.getItem(STEAM_SAVE_KEY) ?? "null");
    expect(stored.version).toBe(STEAM_SAVE_VERSION);
  });

  it("persists a Stone Age quest completed on the migrated state across a reload", () => {
    const migrated = resumeSteamSave(v22Raw(), 50000, steamContent);
    expect(migrated.ok).toBe(true);
    if (!migrated.ok) return;
    let state: SteamState = { ...migrated.state, facts: { ...migrated.state.facts, "q-tut-fire": true } };
    for (let i = 0; i < 64; i += 1) {
      const gathered = applySteamCommand(state, { kind: "gather", sourceId: "forest-sand", nowMs: 50000 }, steamContent);
      expect(gathered.blockReason).toBeNull();
      state = gathered.state;
    }
    expect(state.facts["q-t0-sand"]).toBe(true);
    expect(saveSteamGame(state, 50000)).toBe(true);
    const reloaded = loadSteamGame(50000, steamContent);
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.state.facts["q-t0-sand"]).toBe(true);
  });

  it("rejects unsupported versions and corrupt payloads without throwing", () => {
    const future = { ...v22Raw(), version: STEAM_SAVE_VERSION + 1 };
    const futureResult = resumeSteamSave(future, 50000, steamContent);
    expect(futureResult.ok).toBe(false);
    if (!futureResult.ok) expect(futureResult.reason).toContain(String(STEAM_SAVE_VERSION + 1));

    const corrupt = resumeSteamSave("{not json", 50000, steamContent);
    expect(corrupt.ok).toBe(false);

    const corruptBytes = "{not json";
    localStorage.setItem(STEAM_SAVE_KEY, corruptBytes);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const slot = loadSteamGame(50000, steamContent);
    expect(slot.ok).toBe(false);
    expect(localStorage.getItem(STEAM_SAVE_KEY)).toBe(corruptBytes);
    expect(warn).toHaveBeenCalled();
  });
});
it("completes an in-flight v23 charcoal batch and replays the coke oven slot exactly once", () => {
  const state = runSteamWalkthrough(steamContent, 140000);
  const old = toSteamEnvelope(state, 140000);
  const legacy = { ...old, version: 23, state: { ...old.state, furnaces: undefined,
    inventory: { ...old.state.inventory, wood: "2", flint: "3", cobblestone: "6", charcoal: "0" },
    manualBatch: { recipeId: "make-charcoal", ticksRemaining: 3 } } };
  const migrated = resumeSteamSave(legacy, 140000, steamContent);
  if (!migrated.ok) throw new Error(migrated.reason);
  expect(migrated.state.furnaces).toEqual([null]);
  expect(migrated.state.manualBatch).toBeNull();
  expect(stock(migrated.state, "charcoal")).toBe("2");
  const start = (s: SteamState, recipeId: string) => applySteamCommand(s, { kind: "startRecipe", recipeId, nowMs: 140000 }, steamContent);
  const built = start(migrated.state, "build-furnace").state;
  expect(stock(built, "flint")).toBe("0");
  expect(stock(built, "cobblestone")).toBe("0");
  const started = start(built, "make-charcoal");
  expect(started.blockReason).toBeNull();
  const busy = start(started.state, "make-charcoal");
  expect(busy.blockReason).toBe("busy");
  expect(stock(busy.state, "wood")).toBe("1");
  const loaded = resumeSteamSave(toSteamEnvelope(busy.state, 140000), 143000, steamContent);
  if (!loaded.ok) throw new Error(loaded.reason);
  expect(loaded.state.furnaces).toEqual([null, null]);
  expect(loaded.state.manualBatch).toBeNull();
  expect(stock(loaded.state, "charcoal")).toBe("4");
  const again = resumeSteamSave(toSteamEnvelope(loaded.state, 143000), 145000, steamContent);
  if (!again.ok) throw new Error(again.reason);
  expect(stock(again.state, "charcoal")).toBe("4");
  const invalid = toSteamEnvelope(busy.state, 140000);
  invalid.state.furnaces[0] = { recipeId: "craft-paper", ticksRemaining: 1 };
  expect(resumeSteamSave(invalid, 140000, steamContent).ok).toBe(false);
});

it("loads a v29 save without an rng field, defaulting the seed and preserving progress", () => {
  const walked = runSteamWalkthrough(steamContent, 140000);
  const envelope = JSON.parse(JSON.stringify(toSteamEnvelope(walked, 140000))) as Record<string, unknown>;
  const state = envelope.state as Record<string, unknown>;
  delete state.rng;
  envelope.version = 29;
  const migrated = resumeSteamSave(envelope, 140000, steamContent);
  if (!migrated.ok) throw new Error(migrated.reason);
  expect(migrated.state.rng).toEqual({ seed: "steam-0", counter: 0 });
  expect(snapshotState(migrated.state)).toBe(snapshotState(walked));
  expect(migrated.state.machines["furnace"]?.installed).toBe(true);
  expect(migrated.state.facts["q-t0-coke-oven"]).toBe(true);
});

it("round-trips the v30 rng field through serialize and deserialize", () => {
  const seeded: SteamState = {
    ...createInitialSteamState(61000, steamContent),
    rng: { seed: "hand-round-trip", counter: 42 },
  };
  const resumed = resumeSteamSave(toSteamEnvelope(seeded, 61000), 61000, steamContent);
  if (!resumed.ok) throw new Error(resumed.reason);
  expect(resumed.state.rng).toEqual({ seed: "hand-round-trip", counter: 42 });
  const gathered = applySteamCommand(resumed.state, { kind: "gather", sourceId: "hand-cow", nowMs: 61000 }, steamContent);
  expect(gathered.blockReason).toBeNull();
  expect(gathered.state.rng.seed).toBe("hand-round-trip");
  expect(gathered.state.rng.counter).toBeGreaterThan(42);
});

it("round-trips the rng field through export and import", () => {
  const seeded: SteamState = {
    ...createInitialSteamState(61000, steamContent),
    rng: { seed: "hand-export", counter: 7 },
  };
  const text = btoa(unescape(encodeURIComponent(JSON.stringify(toSteamEnvelope(seeded, 61000)))));
  const imported = importSteamSave(text, 61000, steamContent);
  expect(imported.ok).toBe(true);
  if (!imported.ok) return;
  expect(imported.state.rng).toEqual({ seed: "hand-export", counter: 7 });
});

it("completes in-flight furnace charcoal batches when a v25 save migrates to v26", () => {
  const envelope = toSteamEnvelope(createInitialSteamState(50000, steamContent), 50000);
  const base = { ...envelope.state,
    machines: { ...envelope.state.machines, furnace: { ...envelope.state.machines.furnace, installed: true } },
    inventory: { ...envelope.state.inventory, charcoal: "0" } };
  const v25 = { ...envelope, version: 25, state: { ...base, furnaces: [{ recipeId: "make-charcoal", ticksRemaining: 2 }, null] } };
  const migrated = resumeSteamSave(v25, 50000, steamContent);
  if (!migrated.ok) throw new Error(migrated.reason);
  expect(migrated.state.furnaces).toEqual([null, null]);
  expect(stock(migrated.state, "charcoal")).toBe("2");
  const doubled = resumeSteamSave({ ...v25, state: { ...base,
    inventory: { ...base.inventory, charcoal: "1" },
    furnaces: [{ recipeId: "make-charcoal", ticksRemaining: 2 }, { recipeId: "make-charcoal", ticksRemaining: 1 }] } }, 50000, steamContent);
  if (!doubled.ok) throw new Error(doubled.reason);
  expect(stock(doubled.state, "charcoal")).toBe("5");
});

it("defaults a v26 furnace fuel losslessly when the save lacks one", () => {
  const envelope = toSteamEnvelope(createInitialSteamState(50000, steamContent), 50000);
  const machines = { ...envelope.state.machines, furnace: { ...envelope.state.machines.furnace, selectedFuel: null } };
  const v26 = { ...envelope, version: 26 };
  const woodOnly = resumeSteamSave({ ...v26, state: { ...envelope.state, machines, inventory: { ...envelope.state.inventory, wood: "6" } } }, 50000, steamContent);
  if (!woodOnly.ok) throw new Error(woodOnly.reason);
  expect(woodOnly.state.machines.furnace?.selectedFuel).toBe("wood");
  const withCharcoal = resumeSteamSave({ ...v26, state: { ...envelope.state, machines, inventory: { ...envelope.state.inventory, charcoal: "3", wood: "6" } } }, 50000, steamContent);
  if (!withCharcoal.ok) throw new Error(withCharcoal.reason);
  expect(withCharcoal.state.machines.furnace?.selectedFuel).toBe("charcoal");
  const kept = resumeSteamSave({ ...v26, state: { ...envelope.state, machines: { ...machines, furnace: { ...machines.furnace, selectedFuel: "coal" } } } }, 50000, steamContent);
  if (!kept.ok) throw new Error(kept.reason);
  expect(kept.state.machines.furnace?.selectedFuel).toBe("coal");
});

it("drops the removed furnace fuel limit from old saves and stops writing it", () => {
  const initial = createInitialSteamState(50000, steamContent);
  const loaded: SteamState = {
    ...initial,
    machines: { ...initial.machines, furnace: { ...initial.machines.furnace!, installed: true } },
    furnaces: [null],
    inventory: { ...initial.inventory, copper: d(10), charcoal: d(2) },
    furnaceWork: { 0: { ores: { copper: d(10) }, fuel: null, fire: null, exhausted: false } },
  };
  const envelope = toSteamEnvelope(loaded, 50000);
  expect(envelope.state.furnaceWork[0]).not.toHaveProperty("limit");
  const old = { ...envelope, state: { ...envelope.state,
    furnaceWork: { 0: { ...envelope.state.furnaceWork[0], limit: "3" } } } };
  const migrated = resumeSteamSave(old, 50000, steamContent);
  if (!migrated.ok) throw new Error(migrated.reason);
  expect(migrated.state.furnaceWork[0]).not.toHaveProperty("limit");
  expect(migrated.state.furnaceWork[0].ores.copper.toString()).toBe("10");
  expect(migrated.state.furnaceWork[0].fire).toBeNull();
  const started = applySteamCommand(migrated.state, { kind: "startFurnace", index: 0, nowMs: 50000 }, steamContent);
  expect(started.blockReason).toBeNull();
  expect(started.state.furnaceWork[0].fire?.reserved.toString()).toBe("2");
  expect(stock(started.state, "charcoal")).toBe("0");
});

describe("vein bridge durable transaction", () => {
  beforeEach(() => localStorage.clear());

  function bridgeRegistry(): Registry {
    return createRegistry([stockModule, steamModule, veinModule, bridgeModule]);
  }

  function seedInputs(host: HostState, registry: Registry): HostState {
    const result = dispatch(host, registry, {
      module: "steam",
      command: { kind: "adjust", gain: { flint: d(5), wood: d(2) }, spend: {}, nowMs: 0 },
      nowMs: 0,
      sequence: host.sequence + 1,
    });
    expect(result.blockReason).toBeNull();
    return result.state;
  }

  function dispatchVein(host: HostState, registry: Registry, command: VeinCommand): HostTransition<HostState> {
    return dispatch(host, registry, {
      module: "steam-vein",
      command: { kind: "dispatchVein", command },
      nowMs: host.nowMs,
      sequence: host.sequence + 1,
    });
  }

  function veinText(state: VeinState | VeinSlice): string {
    const { rng, cells, pickaxesOwned, characterCell } = state;
    return JSON.stringify(
      { rng, cells, pickaxesOwned, characterCell },
      (_key, entry: unknown) => (entry instanceof Decimal ? entry.toString() : entry),
    );
  }

  it("commits vein gain, checked stock and the steam mirror in one dispatch", () => {
    const registry = bridgeRegistry();
    const host = seedInputs(createHost(registry, 0), registry);
    const crafted = dispatchVein(host, registry, { kind: "craftPickaxe", tier: 1 });
    expect(crafted.blockReason).toBeNull();
    const vein = crafted.state.modules.vein as VeinSlice;
    const stockSlice = crafted.state.modules.stock as StockState;
    const steamSlice = crafted.state.modules.steam as SteamState;
    expect(vein.pickaxesOwned).toEqual([1]);
    expect(stockSlice.inventory.flint?.toString()).toBe("0");
    expect(stockSlice.inventory.wood?.toString()).toBe("0");
    expect(steamSlice.pickaxeTier).toBe(1);
    expect(steamSlice.counters["q-tut-tools#0"]).toBe(1);
    expect(steamSlice.inventory.flint?.toString()).toBe("0");
    expect(steamSlice.inventory.wood?.toString()).toBe("0");

    const mined = dispatchVein(crafted.state, registry, { kind: "mineBlock" });
    expect(mined.blockReason).toBeNull();
    const minedVein = mined.state.modules.vein as VeinSlice;
    const minedStock = mined.state.modules.stock as StockState;
    const minedSteam = mined.state.modules.steam as SteamState;
    expect(minedVein.rng.counter).toBe(1);
    expect(minedVein.cells[0].discoveredProgress).toBe(1);
    const coal = minedStock.inventory.coal?.toString() ?? "0";
    const lignite = minedStock.inventory.lignite?.toString() ?? "0";
    expect(coal === "1" || lignite === "1").toBe(true);
    expect(minedSteam.inventory.coal?.toString() ?? "0").toBe(coal);
    expect(minedSteam.inventory.lignite?.toString() ?? "0").toBe(lignite);
  });

  it("rolls back the whole transaction when inputs are missing", () => {
    const registry = bridgeRegistry();
    const host = createHost(registry, 0);
    const result = dispatchVein(host, registry, { kind: "craftPickaxe", tier: 1 });
    expect(result.blockReason).toBe("missing-input");
    expect(result.state.sequence).toBe(0);
    const vein = result.state.modules.vein as VeinSlice;
    const steamSlice = result.state.modules.steam as SteamState;
    const stockSlice = result.state.modules.stock as StockState;
    expect(vein.pickaxesOwned).toEqual([]);
    expect(steamSlice.pickaxeTier).toBe(0);
    expect(stockSlice.inventory.flint?.toString() ?? "0").toBe("0");
  });

  it("locks tier 2 without tier 1 and rejects re-crafting an owned tier", () => {
    const registry = bridgeRegistry();
    const seeded = seedInputs(createHost(registry, 0), registry);
    const skipped = dispatchVein(seeded, registry, { kind: "craftPickaxe", tier: 2 });
    expect(skipped.blockReason).toBe("locked");
    expect(skipped.state.sequence).toBe(seeded.sequence);
    const crafted = dispatchVein(seeded, registry, { kind: "craftPickaxe", tier: 1 });
    expect(crafted.blockReason).toBeNull();
    const recraft = dispatchVein(crafted.state, registry, { kind: "craftPickaxe", tier: 1 });
    expect(recraft.blockReason).toBe("already-installed");
    expect(recraft.state.sequence).toBe(crafted.state.sequence);
  });

  it("matches the shipped store dispatchVein on the same seed", () => {
    const registry = bridgeRegistry();
    let host = seedInputs(createHost(registry, 0), registry);
    const crafted = dispatchVein(host, registry, { kind: "craftPickaxe", tier: 1 });
    expect(crafted.blockReason).toBeNull();
    host = crafted.state;
    host = dispatchVein(host, registry, { kind: "mineBlock" }).state;
    host = dispatchVein(host, registry, { kind: "mineBlock" }).state;

    const testStore = createStore();
    testStore.reinitSteam(0);
    testStore.reinitVein(0);
    testStore.dispatchSteam({ kind: "adjust", gain: { flint: d(5), wood: d(2) }, spend: {} });
    const shippedCraft = testStore.dispatchVein({ kind: "craftPickaxe", tier: 1 });
    expect(shippedCraft.blockReason).toBeNull();
    expect(testStore.dispatchVein({ kind: "mineBlock" }).blockReason).toBeNull();
    expect(testStore.dispatchVein({ kind: "mineBlock" }).blockReason).toBeNull();

    expect(veinText(testStore.getVein().state)).toBe(veinText(host.modules.vein as VeinSlice));
    const shippedSteam = testStore.getSteam().state;
    if (shippedSteam === null) throw new Error("expected steam state");
    const nextSteam = host.modules.steam as SteamState;
    expect(shippedSteam.pickaxeTier).toBe(nextSteam.pickaxeTier);
    expect(shippedSteam.counters).toEqual(nextSteam.counters);
    expect(shippedSteam.facts).toEqual(nextSteam.facts);
    const nextStock = host.modules.stock as StockState;
    for (const [id, amount] of Object.entries(nextStock.inventory)) {
      expect(shippedSteam.inventory[id]?.toString() ?? "0").toBe(amount.toString());
      expect(nextSteam.inventory[id]?.toString() ?? "0").toBe(amount.toString());
    }
  });
});
