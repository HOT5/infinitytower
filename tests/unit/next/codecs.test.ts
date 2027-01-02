import { describe, expect, it } from "vitest";
import { steamContent } from "../../../src/content/steam";
import { steamCatalog } from "../../../src/content/steam/catalog";
import { serializeSteam, STEAM_SAVE_VERSION } from "../../../src/engine/save/schema";
import { resumeSteamSave } from "../../../src/engine/save/migrate";
import { d, ZERO } from "../../../src/engine/next/decimal";
import { digest, digestValue, stableText } from "../../../src/engine/next/codecs/digest";
import {
  decodeOuterSave,
  encodeOuterSave,
  OUTER_SAVE_VERSION,
  type SaveJob,
} from "../../../src/engine/next/codecs/envelope";
import {
  decodeStockPayload,
  decodeSteamPayload,
  encodeStockPayload,
  encodeSteamPayload,
} from "../../../src/engine/next/codecs/payloads";
import { createInitialSteamState } from "../../../src/engine/next/modules/steam/state";
import type { SteamState } from "../../../src/engine/next/modules/steam/model";
import { zeroStock } from "../../../src/engine/next/modules/stock/model";
import { runSteamWalkthrough } from "../steam/fixtures";

describe("next codec parity with the shipped serializer", () => {
  it("matches serializeSteam byte-for-byte on a mid-game state", () => {
    const state = runSteamWalkthrough(steamContent, 341000);
    const encoded = encodeSteamPayload(state as SteamState);
    expect(encoded).toEqual(serializeSteam(state));
  });

  it("matches the shipped reader on a saved mid-game state", () => {
    const state = runSteamWalkthrough(steamContent, 341000);
    const payload = encodeSteamPayload(state as SteamState);
    const resumed = resumeSteamSave(
      { version: STEAM_SAVE_VERSION, savedAt: 341000, state: payload },
      341000,
      steamContent,
    );
    expect(resumed.ok).toBe(true);
    if (!resumed.ok) return;
    expect(decodeSteamPayload(payload, steamCatalog)).toEqual(resumed.state);
  });

  it("round-trips a legacy record with exact Decimal strings", () => {
    const state: SteamState = {
      ...runSteamWalkthrough(steamContent, 140000) as SteamState,
      legacy: {
        enabled: true,
        generatorCount: 1,
        drillCounts: { coal: 1 },
        labCount: 1,
        science: d("5"),
        labSharePercent: 50,
        tapOreId: "copper",
        researchedIds: ["archiveResearch"],
        rng: { seed: "legacy-codec", counter: 3 },
      },
    };
    const payload = encodeSteamPayload(state);
    expect(payload).toEqual(serializeSteam(state));
    expect(payload.legacy?.science).toBe("5");
    const decoded = decodeSteamPayload(payload, steamCatalog);
    expect(decoded).toEqual(state);
    expect(decoded.legacy?.science.toString()).toBe("5");
  });

  it("round-trips a fresh state and seeds catalog resources", () => {
    const fresh = createInitialSteamState(0, steamCatalog);
    const decoded = decodeSteamPayload(encodeSteamPayload(fresh), steamCatalog);
    expect(decoded).toEqual(fresh);
    for (const resourceId of steamContent.resources) {
      expect((decoded.inventory[resourceId] ?? ZERO).toString()).toBe("0");
    }
  });

  it("drops prototype-pollution keys and keeps the rest", () => {
    const fresh = createInitialSteamState(0, steamCatalog);
    const payload = encodeSteamPayload(fresh) as { inventory: Record<string, string> };
    payload.inventory = JSON.parse('{"__proto__":"1","constructor":"2","coal":"5"}');
    const decoded = decodeSteamPayload(payload, steamCatalog);
    expect(Object.getPrototypeOf(decoded.inventory)).toBe(Object.prototype);
    for (const key of ["__proto__", "constructor", "prototype"]) {
      expect(Object.prototype.hasOwnProperty.call(decoded.inventory, key)).toBe(false);
    }
    expect(decoded.inventory.coal?.toString()).toBe("5");
  });

  it("rejects malformed quantities, unknown ids and bad remainders", () => {
    const fresh = createInitialSteamState(0, steamCatalog);
    const base = encodeSteamPayload(fresh);
    const cases: ((payload: Record<string, unknown>) => void)[] = [
      (payload) => {
        const inventory = JSON.parse(JSON.stringify(payload.inventory)) as Record<string, string>;
        inventory.coal = "abc";
        payload.inventory = inventory;
      },
      (payload) => {
        const inventory = JSON.parse(JSON.stringify(payload.inventory)) as Record<string, string>;
        inventory.coal = "-1";
        payload.inventory = inventory;
      },
      (payload) => {
        const machines = JSON.parse(JSON.stringify(payload.machines)) as Record<string, unknown>;
        machines["ghost-machine"] = machines.furnace;
        payload.machines = machines;
      },
      (payload) => {
        payload.manualBatch = { recipeId: "ghost-recipe", ticksRemaining: 1 };
      },
      (payload) => {
        const facts = JSON.parse(JSON.stringify(payload.facts)) as Record<string, unknown>;
        facts["ghost-goal"] = true;
        payload.facts = facts;
      },
      (payload) => {
        payload.remainderMs = 1000;
      },
      (payload) => {
        payload.rng = { seed: "x", counter: -1 };
      },
      (payload) => {
        const machines = JSON.parse(JSON.stringify(payload.machines)) as Record<string, unknown>;
        machines.furnace = { installed: true, enabled: false };
        payload.machines = machines;
      },
    ];
    for (const mutate of cases) {
      const payload: Record<string, unknown> = JSON.parse(JSON.stringify(base));
      mutate(payload);
      expect(() => decodeSteamPayload(payload, steamCatalog)).toThrow();
    }
  });

  it("round-trips the stock payload and rejects over-reservation", () => {
    const stock = zeroStock(steamCatalog.resources);
    const payload = encodeStockPayload(stock);
    expect(payload.inventory.coal).toBe("0");
    expect(decodeStockPayload(payload)).toEqual(stock);
    stock.reserved.coal = d(1);
    expect(() => decodeStockPayload(encodeStockPayload(stock))).toThrow();
  });
});

describe("outer envelope v1", () => {
  const jobs: SaveJob[] = [{ id: "job-1", moduleId: "steam", sequence: 4 }];

  function input(overrides: Partial<Parameters<typeof encodeOuterSave>[0]> = {}) {
    return {
      profileId: "alpha",
      nowMs: 5000,
      remainderMs: 250,
      sequence: 7,
      parentRevision: 2,
      sourceDigest: digest("prev"),
      catalogDigest: steamCatalog.digest,
      rng: { steam: { seed: "steam-0", counter: 3 } },
      jobs,
      modules: { steam: { stateVersion: 1, payload: { inventory: { coal: "1" } } } },
      ...overrides,
    };
  }

  it("encodes revision as parent plus one and round-trips through decode", () => {
    const envelope = encodeOuterSave(input());
    expect(envelope.version).toBe(OUTER_SAVE_VERSION);
    expect(envelope.revision).toBe(3);
    expect(envelope.parentRevision).toBe(2);
    expect(envelope.committedMs).toBe(5000);
    const decoded = decodeOuterSave(JSON.parse(JSON.stringify(envelope)), steamCatalog.digest);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.value).toEqual(envelope);
  });

  it("rejects version drift, digest mismatch and broken fields", () => {
    const envelope = encodeOuterSave(input());
    expect(decodeOuterSave({ ...envelope, version: 2 }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave(envelope, "other-digest")).toMatchObject({ ok: false, reason: "catalog mismatch" });
    expect(decodeOuterSave({ ...envelope, revision: 9 }, steamCatalog.digest)).toMatchObject({
      ok: false,
      reason: "revision does not follow parentRevision",
    });
    expect(decodeOuterSave({ ...envelope, sequence: -1 }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave({ ...envelope, remainderMs: 1000 }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave({ ...envelope, committedMs: -5 }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave({ ...envelope, profileId: "" }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave({ ...envelope, rng: { steam: { seed: 1, counter: 0 } } }, steamCatalog.digest).ok).toBe(false);
    expect(decodeOuterSave({ ...envelope, jobs: [{ id: "j" }] }, steamCatalog.digest).ok).toBe(false);
    expect(
      decodeOuterSave({ ...envelope, modules: { steam: { stateVersion: 1 } } }, steamCatalog.digest).ok,
    ).toBe(false);
    expect(decodeOuterSave("not an object", steamCatalog.digest).ok).toBe(false);
  });

  it("skips unsafe module and rng keys", () => {
    const envelope = encodeOuterSave(
      input({
        modules: JSON.parse('{"__proto__":{"stateVersion":1},"steam":{"stateVersion":1,"payload":null}}'),
        rng: JSON.parse('{"constructor":{"seed":"x","counter":0},"steam":{"seed":"y","counter":1}}'),
      }),
    );
    const decoded = decodeOuterSave(envelope, steamCatalog.digest);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(Object.keys(decoded.value.modules)).toEqual(["steam"]);
    expect(Object.keys(decoded.value.rng)).toEqual(["steam"]);
  });
});

describe("digest helpers", () => {
  it("stringifies Decimals and hashes deterministically", () => {
    expect(stableText({ x: d(1500), y: [d(2)] })).toBe('{"x":"1500","y":["2"]}');
    expect(stableText({ x: d(5) })).toBe(`{"x":${d(5).toString()}}`);
    expect(digestValue({ x: d(5) })).toBe(digestValue({ x: d(5) }));
    expect(digestValue({ x: d(5) })).not.toBe(digestValue({ x: d(6) }));
    expect(digest("abc")).toBe(digest("abc"));
    expect(digest("abc")).not.toBe(digest("abd"));
  });
});