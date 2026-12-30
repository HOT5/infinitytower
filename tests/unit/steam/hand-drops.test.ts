import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { applySteamCommand, createInitialSteamState, deltaFor } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";
import { ZERO } from "../../../src/lib/decimal";

const HAND_SOURCE_IDS = ["hand-cow", "hand-pig", "hand-sheep", "hand-chicken", "hand-slime", "hand-bat"] as const;

function gather(state: SteamState, sourceId: string, nowMs = 0): SteamState {
  const transition = applySteamCommand(state, { kind: "gather", sourceId, nowMs }, steamContent);
  expect(transition.blockReason).toBeNull();
  return transition.state;
}

describe("hand drops", () => {
  it("keeps every hit inside the authored drop ranges", () => {
    const handSources = steamContent.sources.filter((source) => source.tab === "Hand");
    expect(handSources).toHaveLength(6);
    for (const source of handSources) {
      const drops = source.drops ?? [];
      const summedMax = drops.reduce((sum, drop) => sum + drop.max.toNumber(), 0);
      let state = createInitialSteamState(0, steamContent);
      for (let hit = 0; hit < 1000; hit += 1) {
        const before = state;
        state = gather(state, source.id);
        const delta = deltaFor(before, state, steamContent);
        const violations: string[] = [];
        let total = 0;
        for (const [resourceId, amount] of Object.entries(delta)) {
          if (amount.eq(ZERO)) continue;
          const entry = drops.find((drop) => drop.resource === resourceId);
          if (entry === undefined || amount.lt(entry.min) || amount.gt(entry.max)) {
            violations.push(`${source.id}/${resourceId}=${amount.toString()}`);
          }
          total += amount.toNumber();
        }
        expect(violations, `${source.id} drop violations`).toEqual([]);
        expect(total, `${source.id} per-hit total`).toBeLessThanOrEqual(summedMax);
      }
    }
  });

  it("replays identical hit sequences from the same seed", () => {
    const replay = (): SteamState => {
      let state = createInitialSteamState(0, steamContent);
      for (let round = 0; round < 40; round += 1) {
        for (const sourceId of HAND_SOURCE_IDS) state = gather(state, sourceId);
      }
      return state;
    };
    const first = replay();
    const second = replay();
    expect(first.inventory).toEqual(second.inventory);
    expect(first.rng).toEqual(second.rng);
    expect(first.counters).toEqual(second.counters);
  });

  it("resolves the bat to zero gains", () => {
    const state = createInitialSteamState(0, steamContent);
    let current = state;
    for (let hit = 0; hit < 100; hit += 1) current = gather(current, "hand-bat");
    expect(current.inventory).toEqual(state.inventory);
    expect(current.rng).toEqual(state.rng);
  });

  it("keeps the chicken egg a bounded rare roll", () => {
    let state = createInitialSteamState(0, steamContent);
    let eggs = 0;
    const hits = 2000;
    for (let hit = 0; hit < hits; hit += 1) {
      const before = state.inventory["egg"] ?? ZERO;
      state = gather(state, "hand-chicken");
      const egg = (state.inventory["egg"] ?? ZERO).sub(before);
      expect(egg.toNumber()).toBeLessThanOrEqual(1);
      eggs += egg.toNumber();
    }
    expect(eggs).toBeGreaterThan(0);
    expect(eggs).toBeLessThan(hits);
  });

  it("leaves fixed-gain gathers untouched by the drops branch", () => {
    const state = createInitialSteamState(0, steamContent);
    let current = state;
    for (let hit = 0; hit < 20; hit += 1) {
      current = gather(current, "forest-wood");
      current = gather(current, "forest-clay");
    }
    const delta = deltaFor(state, current, steamContent);
    expect(delta["wood"]?.toString()).toBe("20");
    expect(delta["clay"]?.toString()).toBe("20");
    expect(current.rng).toEqual(state.rng);
    for (const [resourceId, amount] of Object.entries(delta)) {
      if (resourceId === "wood" || resourceId === "clay") continue;
      expect(amount.toString(), `${resourceId} moved`).toBe("0");
    }
  });

  it("is pure — identical inputs yield identical results and never mutate the input state", () => {
    const pristine = createInitialSteamState(0, steamContent);
    const state = createInitialSteamState(0, steamContent);
    const first = applySteamCommand(state, { kind: "gather", sourceId: "hand-sheep", nowMs: 0 }, steamContent);
    const second = applySteamCommand(state, { kind: "gather", sourceId: "hand-sheep", nowMs: 0 }, steamContent);
    expect(first.state).toEqual(second.state);
    expect(state).toEqual(pristine);
    const lateClock = applySteamCommand(state, { kind: "gather", sourceId: "hand-sheep", nowMs: 987654321 }, steamContent);
    expect(lateClock.state).toEqual(first.state);
  });
});