export const HOST_API_VERSION = "1.0.0";

export interface ModuleContext {
  nowMs: number;
  modules: Record<string, unknown>;
}

export interface ModuleTransition {
  state: unknown;
  patches?: Record<string, unknown>;
  blockReason: string | null;
  facts: string[];
}

export type PhaseHandler = (state: unknown, context: ModuleContext) => ModuleTransition;

export interface ModuleDescriptor {
  id: string;
  release: string;
  hostApi: string;
  stateVersion: number;
  requires: Record<string, string>;
  optional: Record<string, string>;
  packs: readonly string[];
  commandSchemas: Record<string, (command: unknown) => boolean>;
  phases: readonly PhaseHandler[];
  init(nowMs: number): unknown;
  migrateOne(raw: unknown, fromVersion: number, nowMs: number): unknown;
  validate(state: unknown): string[];
  project(state: unknown): unknown;
  handleCommand(state: unknown, command: unknown, context: ModuleContext): ModuleTransition;
}

export interface Registry {
  hostApi: string;
  modules: readonly ModuleDescriptor[];
}

interface Semver {
  major: number;
  minor: number;
  patch: number;
}

const ID_PATTERN = /^[a-z][a-z0-9-]*$/;

function parseSemver(value: string): Semver | null {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value);
  if (match === null) return null;
  return { major: Number(match[1]), minor: Number(match[2]), patch: Number(match[3]) };
}

function compare(a: Semver, b: Semver): number {
  if (a.major !== b.major) return a.major - b.major;
  if (a.minor !== b.minor) return a.minor - b.minor;
  return a.patch - b.patch;
}

export function satisfies(version: string, range: string): boolean {
  if (range === "*") return parseSemver(version) !== null;
  if (range.startsWith("^")) {
    const base = parseSemver(range.slice(1));
    const current = parseSemver(version);
    return base !== null && current !== null && current.major === base.major && compare(current, base) >= 0;
  }
  return version === range;
}

export function createRegistry(descriptors: readonly ModuleDescriptor[]): Registry {
  const byId = new Map<string, ModuleDescriptor>();
  for (const descriptor of descriptors) {
    if (!ID_PATTERN.test(descriptor.id)) throw new Error(`invalid module id ${descriptor.id}`);
    if (byId.has(descriptor.id)) throw new Error(`duplicate registration ${descriptor.id}`);
    if (parseSemver(descriptor.release) === null) throw new Error(`invalid release ${descriptor.release}`);
    if (!satisfies(HOST_API_VERSION, descriptor.hostApi)) {
      throw new Error(`incompatible host api ${descriptor.hostApi}`);
    }
    if (!Number.isInteger(descriptor.stateVersion) || descriptor.stateVersion < 1) {
      throw new Error(`invalid stateVersion ${descriptor.stateVersion}`);
    }
    byId.set(descriptor.id, descriptor);
  }
  const dependencies = new Map<string, Set<string>>();
  for (const descriptor of descriptors) {
    const edges = new Set<string>();
    for (const [target, range] of Object.entries(descriptor.requires)) {
      const provider = byId.get(target);
      if (provider === undefined) throw new Error(`missing requirement ${target} for ${descriptor.id}`);
      if (!satisfies(provider.release, range)) {
        throw new Error(`incompatible requirement ${target}@${range} for ${descriptor.id}`);
      }
      edges.add(target);
    }
    for (const [target, range] of Object.entries(descriptor.optional)) {
      const provider = byId.get(target);
      if (provider === undefined) continue;
      if (!satisfies(provider.release, range)) {
        throw new Error(`incompatible optional ${target}@${range} for ${descriptor.id}`);
      }
      edges.add(target);
    }
    dependencies.set(descriptor.id, edges);
  }
  const remaining = new Set(byId.keys());
  const ordered: ModuleDescriptor[] = [];
  while (remaining.size > 0) {
    const ready = [...remaining]
      .filter((id) => {
        const edges = dependencies.get(id) ?? new Set<string>();
        return [...edges].every((edge) => !remaining.has(edge));
      })
      .sort();
    if (ready.length === 0) throw new Error("module dependency cycle");
    const id = ready[0];
    ordered.push(byId.get(id) as ModuleDescriptor);
    remaining.delete(id);
  }
  return Object.freeze({ hostApi: HOST_API_VERSION, modules: Object.freeze(ordered) });
}
