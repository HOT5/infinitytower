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
  drillDigPerSec,
  drillPrice,
  drillStopReason,
  drillsRunning,
  drillsStopped,
  generatorBurnPerSec,
  isGeneratorStarved,
  powerMadePerSec,
  powerUsedPerSec,
  settleDrills,
  settleGenerators,
} from "../../../src/engine/power";
import { sellAll, sellOre } from "../../../src/engine/economy";
import { sellMinerOre, tickMiner } from "../../../src/engine/autoMiner";
import { serialize, deserialize } from "../../../src/engine/save/schema";
import type { MiningState, OwnedMinerState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;
const drill = miningContent.drills[0];
const gen = miningContent.generators[0];
const coalChannel = drill.digsOreId;
const starterGenerators = miningContent.tuning.starterGenerators;
const starterDrills = miningContent.tuning.starterDrills;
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

function settleWindow(state: MiningState, elapsedMs: number): MiningState {
  const generatorsSettled = settleGenerators(state, miningContent, elapsedMs);
  return settleDrills(generatorsSettled, miningContent, elapsedMs);
}

function siteRemainingTotal(state: MiningState, siteId: string): string {
  const remaining = state.mine.sites[siteId]?.remaining ?? {};
  return Object.values(remaining).reduce((a, x) => a.add(x), ZERO).toString();
}

const priceAt = (k: number) => drill.basePrice.mul(d(drill.priceGrowth).pow(k));

describe("buyDrill — purchase (US1 scenario 1; SC-003 first points)", () => {
  it("(a) fresh game deducts EXACTLY the first price, count rises, next price is the wrapper curve", () => {
    const state = fresh();
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.toString(),
    );
    const price = drillPrice(miningContent, starterDrills);
    expect(price.toString()).toBe(priceAt(0).toString());
    const next = buyDrill(state, miningContent);
    expect(next.mine.inventory[coalChannel].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.sub(price).toString(),
    );
    expect(next.mine.power?.drillCount).toBe(starterDrills + 1);
    expect(next.mine.power?.generatorCount).toBe(starterGenerators);
    expect(drillPrice(miningContent, starterDrills + 1).toString()).toBe(priceAt(1).toString());
  });

  it("(b) below price: SAME reference, nothing spent", () => {
    const state = withFuel(fresh(), priceAt(0).sub(d(1)));
    expect(buyDrill(state, miningContent)).toBe(state);
  });

  it("(c) affordable AT equality: a stock of exactly the price succeeds", () => {
    const state = withFuel(fresh(), priceAt(0));
    const next = buyDrill(state, miningContent);
    expect(next.mine.inventory[coalChannel].toString()).toBe("0");
    expect(next.mine.power?.drillCount).toBe(starterDrills + 1);
  });
});

describe("settleDrills — the idle loop (US1 scenario 2; SC-001)", () => {
  it("(d) ten 1-s windows totalling 10_000 ms from the purchase state: +30 dug, -10 burned, stock 10 -> 30, zero taps", () => {
    let state = buyDrill(fresh(), miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      miningContent.tuning.starterCoalGrant.qty.sub(priceAt(0)).toString(),
    );
    state = settleWindow(state, 1_000);
    expect(state.mine.inventory[coalChannel].toString()).toBe("12");
    for (let i = 0; i < 9; i++) state = settleWindow(state, 1_000);
    expect(state.mine.inventory[coalChannel].toString()).toBe("30");
    expect(isGeneratorStarved(state, miningContent)).toBe(false);
    expect(drillsRunning(state, miningContent)).toBe(1);
  });

  it("a single window that burns the whole stock stops the drills in that window (post-burn read)", () => {
    const state = buyDrill(fresh(), miningContent);
    const next = settleWindow(state, 10_000);
    const starved = settleGenerators(state, miningContent, 10_000);
    expect(starved.mine.inventory[coalChannel].toString()).toBe("0");
    expect(isGeneratorStarved(starved, miningContent)).toBe(true);
    expect(settleDrills(starved, miningContent, 10_000)).toBe(starved);
    expect(next.mine.inventory[coalChannel].toString()).toBe("0");
  });

  it("(e1) no-ops: owned 0 / elapsed <= 0 / fractional supply below one draw return the SAME reference", () => {
    const none = fresh();
    expect(settleDrills(none, miningContent, 1_000)).toBe(none);
    const one = withDrills(fresh(), 1);
    expect(settleDrills(one, miningContent, 0)).toBe(one);
    expect(settleDrills(one, miningContent, -100)).toBe(one);
    const weak: MiningContent = {
      ...miningContent,
      generators: [{ ...gen, powerPerSec: d(0.5) }],
    };
    const weakState = withFuel(one, d(20));
    expect(settleDrills(weakState, weak, 1_000)).toBe(weakState);
  });

  it("(e2) helpers read 0/null/ZERO gracefully at owned 0, an absent slice and invalid content", () => {
    const none = fresh();
    expect(drillsRunning(none, miningContent)).toBe(0);
    expect(drillsStopped(none, miningContent)).toBe(0);
    expect(drillStopReason(none, miningContent)).toBeNull();
    expect(powerUsedPerSec(none, miningContent).toString()).toBe("0");
    expect(drillDigPerSec(none, miningContent).toString()).toBe("0");
    const absent: MiningState = { ...none, mine: { ...none.mine, power: undefined } };
    expect(drillsRunning(absent, miningContent)).toBe(0);
    expect(drillsStopped(absent, miningContent)).toBe(0);
    expect(drillStopReason(absent, miningContent)).toBeNull();
    expect(powerUsedPerSec(absent, miningContent).toString()).toBe("0");
    expect(drillDigPerSec(absent, miningContent).toString()).toBe("0");
    const noDrillContent: MiningContent = { ...miningContent, drills: [] };
    const ownedNoContent = withDrills(none, 2);
    expect(settleDrills(ownedNoContent, noDrillContent, 1_000)).toBe(ownedNoContent);
    expect(drillPrice(noDrillContent, 0).toString()).toBe("0");
    expect(drillsRunning(withDrills(none, 2), noDrillContent)).toBe(0);
    expect(drillStopReason(withDrills(none, 2), noDrillContent)).toBeNull();
    expect(powerUsedPerSec(withDrills(none, 2), noDrillContent).toString()).toBe("0");
    expect(drillDigPerSec(withDrills(none, 2), noDrillContent).toString()).toBe("0");
  });

  it("(e3) invalid content: buyDrill and drillsStopped degrade without throwing", () => {
    const state = withDrills(fresh(), 2);
    const noDrillContent: MiningContent = { ...miningContent, drills: [] };
    expect(buyDrill(state, noDrillContent)).toBe(state);
    expect(drillsStopped(state, noDrillContent)).toBe(0);
  });
});

describe("legacy isolation (owner answer 3 / FR-002)", () => {
  it("(f) a settle with drills running leaves veins, robots, RNG and shaft state untouched", () => {
    const state = withFuel(withDrills(fresh(), 1), d(20));
    const next = settleWindow(state, 5_000);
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
  it("(g) a seeded replay reproduces exact dig, power and price outcomes", () => {
    const replay = (): string[] => {
      let state = buyDrill(fresh(), miningContent);
      const out: string[] = [];
      out.push(drillPrice(miningContent, starterDrills + 1).toString());
      state = settleWindow(state, 1_000);
      out.push(state.mine.inventory[coalChannel].toString());
      out.push(String(drillsRunning(state, miningContent)));
      state = applyTap(state, miningContent);
      state = settleWindow(withDrills(state, 2), 2_000);
      out.push(state.mine.inventory[coalChannel].toString());
      out.push(String(drillsRunning(state, miningContent)));
      out.push(drillStopReason(state, miningContent) ?? "none");
      return out;
    };
    expect(replay()).toEqual(replay());
  });
});

describe("preservation rule (contract §4 — the two mandatory regressions)", () => {
  it("(h1) buyGenerator with drills owned keeps drillCount", () => {
    const state = withFuel(withDrills(fresh(), 2), d(40));
    const next = buyGenerator(state, miningContent);
    expect(next.mine.power?.generatorCount).toBe(starterGenerators + 1);
    expect(next.mine.power?.drillCount).toBe(2);
  });

  it("(h2) buyDrill keeps generatorCount", () => {
    const state = withFuel(withGenerators(withDrills(fresh(), 1), 3), d(40));
    const next = buyDrill(state, miningContent);
    expect(next.mine.power?.drillCount).toBe(2);
    expect(next.mine.power?.generatorCount).toBe(3);
  });
});

describe("SC-005 — save round-trip + malformed-slice degradation", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("drill count survives serialize -> deserialize", () => {
    const state = withFuel(withDrills(fresh(), 2), d(7));
    const back = deserialize(serialize(state));
    expect(back.mine.power?.drillCount).toBe(2);
    expect(back.mine.power?.generatorCount).toBe(starterGenerators);
    expect(back.mine.inventory[coalChannel].toString()).toBe("7");
  });

  it("a missing or malformed drillCount on a valid slice seeds the starter count + warns, never throws", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const bads: unknown[] = [
      { generatorCount: 2 },
      { generatorCount: 2, drillCount: -1 },
      { generatorCount: 2, drillCount: "abc" },
      { generatorCount: 2, drillCount: Infinity },
    ];
    for (const bad of bads) {
      const raw = serialize(fresh());
      (raw.mine as { power?: unknown }).power = bad;
      const back = deserialize(raw);
      expect(back.mine.power?.drillCount).toBe(starterDrills);
      expect(back.mine.power?.generatorCount).toBe(2);
    }
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });

  it("a well-formed fractional drillCount truncates (prestige-points precedent)", () => {
    const raw = serialize(fresh());
    raw.mine.power = { generatorCount: 1, drillCount: 2.9 };
    const back = deserialize(raw);
    expect(back.mine.power?.drillCount).toBe(2);
  });

  it("whole-slice absence seeds both starter counts + warns", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const raw = serialize(fresh());
    delete (raw.mine as { power?: unknown }).power;
    const back = deserialize(raw);
    expect(back.mine.power?.generatorCount).toBe(starterGenerators);
    expect(back.mine.power?.drillCount).toBe(starterDrills);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });
});

describe("US2 — allocation split, starved state, recovery loop (SC-002; owner addition 4)", () => {
  it("(a) 3 drills + 1 fueled generator: exactly 2 run, the third stops with the SUPPLY reason", () => {
    const state = withDrills(fresh(), 3);
    expect(isGeneratorStarved(state, miningContent)).toBe(false);
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(powerUsedPerSec(state, miningContent).toString()).toBe(d(2).toString());
    expect(drillDigPerSec(state, miningContent).toString()).toBe(d(6).toString());
    expect(drillStopReason(state, miningContent)).toBe("supply");

    const next = settleWindow(state, 5_000);
    expect(next.mine.inventory[coalChannel].toString()).toBe("45");
    expect(drillsRunning(next, miningContent)).toBe(2);
    expect(drillStopReason(next, miningContent)).toBe("supply");
  });

  it("(b) starved: every drill stopped with the STARVED reason, nothing dug", () => {
    const state = withFuel(withDrills(fresh(), 3), ZERO);
    expect(isGeneratorStarved(state, miningContent)).toBe(true);
    const next = settleWindow(state, 5_000);
    expect(next).toBe(state);
    expect(next.mine.inventory[coalChannel].toString()).toBe("0");
    expect(drillsRunning(next, miningContent)).toBe(0);
    expect(drillsStopped(next, miningContent)).toBe(3);
    expect(drillStopReason(next, miningContent)).toBe("starved");
  });

  it("(c) owned 0: nothing stopped, reason null — even while the generators are starved", () => {
    const state = withFuel(fresh(), ZERO);
    expect(isGeneratorStarved(state, miningContent)).toBe(true);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(drillStopReason(state, miningContent)).toBeNull();
  });

  it("(d) THE RECOVERY LOOP: tap -> coal -> generator fuel -> power -> drills auto-restart and dig", () => {
    let state = withFuel(withDrills(fresh(), 3), ZERO);
    expect(drillsRunning(state, miningContent)).toBe(0);
    expect(drillStopReason(state, miningContent)).toBe("starved");

    for (let i = 0; i < 5; i++) state = applyTap(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe("5");
    expect(isGeneratorStarved(state, miningContent)).toBe(false);

    const burned = settleGenerators(state, miningContent, 1_000);
    expect(burned.mine.inventory[coalChannel].toString()).toBe("4");
    expect(drillsRunning(burned, miningContent)).toBe(2);

    const dug = settleDrills(burned, miningContent, 1_000);
    expect(dug.mine.inventory[coalChannel].toString()).toBe("10");
    expect(drillsRunning(dug, miningContent)).toBe(2);
    expect(drillsStopped(dug, miningContent)).toBe(1);

    expect(Object.keys(dug.mine.power ?? {}).sort()).toEqual(["drillCount", "generatorCount", "labCount", "labSharePercent", "researchedIds", "science"]);
  });
});

describe("US3 — scale-up: prices, supply increments, drill-output sell safety (SC-003/SC-004/SC-008)", () => {
  it("(a) price exactness at seed, after one purchase, after two — the same wrapper ops", () => {
    expect(drillPrice(miningContent, starterDrills).toString()).toBe(priceAt(0).toString());
    expect(drillPrice(miningContent, starterDrills + 1).toString()).toBe(priceAt(1).toString());
    expect(drillPrice(miningContent, starterDrills + 2).toString()).toBe(priceAt(2).toString());
    expect(priceAt(0).toString()).toBe("10");
    expect(priceAt(1).toString()).toBe("11.5");
    expect(priceAt(2).toNumber()).toBeCloseTo(13.225, 6);
    expect(drillPrice(miningContent, 0).toString()).toBe(priceAt(0).toString());
  });

  it("(b) three consecutive buys deduct exactly each time; the third leaves 1 of 3 stopped with 1 fueled generator", () => {
    let state = withFuel(fresh(), d(40));
    state = buyDrill(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(d(40).sub(priceAt(0)).toString());
    expect(state.mine.power?.drillCount).toBe(1);
    state = buyDrill(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      d(40).sub(priceAt(0)).sub(priceAt(1)).toString(),
    );
    expect(state.mine.power?.drillCount).toBe(2);
    state = buyDrill(state, miningContent);
    expect(state.mine.inventory[coalChannel].toString()).toBe(
      d(40).sub(priceAt(0)).sub(priceAt(1)).sub(priceAt(2)).toString(),
    );
    expect(state.mine.power?.drillCount).toBe(3);
    expect(isGeneratorStarved(state, miningContent)).toBe(false);
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(drillStopReason(state, miningContent)).toBe("supply");
  });

  it("(c) buying a 2nd generator lifts supply to 4 — all 3 drills run on the next settle", () => {
    let state = withFuel(withGenerators(withDrills(fresh(), 3), 1), d(40));
    expect(powerMadePerSec(state, miningContent).toString()).toBe(d(2).toString());
    expect(drillsRunning(state, miningContent)).toBe(2);
    state = buyGenerator(state, miningContent);
    expect(state.mine.power?.generatorCount).toBe(2);
    expect(state.mine.power?.drillCount).toBe(3);
    expect(state.mine.inventory[coalChannel].toString()).toBe(d(40).sub(d(15)).toString());
    expect(powerMadePerSec(state, miningContent).toString()).toBe(d(4).toString());
    expect(generatorBurnPerSec(state, miningContent).toString()).toBe(d(2).toString());
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(drillStopReason(state, miningContent)).toBeNull();
    const next = settleWindow(state, 5_000);
    expect(next.mine.inventory[coalChannel].toString()).toBe("60");
    expect(drillDigPerSec(next, miningContent).toString()).toBe(d(9).toString());
    expect(powerUsedPerSec(next, miningContent).toString()).toBe(d(3).toString());
  });

  it("(d) SC-008: drill-dug coal survives every sell path (FR-011 — 062 guards, no new code)", () => {
    let state = withFuel(withDrills(fresh(), 1), d(20));
    state = settleWindow(state, 10_000);
    expect(state.mine.inventory[coalChannel].toString()).toBe("40");

    let mixed = withPrice(state, sellableId, d(2));
    mixed = {
      ...mixed,
      mine: {
        ...mixed.mine,
        inventory: { ...mixed.mine.inventory, [sellableId]: d(10) },
      },
    };
    const soldAll = sellAll(mixed, miningContent);
    expect(soldAll.mine.inventory[coalChannel].toString()).toBe("40");
    expect(soldAll.mine.inventory[sellableId].eq(0)).toBe(true);
    expect(soldAll.mine.credits.toString()).toBe(d(10).mul(d(2)).toString());

    expect(sellOre(mixed, miningContent, coalChannel)).toBe(mixed);

    const robotState: MiningState = {
      ...mixed,
      mine: { ...mixed.mine, ownedMiners: [crawlerMiner({ [coalChannel]: d(9) })] },
    };
    expect(sellMinerOre(robotState, miningContent, "crawler")).toBe(robotState);
    expect(robotState.mine.inventory[coalChannel].toString()).toBe("40");

    const autoSellState: MiningState = {
      ...mixed,
      mine: {
        ...mixed.mine,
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
    expect(result.state.mine.inventory[coalChannel].toString()).toBe("40");
  });
});