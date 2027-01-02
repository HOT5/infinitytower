import { VEIN_LAYER_COUNT } from "../../../../content/veins";
import { Decimal, ZERO } from "../../decimal";
import type { ModuleDescriptor } from "../../registry";
import { veinCatalog } from "./content";
import { createInitialVeinSlice } from "./simulation";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validRng(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.seed === "string" &&
    Number.isInteger(value.counter) &&
    (value.counter as number) >= 0
  );
}

function validDecimal(value: unknown): boolean {
  return (
    value instanceof Decimal &&
    Number.isFinite(value.mantissa) &&
    Number.isFinite(value.exponent) &&
    !value.lt(ZERO)
  );
}

function validCell(value: unknown): boolean {
  if (!isRecord(value)) return false;
  if (typeof value.mixId !== "string" || value.mixId.length === 0) return false;
  if (
    !Number.isInteger(value.layerIndex) ||
    (value.layerIndex as number) < 0 ||
    (value.layerIndex as number) > VEIN_LAYER_COUNT - 1
  ) {
    return false;
  }
  if (!Array.isArray(value.remainders) || value.remainders.length !== VEIN_LAYER_COUNT) return false;
  if (!value.remainders.every(validDecimal)) return false;
  if (!Number.isInteger(value.discoveredProgress) || (value.discoveredProgress as number) < 0) {
    return false;
  }
  return typeof value.identified === "boolean";
}

export function veinErrors(state: unknown): string[] {
  if (!isRecord(state)) return ["state"];
  const errors: string[] = [];
  if (!validRng(state.rng)) errors.push("rng");
  if (!Array.isArray(state.cells)) errors.push("cells");
  else {
    state.cells.forEach((cell, index) => {
      if (!validCell(cell)) errors.push(`cells[${index}]`);
    });
  }
  if (
    !Array.isArray(state.pickaxesOwned) ||
    !state.pickaxesOwned.every((tier) => Number.isSafeInteger(tier) && (tier as number) >= 1)
  ) {
    errors.push("pickaxesOwned");
  }
  if (!Number.isInteger(state.characterCell) || (state.characterCell as number) < 0) {
    errors.push("characterCell");
  }
  return errors;
}

export const veinModule: ModuleDescriptor = {
  id: "vein",
  release: "1.0.0",
  hostApi: "^1.0.0",
  stateVersion: 1,
  requires: { stock: "^1.0.0" },
  optional: {},
  packs: [],
  commandSchemas: {},
  phases: [],
  init(nowMs) {
    return createInitialVeinSlice(nowMs, veinCatalog);
  },
  migrateOne(raw, fromVersion) {
    if (fromVersion !== 1) throw new Error(`unsupported vein save ${fromVersion}`);
    return raw;
  },
  validate: veinErrors,
  project(state) {
    return state;
  },
  handleCommand(state) {
    return { state, blockReason: "invalid-command", facts: [] };
  },
};