import { Decimal } from "../../src/lib/decimal";
import { steamContent, type SteamContent } from "../../src/content/steam";
import { advanceSteam, applySteamCommand, createInitialSteamState } from "../../src/engine/steam";
import { migrateV21ToSteam } from "../../src/engine/save/migrate";
import type {
  ManualBatchState,
  SteamCommand,
  SteamMachineState,
  SteamState,
  Transition,
} from "../../src/engine/model";
import {
  steamWalkthrough,
  v21SteamFixture,
  withTutorialDone,
  type WalkthroughAction,
} from "../unit/steam/fixtures";

export type TraceAction = WalkthroughAction | { kind: "advance" };

export interface TraceStep {
  nowMs: number;
  action: TraceAction;
}

export interface TraceOrigin {
  kind: "fresh" | "v21-migrated";
  nowMs: number;
}

export interface TraceSetup {
  pickaxeTier?: number;
  tutorialFacts?: boolean;
  legacyEnabled?: boolean;
}

export type TraceCheckpoint =
  | { label: string; atMs: number }
  | { label: string; afterStep: number };

export interface ReferenceTrace {
  id: string;
  origin: TraceOrigin;
  setup?: TraceSetup;
  steps: TraceStep[];
  checkpoints: TraceCheckpoint[];
}

export interface SteamReplayer {
  initialState(origin: TraceOrigin, setup: TraceSetup | undefined, content: SteamContent): SteamState;
  applyCommand(state: SteamState, command: SteamCommand, content: SteamContent): Transition;
  advance(state: SteamState, nowMs: number, content: SteamContent): SteamState;
}

export interface FurnaceWorkRecord {
  ores: Record<string, string>;
  fuel: string | null;
  fire: { resourceId: string; reserved: string; heat: string; smelted: string } | null;
  exhausted: boolean;
}

export interface TraceRecord {
  catalogRevision: string;
  rngSeed: string;
  rngCounter: number;
  legacyRngSeed: string | null;
  legacyRngCounter: number | null;
  cursorMs: number;
  remainderMs: number;
  pickaxeTier: number;
  inventory: Record<string, string>;
  machines: Record<string, SteamMachineState>;
  furnaces: (ManualBatchState | null)[];
  furnaceWork: Record<string, FurnaceWorkRecord>;
  manualBatch: ManualBatchState | null;
  proof: { batches: number; ticks: number; output: Record<string, string> };
  facts: Record<string, boolean>;
  counters: Record<string, number>;
}

export interface TraceCapture {
  label: string;
  record: TraceRecord;
}

function applySetup(state: SteamState, setup: TraceSetup | undefined): SteamState {
  let next = state;
  if (setup?.pickaxeTier !== undefined) next = { ...next, pickaxeTier: setup.pickaxeTier };
  if (setup?.tutorialFacts === true) next = withTutorialDone(next);
  if (setup?.legacyEnabled === true && next.legacy !== undefined) {
    next = { ...next, legacy: { ...next.legacy, enabled: true } };
  }
  return next;
}

export const shippedReplayer: SteamReplayer = {
  initialState(origin, setup, content) {
    const state =
      origin.kind === "v21-migrated"
        ? migrateV21ToSteam(v21SteamFixture(), origin.nowMs, content)
        : createInitialSteamState(origin.nowMs, content);
    return applySetup(state, setup);
  },
  applyCommand(state, command, content) {
    return applySteamCommand(state, command, content);
  },
  advance(state, nowMs, content) {
    return advanceSteam(state, nowMs, content).state;
  },
};

function stableText(value: unknown): string {
  return JSON.stringify(value, (_key, entry: unknown) =>
    entry instanceof Decimal ? entry.toString() : entry,
  );
}

export function catalogRevision(content: SteamContent): string {
  const text = stableText(content);
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `${text.length}-${hash.toString(16)}`;
}

function stringifyAmounts(amounts: Record<string, Decimal>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(amounts).map(([resourceId, qty]) => [resourceId, qty.toString()]),
  );
}

export function recordState(state: SteamState, revision: string): TraceRecord {
  const furnaceWork: Record<string, FurnaceWorkRecord> = {};
  for (const [index, load] of Object.entries(state.furnaceWork)) {
    furnaceWork[index] = {
      ores: stringifyAmounts(load.ores),
      fuel: load.fuel,
      fire:
        load.fire === null
          ? null
          : {
              resourceId: load.fire.resourceId,
              reserved: load.fire.reserved.toString(),
              heat: load.fire.heat.toString(),
              smelted: load.fire.smelted.toString(),
            },
      exhausted: load.exhausted,
    };
  }
  return {
    catalogRevision: revision,
    rngSeed: state.rng.seed,
    rngCounter: state.rng.counter,
    legacyRngSeed: state.legacy?.rng.seed ?? null,
    legacyRngCounter: state.legacy?.rng.counter ?? null,
    cursorMs: state.cursorMs,
    remainderMs: state.remainderMs,
    pickaxeTier: state.pickaxeTier,
    inventory: stringifyAmounts(state.inventory),
    machines: state.machines,
    furnaces: state.furnaces,
    furnaceWork,
    manualBatch: state.manualBatch,
    proof: {
      batches: state.proof.batches,
      ticks: state.proof.ticks,
      output: stringifyAmounts(state.proof.output),
    },
    facts: state.facts,
    counters: state.counters,
  };
}

export function replayTrace(
  replayer: SteamReplayer,
  trace: ReferenceTrace,
  content: SteamContent = steamContent,
): TraceCapture[] {
  const revision = catalogRevision(content);
  let state = replayer.initialState(trace.origin, trace.setup, content);
  const pendingTime = trace.checkpoints
    .filter((checkpoint): checkpoint is { label: string; atMs: number } => "atMs" in checkpoint)
    .sort((a, b) => a.atMs - b.atMs);
  const byStep = new Map<number, string[]>();
  for (const checkpoint of trace.checkpoints) {
    if ("afterStep" in checkpoint) {
      const labels = byStep.get(checkpoint.afterStep) ?? [];
      labels.push(checkpoint.label);
      byStep.set(checkpoint.afterStep, labels);
    }
  }
  const captures: TraceCapture[] = [{ label: "initial", record: recordState(state, revision) }];
  trace.steps.forEach((step, index) => {
    if (step.action.kind === "advance") {
      state = replayer.advance(state, step.nowMs, content);
    } else {
      const transition = replayer.applyCommand(state, { ...step.action, nowMs: step.nowMs }, content);
      if (transition.blockReason !== null) {
        throw new Error(
          `trace ${trace.id} step ${index} at ${step.nowMs} blocked: ${transition.blockReason}`,
        );
      }
      state = transition.state;
    }
    for (const label of byStep.get(index + 1) ?? []) {
      captures.push({ label, record: recordState(state, revision) });
    }
    while (pendingTime.length > 0 && step.nowMs >= pendingTime[0].atMs) {
      const checkpoint = pendingTime.shift();
      if (checkpoint !== undefined) {
        captures.push({ label: checkpoint.label, record: recordState(state, revision) });
      }
    }
  });
  captures.push({ label: "final", record: recordState(state, revision) });
  return captures;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function collectDiffs(
  path: string,
  expected: unknown,
  actual: unknown,
  diffs: string[],
  limit: number,
): void {
  if (diffs.length >= limit) return;
  if (Object.is(expected, actual)) return;
  if (isPlainObject(expected) && isPlainObject(actual)) {
    const keys = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].sort();
    for (const key of keys) {
      collectDiffs(path === "" ? key : `${path}.${key}`, expected[key], actual[key], diffs, limit);
    }
    return;
  }
  if (Array.isArray(expected) && Array.isArray(actual)) {
    for (let i = 0; i < Math.max(expected.length, actual.length); i += 1) {
      collectDiffs(`${path}[${i}]`, expected[i], actual[i], diffs, limit);
    }
    return;
  }
  diffs.push(`${path === "" ? "(root)" : path}: expected ${stableText(expected)}, got ${stableText(actual)}`);
}

export function diffRecords(expected: TraceRecord, actual: TraceRecord, limit = 20): string[] {
  const diffs: string[] = [];
  collectDiffs("", expected, actual, diffs, limit);
  return diffs;
}

const HAND_SOURCE_IDS = ["hand-cow", "hand-pig", "hand-sheep", "hand-chicken", "hand-slime", "hand-bat"] as const;

export function walkthroughTrace(): ReferenceTrace {
  return {
    id: "steam-walkthrough",
    origin: { kind: "fresh", nowMs: 0 },
    setup: { pickaxeTier: 1, tutorialFacts: true },
    steps: steamWalkthrough.map((step) => ({ nowMs: step.nowMs, action: step.action })),
    checkpoints: [
      { label: "workbench", atMs: 128000 },
      { label: "coke-oven", atMs: 139000 },
      { label: "lathe", atMs: 258000 },
      { label: "bronze", atMs: 336000 },
      { label: "tools", atMs: 601000 },
      { label: "boiler", atMs: 632000 },
    ],
  };
}

export function handSeedTrace(): ReferenceTrace {
  const steps: TraceStep[] = [];
  for (let round = 0; round < 40; round += 1) {
    for (const sourceId of HAND_SOURCE_IDS) {
      steps.push({ nowMs: 0, action: { kind: "gather", sourceId } });
    }
  }
  return {
    id: "hand-seed",
    origin: { kind: "fresh", nowMs: 0 },
    steps,
    checkpoints: [
      { label: "round-10", afterStep: 60 },
      { label: "round-20", afterStep: 120 },
      { label: "round-30", afterStep: 180 },
    ],
  };
}

export function legacyTrace(): ReferenceTrace {
  return {
    id: "legacy-v21",
    origin: { kind: "v21-migrated", nowMs: 61000 },
    setup: { legacyEnabled: true },
    steps: [
      { nowMs: 61000, action: { kind: "gather", sourceId: "mine-copper" } },
      { nowMs: 62000, action: { kind: "advance" } },
      { nowMs: 63000, action: { kind: "advance" } },
      { nowMs: 64000, action: { kind: "gather", sourceId: "forest-wood" } },
      { nowMs: 65000, action: { kind: "advance" } },
    ],
    checkpoints: [
      { label: "first-tick", atMs: 62000 },
      { label: "wood-gather", atMs: 64000 },
    ],
  };
}