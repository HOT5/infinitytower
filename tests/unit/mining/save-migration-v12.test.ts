/**
 * Save migration v11→v12 tests (023).
 * Covers: migrateV11toV12 adds mine.backpackCapacity (starter default when
 * absent, preserved when valid), version bump, field preservation, wrong-version
 * guard, CURRENT_SAVE_VERSION is 13, and loadGame end-to-end on a v11 envelope.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { miningContent } from "../../../src/content/mining";
import { migrateV11toV12, migrate } from "../../../src/engine/save/migrate";
import { createInitialMiningState } from "../../../src/engine/state";
import { loadGame } from "../../../src/engine/save/storage";
import {
  SAVE_KEY,
  CURRENT_SAVE_VERSION,
  serialize,
  type RawEnvelope,
} from "../../../src/engine/save/schema";

const NOW = 1_700_000_000_000;
const starter = miningContent.tuning.backpackStarterCapacity.toString();

/** A fully-valid v11 envelope: current fresh state, serialized, minus the v12 field. */
function v11Envelope(): RawEnvelope {
  const fresh = createInitialMiningState(miningContent, NOW);
  const state = serialize(fresh) as unknown as Record<string, unknown>;
  const mine = state.mine as Record<string, unknown>;
  delete mine.backpackCapacity;
  return { version: 11, savedAt: NOW, state };
}

describe("CURRENT_SAVE_VERSION", () => {
  it("is 13", () => {
    expect(CURRENT_SAVE_VERSION).toBe(13);
  });
});

describe("migrateV11toV12", () => {
  it("bumps version from 11 to 12", () => {
    expect(migrateV11toV12(v11Envelope()).version).toBe(12);
  });

  it("adds the starter capacity default when absent", () => {
    const out = migrateV11toV12(v11Envelope());
    const mine = (out.state as unknown as { mine: Record<string, unknown> }).mine;
    expect(mine.backpackCapacity).toBe(starter);
  });

  it("preserves an existing valid capacity string", () => {
    const env = v11Envelope();
    (env.state.mine as Record<string, unknown>).backpackCapacity = "250";
    const out = migrateV11toV12(env);
    const mine = (out.state as unknown as { mine: Record<string, unknown> }).mine;
    expect(mine.backpackCapacity).toBe("250");
  });

  it("preserves all other mine + top-level fields", () => {
    const env = v11Envelope();
    const out = migrateV11toV12(env);
    const state = out.state as unknown as { mine: Record<string, unknown>; market: Record<string, unknown>; rng: Record<string, unknown> };
    const originalMine = env.state.mine as Record<string, unknown>;
    expect(state.mine.credits).toBe(originalMine.credits);
    expect(state.mine.inventory).toEqual(originalMine.inventory);
    expect(state.mine.ownedMiners).toEqual(originalMine.ownedMiners);
    expect(state.rng).toEqual(env.state.rng);
    expect(state.market).toEqual(env.state.market);
  });

  it("throws when called with the wrong version", () => {
    expect(() => migrateV11toV12({ ...v11Envelope(), version: 10 })).toThrow();
  });

  it("legacy over-capacity inventory is preserved, not truncated", () => {
    const env = v11Envelope();
    (env.state.mine as Record<string, unknown>).inventory = { copper: "500" };
    const out = migrateV11toV12(env);
    const mine = (out.state as unknown as { mine: Record<string, unknown> }).mine;
    expect((mine.inventory as Record<string, string>).copper).toBe("500");
  });
});

describe("migrate chain — v11 arrives at v13", () => {
  it("v11 walks the full chain to CURRENT_SAVE_VERSION", () => {
    const out = migrate(v11Envelope());
    expect(out.version).toBe(CURRENT_SAVE_VERSION);
  });

  it("v1 chain-collapses all the way to v13", () => {
    const v1: RawEnvelope = { version: 1, savedAt: NOW, state: {} };
    const out = migrate(v1);
    expect(out.version).toBe(CURRENT_SAVE_VERSION);
    const mine = (out.state as unknown as { mine: Record<string, unknown> }).mine;
    expect(mine.backpackCapacity).toBe(starter);
  });
});

describe("loadGame — v11 → v13 end-to-end", () => {
  beforeEach(() => localStorage.clear());

  it("loads a v11 envelope without capacity and lands on the starter default", () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(v11Envelope()));
    const state = loadGame(miningContent, NOW);
    expect(state.version).toBe(CURRENT_SAVE_VERSION);
    expect(state.mine.backpackCapacity.toString()).toBe(starter);
  });

  it("loads a v11 envelope with a purchased capacity and keeps it", () => {
    const env = v11Envelope();
    (env.state.mine as Record<string, unknown>).backpackCapacity = "400";
    localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    const state = loadGame(miningContent, NOW);
    expect(state.mine.backpackCapacity.toString()).toBe("400");
  });

  it("malformed capacity falls back to starter without throwing", () => {
    const env = v11Envelope();
    (env.state.mine as Record<string, unknown>).backpackCapacity = "not-a-decimal";
    localStorage.setItem(SAVE_KEY, JSON.stringify(env));
    const state = loadGame(miningContent, NOW);
    expect(state.mine.backpackCapacity.toString()).toBe(starter);
  });
});