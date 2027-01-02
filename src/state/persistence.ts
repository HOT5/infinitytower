import type { SteamCatalog } from "../content/steam/catalog";
import { digest } from "../engine/next/codecs/digest";
import { decodeOuterSave, encodeOuterSave, type OuterSaveV1, type SaveJob } from "../engine/next/codecs/envelope";
import { moduleCodecs } from "../engine/next/codecs/payloads";
import { createHost, restore, type HostState } from "../engine/next/host";
import type { RngState } from "../engine/next/model";
import type { Registry } from "../engine/next/registry";

export const NEXT_SAVE_DB_NAME = "infinity-tower-next";
export const NEXT_SAVE_STORE_NAME = "saves";

export type CommitVerdict = "committed" | "stale" | "denied";

export interface SaveStorage {
  read(key: string): Promise<string | null>;
  commitIfRevision(key: string, expectedRevision: number, value: string): Promise<CommitVerdict>;
}

export function createMemoryStorage(initial: Record<string, string> = {}): SaveStorage & {
  records: () => Record<string, string>;
  write: (key: string, value: string) => void;
} {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    records: () => Object.fromEntries(store),
    write(key: string, value: string) {
      store.set(key, value);
    },
    async read(key: string) {
      return store.get(key) ?? null;
    },
    async commitIfRevision(key: string, expectedRevision: number, value: string): Promise<CommitVerdict> {
      const current = store.get(key);
      if (current === undefined) {
        if (expectedRevision !== 0) return "stale";
        store.set(key, value);
        return "committed";
      }
      let revision = Number.NaN;
      try {
        revision = (JSON.parse(current) as { revision?: unknown }).revision as number;
      } catch {
        revision = Number.NaN;
      }
      if (typeof revision !== "number" || !Number.isFinite(revision) || revision !== expectedRevision) {
        return "stale";
      }
      store.set(key, value);
      return "committed";
    },
  };
}

export function createIndexedDbStorage(
  dbName: string = NEXT_SAVE_DB_NAME,
  storeName: string = NEXT_SAVE_STORE_NAME,
): SaveStorage {
  let dbPromise: Promise<IDBDatabase> | null = null;
  function open(): Promise<IDBDatabase> {
    if (dbPromise !== null) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(storeName)) db.createObjectStore(storeName);
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    return dbPromise;
  }
  return {
    async read(key: string): Promise<string | null> {
      const db = await open();
      return new Promise((resolve, reject) => {
        const request = db.transaction(storeName, "readonly").objectStore(storeName).get(key);
        request.onsuccess = () => resolve(typeof request.result === "string" ? request.result : null);
        request.onerror = () => reject(request.error);
      });
    },
    commitIfRevision(key: string, expectedRevision: number, value: string): Promise<CommitVerdict> {
      return open().then(
        (db) =>
          new Promise<CommitVerdict>((resolve) => {
            const transaction = db.transaction(storeName, "readwrite");
            const store = transaction.objectStore(storeName);
            let settled = false;
            const finish = (verdict: CommitVerdict) => {
              if (settled) return;
              settled = true;
              resolve(verdict);
            };
            transaction.onabort = () => finish("denied");
            const request = store.get(key);
            request.onerror = () => finish("denied");
            request.onsuccess = () => {
              const current = request.result;
              if (current === undefined) {
                if (expectedRevision !== 0) {
                  finish("stale");
                  return;
                }
                const fresh = store.put(value, key);
                fresh.onsuccess = () => finish("committed");
                fresh.onerror = () => finish("denied");
                return;
              }
              let revision = Number.NaN;
              try {
                revision = (JSON.parse(String(current)) as { revision?: unknown }).revision as number;
              } catch {
                revision = Number.NaN;
              }
              if (typeof revision !== "number" || !Number.isFinite(revision) || revision !== expectedRevision) {
                finish("stale");
                return;
              }
              const put = store.put(value, key);
              put.onsuccess = () => finish("committed");
              put.onerror = () => finish("denied");
            };
          }),
      );
    },
  };
}

export interface SessionOptions {
  storage: SaveStorage;
  key: string;
  profileId: string;
  registry: Registry;
  catalog: SteamCatalog;
  now: () => number;
  onCommitted?: (revision: number) => void;
}

export type LoadOutcome =
  | { ok: true; state: HostState; fresh: boolean }
  | { ok: false; reason: string; raw: string | null };

export type CommitOutcome =
  | { ok: true; revision: number; duplicate: boolean }
  | { ok: false; reason: string; exportable: string | null };

export interface VolatileState {
  state: HostState;
  warning: string | null;
}

export interface PersistenceSession {
  load(): Promise<LoadOutcome>;
  commit(hostState: HostState, jobs: readonly SaveJob[]): Promise<CommitOutcome>;
  current(): OuterSaveV1 | null;
  volatile(): VolatileState | null;
}

function collectRng(modules: Record<string, unknown>): Record<string, RngState> {
  const rng: Record<string, RngState> = {};
  for (const [domain, slice] of Object.entries(modules)) {
    if (typeof slice !== "object" || slice === null) continue;
    const candidate = (slice as { rng?: unknown }).rng;
    if (
      typeof candidate === "object" &&
      candidate !== null &&
      typeof (candidate as RngState).seed === "string" &&
      Number.isInteger((candidate as RngState).counter) &&
      (candidate as RngState).counter >= 0
    ) {
      rng[domain] = { seed: (candidate as RngState).seed, counter: (candidate as RngState).counter };
    }
  }
  return rng;
}

export function createPersistenceSession(options: SessionOptions): PersistenceSession {
  let current: OuterSaveV1 | null = null;
  let lastRaw: string | null = null;
  let volatileState: HostState | null = null;
  let warning: string | null = null;

  async function load(): Promise<LoadOutcome> {
    let raw: string | null;
    try {
      raw = await options.storage.read(options.key);
    } catch {
      return { ok: false, reason: "storage read failed", raw: null };
    }
    if (raw === null) {
      current = null;
      lastRaw = null;
      return { ok: true, state: createHost(options.registry, options.now()), fresh: true };
    }
    lastRaw = raw;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return { ok: false, reason: "invalid payload", raw };
    }
    const decoded = decodeOuterSave(parsed, options.catalog.digest);
    if (!decoded.ok) return { ok: false, reason: decoded.reason, raw };
    const envelope = decoded.value;
    try {
      const known = new Set(options.registry.modules.map((descriptor) => descriptor.id));
      for (const moduleId of Object.keys(envelope.modules)) {
        if (!known.has(moduleId)) throw new Error(`unknown module ${moduleId}`);
      }
      const modules: Record<string, unknown> = {};
      for (const descriptor of options.registry.modules) {
        const record = envelope.modules[descriptor.id];
        if (record === undefined) throw new Error(`missing module ${descriptor.id}`);
        const codec = moduleCodecs[descriptor.id];
        if (codec === undefined) throw new Error(`no codec for module ${descriptor.id}`);
        if (record.stateVersion !== descriptor.stateVersion) {
          throw new Error(`unsupported state version ${record.stateVersion} for ${descriptor.id}`);
        }
        modules[descriptor.id] = codec.decode(record.payload, options.catalog);
      }
      const state = restore(options.registry, {
        sequence: envelope.sequence,
        nowMs: envelope.committedMs,
        remainderMs: envelope.remainderMs,
        modules,
      });
      current = envelope;
      return { ok: true, state, fresh: false };
    } catch (err) {
      return { ok: false, reason: err instanceof Error ? err.message : String(err), raw };
    }
  }

  async function commit(hostState: HostState, jobs: readonly SaveJob[]): Promise<CommitOutcome> {
    volatileState = hostState;
    if (current !== null && hostState.sequence <= current.sequence && hostState.nowMs <= current.committedMs) {
      warning = null;
      return { ok: true, revision: current.revision, duplicate: true };
    }
    const nowMs = options.now();
    const parentRevision = current?.revision ?? 0;
    let envelope: OuterSaveV1;
    let exportable: string;
    try {
      const modules: Record<string, { stateVersion: number; payload: unknown }> = {};
      for (const descriptor of options.registry.modules) {
        const codec = moduleCodecs[descriptor.id];
        if (codec === undefined) throw new Error(`no codec for module ${descriptor.id}`);
        modules[descriptor.id] = {
          stateVersion: descriptor.stateVersion,
          payload: codec.encode(hostState.modules[descriptor.id]),
        };
      }
      envelope = encodeOuterSave({
        profileId: options.profileId,
        nowMs,
        remainderMs: hostState.remainderMs,
        sequence: hostState.sequence,
        parentRevision,
        sourceDigest: digest(lastRaw ?? ""),
        catalogDigest: options.catalog.digest,
        rng: collectRng(hostState.modules),
        jobs,
        modules,
      });
      exportable = JSON.stringify(envelope);
    } catch (err) {
      warning = err instanceof Error ? err.message : String(err);
      return { ok: false, reason: warning, exportable: null };
    }
    let verdict: CommitVerdict;
    try {
      verdict = await options.storage.commitIfRevision(options.key, parentRevision, exportable);
    } catch {
      verdict = "denied";
    }
    if (verdict === "stale") {
      warning = "stale writer";
      return { ok: false, reason: "stale-writer", exportable };
    }
    if (verdict === "denied") {
      warning = "storage denied";
      return { ok: false, reason: "storage-denied", exportable };
    }
    current = envelope;
    lastRaw = exportable;
    warning = null;
    if (options.onCommitted !== undefined) {
      try {
        options.onCommitted(envelope.revision);
      } catch {
        warning = "notification failed";
      }
    }
    return { ok: true, revision: envelope.revision, duplicate: false };
  }

  return {
    load,
    commit,
    current: () => current,
    volatile: () => (volatileState === null ? null : { state: volatileState, warning }),
  };
}