import { describe, expect, it, vi, afterEach } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import type { MiningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  applyTap,
  buyDrill,
  buyGenerator,
  buyLab,
  drillStopReason,
  drillsRunning,
  drillsStopped,
  isGeneratorStarved,
  labPrice,
  labSciencePerSec,
  labStopReason,
  labsRunning,
  labsStopped,
  powerMadePerSec,
  powerUnusedPerSec,
  powerUsedPerSec,
  settleDrills,
  settleGenerators,
  settleLabs,
} from "../../../src/engine/power";
import { sellAll, sellOre } from "../../../src/engine/economy";
import { sellMinerOre, tickMiner } from "../../../src/engine/autoMiner";
import { serialize, deserialize } from "../../../src/engine/save/schema";
import type { MiningState, OwnedMinerState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;
const lab = miningContent.labs[0];
const coalChannel = lab.priceOreId;
const starterGenerators = miningContent.tuning.starterGenerators;
const starterDrills = miningContent.tuning.starterDrills;
const starterLabs = miningContent.tuning.starterLabs;
const defaultLabSharePercent = miningContent.tuning.defaultLabSharePercent;
const sellableOre = miningContent.oreTypes.find((o) => !o.fuelBound)!;
const sellableId = sellableOre.id;
const crawlerTier = miningContent.autoMiners.find((t) => t.id === "crawler")!;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withFuel(state: MiningState, amount: Decimal): MiningState {
  return {
    ...state,
    mine: { ...state.mine, inventory: { ...state.mine.inventory, [coalChannel]: amount } },
  };
}

function withPrice(state: MiningState, oreId: string, price: Decimal): MiningState {
  return {
    ...state,
    market: { ...state.market, prices: { ...state.market.prices, [oreId]: price } },
  };
}

function crawlerMiner(inventory: Record<string, Decimal>): OwnedMinerState {
  return {
    tierId: "crawler",
    assignedShaftId: miningContent.tuning.starterMineId,
    upgradeLevels: {},
    lastSwingMs: T0,
    inventory,
  };
}

function withGenerators(state: MiningState, count: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, generatorCount: count } } };
}

function withDrills(state: MiningState, count: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, drillCount: count } } };
}

function withLabs(state: MiningState, count: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, labCount: count } } };
}

function withLabShare(state: MiningState, percent: number): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, labSharePercent: percent } } };
}

function settleWindow(state: MiningState, elapsedMs: number): MiningState {
  const generatorsSettled = settleGenerators(state, miningContent, elapsedMs);
  const drillsSettled = settleDrills(generatorsSettled, miningContent, elapsedMs);
  return settleLabs(drillsSettled, miningContent, elapsedMs);
}

function siteRemainingTotal(state: MiningState, siteId: string): string {
  const remaining = state.mine.sites[siteId]?.remaining ?? {};
  return Object.values(remaining).reduce((a, x) => a.add(x), ZERO).toString();
}

const priceAt = (k: number) => lab.basePrice.mul(d(lab.priceGrowth).pow(k));

describe("buyLab — purchase (US1 scenario 1; SC-003 first points)", () => {
  it("(a) funded state deducts EXACTLY the first price, count rises, next price is the wrapper curve", () => {
    const state = withFuel(fresh(), d(60));
    const price = labPrice(miningContent, starterLabs);
    expect(price.toString()).toBe(priceAt(0).toString());
    const next = buyLab(state, miningContent);
    expect(next.mine.inventory[coalChannel].toString()).toBe(d(10).toString());
    expect(next.mine.power?.labCount).toBe(1);
    expect(next.mine.power?.generatorCount).toBe(starterGenerators);
    expect(labPrice(miningContent, starterLabs + 1).toString()).toBe(priceAt(1).toString());
  });

  it("(b) below price: SAME reference, nothing spent", () => {
    const state = withFuel(fresh(), priceAt(0).sub(d(1)));
    expect(buyLab(state, miningContent)).toBe(state);
  });

  it("(b2) affordable AT equality: a stock of exactly the price succeeds", () => {
    const state = withFuel(fresh(), priceAt(0));
    const next = buyLab(state, miningContent);
    expect(next.mine.inventory[coalChannel].toString()).toBe("0");
    expect(next.mine.power?.labCount).toBe(1);
  });
});

describe("settleLabs — the science pass (US1 scenarios 2–3; SC-001)", () => {
  it("(c) at a covering share the lab runs and science grows exactly 1/s per running lab; the drill side splits", () => {
    let state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), 50),
      d(100),
    );
    for (let i = 0; i < 10; i++) state = settleWindow(state, 1_000);
    expect(state.mine.power?.science?.toString()).toBe("10");
    expect(labsRunning(state, miningContent)).toBe(1);
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
  });

  it("(d) at p = 0 the lab is stopped no-allocation and science stays ZERO", () => {
    const state = withFuel(withLabs(fresh(), 1), d(20));
    expect(labsRunning(state, miningContent)).toBe(0);
    expect(labStopReason(state, miningContent)).toBe("no-allocation");
    const next = settleWindow(state, 1_000);
    expect(next.mine.power?.science?.toString()).toBe("0");
  });

  it("(e) no-ops: owned 0 / elapsed <= 0 / running 0 / invalid content return the SAME reference; helpers degrade", () => {
    const none = fresh();
    expect(settleLabs(none, miningContent, 1_000)).toBe(none);
    const one = withLabs(fresh(), 1);
    expect(settleLabs(one, miningContent, 0)).toBe(one);
    expect(settleLabs(one, miningContent, -100)).toBe(one);
    const zeroShare = withLabShare(one, 0);
    expect(settleLabs(zeroShare, miningContent, 1_000)).toBe(zeroShare);
    const noLabContent: MiningContent = { ...miningContent, labs: [] };
    const ownedNoContent = withLabs(none, 2);
    expect(settleLabs(ownedNoContent, noLabContent, 1_000)).toBe(ownedNoContent);
    expect(buyLab(ownedNoContent, noLabContent)).toBe(ownedNoContent);
    expect(labPrice(noLabContent, 0).toString()).toBe("0");
    expect(labsRunning(ownedNoContent, noLabContent)).toBe(0);
    expect(labsStopped(ownedNoContent, noLabContent)).toBe(0);
    expect(labStopReason(ownedNoContent, noLabContent)).toBeNull();
    expect(labSciencePerSec(ownedNoContent, noLabContent).toString()).toBe("0");
    expect(labsRunning(none, miningContent)).toBe(0);
    expect(labsStopped(none, miningContent)).toBe(0);
    expect(labStopReason(none, miningContent)).toBeNull();
    expect(labSciencePerSec(none, miningContent).toString()).toBe("0");
    const absent: MiningState = { ...none, mine: { ...none.mine, power: undefined } };
    expect(labsRunning(absent, miningContent)).toBe(0);
    expect(labsStopped(absent, miningContent)).toBe(0);
    expect(labStopReason(absent, miningContent)).toBeNull();
    expect(labSciencePerSec(absent, miningContent).toString()).toBe("0");
  });
});

describe("legacy isolation (FR-012)", () => {
  it("(f) a settle with labs running leaves veins, robots, RNG and shaft state untouched", () => {
    const state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), 50),
      d(100),
    );
    const next = settleWindow(state, 5_000);
    expect(next.mine.power?.science?.toString()).toBe("5");
    for (const siteId of Object.keys(state.mine.sites)) {
      expect(siteRemainingTotal(next, siteId)).toBe(siteRemainingTotal(state, siteId));
    }
    expect(next.mine.ownedMiners).toBe(state.mine.ownedMiners);
    expect(next.rng.seed).toBe(state.rng.seed);
    expect(next.rng.counter).toBe(state.rng.counter);
    expect(next.mine.activeShaftId).toBe(state.mine.activeShaftId);
    expect(next.mine.unlockedShaftIds).toBe(state.mine.unlockedShaftIds);
    for (const ore of miningContent.oreTypes) {
      if (ore.id === coalChannel) continue;
      expect(next.mine.inventory[ore.id].toString()).toBe(state.mine.inventory[ore.id].toString());
    }
  });
});

describe("determinism (SC-006)", () => {
  it("(g) a seeded replay reproduces exact science, coal and allocation outcomes", () => {
    const replay = (): string[] => {
      let state = withFuel(
        withLabShare(withLabs(withGenerators(fresh(), 2), 1), 50),
        d(60),
      );
      const out: string[] = [];
      out.push(labPrice(miningContent, starterLabs).toString());
      state = settleWindow(state, 1_000);
      out.push(state.mine.power?.science?.toString() ?? "");
      out.push(String(labsRunning(state, miningContent)));
      out.push(String(drillsRunning(state, miningContent)));
      state = applyTap(state, miningContent);
      state = settleWindow(state, 2_000);
      out.push(state.mine.power?.science?.toString() ?? "");
      out.push(drillStopReason(state, miningContent) ?? "none");
      return out;
    };
    expect(replay()).toEqual(replay());
  });
});

describe("SC-005 — save round-trip + malformed-slice degradation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("all five fields survive serialize -> deserialize (science as a string — no Decimal leak)", () => {
    let state = withFuel(
      withLabShare(withLabs(withGenerators(fresh(), 2), 1), 50),
      d(100),
    );
    state = settleLabs(state, miningContent, 4_000);
    expect(state.mine.power?.science?.toString()).toBe("4");
    const back = deserialize(serialize(state));
    expect(back.mine.power?.generatorCount).toBe(2);
    expect(back.mine.power?.drillCount).toBe(starterDrills);
    expect(back.mine.power?.labCount).toBe(1);
    expect(back.mine.power?.labSharePercent).toBe(50);
    expect(back.mine.power?.science?.toString()).toBe("4");
    expect(back.mine.inventory[coalChannel].toString()).toBe("100");
  });

  it("a missing or malformed new field on a valid slice seeds its default + warns, never throws", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bads: unknown[] = [
      { generatorCount: 2 },
      { generatorCount: 2, labCount: -1 },
      { generatorCount: 2, labCount: "abc" },
      { generatorCount: 2, labCount: Infinity },
      { generatorCount: 2, science: "abc" },
      { generatorCount: 2, science: 42 },
      { generatorCount: 2, labSharePercent: -1 },
      { generatorCount: 2, labSharePercent: "abc" },
      { generatorCount: 2, labSharePercent: Infinity },
    ];
    for (const bad of bads) {
      const raw = serialize(fresh());
      (raw.mine as { power?: unknown }).power = bad;
      const back = deserialize(raw);
      expect(back.mine.power?.generatorCount).toBe(2);
      expect(back.mine.power?.labCount).toBe(starterLabs);
      expect(back.mine.power?.science?.toString()).toBe("0");
      expect(back.mine.power?.labSharePercent).toBe(defaultLabSharePercent);
    }
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });

  it("labSharePercent out of range clamps and a well-formed fraction truncates", () => {
    const raw = serialize(fresh());
    raw.mine.power = {
      generatorCount: 1,
      drillCount: 0,
      labCount: 0,
      science: "0",
      labSharePercent: 250.9,
    };
    expect(deserialize(raw).mine.power?.labSharePercent).toBe(100);
    const raw2 = serialize(fresh());
    raw2.mine.power = {
      generatorCount: 1,
      drillCount: 0,
      labCount: 0,
      science: "0",
      labSharePercent: 25.9,
    };
    expect(deserialize(raw2).mine.power?.labSharePercent).toBe(25);
  });

  it("whole-slice absence seeds all five defaults + warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = serialize(fresh());
    delete (raw.mine as { power?: unknown }).power;
    const back = deserialize(raw);
    expect(back.mine.power?.generatorCount).toBe(starterGenerators);
    expect(back.mine.power?.drillCount).toBe(starterDrills);
    expect(back.mine.power?.labCount).toBe(starterLabs);
    expect(back.mine.power?.science?.toString()).toBe("0");
    expect(back.mine.power?.labSharePercent).toBe(defaultLabSharePercent);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });
});

describe("SC-007 — science isolation (FR-007/FR-014)", () => {
  it("science never appears in any inventory key; every sell surface leaves it and the untouched channels as they were", () => {
    let state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), 50),
      d(40),
    );
    state = settleWindow(state, 5_000);
    const scienceBefore = state.mine.power?.science?.toString();
    const coalBefore = state.mine.inventory[coalChannel].toString();
    expect(scienceBefore).toBe("5");
    expect(Object.keys(state.mine.inventory)).not.toContain("science");

    const mixed = withPrice(state, sellableId, d(2));
    const withSellable: MiningState = {
      ...mixed,
      mine: {
        ...mixed.mine,
        inventory: { ...mixed.mine.inventory, [sellableId]: d(10) },
      },
    };
    const soldAll = sellAll(withSellable, miningContent);
    expect(soldAll.mine.power?.science?.toString()).toBe(scienceBefore);
    expect(soldAll.mine.inventory[coalChannel].toString()).toBe(coalBefore);
    expect(soldAll.mine.inventory[sellableId].eq(0)).toBe(true);

    expect(sellOre(withSellable, miningContent, coalChannel)).toBe(withSellable);

    const robotState: MiningState = {
      ...withSellable,
      mine: { ...withSellable.mine, ownedMiners: [crawlerMiner({ [coalChannel]: d(9) })] },
    };
    expect(sellMinerOre(robotState, miningContent, "crawler")).toBe(robotState);
    expect(robotState.mine.inventory[coalChannel].toString()).toBe(coalBefore);

    const autoSellState: MiningState = {
      ...withSellable,
      mine: {
        ...withSellable.mine,
        ownedMiners: [
          crawlerMiner({ [coalChannel]: d(2), [sellableId]: crawlerTier.baseBackpackCapacity }),
        ],
        prestige: { points: 0, ownedUpgradeIds: ["auto-sell"], hasPrestiged: true },
      },
    };
    const result = tickMiner(
      autoSellState,
      autoSellState.mine.ownedMiners[0],
      T0 + 60_000,
      miningContent,
    );
    expect(result.miner.inventory[coalChannel].toString()).toBe("2");
    expect(result.state.mine.inventory[coalChannel].toString()).toBe(coalBefore);
    expect(result.state.mine.power?.science?.toString()).toBe(scienceBefore);
  });
});

describe("preservation rule generalized (FR-013 — the three-way trio)", () => {
  it("buyGenerator preserves drillCount, labCount, science and labSharePercent", () => {
    let state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), 50),
      d(40),
    );
    state = settleLabs(state, miningContent, 2_000);
    expect(state.mine.power?.science?.toString()).toBe("2");
    const next = buyGenerator(state, miningContent);
    expect(next.mine.power?.generatorCount).toBe(3);
    expect(next.mine.power?.drillCount).toBe(3);
    expect(next.mine.power?.labCount).toBe(1);
    expect(next.mine.power?.science?.toString()).toBe("2");
    expect(next.mine.power?.labSharePercent).toBe(50);
  });

  it("buyDrill preserves generatorCount, labCount, science and labSharePercent", () => {
    let state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 1), 1), 50),
      d(40),
    );
    state = settleLabs(state, miningContent, 2_000);
    expect(state.mine.power?.science?.toString()).toBe("2");
    const next = buyDrill(state, miningContent);
    expect(next.mine.power?.drillCount).toBe(2);
    expect(next.mine.power?.generatorCount).toBe(2);
    expect(next.mine.power?.labCount).toBe(1);
    expect(next.mine.power?.science?.toString()).toBe("2");
    expect(next.mine.power?.labSharePercent).toBe(50);
  });

  it("buyLab preserves generatorCount, drillCount, science and labSharePercent", () => {
    let state = withFuel(
      withLabShare(withLabs(withGenerators(fresh(), 2), 1), 50),
      d(80),
    );
    state = settleLabs(state, miningContent, 2_000);
    expect(state.mine.power?.science?.toString()).toBe("2");
    const next = buyLab(state, miningContent);
    expect(next.mine.power?.labCount).toBe(2);
    expect(next.mine.power?.generatorCount).toBe(2);
    expect(next.mine.power?.drillCount).toBe(starterDrills);
    expect(next.mine.power?.science?.toString()).toBe("2");
    expect(next.mine.power?.labSharePercent).toBe(50);
  });
});

describe("US2 — the boundary table at supply 4 (SC-002; power-split §6, constraint 13)", () => {
  const boundaryBase = withFuel(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), d(20));

  it("p = 0: every drill runs on the full supply; the lab is stopped no-allocation", () => {
    const state = withLabShare(boundaryBase, 0);
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(drillStopReason(state, miningContent)).toBeNull();
    expect(labsRunning(state, miningContent)).toBe(0);
    expect(labsStopped(state, miningContent)).toBe(1);
    expect(labStopReason(state, miningContent)).toBe("no-allocation");
  });

  it("p = 25: the floor rule bites — the lab is short, but EVERY drill still runs (reason null)", () => {
    const state = withLabShare(boundaryBase, 25);
    expect(labsRunning(state, miningContent)).toBe(0);
    expect(labStopReason(state, miningContent)).toBe("short");
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(drillStopReason(state, miningContent)).toBeNull();
  });

  it("p = 26: the lab is still short (the floor), one drill is diverted", () => {
    const state = withLabShare(boundaryBase, 26);
    expect(labsRunning(state, miningContent)).toBe(0);
    expect(labStopReason(state, miningContent)).toBe("short");
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
  });

  it("p = 50: the lab runs, two drills run, one is diverted", () => {
    const state = withLabShare(boundaryBase, 50);
    expect(labsRunning(state, miningContent)).toBe(1);
    expect(labsStopped(state, miningContent)).toBe(0);
    expect(labStopReason(state, miningContent)).toBeNull();
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
  });

  it("p = 100: the labs take the whole supply; every drill is diverted", () => {
    const state = withLabShare(boundaryBase, 100);
    expect(labsRunning(state, miningContent)).toBe(1);
    expect(labsStopped(state, miningContent)).toBe(0);
    expect(drillsRunning(state, miningContent)).toBe(0);
    expect(drillsStopped(state, miningContent)).toBe(3);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
  });

  it("starved at ANY share: everything stops starved — the split changes nothing until fuel returns (US2 scenario 4)", () => {
    const starved = withFuel(boundaryBase, ZERO);
    expect(isGeneratorStarved(starved, miningContent)).toBe(true);
    for (const p of [0, 50, 100]) {
      const state = withLabShare(starved, p);
      expect(drillsRunning(state, miningContent)).toBe(0);
      expect(drillsStopped(state, miningContent)).toBe(3);
      expect(drillStopReason(state, miningContent)).toBe("starved");
      expect(labsRunning(state, miningContent)).toBe(0);
      expect(labsStopped(state, miningContent)).toBe(1);
      expect(labStopReason(state, miningContent)).toBe("starved");
    }
  });
});

describe("US2 — a slider move is immediate (no hysteresis, no settle-order coupling)", () => {
  it("(c) a mid-run move flips the counts on read and the rates on the next settle", () => {
    let state = withLabShare(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), 0);
    state = withFuel(state, d(40));
    state = settleWindow(state, 1_000);
    expect(state.mine.power?.science?.toString()).toBe("0");
    expect(drillsRunning(state, miningContent)).toBe(3);

    state = withLabShare(state, 50);
    expect(labsRunning(state, miningContent)).toBe(1);
    expect(drillsRunning(state, miningContent)).toBe(2);

    state = settleWindow(state, 1_000);
    expect(state.mine.power?.science?.toString()).toBe("1");
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
    expect(state.mine.inventory[coalChannel].toString()).toBe("51");
  });
});

describe("US2 — default-identity regression lock (SC-004; power-split §6)", () => {
  it("(d) with 0 labs owned at the default share, powerUsedPerSec is identical to 063", () => {
    const one = withDrills(fresh(), 3);
    expect(powerUsedPerSec(one, miningContent).toString()).toBe("2");
    const two = withDrills(withGenerators(fresh(), 2), 3);
    expect(powerUsedPerSec(two, miningContent).toString()).toBe("3");
  });
});

describe("US2 — recovery-loop continuity with labs owned (power-split §5; the dispatch's named requirement)", () => {
  it("(e) tap-refuel auto-restarts the drills at the default share; the lab stays no-allocation", () => {
    let state = withFuel(withLabs(withDrills(fresh(), 3), 1), ZERO);
    expect(isGeneratorStarved(state, miningContent)).toBe(true);

    for (let i = 0; i < 5; i++) state = applyTap(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe("5");

    state = settleWindow(state, 1_000);
    expect(state.mine.inventory[coalChannel].toString()).toBe("10");
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("supply");
    expect(labsRunning(state, miningContent)).toBe(0);
    expect(labStopReason(state, miningContent)).toBe("no-allocation");
    expect(state.mine.power?.science?.toString()).toBe("0");
    expect(Object.keys(state.mine.power ?? {}).sort()).toEqual([
      "drillCount",
      "generatorCount",
      "labCount",
      "labSharePercent",
      "researchedIds",
      "science",
    ]);
  });
});

describe("US3 — scale-up: price exactness, the supply lift, the honest remainder (SC-003)", () => {
  it("(a) three consecutive buys deduct exactly each price on the wrapper curve", () => {
    expect(labPrice(miningContent, starterLabs).toString()).toBe(priceAt(0).toString());
    expect(labPrice(miningContent, starterLabs + 1).toString()).toBe(priceAt(1).toString());
    expect(labPrice(miningContent, starterLabs + 2).toString()).toBe(priceAt(2).toString());
    expect(priceAt(0).toString()).toBe("50");
    expect(priceAt(1).toNumber()).toBeCloseTo(57.5, 6);
    expect(priceAt(2).toNumber()).toBeCloseTo(66.125, 6);
    let state = withFuel(fresh(), d(200));
    state = buyLab(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(d(200).sub(priceAt(0)).toString());
    expect(state.mine.power?.labCount).toBe(1);
    state = buyLab(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      d(200).sub(priceAt(0)).sub(priceAt(1)).toString(),
    );
    expect(state.mine.power?.labCount).toBe(2);
    state = buyLab(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      d(200).sub(priceAt(0)).sub(priceAt(1)).sub(priceAt(2)).toString(),
    );
    expect(state.mine.power?.labCount).toBe(3);
  });

  it("(b) at supply 8 and p = 50 both labs run and up to four drills run", () => {
    let state = withFuel(
      withLabShare(withLabs(withDrills(withGenerators(fresh(), 4), 4), 2), 50),
      d(40),
    );
    expect(labsRunning(state, miningContent)).toBe(2);
    expect(labsStopped(state, miningContent)).toBe(0);
    expect(drillsRunning(state, miningContent)).toBe(4);
    expect(labSciencePerSec(state, miningContent).toString()).toBe("2");
    state = settleWindow(state, 1_000);
    expect(state.mine.power?.science?.toString()).toBe("2");
  });

  it("(c) a fractional allocation floors honestly: the weak generator leaves a visible remainder", () => {
    const weakContent: MiningContent = {
      ...miningContent,
      generators: [{ ...miningContent.generators[0], powerPerSec: d(3) }],
    };
    let state = withLabShare(withLabs(withDrills(withGenerators(fresh(), 1), 1), 1), 50);
    state = withFuel(state, d(20));
    expect(powerMadePerSec(state, weakContent).toString()).toBe("3");
    expect(labsRunning(state, weakContent)).toBe(0);
    expect(labStopReason(state, weakContent)).toBe("short");
    expect(drillsRunning(state, weakContent)).toBe(1);
    expect(drillsStopped(state, weakContent)).toBe(0);
    expect(powerUsedPerSec(state, weakContent).toString()).toBe("1");
    expect(powerUnusedPerSec(state, weakContent).toString()).toBe("2");

    const settled = settleLabs(
      settleDrills(settleGenerators(state, weakContent, 1_000), weakContent, 1_000),
      weakContent,
      1_000,
    );
    expect(settled.mine.inventory[coalChannel].toString()).toBe("22");
    expect(settled.mine.power?.science?.toString()).toBe("0");
  });

  it("(c2) the sum invariant holds at every authored share: used + unused = made, used never exceeds made", () => {
    const state = withFuel(withLabs(withDrills(withGenerators(fresh(), 2), 3), 1), d(20));
    const made = powerMadePerSec(state, miningContent);
    expect(made.toString()).toBe("4");
    for (const p of [0, 25, 26, 50, 75, 100]) {
      const at = withLabShare(state, p);
      const used = powerUsedPerSec(at, miningContent);
      const unused = powerUnusedPerSec(at, miningContent);
      expect(used.lte(made)).toBe(true);
      expect(unused.add(used).toString()).toBe(made.toString());
    }
  });
});