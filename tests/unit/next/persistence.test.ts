import { describe, expect, it } from "vitest";
import { steamCatalog } from "../../../src/content/steam/catalog";
import { digest } from "../../../src/engine/next/codecs/digest";
import type { SaveJob } from "../../../src/engine/next/codecs/envelope";
import { advanceHost } from "../../../src/engine/next/host";
import { legacyModule, stockModule, steamModule } from "../../../src/engine/next/builtins";
import { createRegistry } from "../../../src/engine/next/registry";
import {
  createMemoryStorage,
  createPersistenceSession,
  type CommitVerdict,
  type SaveStorage,
  type SessionOptions,
} from "../../../src/state/persistence";

const registry = createRegistry([stockModule, steamModule, legacyModule]);
const key = "profile-alpha";

interface Harness {
  storage: ReturnType<typeof createMemoryStorage>;
  session: ReturnType<typeof createPersistenceSession>;
  notifications: number[];
  clock: { nowMs: number };
  setClock(nowMs: number): void;
}

function harness(overrides: Partial<SessionOptions> = {}): Harness {
  const storage = createMemoryStorage();
  const notifications: number[] = [];
  const clock = { nowMs: 0 };
  const session = createPersistenceSession({
    storage,
    key,
    profileId: "alpha",
    registry,
    catalog: steamCatalog,
    now: () => clock.nowMs,
    onCommitted: (revision) => {
      notifications.push(revision);
    },
    ...overrides,
  });
  return {
    storage,
    session,
    notifications,
    clock,
    setClock(nowMs: number) {
      clock.nowMs = nowMs;
    },
  };
}

function baseOptions(storage: SaveStorage, nowMs: number): SessionOptions {
  return {
    storage,
    key,
    profileId: "alpha",
    registry,
    catalog: steamCatalog,
    now: () => nowMs,
  };
}

describe("persistence session lifecycle", () => {
  it("starts fresh with no stored generation", async () => {
    const { session, setClock } = harness();
    setClock(1000);
    const loaded = await session.load();
    expect(loaded.ok).toBe(true);
    if (!loaded.ok) return;
    expect(loaded.fresh).toBe(true);
    expect(loaded.state.sequence).toBe(0);
    expect(loaded.state.nowMs).toBe(1000);
    expect(session.current()).toBeNull();
  });

  it("commits revision one, notifies once and records the source digest", async () => {
    const { session, storage, notifications, setClock } = harness();
    setClock(1000);
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const committed = await session.commit(loaded.state, []);
    expect(committed).toEqual({ ok: true, revision: 1, duplicate: false });
    expect(notifications).toEqual([1]);
    const record = storage.records()[key];
    expect(record).toBeDefined();
    const envelope = JSON.parse(record) as { revision: number; sourceDigest: string; committedMs: number };
    expect(envelope.revision).toBe(1);
    expect(envelope.committedMs).toBe(1000);
    expect(envelope.sourceDigest).toBe(digest(""));
    expect(session.current()?.revision).toBe(1);
  });

  it("restores the committed generation on load", async () => {
    const first = harness();
    first.setClock(1000);
    const loaded = await first.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const advanced = advanceHost(loaded.state, registry, 2000);
    first.setClock(2000);
    const committed = await first.session.commit(advanced, []);
    expect(committed.ok).toBe(true);

    const second = harness({ storage: first.storage });
    const reloaded = await second.session.load();
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(reloaded.fresh).toBe(false);
    expect(reloaded.state).toEqual(advanced);
    expect(second.session.current()?.revision).toBe(1);
  });

  it("deduplicates a replayed sequence without writing or notifying", async () => {
    const { session, storage, notifications, setClock } = harness();
    setClock(1000);
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await session.commit(loaded.state, []);
    const before = storage.records()[key];
    const replay = await session.commit(loaded.state, []);
    expect(replay).toEqual({ ok: true, revision: 1, duplicate: true });
    expect(storage.records()[key]).toBe(before);
    expect(notifications).toEqual([1]);
  });

  it("rejects a stale writer and preserves the winner's bytes", async () => {
    const storage = createMemoryStorage();
    const first = createPersistenceSession(baseOptions(storage, 1000));
    const second = createPersistenceSession(baseOptions(storage, 1000));
    const firstLoad = await first.load();
    if (!firstLoad.ok) throw new Error(firstLoad.reason);
    const secondLoad = await second.load();
    if (!secondLoad.ok) throw new Error(secondLoad.reason);
    const firstCommit = await first.commit(firstLoad.state, []);
    expect(firstCommit.ok).toBe(true);
    const winnerBytes = storage.records()[key];
    const secondCommit = await second.commit(secondLoad.state, []);
    expect(secondCommit).toMatchObject({ ok: false, reason: "stale-writer" });
    expect(storage.records()[key]).toBe(winnerBytes);
  });

  it("keeps the previous generation and reports exportable state when storage denies", async () => {
    const inner = createMemoryStorage();
    let verdict: CommitVerdict | null = "denied";
    const storage: SaveStorage = {
      read: (storageKey) => inner.read(storageKey),
      commitIfRevision: (storageKey, expectedRevision, value) =>
        verdict === null ? inner.commitIfRevision(storageKey, expectedRevision, value) : Promise.resolve(verdict),
    };
    const { session, notifications } = harness({ storage });
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const denied = await session.commit(loaded.state, []);
    expect(denied).toMatchObject({ ok: false, reason: "storage-denied" });
    if (!denied.ok) {
      expect(denied.exportable).not.toBeNull();
      const parsed = JSON.parse(denied.exportable ?? "{}") as { revision: number };
      expect(parsed.revision).toBe(1);
    }
    expect(notifications).toEqual([]);
    expect(session.volatile()?.warning).toBe("storage denied");
    expect(session.current()).toBeNull();

    verdict = null;
    const recovered = await session.commit(loaded.state, []);
    expect(recovered).toEqual({ ok: true, revision: 1, duplicate: false });
    expect(session.volatile()?.warning).toBeNull();
  });

  it("protects unreadable, corrupt and mismatched sources", async () => {
    const unreadable: SaveStorage = {
      read: () => Promise.reject(new Error("storage denied")),
      commitIfRevision: () => Promise.resolve("committed"),
    };
    const deniedLoad = await createPersistenceSession(baseOptions(unreadable, 0)).load();
    expect(deniedLoad).toMatchObject({ ok: false, reason: "storage read failed", raw: null });

    const corruptStorage = createMemoryStorage({ [key]: "{not json" });
    const corrupt = await createPersistenceSession(baseOptions(corruptStorage, 0)).load();
    expect(corrupt).toMatchObject({ ok: false, reason: "invalid payload" });
    if (!corrupt.ok) expect(corrupt.raw).toBe("{not json");
    expect(corruptStorage.records()[key]).toBe("{not json");

    const mismatched = harness({ catalog: { ...steamCatalog, digest: "other" } });
    const loaded = await mismatched.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await mismatched.session.commit(loaded.state, []);
    const rival = harness({ storage: mismatched.storage });
    const rivalLoad = await rival.session.load();
    expect(rivalLoad).toMatchObject({ ok: false, reason: "catalog mismatch" });
  });

  it("protects future modules and preserves the raw bytes", async () => {
    const { session, storage, setClock } = harness();
    setClock(1000);
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await session.commit(loaded.state, []);
    const record = storage.records()[key];
    const envelope = JSON.parse(record) as Record<string, unknown>;
    const modules = envelope.modules as Record<string, unknown>;
    modules.vein = { stateVersion: 1, payload: {} };
    const bytes = JSON.stringify(envelope);
    storage.write(key, bytes);
    const rival = harness({ storage });
    const rivalLoad = await rival.session.load();
    expect(rivalLoad).toMatchObject({ ok: false, reason: "unknown module vein" });
    if (!rivalLoad.ok) expect(rivalLoad.raw).toBe(bytes);
  });

  it("round-trips jobs and per-domain rng through the envelope", async () => {
    const { session, setClock } = harness();
    const jobs: SaveJob[] = [{ id: "job-1", moduleId: "steam", sequence: 4 }];
    setClock(1000);
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await session.commit(loaded.state, jobs);
    const current = session.current();
    expect(current?.jobs).toEqual(jobs);
    expect(current?.rng.steam?.seed).toBe("steam-1000");
    expect(current?.rng.steam?.counter).toBe(0);
    expect(current?.rng.stock).toBeUndefined();
  });

  it("chains revisions and digests across commits", async () => {
    const { session, storage, notifications, setClock } = harness();
    setClock(1000);
    const loaded = await session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await session.commit(loaded.state, []);
    const firstBytes = storage.records()[key];
    setClock(2000);
    const advanced = advanceHost(loaded.state, registry, 2000);
    const second = await session.commit(advanced, []);
    expect(second).toEqual({ ok: true, revision: 2, duplicate: false });
    expect(notifications).toEqual([1, 2]);
    const envelope = JSON.parse(storage.records()[key]) as {
      revision: number;
      parentRevision: number;
      sourceDigest: string;
    };
    expect(envelope.revision).toBe(2);
    expect(envelope.parentRevision).toBe(1);
    expect(envelope.sourceDigest).toBe(digest(firstBytes));
  });
});