/**
 * save.storage — loadGame settlement on offline catch-up (T040).
 *
 * Covers contracts/market.md §4.1 + SC-008: when a saved v6 has
 * `lastTickMs + tickIntervalMs < nowMs`, loadGame() advances the price grid
 * by the elapsed whole ticks, byte-identical to N step-by-step settlements.
 */
import { describe, expect, it, beforeEach } from "vitest";
import { ZERO, d } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { loadGame } from "../../../src/engine/save/storage";
import { settleMarket } from "../../../src/engine/market";
import { powerMadePerSec, settleProducers } from "../../../src/engine/power";
import { SAVE_KEY, toEnvelope, CURRENT_SAVE_VERSION } from "../../../src/engine/save/schema";
import { createRng } from "../../../src/engine/rng";
import { reduceAction } from "../../../src/state/store";
import type { Decimal } from "../../../src/lib/decimal";
import type { MiningState, OwnedMinerState } from "../../../src/engine/model";

const TICK = miningContent.marketTuning.tickIntervalMs;
const HOUR_MS = 3_600_000;
const HALF_HOUR_MS = 30 * 60 * 1000;
const starterMine = miningContent.mines[0];
const starterSite = starterMine.sites[0];
const fuelChannel = miningContent.generators[0].fuelOreId;

function buildSavedV6(savedAt: number): MiningState {
  // First seed prices via the same one-tick init the engine uses.
  const inventory: Record<string, ReturnType<typeof d>> = {};
  for (const ore of miningContent.oreTypes) inventory[ore.id] = ZERO;
  const remaining: Record<string, ReturnType<typeof d>> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = d(50);
  const base: MiningState = {
    version: CURRENT_SAVE_VERSION,
    rng: createRng("storage-test"),
    mine: {
      activeMineId: "tier-1",
      activeShaftId: "tier-1",
      unlockedShaftIds: ["tier-1"],
      sites: { "tier-1-site": { remaining, regenCount: 0, blockProgress: null } },
      equippedPickaxeId: "wood",
      inventory,
      credits: ZERO,
      ownedMiners: [],
      backpackCapacity: d(100),
    },
    market: { prices: {}, lastTickMs: savedAt, tickCount: 0 },
    lastTick: savedAt,
  };
  return settleMarket(base, miningContent, savedAt + TICK);
}

describe("loadGame — periodic-market catch-up", () => {
  beforeEach(() => localStorage.clear());

  it("advances market.tickCount past the saved lastTickMs (FR-014.a)", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildSavedV6(savedAt);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt + TICK)));
    // Boot 8 ticks later than the seed-tick anchor (lastTickMs = savedAt + TICK).
    const nowMs = saved.market.lastTickMs + 8 * TICK + 1234;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.market.tickCount).toBe(saved.market.tickCount + 8);
    expect(loaded.market.lastTickMs).toBe(saved.market.lastTickMs + 8 * TICK);
  });

  it("4-hour offline catch-up = exactly 8 ticks (SC-008) byte-identical to step-by-step", () => {
    const savedAt = 1_700_000_000_000;
    const saved = buildSavedV6(savedAt);
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, savedAt + TICK)));
    const fourHours = 4 * 60 * 60 * 1000;
    const nowMs = saved.market.lastTickMs + fourHours;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.market.tickCount - saved.market.tickCount).toBe(8);

    let stepped = saved;
    for (let i = 1; i <= 8; i++) {
      stepped = settleMarket(stepped, miningContent, saved.market.lastTickMs + i * TICK);
    }
    for (const ore of miningContent.oreTypes) {
      expect(loaded.market.prices[ore.id].toString()).toBe(
        stepped.market.prices[ore.id].toString(),
      );
    }
  });
});

interface ProducerSaveOptions {
  coal?: Decimal;
  generatorCount?: number;
  drillCount?: number;
  labCount?: number;
  labSharePercent?: number;
  science?: Decimal;
  researchedIds?: string[];
  credits?: Decimal;
  ownedMiners?: OwnedMinerState[];
  marketAnchorMs?: number;
  fillAllChannels?: boolean;
}

function buildProducerSave(
  savedAt: number,
  nowMs: number,
  opts: ProducerSaveOptions = {},
): MiningState {
  const inventory: Record<string, Decimal> = {};
  let channel = 0;
  for (const ore of miningContent.oreTypes) {
    inventory[ore.id] = opts.fillAllChannels ? d(++channel) : ZERO;
  }
  if (opts.coal !== undefined) inventory[fuelChannel] = opts.coal;
  const remaining: Record<string, Decimal> = {};
  for (const ore of miningContent.oreTypes) remaining[ore.id] = d(50);
  const base: MiningState = {
    version: CURRENT_SAVE_VERSION,
    rng: createRng("producer-fixture"),
    mine: {
      activeMineId: starterMine.id,
      activeShaftId: starterMine.id,
      unlockedShaftIds: [starterMine.id],
      sites: { [starterSite.id]: { remaining, regenCount: 0, blockProgress: null } },
      equippedPickaxeId: miningContent.tuning.starterPickaxeId,
      inventory,
      credits: opts.credits ?? ZERO,
      ownedMiners: opts.ownedMiners ?? [],
      backpackCapacity: d(100),
      power: {
        generatorCount: opts.generatorCount ?? 2,
        drillCount: opts.drillCount ?? 2,
        labCount: opts.labCount ?? 2,
        science: opts.science ?? ZERO,
        labSharePercent: opts.labSharePercent ?? 50,
        researchedIds: opts.researchedIds ?? [],
      },
    },
    market: { prices: {}, lastTickMs: savedAt, tickCount: 0 },
    lastTick: savedAt,
  };
  const seeded = settleMarket(base, miningContent, savedAt + TICK);
  return { ...seeded, market: { ...seeded.market, lastTickMs: opts.marketAnchorMs ?? nowMs } };
}

describe("loadGame — integrated round-trip over the whole new slice set (FR-001)", () => {
  beforeEach(() => localStorage.clear());

  it("restores every audited field byte-exact through the save envelope at inert clocks", () => {
    const nowMs = 1_700_000_000_000;
    const saved = buildProducerSave(nowMs, nowMs, {
      fillAllChannels: true,
      credits: d(4321),
      science: d(1234.5),
      generatorCount: 5,
      drillCount: 7,
      labCount: 3,
      labSharePercent: 40,
      researchedIds: ["better-engine"],
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);

    expect(loaded.mine.power?.generatorCount).toBe(5);
    expect(loaded.mine.power?.drillCount).toBe(7);
    expect(loaded.mine.power?.labCount).toBe(3);
    expect(loaded.mine.power?.labSharePercent).toBe(40);
    expect(loaded.mine.power?.labSharePercent).not.toBe(
      miningContent.tuning.defaultLabSharePercent,
    );
    expect(loaded.mine.power?.science?.toString()).toBe(d(1234.5).toString());
    expect(loaded.mine.power?.researchedIds).toEqual(["better-engine"]);
    for (const ore of miningContent.oreTypes) {
      expect(loaded.mine.inventory[ore.id].toString()).toBe(
        saved.mine.inventory[ore.id].toString(),
      );
    }
    expect(loaded.mine.credits.toString()).toBe(d(4321).toString());
    expect(loaded.rng).toEqual(saved.rng);
    expect(loaded.lastTick).toBe(nowMs);
  });
});

describe("loadGame — offline producer settlement (US2)", () => {
  beforeEach(() => localStorage.clear());

  it("a 4-hour fueled window equals eight 30-minute fan-out chunks, byte-identical (SC-002)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 4 * HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(30_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);

    let stepped = saved;
    for (let i = 0; i < 8; i++) {
      stepped = settleProducers(stepped, miningContent, HALF_HOUR_MS);
    }
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe(
      stepped.mine.inventory[fuelChannel].toString(),
    );
    expect(loaded.mine.power?.science?.toString()).toBe(
      stepped.mine.power?.science?.toString(),
    );
  });

  it("the persisted slider split drives the away window — p=0: drills take the whole supply (US2 scenario 2)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(10_000), labSharePercent: 0 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("24400");
    expect(loaded.mine.power?.science?.toString()).toBe("0");
  });

  it("the persisted slider split drives the away window — p=100: labs take it (US2 scenario 2)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(10_000), labSharePercent: 100 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("2800");
    expect(loaded.mine.power?.science?.toString()).toBe("7200");
  });

  it("exhaustion: generators burn the whole stock and starve; drills and labs produce nothing; coal exactly 0 (SC-003)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 4 * HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(10_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("0");
    expect(loaded.mine.power?.science?.toString()).toBe("0");
    expect(powerMadePerSec(loaded, miningContent).toString()).toBe("0");
  });

  it("a 10-hour window credits exactly 8 hours per producer (SC-002b)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 10 * HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(60_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("175200");
    expect(loaded.mine.power?.science?.toString()).toBe("28800");
    expect(loaded.lastTick).toBe(nowMs);
  });

  it("a fresh-boot load runs no settlement — the starter state seeds exactly as today (US2 scenario 5)", () => {
    const nowMs = 1_700_000_000_000;
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.toString(),
    );
    expect(loaded.mine.power?.generatorCount).toBe(miningContent.tuning.starterGenerators);
    expect(loaded.mine.power?.drillCount).toBe(miningContent.tuning.starterDrills);
    expect(loaded.mine.power?.labCount).toBe(miningContent.tuning.starterLabs);
    expect(loaded.lastTick).toBe(nowMs);
  });

  it("a researched rate override applies offline through the same pass (spec Edge Cases)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, {
      coal: d(10_000),
      researchedIds: ["better-drill-bit"],
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("38800");
    expect(loaded.mine.power?.science?.toString()).toBe("3600");
  });
});

describe("loadGame + live tick — the cap is honest end-to-end (US3)", () => {
  beforeEach(() => localStorage.clear());

  it("first tick after a 10-hour load adds zero — the clock was consumed at load (SC-004)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 10 * HOUR_MS;
    const saved = buildProducerSave(savedAt, nowMs, { coal: d(60_000) });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);
    expect(loaded.lastTick).toBe(nowMs);

    const ticked = reduceAction(loaded, { type: "tick", nowMs: loaded.lastTick });
    expect(ticked.mine.inventory[fuelChannel].toString()).toBe(
      loaded.mine.inventory[fuelChannel].toString(),
    );
    expect(ticked.mine.power?.science?.toString()).toBe(
      loaded.mine.power?.science?.toString(),
    );
    expect(ticked.mine.power?.generatorCount).toBe(loaded.mine.power?.generatorCount);
    expect(ticked.lastTick).toBe(loaded.lastTick);
  });

  it("a hidden-tab gap credits exactly 8 hours while the clock consumes the full elapsed (US3 scenario 1)", () => {
    const t = 1_700_000_000_000;
    const live = buildProducerSave(t, t + 10 * HOUR_MS, { coal: d(60_000) });
    const ticked = reduceAction(live, { type: "tick", nowMs: t + 10 * HOUR_MS });
    expect(ticked.mine.inventory[fuelChannel].toString()).toBe("175200");
    expect(ticked.mine.power?.science?.toString()).toBe("28800");
    expect(ticked.lastTick).toBe(t + 10 * HOUR_MS);
  });

  it("legacy producers keep their shipped behavior over the same 10-hour load (US3 scenario 3)", () => {
    const savedAt = 1_700_000_000_000;
    const nowMs = savedAt + 10 * HOUR_MS;
    const miner: OwnedMinerState = {
      tierId: "crawler",
      assignedShaftId: starterMine.id,
      upgradeLevels: {},
      lastSwingMs: savedAt,
      inventory: {},
    };
    const saved = buildProducerSave(savedAt, nowMs, {
      coal: d(60_000),
      ownedMiners: [miner],
      marketAnchorMs: savedAt + TICK,
    });
    localStorage.setItem(SAVE_KEY, JSON.stringify(toEnvelope(saved, nowMs)));
    const loaded = loadGame(miningContent, nowMs);

    expect(loaded.mine.ownedMiners[0].lastSwingMs).toBe(nowMs);
    expect(loaded.market.tickCount).toBe(20);
    expect(loaded.market.lastTickMs).toBe(savedAt + 20 * TICK);
    expect(loaded.mine.inventory[fuelChannel].toString()).toBe("175200");
    expect(loaded.mine.power?.science?.toString()).toBe("28800");
    expect(loaded.lastTick).toBe(nowMs);
  });
});
