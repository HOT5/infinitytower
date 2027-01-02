import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import type { SteamState } from "../../../src/engine/model";
import { migrateV21ToSteam } from "../../../src/engine/save/migrate";
import { applySteamCommand, createInitialSteamState } from "../../../src/engine/steam";
import { orderModule, pressModule, steamModule } from "../../../src/engine/next/builtins";
import { Decimal, d } from "../../../src/engine/next/decimal";
import {
  advanceHost,
  createHost,
  dispatch,
  migrateHost,
  restore,
  snapshot,
  type HostState,
} from "../../../src/engine/next/host";
import { createRegistry, type Registry } from "../../../src/engine/next/registry";
import { v21SteamFixture } from "../steam/fixtures";

interface PressSlice {
  installed: boolean;
  power: boolean;
  wood: Decimal;
  strip: Decimal;
  jobTicks: number;
  completions: number;
}

interface OrderSlice {
  pending: number;
  jobTicks: number;
  brace: Decimal;
  completions: number;
}

function stableText(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) => (entry instanceof Decimal ? entry.toString() : entry));
}

const steamRegistry = () => createRegistry([steamModule]);
const productionRegistry = () => createRegistry([pressModule, orderModule]);

function gatherEnvelope(sequence: number, nowMs: number) {
  return { module: "steam", command: { kind: "gather", sourceId: "forest-wood", nowMs }, nowMs, sequence };
}

describe("smallest reversible proof gather parity", () => {
  it("matches applySteamCommand after each of two forest-wood gathers at t=0", () => {
    const registry = steamRegistry();
    let host = createHost(registry, 0);
    let oracle = createInitialSteamState(0, steamContent);
    for (let sequence = 1; sequence <= 2; sequence += 1) {
      const result = dispatch(host, registry, gatherEnvelope(sequence, 0));
      expect(result.blockReason).toBeNull();
      host = result.state;
      oracle = applySteamCommand(oracle, { kind: "gather", sourceId: "forest-wood", nowMs: 0 }, steamContent).state;
      expect(stableText(host.modules.steam)).toBe(stableText(oracle));
    }
    const slice = host.modules.steam as SteamState;
    expect(slice.inventory.wood?.toString()).toBe("2");
    expect(slice.rng.counter).toBe(0);
    expect(slice.cursorMs).toBe(0);
    expect(slice.remainderMs).toBe(0);
  });

  it("matches the migrated v21 fixture at 61000 ms with legacy disabled", () => {
    const registry = steamRegistry();
    const raw = v21SteamFixture();
    let host = migrateHost(registry, raw, 21, 61000);
    let oracle = migrateV21ToSteam(raw, 61000, steamContent);
    const initial = host.modules.steam as SteamState;
    expect(initial.legacy?.enabled).toBe(false);
    expect(stableText(initial)).toBe(stableText(oracle));
    const result = dispatch(host, registry, gatherEnvelope(1, 61000));
    expect(result.blockReason).toBeNull();
    host = result.state;
    oracle = applySteamCommand(oracle, { kind: "gather", sourceId: "forest-wood", nowMs: 61000 }, steamContent).state;
    expect(stableText(host.modules.steam)).toBe(stableText(oracle));
    const slice = host.modules.steam as SteamState;
    expect(slice.inventory.wood?.toString()).toBe("1");
    expect(slice.rng.seed).toBe("steam-61000");
    expect(slice.legacy?.rng.seed).toBe("v21-fixture");
    expect(slice.legacy?.rng.counter).toBe(7);
  });

  it("prohibits unrelated commands and disabled fixture modules", () => {
    const registry = steamRegistry();
    const state = createHost(registry, 0);
    const unrelated = dispatch(state, registry, {
      module: "steam",
      command: { kind: "startRecipe", recipeId: "build-workbench", nowMs: 0 },
      nowMs: 0,
      sequence: 1,
    });
    expect(unrelated.blockReason).toBe("invalid-command");
    expect(stableText(unrelated.state.modules.steam)).toBe(stableText(state.modules.steam));
    const disabled = dispatch(state, registry, {
      module: "order",
      command: { kind: "request", item: "brace" },
      nowMs: 0,
      sequence: 1,
    });
    expect(disabled.blockReason).toBe("unknown-module");
    const replay = dispatch(disabled.state, registry, gatherEnvelope(1, 0));
    expect(replay.blockReason).toBeNull();
    const oracle = applySteamCommand(
      createInitialSteamState(0, steamContent),
      { kind: "gather", sourceId: "forest-wood", nowMs: 0 },
      steamContent,
    ).state;
    expect(stableText(replay.state.modules.steam)).toBe(stableText(oracle));
  });
});

describe("smallest reversible proof two-node brace chain", () => {
  function requestBrace(state: HostState, registry: Registry): HostState {
    const result = dispatch(state, registry, {
      module: "order",
      command: { kind: "request", item: "brace" },
      nowMs: state.nowMs,
      sequence: state.sequence + 1,
    });
    expect(result.blockReason).toBeNull();
    return result.state;
  }

  it("runs two wood to one strip in two ticks then one brace in one tick with snapshot escrow", () => {
    const registry = productionRegistry();
    const base = createHost(registry, 0);
    const fixture = snapshot(base);
    fixture.modules.press = {
      installed: true,
      power: true,
      wood: d(2),
      strip: d(0),
      jobTicks: 0,
      completions: 0,
    } satisfies PressSlice;
    const started = requestBrace(restore(registry, fixture), registry);
    const pressAfterRequest = started.modules.press as PressSlice;
    expect(pressAfterRequest.wood.toString()).toBe("0");
    expect(pressAfterRequest.jobTicks).toBe(2);

    const uninterrupted = advanceHost(started, registry, 3000);
    const at1000 = advanceHost(started, registry, 1000);
    const escrow = snapshot(at1000);
    const resumed = advanceHost(restore(registry, escrow), registry, 3000);
    expect(stableText(resumed)).toBe(stableText(uninterrupted));

    const loaded = restore(registry, snapshot(uninterrupted));
    expect(stableText(loaded)).toBe(stableText(uninterrupted));
    expect(stableText(advanceHost(loaded, registry, 3000))).toBe(stableText(uninterrupted));

    let ticked = started;
    for (const nowMs of [1000, 2000, 3000]) ticked = advanceHost(ticked, registry, nowMs);
    expect(stableText(ticked)).toBe(stableText(uninterrupted));

    const press = uninterrupted.modules.press as PressSlice;
    const order = uninterrupted.modules.order as OrderSlice;
    expect(press.installed).toBe(true);
    expect(press.power).toBe(true);
    expect(press.wood.toString()).toBe("0");
    expect(press.strip.toString()).toBe("0");
    expect(press.jobTicks).toBe(0);
    expect(press.completions).toBe(1);
    expect(order.pending).toBe(0);
    expect(order.jobTicks).toBe(0);
    expect(order.brace.toString()).toBe("1");
    expect(order.completions).toBe(1);
    expect(order.brace.eq(d(1))).toBe(true);
  });

  it("blocks requests without installed power or wood", () => {
    const registry = productionRegistry();
    const base = createHost(registry, 0);
    const fixture = snapshot(base);
    fixture.modules.press = {
      installed: false,
      power: false,
      wood: d(0),
      strip: d(0),
      jobTicks: 0,
      completions: 0,
    } satisfies PressSlice;
    const state = restore(registry, fixture);
    const locked = dispatch(state, registry, {
      module: "order",
      command: { kind: "request", item: "brace" },
      nowMs: 0,
      sequence: 1,
    });
    expect(locked.blockReason).toBe("locked");
    expect(locked.state.sequence).toBe(0);
  });
});
