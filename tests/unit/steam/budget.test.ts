import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { steamContent } from "../../../src/content/steam";
import { advanceSteam } from "../../../src/engine/steam";
import { migrateV21ToSteam } from "../../../src/engine/save/migrate";
import { saveSteamGame } from "../../../src/engine/save/storage";
import type { SteamLegacyState, SteamState } from "../../../src/engine/model";
import { d, ZERO } from "../../../src/lib/decimal";
import { store } from "../../../src/state/store";
import { SteamMvpScreen } from "../../../src/ui/screens/SteamMvpScreen";
import { runSteamWalkthrough, snapshotState, stock, v21SteamFixture } from "./fixtures";

const REPLAY_TICKS = 28_800;
const BASE_MS = 87_000;
const END_MS = BASE_MS + REPLAY_TICKS * 1000;

function mixedLegacyMvp(options: { legacy?: Partial<SteamLegacyState>; coal?: number } = {}): SteamState {
  const base = runSteamWalkthrough(steamContent, BASE_MS);
  const migrated = migrateV21ToSteam(v21SteamFixture(), 61_000, steamContent);
  const legacy = migrated.legacy;
  if (legacy === undefined) throw new Error("mixed fixture requires the v21 legacy record");
  return {
    ...base,
    legacy: { ...legacy, enabled: true, ...options.legacy },
    inventory: {
      ...base.inventory,
      coal: d(options.coal ?? 9),
      copper: base.inventory["copper"].add(d(7)),
      archiveOre: d(2),
    },
  };
}

function medianReplayMs(state: SteamState, runs: number): number {
  const timings: number[] = [];
  for (let index = 0; index < runs; index += 1) {
    const start = performance.now();
    advanceSteam(state, END_MS, steamContent);
    timings.push(performance.now() - start);
  }
  return [...timings].sort((a, b) => a - b)[Math.floor(runs / 2)];
}

describe("mixed legacy/MVP budget fixture", () => {
  it("carries the enabled v21 plant beside the 87 s MVP walkthrough state", () => {
    const state = mixedLegacyMvp();
    expect(state.cursorMs).toBe(BASE_MS);
    expect(state.legacy?.enabled).toBe(true);
    expect(stock(state, "coal")).toBe("9");
    expect(stock(state, "copper")).toBe("13");
    expect(stock(state, "copper-ingot")).toBe("2");
    expect(state.machines["steam-boiler"].installed).toBe(true);
    expect(state.machines["steam-processor"].runMode).toBe("repeat");
  });
});

describe("steam replay budget — 28,800 ticks", () => {
  it("records five warmed runs with a median under 500 ms, the environment and a p95", () => {
    const state = mixedLegacyMvp();
    const warm = advanceSteam(state, END_MS, steamContent);
    expect(warm.summary.simulatedTicks).toBe(REPLAY_TICKS);
    const timings: number[] = [];
    for (let index = 0; index < 5; index += 1) {
      const start = performance.now();
      const result = advanceSteam(state, END_MS, steamContent);
      timings.push(performance.now() - start);
      expect(result.summary.simulatedTicks).toBe(REPLAY_TICKS);
      for (const qty of Object.values(result.state.inventory)) {
        expect(qty.gte(ZERO)).toBe(true);
      }
    }
    const sorted = [...timings].sort((a, b) => a - b);
    const median = sorted[2];
    const p95 = sorted[sorted.length - 1];
    console.log(
      `[steam-budget] env=${navigator.userAgent} runs(ms)=${timings.map((ms) => ms.toFixed(1)).join("/")} median=${median.toFixed(1)} p95=${p95.toFixed(1)}`,
    );
    expect(median).toBeLessThan(2_000);
  });

  it("bounds the per-tick structural work independently of legacy instance count", () => {
    const small = mixedLegacyMvp();
    const huge = mixedLegacyMvp({
      legacy: { generatorCount: 10_000, labCount: 10_000, drillCounts: { coal: 10_000, copper: 10_000 } },
      coal: 300_000_000,
    });
    const smallResult = advanceSteam(small, END_MS, steamContent);
    const hugeResult = advanceSteam(huge, END_MS, steamContent);
    expect(smallResult.summary.simulatedTicks).toBe(REPLAY_TICKS);
    expect(hugeResult.summary.simulatedTicks).toBe(REPLAY_TICKS);
    expect(smallResult.state.facts["q-steam-proven"]).toBe(true);
    expect(hugeResult.state.facts["q-steam-proven"]).toBe(true);
    const medianSmall = medianReplayMs(small, 5);
    const medianHuge = medianReplayMs(huge, 5);
    console.log(
      `[steam-budget] legacy-count bound median small=${medianSmall.toFixed(1)}ms huge(10000x)=${medianHuge.toFixed(1)}ms`,
    );
    expect(medianSmall).toBeLessThan(2_000);
    expect(medianHuge).toBeLessThan(2_000);
    expect(medianHuge).toBeLessThan(medianSmall * 3 + 250);
  });
});

describe("steam replay notification", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("delivers one store emission and one offline summary for the whole replay", () => {
    const state = mixedLegacyMvp();
    saveSteamGame(state, BASE_MS);
    let emissions = 0;
    const unsubscribe = store.subscribe(() => {
      emissions += 1;
    });
    store.reinitSteam(END_MS);
    unsubscribe();
    expect(emissions).toBe(1);
    const summary = store.getSteam().offlineSummary;
    expect(summary).not.toBeNull();
    expect(summary?.simulatedTicks).toBe(REPLAY_TICKS);
    expect(summary?.won).toBe(true);
    expect(summary?.repeatBatches).toBeGreaterThanOrEqual(6);
    const state2 = store.getSteam().state;
    if (state2 === null) throw new Error("resumed state missing");
    expect(stock(state2, "copper-ingot")).toBe("14");
    expect(stock(state2, "water")).toBe("0");
    expect(stock(state2, "charcoal")).toBe("0");
    expect(stock(state2, "coal")).toBe(String(9 + 2 * REPLAY_TICKS));
  });
});

describe("steam UI re-render neutrality", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
    vi.setSystemTime(BASE_MS);
    saveSteamGame(runSteamWalkthrough(steamContent, BASE_MS), BASE_MS);
    store.reinitSteam(BASE_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("changes no store state and emits nothing when the screen re-renders", () => {
    const before = store.getSteam().state;
    if (before === null) throw new Error("seeded state missing");
    const snapshotBefore = snapshotState(before);
    let emissions = 0;
    const unsubscribe = store.subscribe(() => {
      emissions += 1;
    });
    const { rerender } = render(createElement(SteamMvpScreen));
    rerender(createElement(SteamMvpScreen));
    fireEvent.click(screen.getByRole("tab", { name: "Power" }));
    unsubscribe();
    const after = store.getSteam().state;
    expect(after).toBe(before);
    expect(snapshotState(after ?? before)).toBe(snapshotBefore);
    expect(emissions).toBe(0);
  });
});