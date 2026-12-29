import { describe, expect, it, beforeEach, vi, afterEach } from "vitest";
import { d, type Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { loadGame } from "../../../src/engine/save/storage";
import { powerMadePerSec, settleProducers } from "../../../src/engine/power";
import { SAVE_KEY, toEnvelope } from "../../../src/engine/save/schema";
import { createInitialMiningState } from "../../../src/engine/state";
import { reduceAction } from "../../../src/state/store";
import type { MiningState } from "../../../src/engine/model";
import { staffAll } from "./fixtures";
import { deserialize, serialize } from "../../../src/engine/save/schema";

const HOUR_MS = 3_600_000;
const HALF_HOUR_MS = 30 * 60 * 1000;
const COAL = miningContent.drills[0].digsOreId;
const IRON = miningContent.drills[1].digsOreId;

interface ProducerSaveOptions {
  coal?: Decimal;
  iron?: Decimal;
  generatorCount?: number;
  drillCounts?: Record<string, number>;
  labCount?: number;
  labSharePercent?: number;
  science?: Decimal;
  researchedIds?: string[];
}

function buildProducerSave(savedAt: number, opts: ProducerSaveOptions = {}): MiningState {
  const base = createInitialMiningState(miningContent, savedAt);
  return staffAll(
    {
      ...base,
      mine: {
        ...base.mine,
        inventory: { ...base.mine.inventory, coal: opts.coal ?? d(0), iron: opts.iron ?? d(0) },
        power: {
          ...base.mine.power,
          generatorCount: opts.generatorCount ?? 2,
          drillCounts: opts.drillCounts ?? { [COAL]: 2 },
          labCount: opts.labCount ?? 2,
          science: opts.science ?? d(0),
          labSharePercent: opts.labSharePercent ?? 50,
          researchedIds: opts.researchedIds ?? [],
        },
      },
    },
    miningContent,
  );
}

describe("loadGame — integrated round-trip (FR-001)", () => {
  beforeEach(() => localStorage.clear());

  it("restores every field byte-exact through the save envelope at an inert clock", () => {
    const nowMs = 1_700_000_000_000;
    const saved = buildProducerSave(nowMs, {
      coal: d(4321),
      science: d(1234.5),
      generatorCount: 5,
      drillCounts: { [COAL]: 7 },
      labCount: 3,
      labSharePercent: 40,
      researchedIds: ["better-engine"],
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);

    expect(loaded.mine.power.generatorCount).toBe(5);
    expect(loaded.mine.power.drillCounts[COAL]).toBe(7);
    expect(loaded.mine.power.labCount).toBe(3);
    expect(loaded.mine.power.labSharePercent).toBe(40);
    expect(loaded.mine.power.labSharePercent).not.toBe(
      miningContent.tuning.defaultLabSharePercent,
    );
    expect(loaded.mine.power.science.toString()).toBe(d(1234.5).toString());
    expect(loaded.mine.power.researchedIds).toEqual(["better-engine"]);
    expect(loaded.mine.inventory.coal.toString()).toBe(d(4321).toString());
    expect(loaded.rng).toEqual(saved.rng);
    expect(loaded.lastTick).toBe(nowMs);
  });
});

describe("loadGame — offline producer settlement", () => {
  beforeEach(() => localStorage.clear());

  it("a 4-hour fueled window equals eight 30-minute chunks, byte-identical", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 4 * HOUR_MS;
    const saved = buildProducerSave(savedAt, { coal: d(30_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, nowMs);

    let stepped = saved;
    for (let i = 0; i < 8; i++) {
      stepped = settleProducers(stepped, miningContent, HALF_HOUR_MS);
    }
    expect(loaded.mine.inventory.coal.toString()).toBe(
      stepped.mine.inventory.coal.toString(),
    );
    expect(loaded.mine.power.science.toString()).toBe(
      stepped.mine.power.science.toString(),
    );
  });

  it("the persisted slider split drives the away window — p=0: drills take the whole supply", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, { coal: d(10_000), labSharePercent: 0 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + HOUR_MS);
    expect(loaded.mine.inventory.coal.toString()).toBe("24400");
    expect(loaded.mine.power.science.toString()).toBe("0");
  });

  it("the persisted slider split drives the away window — p=100: labs take it", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, { coal: d(10_000), labSharePercent: 100 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + HOUR_MS);
    expect(loaded.mine.inventory.coal.toString()).toBe("2800");
    expect(loaded.mine.power.science.toString()).toBe("7200");
  });

  it("exhaustion: generators burn the whole stock and starve; coal exactly 0", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, { coal: d(10_000), drillCounts: { [COAL]: 0 } });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + 4 * HOUR_MS);
    expect(loaded.mine.inventory.coal.toString()).toBe("0");
    expect(loaded.mine.power.science.toString()).toBe("4999");
    expect(powerMadePerSec(loaded, miningContent).toString()).toBe("0");
  });

  it("a 10-hour window credits exactly 8 hours per producer", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, { coal: d(60_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + 10 * HOUR_MS);
    expect(loaded.mine.inventory.coal.toString()).toBe("175200");
    expect(loaded.mine.power.science.toString()).toBe("28800");
    expect(loaded.lastTick).toBe(savedAt + 10 * HOUR_MS);
  });

  it("a fresh-boot load runs no settlement — the starter state seeds exactly", () => {
    const nowMs = 1_700_000_000_000;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory.coal.toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.toString(),
    );
    expect(loaded.mine.power.generatorCount).toBe(miningContent.tuning.starterGenerators);
    expect(loaded.mine.power.drillCounts[COAL]).toBe(miningContent.tuning.starterDrills);
    expect(loaded.mine.power.labCount).toBe(miningContent.tuning.starterLabs);
    expect(loaded.lastTick).toBe(nowMs);
  });

  it("a researched rate override applies offline through the same pass", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, {
      coal: d(10_000),
      researchedIds: ["better-drill-bit"],
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + HOUR_MS);
    expect(loaded.mine.inventory.coal.toString()).toBe("38800");
    expect(loaded.mine.power.science.toString()).toBe("3600");
  });

  it("an unsupported save version falls back to a fresh starter state", () => {
    const nowMs = 1_700_000_000_000;
    const saved = buildProducerSave(nowMs, { coal: d(999) });
    const env = toEnvelope(saved, nowMs);
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...env, version: 1 }));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory.coal.toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.toString(),
    );
    expect(loaded.lastTick).toBe(nowMs);
  });
});

describe("loadGame + live tick — the cap is honest end-to-end", () => {
  beforeEach(() => localStorage.clear());

  it("first tick after a 10-hour load adds zero — the clock was consumed at load", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 10 * HOUR_MS;
    const saved = buildProducerSave(savedAt, { coal: d(60_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.lastTick).toBe(nowMs);

    const ticked = reduceAction(loaded, { type: "tick", nowMs: loaded.lastTick });
    expect(ticked.mine.inventory.coal.toString()).toBe(
      loaded.mine.inventory.coal.toString(),
    );
    expect(ticked.mine.power.science.toString()).toBe(
      loaded.mine.power.science.toString(),
    );
    expect(ticked.mine.power.generatorCount).toBe(loaded.mine.power.generatorCount);
    expect(ticked.lastTick).toBe(loaded.lastTick);
  });

  it("a hidden-tab gap credits exactly 8 hours while the clock consumes the full elapsed", () => {
    const t = 1_700_000_000_000;
    const live = buildProducerSave(t, { coal: d(60_000) });
    const ticked = reduceAction(live, { type: "tick", nowMs: t + 10 * HOUR_MS });
    expect(ticked.mine.inventory.coal.toString()).toBe("175200");
    expect(ticked.mine.power.science.toString()).toBe("28800");
    expect(ticked.lastTick).toBe(t + 10 * HOUR_MS);
  });
});

describe("v21 legacy save compatibility (SC-005)", () => {
  afterEach(() => vi.restoreAllMocks());

  function legacyRaw(nowMs: number) {
    const raw = JSON.parse(JSON.stringify(toEnvelope(createInitialMiningState(miningContent, nowMs), nowMs)));
    raw.state.mine.inventory = { [COAL]: "4321" };
    raw.state.mine.power.drillCount = 5;
    delete raw.state.mine.power.drillCounts;
    delete raw.state.mine.power.tapOreId;
    return raw;
  }

  it("a v21-shaped legacy save loads losslessly — scalar maps to the coal fleet, missing keys seed 0", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const nowMs = 1_700_000_000_000;
    const raw = legacyRaw(nowMs);
    const loaded = deserialize(raw.state);
    expect(loaded.mine.power.drillCounts[COAL]).toBe(5);
    expect(loaded.mine.inventory[COAL].toString()).toBe("4321");
    for (const oreId of miningContent.drills.slice(1).map((f) => f.digsOreId)) {
      expect(loaded.mine.inventory[oreId].toString()).toBe("0");
    }
    expect(loaded.mine.power.tapOreId).toBe(miningContent.tuning.tapYield.oreId);
    expect(loaded.rng).toEqual(raw.state.rng);
    expect(loaded.lastTick).toBe(nowMs);
  });

  it("round-trips drillCounts and tapOreId through serialize", () => {
    const nowMs = 1_700_000_000_000;
    const state = createInitialMiningState(miningContent, nowMs);
    state.mine.power.drillCounts = Object.fromEntries(miningContent.drills.map((f, i) => [f.digsOreId, i + 1]));
    state.mine.power.tapOreId = miningContent.drills[2].digsOreId;
    const restored = deserialize(serialize(state));
    expect(restored.mine.power.drillCounts).toEqual(state.mine.power.drillCounts);
    expect(restored.mine.power.tapOreId).toBe(state.mine.power.tapOreId);
  });

  it("drops prototype-pollution keys from the inventory map without re-prototyping", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const nowMs = 1_700_000_000_000;
    const raw = JSON.parse(
      `{"rng":{"seed":"proto","counter":0},"mine":{"inventory":{"__proto__":"1","constructor":"2","prototype":"3","${COAL}":"4321"},"power":{}},"lastTick":${nowMs}}`,
    );
    const loaded = deserialize(raw);
    const inventory = loaded.mine.inventory;
    expect(Object.getPrototypeOf(inventory)).toBe(Object.prototype);
    for (const key of ["__proto__", "constructor", "prototype"]) {
      expect(Object.prototype.hasOwnProperty.call(inventory, key)).toBe(false);
    }
    expect(inventory[COAL].toString()).toBe("4321");
  });

  it("malformed drill counts and tap target degrade with warns, never throw", () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const nowMs = 1_700_000_000_000;
    const raw = JSON.parse(JSON.stringify(toEnvelope(createInitialMiningState(miningContent, nowMs), nowMs)));
    raw.state.mine.power.drillCounts = "bad";
    raw.state.mine.power.tapOreId = "unobtainium";
    const loaded = deserialize(raw.state);
    expect(loaded.mine.power.drillCounts[COAL]).toBe(miningContent.tuning.starterDrills);
    expect(loaded.mine.power.tapOreId).toBe(miningContent.tuning.tapYield.oreId);
  });
});

describe("offline fleet settlement", () => {
  beforeEach(() => localStorage.clear());

  it("every fleet settles inside the unchanged 8-hour cap", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildProducerSave(savedAt, {
      coal: d(60_000),
      drillCounts: { [COAL]: 2, [IRON]: 1 },
      labSharePercent: 0,
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt)));
    const loaded = loadGame(miningContent, savedAt + 10 * HOUR_MS);
    expect(loaded.mine.inventory[COAL].toString()).toBe("175200");
    expect(loaded.mine.inventory[IRON].toString()).toBe("57600");
    expect(loaded.mine.power.science.toString()).toBe("0");
  });
});

describe("village save round-trip", () => {
  it("round-trips village fields", () => {
    const state = staffAll(createInitialMiningState(miningContent, 1700000000000), miningContent);
    const restored = deserialize(serialize(state));
    expect(restored.mine.power.houseCount).toBe(0);
    expect(restored.mine.power.population).toBe(state.mine.power.population);
    expect(restored.mine.power.stokerCount).toBe(state.mine.power.stokerCount);
  });

  it("loads a pre-feature save as a fresh camp", () => {
    const raw = JSON.parse(JSON.stringify(serialize(createInitialMiningState(miningContent, 1700000000000))));
    delete raw.mine.power.houseCount;
    delete raw.mine.power.population;
    delete raw.mine.power.stokerCount;
    delete raw.mine.power.minerCount;
    delete raw.mine.power.researcherCount;
    delete raw.mine.power.arrivalAccumulatorMs;
    const loaded = deserialize(raw);
    expect(loaded.mine.power.houseCount).toBe(0);
    expect(loaded.mine.power.population).toBe(2);
    expect(loaded.mine.power.stokerCount).toBe(0);
  });
});
