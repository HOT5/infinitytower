import { steamCatalog } from "../../content/steam/catalog";
import { Decimal, ZERO, d } from "./decimal";
import { createStockModule } from "./modules/stock/stock";
import { legacyModule } from "./modules/legacy/legacy";
import { bridgeModule } from "./modules/steam-vein/bridge";
import { steamModule } from "./modules/steam/steam";
import { veinModule } from "./modules/vein/vein";
import type { ModuleContext, ModuleDescriptor, ModuleTransition } from "./registry";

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

export const stockModule = createStockModule(steamCatalog.resources);
export { steamModule, legacyModule, veinModule, bridgeModule };

function pressErrors(state: unknown): string[] {
  if (typeof state !== "object" || state === null) return ["state"];
  const slice = state as PressSlice;
  const errors: string[] = [];
  if (typeof slice.installed !== "boolean" || typeof slice.power !== "boolean") errors.push("installation");
  if (!(slice.wood instanceof Decimal) || slice.wood.lt(0)) errors.push("wood");
  if (!(slice.strip instanceof Decimal) || slice.strip.lt(0)) errors.push("strip");
  if (!Number.isInteger(slice.jobTicks) || slice.jobTicks < 0) errors.push("jobTicks");
  if (!Number.isInteger(slice.completions) || slice.completions < 0) errors.push("completions");
  return errors;
}

function pressPhase(state: unknown, _context: ModuleContext): ModuleTransition {
  const slice = state as PressSlice;
  if (slice.jobTicks === 0) return { state: slice, blockReason: null, facts: [] };
  if (slice.jobTicks > 1) {
    return { state: { ...slice, jobTicks: slice.jobTicks - 1 }, blockReason: null, facts: [] };
  }
  return {
    state: { ...slice, jobTicks: 0, strip: slice.strip.add(d(1)), completions: slice.completions + 1 },
    blockReason: null,
    facts: [],
  };
}

export const pressModule: ModuleDescriptor = {
  id: "press",
  release: "1.0.0",
  hostApi: "^1.0.0",
  stateVersion: 1,
  requires: {},
  optional: {},
  packs: [],
  commandSchemas: {},
  phases: [pressPhase],
  init() {
    return { installed: true, power: true, wood: d(2), strip: ZERO, jobTicks: 0, completions: 0 } satisfies PressSlice;
  },
  migrateOne(raw, fromVersion) {
    if (fromVersion !== 1) throw new Error(`unsupported press save ${fromVersion}`);
    return raw;
  },
  validate: pressErrors,
  project(state) {
    return state;
  },
  handleCommand(state) {
    return { state, blockReason: "invalid-command", facts: [] };
  },
};

function orderErrors(state: unknown): string[] {
  if (typeof state !== "object" || state === null) return ["state"];
  const slice = state as OrderSlice;
  const errors: string[] = [];
  if (!Number.isInteger(slice.pending) || slice.pending < 0) errors.push("pending");
  if (!Number.isInteger(slice.jobTicks) || slice.jobTicks < 0) errors.push("jobTicks");
  if (!(slice.brace instanceof Decimal) || slice.brace.lt(0)) errors.push("brace");
  if (!Number.isInteger(slice.completions) || slice.completions < 0) errors.push("completions");
  return errors;
}

function orderPhase(state: unknown, context: ModuleContext): ModuleTransition {
  const slice = state as OrderSlice;
  if (slice.jobTicks > 0) {
    if (slice.jobTicks > 1) {
      return { state: { ...slice, jobTicks: slice.jobTicks - 1 }, blockReason: null, facts: [] };
    }
    return {
      state: {
        ...slice,
        jobTicks: 0,
        brace: slice.brace.add(d(1)),
        completions: slice.completions + 1,
        pending: slice.pending - 1,
      },
      blockReason: null,
      facts: [],
    };
  }
  const press = context.modules.press as PressSlice | undefined;
  if (press === undefined || slice.pending === 0 || !press.strip.gte(1)) {
    return { state: slice, blockReason: null, facts: [] };
  }
  return {
    state: { ...slice, jobTicks: 1 },
    patches: { press: { ...press, strip: press.strip.sub(d(1)) } },
    blockReason: null,
    facts: [],
  };
}

export const orderModule: ModuleDescriptor = {
  id: "order",
  release: "1.0.0",
  hostApi: "^1.0.0",
  stateVersion: 1,
  requires: { press: "^1.0.0" },
  optional: {},
  packs: [],
  commandSchemas: {
    request: (command) => {
      const cmd = command as { kind?: unknown; item?: unknown };
      return cmd.kind === "request" && cmd.item === "brace";
    },
  },
  phases: [orderPhase],
  init() {
    return { pending: 0, jobTicks: 0, brace: ZERO, completions: 0 } satisfies OrderSlice;
  },
  migrateOne(raw, fromVersion) {
    if (fromVersion !== 1) throw new Error(`unsupported order save ${fromVersion}`);
    return raw;
  },
  validate: orderErrors,
  project(state) {
    return state;
  },
  handleCommand(state, _command, context) {
    const slice = state as OrderSlice;
    const press = context.modules.press as PressSlice | undefined;
    if (press === undefined || !press.installed || !press.power) {
      return { state: slice, blockReason: "locked", facts: [] };
    }
    if (slice.pending > 0 || slice.jobTicks > 0 || press.jobTicks > 0) {
      return { state: slice, blockReason: "busy", facts: [] };
    }
    if (press.wood.lt(2)) {
      return { state: slice, blockReason: "missing-input", facts: [] };
    }
    return {
      state: { ...slice, pending: slice.pending + 1 },
      patches: { press: { ...press, wood: press.wood.sub(d(2)), jobTicks: 2 } },
      blockReason: null,
      facts: [],
    };
  },
};

export function testBuiltins(): ModuleDescriptor[] {
  return [stockModule, steamModule, legacyModule, pressModule, orderModule];
}
