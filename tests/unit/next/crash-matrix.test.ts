import { describe, expect, it } from "vitest";
import { steamCatalog } from "../../../src/content/steam/catalog";
import { d } from "../../../src/engine/next/decimal";
import { dispatch, type HostState } from "../../../src/engine/next/host";
import { legacyModule, stockModule, steamModule } from "../../../src/engine/next/builtins";
import { createRegistry } from "../../../src/engine/next/registry";
import type { SteamState } from "../../../src/engine/next/modules/steam/model";
import {
  createMemoryStorage,
  createPersistenceSession,
  type CommitVerdict,
  type SaveStorage,
  type SessionOptions,
} from "../../../src/state/persistence";

const registry = createRegistry([stockModule, steamModule, legacyModule]);
const key = "profile-alpha";

interface Faults {
  readThrows: boolean;
  commitThrows: boolean;
  verdict: CommitVerdict | null;
}

function faulty(inner: SaveStorage, faults: Faults): SaveStorage {
  return {
    async read(storageKey: string): Promise<string | null> {
      if (faults.readThrows) throw new Error("storage denied");
      return inner.read(storageKey);
    },
    async commitIfRevision(storageKey: string, expectedRevision: number, value: string) {
      if (faults.commitThrows) throw new Error("quota exceeded");
      if (faults.verdict !== null) return faults.verdict;
      return inner.commitIfRevision(storageKey, expectedRevision, value);
    },
  };
}

interface Matrix {
  storage: ReturnType<typeof createMemoryStorage>;
  faults: Faults;
  session: ReturnType<typeof createPersistenceSession>;
  clock: { nowMs: number };
  setClock(nowMs: number): void;
}

function matrix(options: Partial<SessionOptions> = {}): Matrix {
  const storage = createMemoryStorage();
  const faults: Faults = { readThrows: false, commitThrows: false, verdict: null };
  const clock = { nowMs: 0 };
  const session = createPersistenceSession({
    storage: faulty(storage, faults),
    key,
    profileId: "alpha",
    registry,
    catalog: steamCatalog,
    now: () => clock.nowMs,
    ...options,
  });
  return {
    storage,
    faults,
    session,
    clock,
    setClock(nowMs: number) {
      clock.nowMs = nowMs;
    },
  };
}

function adjustWood(state: HostState, nowMs: number, sequence: number): HostState {
  const transition = dispatch(state, registry, {
    module: "steam",
    command: { kind: "adjust", gain: { wood: d(1) }, spend: {}, nowMs },
    nowMs,
    sequence,
  });
  if (transition.blockReason !== null) throw new Error(`blocked: ${transition.blockReason}`);
  return transition.state;
}

function woodOf(state: HostState): string {
  return ((state.modules.steam as SteamState).inventory.wood ?? d(0)).toString();
}

describe("crash matrix", () => {
  it("protects the source when the snapshot read fails before anything else", async () => {
    const run = matrix();
    run.faults.readThrows = true;
    const failed = await run.session.load();
    expect(failed).toMatchObject({ ok: false, reason: "storage read failed", raw: null });
    run.faults.readThrows = false;
    const recovered = await run.session.load();
    expect(recovered.ok).toBe(true);
    if (recovered.ok) expect(recovered.fresh).toBe(true);
  });

  it("protects damaged bytes found after the snapshot read", async () => {
    const run = matrix();
    run.storage.write(key, "{not json");
    const loaded = await run.session.load();
    expect(loaded).toMatchObject({ ok: false, reason: "invalid payload" });
    if (!loaded.ok) expect(loaded.raw).toBe("{not json");
    expect(run.storage.records()[key]).toBe("{not json");
  });

  it("protects the source when conversion of a module payload fails", async () => {
    const run = matrix();
    run.setClock(1000);
    const loaded = await run.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    await run.session.commit(loaded.state, []);
    const record = run.storage.records()[key];
    const envelope = JSON.parse(record) as {
      modules: Record<string, { stateVersion: number; payload: Record<string, unknown> }>;
    };
    const payload = envelope.modules.steam?.payload;
    if (payload === undefined) throw new Error("missing steam payload");
    payload.inventory = { coal: "abc" };
    const bytes = JSON.stringify(envelope);
    run.storage.write(key, bytes);
    const rival = createPersistenceSession({
      storage: run.storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 2000,
    });
    const converted = await rival.load();
    expect(converted.ok).toBe(false);
    if (!converted.ok) {
      expect(converted.reason).toContain("inventory");
      expect(converted.raw).toBe(bytes);
    }
    expect(run.storage.records()[key]).toBe(bytes);
  });

  it("retries the unchanged source after a failed pointer swap and settles exactly once", async () => {
    const run = matrix();
    run.setClock(1000);
    const loaded = await run.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const played = adjustWood(loaded.state, 1000, 1);
    run.faults.verdict = "denied";
    const denied = await run.session.commit(played, []);
    expect(denied).toMatchObject({ ok: false, reason: "storage-denied" });
    expect(run.storage.records()[key]).toBeUndefined();
    run.faults.verdict = null;
    const retried = await run.session.commit(played, []);
    expect(retried).toEqual({ ok: true, revision: 1, duplicate: false });
    const rival = createPersistenceSession({
      storage: run.storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 1000,
    });
    const reloaded = await rival.load();
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(woodOf(reloaded.state)).toBe("1");
    expect(reloaded.state.sequence).toBe(1);
  });

  it("reports the commit even when the notification fails and keeps the chain writable", async () => {
    let notifications = 0;
    const run = matrix({
      onCommitted: () => {
        notifications += 1;
        if (notifications === 1) throw new Error("notification failed");
      },
    });
    run.setClock(1000);
    const loaded = await run.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const first = await run.session.commit(loaded.state, []);
    expect(first).toEqual({ ok: true, revision: 1, duplicate: false });
    expect(notifications).toBe(1);
    expect(run.session.current()?.revision).toBe(1);
    run.setClock(2000);
    const advanced = dispatch(loaded.state, registry, {
      module: "steam",
      command: { kind: "adjust", gain: { wood: d(1) }, spend: {}, nowMs: 2000 },
      nowMs: 2000,
      sequence: 2,
    }).state;
    const second = await run.session.commit(advanced, []);
    expect(second).toEqual({ ok: true, revision: 2, duplicate: false });
    expect(notifications).toBe(2);
  });

  it("resumes only the successor after a crash following the commit", async () => {
    const first = matrix();
    first.setClock(1000);
    const loaded = await first.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const played = adjustWood(loaded.state, 1000, 1);
    await first.session.commit(played, []);

    const resumed = createPersistenceSession({
      storage: first.storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 2000,
    });
    const reloaded = await resumed.load();
    expect(reloaded.ok).toBe(true);
    if (!reloaded.ok) return;
    expect(woodOf(reloaded.state)).toBe("1");
    const replay = await resumed.commit(reloaded.state, []);
    expect(replay).toMatchObject({ ok: true, duplicate: true, revision: 1 });
    const next = adjustWood(reloaded.state, 2000, 2);
    expect(woodOf(next)).toBe("2");
    const committed = await resumed.commit(next, []);
    expect(committed).toEqual({ ok: true, revision: 2, duplicate: false });
  });

  it("treats a storage throw on commit as denial without durable progress", async () => {
    const run = matrix();
    run.setClock(1000);
    const loaded = await run.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    run.faults.commitThrows = true;
    const failed = await run.session.commit(loaded.state, []);
    expect(failed).toMatchObject({ ok: false, reason: "storage-denied" });
    expect(run.session.current()).toBeNull();
    expect(run.storage.records()[key]).toBeUndefined();
    run.faults.commitThrows = false;
    const recovered = await run.session.commit(loaded.state, []);
    expect(recovered.ok).toBe(true);
  });

  it("blocks the stale writer from overwriting the committed generation", async () => {
    const storage = createMemoryStorage();
    const first = createPersistenceSession({
      storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 1000,
    });
    const second = createPersistenceSession({
      storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 1000,
    });
    const firstLoad = await first.load();
    if (!firstLoad.ok) throw new Error(firstLoad.reason);
    const secondLoad = await second.load();
    if (!secondLoad.ok) throw new Error(secondLoad.reason);
    const winner = adjustWood(firstLoad.state, 1000, 1);
    await first.commit(winner, []);
    const bytes = storage.records()[key];
    const stale = adjustWood(secondLoad.state, 1000, 1);
    const rejected = await second.commit(stale, []);
    expect(rejected).toMatchObject({ ok: false, reason: "stale-writer" });
    expect(storage.records()[key]).toBe(bytes);
    expect(woodOf(winner)).toBe("1");
  });

  it("deduplicates a replayed command after a reload", async () => {
    const first = matrix();
    first.setClock(1000);
    const loaded = await first.session.load();
    if (!loaded.ok) throw new Error(loaded.reason);
    const played = adjustWood(loaded.state, 1000, 1);
    await first.session.commit(played, []);
    const bytes = first.storage.records()[key];

    const resumed = createPersistenceSession({
      storage: first.storage,
      key,
      profileId: "alpha",
      registry,
      catalog: steamCatalog,
      now: () => 1000,
    });
    const reloaded = await resumed.load();
    if (!reloaded.ok) throw new Error(reloaded.reason);
    const replay = await resumed.commit(reloaded.state, []);
    expect(replay).toEqual({ ok: true, revision: 1, duplicate: true });
    expect(first.storage.records()[key]).toBe(bytes);
    expect(woodOf(reloaded.state)).toBe("1");
  });
});