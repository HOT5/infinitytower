import { d, Decimal, ZERO } from "../../decimal";
import type { ModuleDescriptor, ModuleTransition } from "../../registry";
import { emptyStock, zeroStock, type StockAmounts, type StockState } from "./model";

export interface StockResult {
  state: StockState;
  blockReason: "invalid-command" | "missing-input" | "reserved" | null;
}

export type StockCommand =
  | { kind: "debit"; amounts: StockAmounts }
  | { kind: "credit"; amounts: StockAmounts }
  | { kind: "reserve"; amounts: StockAmounts }
  | { kind: "release"; amounts: StockAmounts };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeKey(key: string): boolean {
  return key !== "__proto__" && key !== "constructor" && key !== "prototype";
}

function finiteDecimal(value: unknown): value is Decimal {
  return (
    value instanceof Decimal &&
    Number.isFinite(value.mantissa) &&
    Number.isFinite(value.exponent) &&
    !value.lt(ZERO)
  );
}

export function validAmounts(value: unknown): value is StockAmounts {
  if (!isRecord(value)) return false;
  return Object.entries(value).every(
    ([resourceId, amount]) => safeKey(resourceId) && finiteDecimal(amount) && amount.gt(ZERO),
  );
}

export function validStockState(value: unknown): value is StockState {
  if (!isRecord(value) || !isRecord(value.inventory) || !isRecord(value.reserved)) return false;
  const inventory = value.inventory as Record<string, unknown>;
  const reserved = value.reserved as Record<string, unknown>;
  for (const [resourceId, amount] of Object.entries(inventory)) {
    if (!safeKey(resourceId) || !finiteDecimal(amount)) return false;
  }
  for (const [resourceId, amount] of Object.entries(reserved)) {
    if (!safeKey(resourceId) || !finiteDecimal(amount)) return false;
    const held = inventory[resourceId];
    if (!finiteDecimal(held) || (held as Decimal).lt(amount as Decimal)) return false;
  }
  return true;
}

function blocked(state: StockState, blockReason: StockResult["blockReason"]): StockResult {
  return { state, blockReason };
}

export function debitStock(state: StockState, amounts: StockAmounts): StockResult {
  if (!validStockState(state) || !validAmounts(amounts)) return blocked(state, "invalid-command");
  const inventory = { ...state.inventory };
  for (const [resourceId, amount] of Object.entries(amounts)) {
    const held = inventory[resourceId] ?? ZERO;
    const reserved = state.reserved[resourceId] ?? ZERO;
    if (held.sub(reserved).lt(amount)) return blocked(state, "missing-input");
    inventory[resourceId] = held.sub(amount);
  }
  return { state: { ...state, inventory }, blockReason: null };
}

export function creditStock(state: StockState, amounts: StockAmounts): StockResult {
  if (!validStockState(state) || !validAmounts(amounts)) return blocked(state, "invalid-command");
  const inventory = { ...state.inventory };
  for (const [resourceId, amount] of Object.entries(amounts)) {
    inventory[resourceId] = (inventory[resourceId] ?? ZERO).add(amount);
  }
  return { state: { ...state, inventory }, blockReason: null };
}

export function reserveStock(state: StockState, amounts: StockAmounts): StockResult {
  if (!validStockState(state) || !validAmounts(amounts)) return blocked(state, "invalid-command");
  const reserved = { ...state.reserved };
  for (const [resourceId, amount] of Object.entries(amounts)) {
    const held = state.inventory[resourceId] ?? ZERO;
    const current = reserved[resourceId] ?? ZERO;
    if (held.sub(current).lt(amount)) return blocked(state, "reserved");
    reserved[resourceId] = current.add(amount);
  }
  return { state: { ...state, reserved }, blockReason: null };
}

export function releaseStock(state: StockState, amounts: StockAmounts): StockResult {
  if (!validStockState(state) || !validAmounts(amounts)) return blocked(state, "invalid-command");
  const reserved = { ...state.reserved };
  for (const [resourceId, amount] of Object.entries(amounts)) {
    const current = reserved[resourceId] ?? ZERO;
    if (current.lt(amount)) return blocked(state, "missing-input");
    reserved[resourceId] = current.sub(amount);
  }
  return { state: { ...state, reserved }, blockReason: null };
}

function commandAmounts(command: unknown): StockAmounts | null {
  if (!isRecord(command) || !validAmounts(command.amounts)) return null;
  return command.amounts as StockAmounts;
}

function isStockCommand(command: unknown): command is StockCommand {
  if (!isRecord(command)) return false;
  return (
    (command.kind === "debit" ||
      command.kind === "credit" ||
      command.kind === "reserve" ||
      command.kind === "release") &&
    commandAmounts(command) !== null
  );
}

export function applyStockCommand(state: StockState, command: StockCommand): StockResult {
  const amounts = commandAmounts(command);
  if (amounts === null) return blocked(state, "invalid-command");
  switch (command.kind) {
    case "debit":
      return debitStock(state, amounts);
    case "credit":
      return creditStock(state, amounts);
    case "reserve":
      return reserveStock(state, amounts);
    case "release":
      return releaseStock(state, amounts);
    default:
      return blocked(state, "invalid-command");
  }
}

function stockErrors(state: unknown): string[] {
  return validStockState(state) ? [] : ["state"];
}

function migrateStock(raw: unknown, fromVersion: number): StockState {
  if (fromVersion === 1) {
    if (!validStockState(raw)) throw new Error("invalid stock save");
    return raw;
  }
  if (fromVersion !== 21 || !isRecord(raw) || raw.version !== 21 || !isRecord(raw.state)) {
    throw new Error(`unsupported stock save ${fromVersion}`);
  }
  const state = raw.state;
  if (!isRecord(state.mine) || !isRecord(state.mine.inventory)) throw new Error("invalid stock inventory");
  const inventory: Record<string, Decimal> = {};
  const reserved: Record<string, Decimal> = {};
  for (const [resourceId, value] of Object.entries(state.mine.inventory)) {
    if (!safeKey(resourceId) || typeof value !== "string") continue;
    const amount = d(value);
    if (!finiteDecimal(amount)) throw new Error(`invalid stock amount ${resourceId}`);
    inventory[resourceId] = amount;
    reserved[resourceId] = ZERO;
  }
  return { inventory, reserved };
}

export function createStockModule(resources: readonly string[] = []): ModuleDescriptor {
  return {
    id: "stock",
    release: "1.0.0",
    hostApi: "^1.0.0",
    stateVersion: 1,
    requires: {},
    optional: {},
    packs: [],
    commandSchemas: {
      debit: isStockCommand,
      credit: isStockCommand,
      reserve: isStockCommand,
      release: isStockCommand,
    },
    phases: [],
    init() {
      return zeroStock(resources);
    },
    migrateOne: migrateStock,
    validate: stockErrors,
    project(state) {
      return state;
    },
    handleCommand(state, command) {
      if (!isStockCommand(command)) {
        return { state, blockReason: "invalid-command", facts: [] } satisfies ModuleTransition;
      }
      const result = applyStockCommand(state as StockState, command);
      return { state: result.state, blockReason: result.blockReason, facts: [] };
    },
  };
}

export const stockModule = createStockModule();

export function freshStock(): StockState {
  return emptyStock();
}
