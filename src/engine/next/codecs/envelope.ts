import type { RngState } from "../model";
import { isRecord, requireCount } from "../modules/steam/migrate";

export const OUTER_SAVE_VERSION = 1;

export interface ModulePayload {
  stateVersion: number;
  payload: unknown;
}

export interface SaveJob {
  id: string;
  moduleId: string;
  sequence: number;
}

export interface OuterSaveV1 {
  version: number;
  profileId: string;
  revision: number;
  parentRevision: number;
  sourceDigest: string;
  catalogDigest: string;
  remainderMs: number;
  sequence: number;
  committedMs: number;
  rng: Record<string, RngState>;
  jobs: SaveJob[];
  modules: Record<string, ModulePayload>;
}

export interface EncodeOuterSaveInput {
  profileId: string;
  nowMs: number;
  remainderMs: number;
  sequence: number;
  parentRevision: number;
  sourceDigest: string;
  catalogDigest: string;
  rng: Record<string, RngState>;
  jobs: readonly SaveJob[];
  modules: Record<string, ModulePayload>;
}

export type DecodeResult<T> = { ok: true; value: T } | { ok: false; reason: string };

export function encodeOuterSave(input: EncodeOuterSaveInput): OuterSaveV1 {
  return {
    version: OUTER_SAVE_VERSION,
    profileId: input.profileId,
    revision: input.parentRevision + 1,
    parentRevision: input.parentRevision,
    sourceDigest: input.sourceDigest,
    catalogDigest: input.catalogDigest,
    remainderMs: input.remainderMs,
    sequence: input.sequence,
    committedMs: input.nowMs,
    rng: { ...input.rng },
    jobs: [...input.jobs],
    modules: { ...input.modules },
  };
}

function parseRngRecord(raw: unknown): Record<string, RngState> {
  if (!isRecord(raw)) throw new Error("invalid rng record");
  const out: Record<string, RngState> = {};
  for (const [domain, value] of Object.entries(raw)) {
    if (domain === "__proto__" || domain === "constructor" || domain === "prototype") continue;
    if (!isRecord(value) || typeof value.seed !== "string") throw new Error(`invalid rng for ${domain}`);
    out[domain] = { seed: value.seed, counter: requireCount(value.counter, `rng.${domain}.counter`) };
  }
  return out;
}

function parseJobs(raw: unknown): SaveJob[] {
  if (!Array.isArray(raw)) throw new Error("invalid jobs");
  return raw.map((entry, index) => {
    if (!isRecord(entry) || typeof entry.id !== "string" || typeof entry.moduleId !== "string") {
      throw new Error(`invalid job at ${index}`);
    }
    return {
      id: entry.id,
      moduleId: entry.moduleId,
      sequence: requireCount(entry.sequence, `jobs[${index}].sequence`),
    };
  });
}

function parseModules(raw: unknown): Record<string, ModulePayload> {
  if (!isRecord(raw)) throw new Error("invalid modules");
  const out: Record<string, ModulePayload> = {};
  for (const [moduleId, value] of Object.entries(raw)) {
    if (moduleId === "__proto__" || moduleId === "constructor" || moduleId === "prototype") continue;
    if (!isRecord(value) || !("payload" in value)) throw new Error(`invalid payload for ${moduleId}`);
    out[moduleId] = { stateVersion: requireCount(value.stateVersion, `${moduleId}.stateVersion`), payload: value.payload };
  }
  return out;
}

export function decodeOuterSave(raw: unknown, expectedCatalogDigest: string): DecodeResult<OuterSaveV1> {
  try {
    if (!isRecord(raw)) throw new Error("envelope is not an object");
    if (raw.version !== OUTER_SAVE_VERSION) throw new Error(`unsupported envelope version ${String(raw.version)}`);
    if (typeof raw.profileId !== "string" || raw.profileId.length === 0) throw new Error("invalid profileId");
    const parentRevision = requireCount(raw.parentRevision, "parentRevision");
    const revision = requireCount(raw.revision, "revision");
    if (revision !== parentRevision + 1) throw new Error("revision does not follow parentRevision");
    if (typeof raw.sourceDigest !== "string") throw new Error("invalid sourceDigest");
    if (typeof raw.catalogDigest !== "string") throw new Error("invalid catalogDigest");
    if (raw.catalogDigest !== expectedCatalogDigest) throw new Error("catalog mismatch");
    const remainderMs = requireCount(raw.remainderMs, "remainderMs");
    if (remainderMs >= 1000) throw new Error("remainderMs must be < 1000");
    const sequence = requireCount(raw.sequence, "sequence");
    const committedMs = requireCount(raw.committedMs, "committedMs");
    return {
      ok: true,
      value: {
        version: OUTER_SAVE_VERSION,
        profileId: raw.profileId,
        revision,
        parentRevision,
        sourceDigest: raw.sourceDigest,
        catalogDigest: raw.catalogDigest,
        remainderMs,
        sequence,
        committedMs,
        rng: parseRngRecord(raw.rng),
        jobs: parseJobs(raw.jobs),
        modules: parseModules(raw.modules),
      },
    };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : String(err) };
  }
}