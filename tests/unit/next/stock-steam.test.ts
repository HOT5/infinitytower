import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { steamCatalog } from "../../../src/content/steam/catalog";
import {
  applySteamCommand as oracleApply,
  createInitialSteamState as oracleInitial,
} from "../../../src/engine/steam";
import { migrateV21ToSteam } from "../../../src/engine/save/migrate";
import { ZERO, d } from "../../../src/lib/decimal";
import { stockModule, steamModule } from "../../../src/engine/next/builtins";
import { createHost, dispatch } from "../../../src/engine/next/host";
import { createRegistry } from "../../../src/engine/next/registry";
import { handleSteamCommand } from "../../../src/engine/next/modules/steam/commands";
import { migrateV21 } from "../../../src/engine/next/modules/steam/migrate";
import type { SteamState } from "../../../src/engine/next/modules/steam/model";
import { createInitialSteamState } from "../../../src/engine/next/modules/steam/state";
import { updateInventory } from "../../../src/engine/next/modules/steam/inventory";
import {
  creditStock,
  debitStock,
  releaseStock,
  reserveStock,
} from "../../../src/engine/next/modules/stock/stock";
import { zeroStock, type StockState } from "../../../src/engine/next/modules/stock/model";
import { v21SteamFixture } from "../steam/fixtures";

const context = { nowMs: 0, modules: {} };

function fresh(): SteamState {
  return createInitialSteamState(0, steamCatalog);
}

function amount(state: StockState, resourceId: string): string {
  return (state.inventory[resourceId] ?? ZERO).toString();
}

describe("checked stock operations", () => {
  it("debits, credits, reserves and releases without losing conservation", () => {
    const initial = zeroStock(["wood"]);
    const credited = creditStock(initial, { wood: d(5) });
    expect(credited.blockReason).toBeNull();
    const debited = debitStock(credited.state, { wood: d(2) });
    expect(debited.blockReason).toBeNull();
    expect(amount(debited.state, "wood")).toBe("3");
    const reserved = reserveStock(debited.state, { wood: d(1) });
    expect(reserved.blockReason).toBeNull();
    expect(reserved.state.reserved.wood?.toString()).toBe("1");
    expect(amount(reserved.state, "wood")).toBe("3");
    const released = releaseStock(reserved.state, { wood: d(1) });
    expect(released.blockReason).toBeNull();
    expect(released.state.reserved.wood?.toString()).toBe("0");
    expect(amount(released.state, "wood")).toBe("3");
  });

  it("rejects invalid amounts and insufficient free stock", () => {
    const initial = zeroStock(["wood"]);
    expect(creditStock(initial, { wood: ZERO }).blockReason).toBe("invalid-command");
    expect(creditStock(initial, { wood: d(-1) }).blockReason).toBe("invalid-command");
    const credited = creditStock(initial, { wood: d(2) });
    const reserved = reserveStock(credited.state, { wood: d(1) });
    const denied = debitStock(reserved.state, { wood: d(2) });
    expect(denied.blockReason).toBe("missing-input");
    expect(denied.state).toBe(reserved.state);
    expect(amount(denied.state, "wood")).toBe("2");
  });

  it("leaves the Steam state unchanged when a later operation fails", () => {
    let state = fresh();
    const credited = updateInventory(state, context, [(stock) => creditStock(stock, { wood: d(1) })]);
    expect(credited.blockReason).toBeNull();
    state = credited.state;
    const failed = updateInventory(state, context, [
      (stock) => debitStock(stock, { wood: d(1) }),
      (stock) => debitStock(stock, { wood: d(2) }),
    ]);
    expect(failed.blockReason).toBe("missing-input");
    expect(failed.state).toBe(state);
    expect(failed.state.inventory.wood?.toString()).toBe("1");
  });
});

describe("steam command parity", () => {
  it("matches two fixed gathers and the migrated fixture", () => {
    let actual = fresh();
    let expected = oracleInitial(0, steamContent);
    expect(actual).toEqual(expected);
    for (let sequence = 0; sequence < 2; sequence += 1) {
      const command = { kind: "gather", sourceId: "forest-wood", nowMs: 0 } as const;
      const next = handleSteamCommand(actual, command, context, steamCatalog);
      const oracle = oracleApply(expected, command, steamContent);
      expect(next.blockReason).toBe(oracle.blockReason);
      expect(next.state).toEqual(oracle.state);
      actual = next.state as SteamState;
      expected = oracle.state;
    }
    expect(actual.inventory.wood?.toString()).toBe("2");

    const raw = v21SteamFixture();
    const migrated = migrateV21(raw, 61000, steamCatalog);
    const oracle = migrateV21ToSteam(raw, 61000, steamContent);
    expect(migrated).toEqual(oracle);
    const command = { kind: "gather", sourceId: "forest-wood", nowMs: 61000 } as const;
    const next = handleSteamCommand(migrated, command, { nowMs: 61000, modules: {} }, steamCatalog);
    const oracleNext = oracleApply(oracle, command, steamContent);
    expect(next.blockReason).toBe(oracleNext.blockReason);
    expect(next.state).toEqual(oracleNext.state);
  });

  it("matches admin grants and instant recipe inventory changes", () => {
    const grant = { kind: "adminGrant", scope: "all", nowMs: 0 } as const;
    const actualGrant = handleSteamCommand(fresh(), grant, context, steamCatalog);
    const expectedGrant = oracleApply(oracleInitial(0, steamContent), grant, steamContent);
    expect(actualGrant.blockReason).toBeNull();
    expect(actualGrant.state).toEqual(expectedGrant.state);

    const adjust = { kind: "adjust", gain: { flint: d(3), cobblestone: d(6) }, spend: {}, nowMs: 0 } as const;
    const adjusted = handleSteamCommand(fresh(), adjust, context, steamCatalog);
    const oracleAdjusted = oracleApply(oracleInitial(0, steamContent), adjust, steamContent);
    expect(adjusted.state).toEqual(oracleAdjusted.state);
    const recipe = { kind: "startRecipe", recipeId: "build-furnace", nowMs: 0 } as const;
    const built = handleSteamCommand(adjusted.state as SteamState, recipe, context, steamCatalog);
    const oracleBuilt = oracleApply(oracleAdjusted.state, recipe, steamContent);
    expect(built.blockReason).toBeNull();
    expect(built.state).toEqual(oracleBuilt.state);
    expect((built.state as SteamState).machines.furnace.installed).toBe(true);
  });

  it("matches deterministic hand-drop sequences without advancing time", () => {
    const sourceIds = ["hand-cow", "hand-pig", "hand-sheep", "hand-chicken", "hand-slime", "hand-bat"] as const;
    let actual = fresh();
    let expected = oracleInitial(0, steamContent);
    for (let round = 0; round < 40; round += 1) {
      for (const sourceId of sourceIds) {
        const command = { kind: "gather", sourceId, nowMs: 987654321 } as const;
        const next = handleSteamCommand(actual, command, { nowMs: 987654321, modules: {} }, steamCatalog);
        const oracle = oracleApply(expected, command, steamContent);
        expect(next.blockReason).toBeNull();
        expect(next.state).toEqual(oracle.state);
        actual = next.state as SteamState;
        expected = oracle.state;
      }
    }
    expect(actual.cursorMs).toBe(0);
    expect(actual.rng.counter).toBeGreaterThan(0);
  });
});

describe("stock module composition", () => {
  it("applies Steam inventory changes as a checked stock patch", () => {
    const registry = createRegistry([stockModule, steamModule]);
    const host = createHost(registry, 0);
    const result = dispatch(host, registry, {
      module: "steam",
      command: { kind: "gather", sourceId: "forest-wood", nowMs: 0 },
      nowMs: 0,
      sequence: 1,
    });
    expect(result.blockReason).toBeNull();
    const stock = result.state.modules.stock as StockState;
    const steam = result.state.modules.steam as SteamState;
    expect(stock.inventory.wood?.toString()).toBe("1");
    expect(stock.reserved.wood?.toString()).toBe("0");
    expect(steam.inventory.wood?.toString()).toBe("1");
  });
});
