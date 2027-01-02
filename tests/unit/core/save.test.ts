import { beforeEach, describe, expect, it, vi } from "vitest";
import { CORE_SAVE_KEY, loadCoreProfile, resetCoreProfile, saveCoreProfile } from "../../../src/core/save";
import { createFreshProfile, type CoreProfileState } from "../../../src/core/state";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

function midGameProfile(): CoreProfileState {
  const state = createFreshProfile(4242);
  return {
    ...state,
    elapsedMs: 987_654,
    ticks: 17,
    rngState: 2_981_123,
    inventory: [
      { itemId: "vanilla:dirt", count: "1.5e3" },
      { itemId: "vanilla:cobblestone", count: "64", durability: "250.5" },
    ],
    settings: { sound: true, autosaveMs: 30_000 },
  };
}

describe("core save round-trip", () => {
  it("save then load restores profile state exactly", () => {
    const state = midGameProfile();
    expect(saveCoreProfile(state)).toBe(true);
    expect(loadCoreProfile(7)).toEqual(state);
  });

  it("authored stacks with durability round-trip exactly", () => {
    const state: CoreProfileState = {
      ...createFreshProfile(7),
      inventory: [
        { itemId: "vanilla:dirt", count: "64" },
        { itemId: "vanilla:dirt", count: "6" },
        { itemId: "vanilla:ender-pearl", count: "16" },
        { itemId: "vanilla:wooden-pickaxe", count: "1", durability: "59" },
      ],
    };
    expect(saveCoreProfile(state)).toBe(true);
    expect(loadCoreProfile(7)).toEqual(state);
  });

  it("a fresh machine starts a fresh profile with no save present", () => {
    const state = loadCoreProfile(77);
    expect(state.seed).toBe(77);
    expect(state.elapsedMs).toBe(0);
    expect(state.ticks).toBe(0);
    expect(state.inventory).toEqual([]);
  });

  it("corrupt JSON loads as a fresh profile with a console warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(CORE_SAVE_KEY, "{not json");
    const state = loadCoreProfile(77);
    expect(state.seed).toBe(77);
    expect(warn).toHaveBeenCalled();
  });

  it("old-format saves (coal v21 shape) load as a fresh profile with a console warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    localStorage.setItem(CORE_SAVE_KEY, JSON.stringify({ version: 21, state: { mine: {} } }));
    const state = loadCoreProfile(77);
    expect(state.seed).toBe(77);
    expect(warn).toHaveBeenCalled();
  });

  it("unknown core format version loads as a fresh profile", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const state = midGameProfile();
    localStorage.setItem(
      CORE_SAVE_KEY,
      JSON.stringify({ format: "core-profile", version: 99, checksum: "x", payload: state }),
    );
    expect(loadCoreProfile(77).seed).toBe(77);
    expect(warn).toHaveBeenCalled();
  });

  it("a torn or tampered payload fails the checksum and loads fresh", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const state = midGameProfile();
    saveCoreProfile(state);
    const envelope = JSON.parse(localStorage.getItem(CORE_SAVE_KEY) ?? "{}");
    envelope.payload.ticks = 999;
    localStorage.setItem(CORE_SAVE_KEY, JSON.stringify(envelope));
    const loaded = loadCoreProfile(77);
    expect(loaded.seed).toBe(77);
    expect(loaded.ticks).toBe(0);
    expect(warn).toHaveBeenCalled();
  });

  it("a payload with malformed decimal counts loads fresh", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const state = midGameProfile();
    const payload = { ...state, inventory: [{ itemId: "vanilla:dirt", count: "not-a-decimal" }] };
    localStorage.setItem(
      CORE_SAVE_KEY,
      JSON.stringify({
        format: "core-profile",
        version: 1,
        checksum: checksumOfPayload(payload),
        payload,
      }),
    );
    expect(loadCoreProfile(77).seed).toBe(77);
    expect(warn).toHaveBeenCalled();
  });

  it("reset removes the saved profile", () => {
    saveCoreProfile(midGameProfile());
    resetCoreProfile();
    expect(localStorage.getItem(CORE_SAVE_KEY)).toBeNull();
  });
});

function checksumOfPayload(payload: unknown): string {
  let hash = 0x811c9dc5;
  const text = JSON.stringify(payload);
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16);
}