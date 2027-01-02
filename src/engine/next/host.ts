import { Decimal } from "./decimal";
import type { CommandEnvelope, HostTransition } from "./model";
import type { Registry } from "./registry";

export interface HostState {
  sequence: number;
  nowMs: number;
  remainderMs: number;
  modules: Record<string, unknown>;
}

const TICK_MS = 1000;

function invalid(state: HostState, blockReason: string): HostTransition<HostState> {
  return { state, blockReason, facts: [] };
}

function applyPatches(
  registry: Registry,
  draft: Record<string, unknown>,
  patches: Record<string, unknown>,
): Record<string, unknown> {
  let next = draft;
  for (const [id, patch] of Object.entries(patches)) {
    const descriptor = registry.modules.find((module) => module.id === id);
    if (descriptor === undefined) throw new Error(`unknown patch target ${id}`);
    const errors = descriptor.validate(patch);
    if (errors.length > 0) throw new Error(`invalid patch ${id}: ${errors.join(", ")}`);
    next = { ...next, [id]: patch };
  }
  return next;
}

function runPhases(registry: Registry, draft: Record<string, unknown>, nowMs: number): Record<string, unknown> {
  let next = draft;
  for (const descriptor of registry.modules) {
    let slice = next[descriptor.id];
    for (const phase of descriptor.phases) {
      const result = phase(slice, { nowMs, modules: next });
      if (result.blockReason !== null) throw new Error(`phase blocked ${descriptor.id}: ${result.blockReason}`);
      const errors = descriptor.validate(result.state);
      if (errors.length > 0) throw new Error(`invalid phase ${descriptor.id}: ${errors.join(", ")}`);
      next = { ...next, [descriptor.id]: result.state };
      next = applyPatches(registry, next, result.patches ?? {});
      slice = next[descriptor.id];
    }
  }
  return next;
}

export function createHost(registry: Registry, nowMs: number): HostState {
  if (!Number.isInteger(nowMs) || nowMs < 0) throw new Error("invalid host time");
  const modules: Record<string, unknown> = {};
  for (const descriptor of registry.modules) {
    const slice = descriptor.init(nowMs);
    const errors = descriptor.validate(slice);
    if (errors.length > 0) throw new Error(`invalid init ${descriptor.id}: ${errors.join(", ")}`);
    modules[descriptor.id] = slice;
  }
  return { sequence: 0, nowMs, remainderMs: 0, modules };
}

export function migrateHost(registry: Registry, raw: unknown, fromVersion: number, nowMs: number): HostState {
  if (!Number.isInteger(nowMs) || nowMs < 0) throw new Error("invalid host time");
  const modules: Record<string, unknown> = {};
  for (const descriptor of registry.modules) {
    const slice = descriptor.migrateOne(raw, fromVersion, nowMs);
    const errors = descriptor.validate(slice);
    if (errors.length > 0) throw new Error(`invalid migration ${descriptor.id}: ${errors.join(", ")}`);
    modules[descriptor.id] = slice;
  }
  return { sequence: 0, nowMs, remainderMs: 0, modules };
}

export function advanceHost(state: HostState, registry: Registry, nowMs: number): HostState {
  if (!Number.isInteger(nowMs) || nowMs < state.nowMs) return state;
  const total = state.remainderMs + (nowMs - state.nowMs);
  const ticks = Math.floor(total / TICK_MS);
  let modules = state.modules;
  for (let index = 0; index < ticks; index += 1) {
    modules = runPhases(registry, modules, state.nowMs + (index + 1) * TICK_MS);
  }
  return { ...state, nowMs, remainderMs: total % TICK_MS, modules };
}

function commandKind(command: unknown): string {
  if (typeof command === "object" && command !== null && "kind" in command) {
    return String((command as { kind: unknown }).kind);
  }
  return "";
}

export function dispatch(state: HostState, registry: Registry, envelope: CommandEnvelope): HostTransition<HostState> {
  const descriptor = registry.modules.find((module) => module.id === envelope.module);
  if (descriptor === undefined) return invalid(state, "unknown-module");
  if (!Number.isInteger(envelope.nowMs) || !Number.isInteger(envelope.sequence)) {
    return invalid(state, "invalid-command");
  }
  if (envelope.sequence <= state.sequence) return invalid(state, "stale-sequence");
  if (envelope.nowMs < state.nowMs) return invalid(state, "invalid-command");
  const settled = advanceHost(state, registry, envelope.nowMs);
  const schema = descriptor.commandSchemas[commandKind(envelope.command)];
  if (schema === undefined || !schema(envelope.command)) return invalid(settled, "invalid-command");
  if (typeof envelope.command === "object" && envelope.command !== null && "nowMs" in envelope.command) {
    if ((envelope.command as { nowMs: unknown }).nowMs !== envelope.nowMs) {
      return invalid(settled, "invalid-command");
    }
  }
  const result = descriptor.handleCommand(settled.modules[descriptor.id], envelope.command, {
    nowMs: envelope.nowMs,
    modules: settled.modules,
  });
  if (result.blockReason !== null) return invalid(settled, result.blockReason);
  const errors = descriptor.validate(result.state);
  if (errors.length > 0) return invalid(settled, "invalid-command");
  const modules = applyPatches(
    registry,
    { ...settled.modules, [descriptor.id]: result.state },
    result.patches ?? {},
  );
  return { state: { ...settled, sequence: envelope.sequence, modules }, blockReason: null, facts: result.facts };
}

function cloneValue(value: unknown): unknown {
  if (value instanceof Decimal) return new Decimal(value.toString());
  if (Array.isArray(value)) return value.map(cloneValue);
  if (typeof value === "object" && value !== null) {
    const clone: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value)) clone[key] = cloneValue(entry);
    return clone;
  }
  return value;
}

export function snapshot(state: HostState): HostState {
  return cloneValue(state) as HostState;
}

export function restore(registry: Registry, saved: HostState): HostState {
  if (!Number.isInteger(saved.sequence) || saved.sequence < 0) throw new Error("invalid sequence");
  if (!Number.isInteger(saved.nowMs) || saved.nowMs < 0) throw new Error("invalid time");
  if (!Number.isInteger(saved.remainderMs) || saved.remainderMs < 0 || saved.remainderMs >= TICK_MS) {
    throw new Error("invalid remainder");
  }
  const ids = new Set(registry.modules.map((module) => module.id));
  for (const id of Object.keys(saved.modules)) {
    if (!ids.has(id)) throw new Error(`unknown module ${id} in snapshot`);
  }
  const modules: Record<string, unknown> = {};
  for (const descriptor of registry.modules) {
    if (!(descriptor.id in saved.modules)) throw new Error(`missing module ${descriptor.id} in snapshot`);
    const slice = saved.modules[descriptor.id];
    const errors = descriptor.validate(slice);
    if (errors.length > 0) throw new Error(`invalid snapshot ${descriptor.id}: ${errors.join(", ")}`);
    modules[descriptor.id] = slice;
  }
  return cloneValue({ sequence: saved.sequence, nowMs: saved.nowMs, remainderMs: saved.remainderMs, modules }) as HostState;
}
