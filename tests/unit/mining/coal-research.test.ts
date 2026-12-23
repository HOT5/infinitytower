import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { d, ZERO } from "../../../src/lib/decimal";
import type { Decimal } from "../../../src/lib/decimal";
import { miningContent } from "../../../src/content/mining";
import { createInitialMiningState } from "../../../src/engine/state";
import {
  buyCoalResearch,
  coalResearchViews,
  drillDigPerSec,
  drillStopReason,
  drillsRunning,
  drillsStopped,
  generatorBurnPerSec,
  isGeneratorStarved,
  powerMadePerSec,
  powerUsedPerSec,
  settleDrills,
  settleGenerators,
  settleLabs,
} from "../../../src/engine/power";
import {
  serialize,
  deserialize,
  SAVE_KEY,
  CURRENT_SAVE_VERSION,
} from "../../../src/engine/save/schema";
import { loadGame } from "../../../src/engine/save/storage";
import type { MiningState } from "../../../src/engine/model";

const T0 = 1_700_000_000_000;
const drill = miningContent.drills[0];
const coalChannel = drill.digsOreId;
const starterGenerators = miningContent.tuning.starterGenerators;

function fresh(): MiningState {
  return createInitialMiningState(miningContent, T0);
}

function withFuel(state: MiningState, amount: Decimal): MiningState {
  return {
    ...state,
    mine: { ...state.mine, inventory: { ...state.mine.inventory, [coalChannel]: amount } },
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

function withScience(state: MiningState, amount: Decimal): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, science: amount } } };
}

function withResearch(state: MiningState, ids: string[]): MiningState {
  const power = state.mine.power ?? { generatorCount: starterGenerators };
  return { ...state, mine: { ...state.mine, power: { ...power, researchedIds: ids } } };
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

function inventorySnapshot(state: MiningState): Record<string, string> {
  const out: Record<string, string> = {};
  for (const ore of miningContent.oreTypes) {
    out[ore.id] = (state.mine.inventory[ore.id] ?? ZERO).toString();
  }
  return out;
}

function siteRemainingTotal(state: MiningState, siteId: string): string {
  const remaining = state.mine.sites[siteId]?.remaining ?? {};
  return Object.values(remaining).reduce((a, x) => a.add(x), ZERO).toString();
}

describe("buyCoalResearch — exact deduction + the reject paths (US1 scenario 1; SC-001)", () => {
  it("(a) 200 science on the nose deducts exactly and leaves 0; below cost rejects, untouched", () => {
    const state = withScience(fresh(), d(200));
    const next = buyCoalResearch(state, miningContent, "better-engine");
    expect(next).not.toBe(state);
    expect(next.mine.power?.science?.toString()).toBe("0");
    expect(next.mine.power?.researchedIds).toEqual(["better-engine"]);

    const broke = withScience(fresh(), d(199));
    expect(buyCoalResearch(broke, miningContent, "better-engine")).toBe(broke);
    expect(broke.mine.power?.science?.toString()).toBe("199");
  });

  it("(b) unknown id and re-purchase return the SAME reference with science unchanged", () => {
    const state = withScience(fresh(), d(250));
    expect(buyCoalResearch(state, miningContent, "ghost-item")).toBe(state);
    expect(state.mine.power?.science?.toString()).toBe("250");

    const bought = buyCoalResearch(state, miningContent, "better-engine");
    expect(bought.mine.power?.science?.toString()).toBe("50");
    expect(buyCoalResearch(bought, miningContent, "better-engine")).toBe(bought);
    expect(bought.mine.power?.science?.toString()).toBe("50");
  });
});

describe("rate propagation — Better engine (US1 scenario 2; SC-001/SC-002)", () => {
  it("(c) power made lifts 2 × count -> 3 × count with the burn unchanged", () => {
    const state = withFuel(withScience(withGenerators(fresh(), 2), d(200)), d(10));
    expect(powerMadePerSec(state, miningContent).toString()).toBe("4");
    expect(generatorBurnPerSec(state, miningContent).toString()).toBe("2");

    const next = buyCoalResearch(state, miningContent, "better-engine");
    expect(powerMadePerSec(next, miningContent).toString()).toBe("6");
    expect(generatorBurnPerSec(next, miningContent).toString()).toBe("2");
  });

  it("(c) a supply-stopped drill restarts at the 0% default and coal/s reads the BASE dig rate until the bit is bought", () => {
    let state = withFuel(withScience(withDrills(fresh(), 3), d(200)), d(10));
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(1);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("2");

    state = buyCoalResearch(state, miningContent, "better-engine");
    expect(powerMadePerSec(state, miningContent).toString()).toBe("3");
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(drillDigPerSec(state, miningContent).toString()).toBe("9");

    const settled = settleWindow(state, 1_000);
    expect(settled.mine.inventory[coalChannel].toString()).toBe("18");
  });

  it("(d) starved wins over the override: power made stays 0 until fuel returns", () => {
    let state = buyCoalResearch(
      withFuel(withScience(fresh(), d(200)), ZERO),
      miningContent,
      "better-engine",
    );
    expect(isGeneratorStarved(state, miningContent)).toBe(true);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("0");

    state = withFuel(state, d(5));
    expect(isGeneratorStarved(state, miningContent)).toBe(false);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("3");
  });
});

describe("rate propagation — Better drill bit (US2; SC-001/SC-002)", () => {
  it("(a) 2 000 science on the nose deducts exactly and leaves 0; below cost rejects, untouched", () => {
    const state = withScience(fresh(), d(2000));
    const next = buyCoalResearch(state, miningContent, "better-drill-bit");
    expect(next.mine.power?.science?.toString()).toBe("0");
    expect(next.mine.power?.researchedIds).toEqual(["better-drill-bit"]);

    const broke = withScience(fresh(), d(1999));
    expect(buyCoalResearch(broke, miningContent, "better-drill-bit")).toBe(broke);
    expect(broke.mine.power?.science?.toString()).toBe("1999");
  });

  it("(b) re-purchase of the researched bit returns the SAME reference, nothing consumed", () => {
    const bought = buyCoalResearch(
      withScience(fresh(), d(2500)),
      miningContent,
      "better-drill-bit",
    );
    expect(bought.mine.power?.science?.toString()).toBe("500");
    expect(buyCoalResearch(bought, miningContent, "better-drill-bit")).toBe(bought);
    expect(bought.mine.power?.science?.toString()).toBe("500");
  });

  it("(c) the bit lifts the dig rate 3 -> 5 per running drill while counts, allocation and stopped stay put; the next window digs 5/drill", () => {
    let state = withFuel(
      withScience(withDrills(withGenerators(fresh(), 2), 3), d(2000)),
      d(20),
    );
    expect(drillDigPerSec(state, miningContent).toString()).toBe("9");
    expect(powerMadePerSec(state, miningContent).toString()).toBe("4");
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);

    state = buyCoalResearch(state, miningContent, "better-drill-bit");
    expect(drillDigPerSec(state, miningContent).toString()).toBe("15");
    expect(drillsRunning(state, miningContent)).toBe(3);
    expect(drillsStopped(state, miningContent)).toBe(0);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("4");
    expect(powerUsedPerSec(state, miningContent).toString()).toBe("3");

    const settled = settleWindow(state, 1_000);
    expect(settled.mine.inventory[coalChannel].toString()).toBe("33");
  });

  it("(d) research while drills are stopped: the purchase moves no machine — stopped counts stay whatever the allocation yields", () => {
    let state = withScience(
      withLabShare(withDrills(withGenerators(fresh(), 2), 4), 50),
      d(2000),
    );
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(2);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
    expect(drillDigPerSec(state, miningContent).toString()).toBe("6");

    state = buyCoalResearch(state, miningContent, "better-drill-bit");
    expect(drillsRunning(state, miningContent)).toBe(2);
    expect(drillsStopped(state, miningContent)).toBe(2);
    expect(drillStopReason(state, miningContent)).toBe("diverted");
    expect(drillDigPerSec(state, miningContent).toString()).toBe("10");
  });
});

describe("Steelworks — the era goal gate (US3; SC-008)", () => {
  it("(a) with a prereq missing the gate holds even at 40 000+ science: reject, same reference, science untouched", () => {
    const neither = withScience(fresh(), d(40000));
    expect(buyCoalResearch(neither, miningContent, "steelworks")).toBe(neither);
    expect(neither.mine.power?.science?.toString()).toBe("40000");

    const onlyEngine = withResearch(withScience(fresh(), d(50000)), ["better-engine"]);
    expect(buyCoalResearch(onlyEngine, miningContent, "steelworks")).toBe(onlyEngine);
    expect(onlyEngine.mine.power?.science?.toString()).toBe("50000");

    const onlyBit = withResearch(withScience(fresh(), d(50000)), ["better-drill-bit"]);
    expect(buyCoalResearch(onlyBit, miningContent, "steelworks")).toBe(onlyBit);
    expect(onlyBit.mine.power?.science?.toString()).toBe("50000");
  });

  it("(b) the gate opens with both rate items researched: 40 000 on the nose deducts exactly, balance 0, the id appends", () => {
    const state = withResearch(
      withScience(fresh(), d(40000)),
      ["better-engine", "better-drill-bit"],
    );
    const next = buyCoalResearch(state, miningContent, "steelworks");
    expect(next).not.toBe(state);
    expect(next.mine.power?.science?.toString()).toBe("0");
    expect(next.mine.power?.researchedIds).toEqual([
      "better-engine",
      "better-drill-bit",
      "steelworks",
    ]);
  });

  it("(c) the researched flag survives serialize -> deserialize; the era-goal view reads researched only after purchase", () => {
    const gated = coalResearchViews(
      withResearch(fresh(), ["better-engine", "better-drill-bit"]),
      miningContent,
    );
    expect(gated[2].status).toBe("available");

    const bought = buyCoalResearch(
      withResearch(withScience(fresh(), d(40000)), ["better-engine", "better-drill-bit"]),
      miningContent,
      "steelworks",
    );
    const back = deserialize(serialize(bought));
    expect(back.mine.power?.researchedIds).toContain("steelworks");
    expect(coalResearchViews(back, miningContent)[2].status).toBe("researched");
  });

  it("(d) re-purchase after the era goal is bought consumes nothing", () => {
    const bought = buyCoalResearch(
      withResearch(withScience(fresh(), d(40000)), ["better-engine", "better-drill-bit"]),
      miningContent,
      "steelworks",
    );
    expect(buyCoalResearch(bought, miningContent, "steelworks")).toBe(bought);
    expect(bought.mine.power?.science?.toString()).toBe("0");
  });
});

describe("coalResearchViews — statuses across the ladder (SC-008 preview)", () => {
  it("(e) statuses + missingPrereqIds for all three items; the era goal reads researched only after purchase", () => {
    const freshViews = coalResearchViews(fresh(), miningContent);
    expect(freshViews.map((v) => v.item.id)).toEqual([
      "better-engine",
      "better-drill-bit",
      "steelworks",
    ]);
    expect(freshViews.map((v) => v.status)).toEqual(["available", "available", "locked"]);
    expect(freshViews[2].missingPrereqIds).toEqual(["better-engine", "better-drill-bit"]);

    const one = coalResearchViews(withResearch(fresh(), ["better-engine"]), miningContent);
    expect(one.map((v) => v.status)).toEqual(["researched", "available", "locked"]);
    expect(one[2].missingPrereqIds).toEqual(["better-drill-bit"]);

    const two = coalResearchViews(
      withResearch(fresh(), ["better-engine", "better-drill-bit"]),
      miningContent,
    );
    expect(two.map((v) => v.status)).toEqual(["researched", "researched", "available"]);
    expect(two[2].missingPrereqIds).toEqual([]);

    const all = coalResearchViews(
      withResearch(fresh(), ["better-engine", "better-drill-bit", "steelworks"]),
      miningContent,
    );
    expect(all.map((v) => v.status)).toEqual(["researched", "researched", "researched"]);
  });
});

describe("save surface — researchedIds round-trip + degradation (SC-004; Constitution V)", () => {
  const originalWarn = console.warn;
  beforeEach(() => {
    localStorage.clear();
    console.warn = vi.fn();
  });
  afterEach(() => {
    console.warn = originalWarn;
  });

  it("flags survive serialize -> deserialize", () => {
    const state = withResearch(fresh(), ["better-engine", "steelworks"]);
    const back = deserialize(serialize(state));
    expect(back.mine.power?.researchedIds).toEqual(["better-engine", "steelworks"]);
  });

  it("missing field seeds [] + warns with the mine.power substring", () => {
    const raw = serialize(fresh());
    delete (raw.mine.power as { researchedIds?: unknown }).researchedIds;
    const back = deserialize(raw);
    expect(back.mine.power?.researchedIds).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });

  it("unknown ids drop + warn; the rest of the save survives", () => {
    const raw = serialize(fresh());
    (raw.mine.power as { researchedIds?: unknown }).researchedIds = ["better-engine", "ghost-item"];
    const back = deserialize(raw);
    expect(back.mine.power?.researchedIds).toEqual(["better-engine"]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("ghost-item"));
  });

  it("non-string entries drop; duplicates collapse", () => {
    const raw = serialize(fresh());
    (raw.mine.power as { researchedIds?: unknown }).researchedIds = [
      42,
      "better-engine",
      "better-engine",
    ];
    const back = deserialize(raw);
    expect(back.mine.power?.researchedIds).toEqual(["better-engine"]);
  });

  it("non-array seeds [] + warn", () => {
    const raw = serialize(fresh());
    (raw.mine.power as { researchedIds?: unknown }).researchedIds = "better-engine";
    const back = deserialize(raw);
    expect(back.mine.power?.researchedIds).toEqual([]);
    expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("mine.power"));
  });

  it("loadGame never throws on a save with a malformed researchedIds", () => {
    const raw = serialize(fresh());
    (raw.mine.power as { researchedIds?: unknown }).researchedIds = "not-an-array";
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ version: CURRENT_SAVE_VERSION, savedAt: T0, state: raw }),
    );
    const state = loadGame(miningContent, T0);
    expect(state.mine.power?.researchedIds).toEqual([]);
  });
});

describe("isolation — science is the only channel (SC-007; FR-010/FR-011)", () => {
  it("the full ladder moves no inventory, credits, sites, robots or rng", () => {
    let state = withFuel(withScience(withDrills(fresh(), 3), d(42200)), d(50));
    const invBefore = inventorySnapshot(state);
    const creditsBefore = state.mine.credits.toString();
    const rngBefore = JSON.stringify(state.rng);
    const siteBefore = siteRemainingTotal(state, state.mine.activeShaftId);
    const robotsBefore = JSON.stringify(state.mine.ownedMiners);

    state = buyCoalResearch(state, miningContent, "better-engine");
    state = buyCoalResearch(state, miningContent, "better-drill-bit");
    state = buyCoalResearch(state, miningContent, "steelworks");

    expect(inventorySnapshot(state)).toEqual(invBefore);
    expect(state.mine.credits.toString()).toBe(creditsBefore);
    expect(JSON.stringify(state.rng)).toBe(rngBefore);
    expect(siteRemainingTotal(state, state.mine.activeShaftId)).toBe(siteBefore);
    expect(JSON.stringify(state.mine.ownedMiners)).toBe(robotsBefore);
    expect(state.mine.power?.science?.toString()).toBe("0");
    expect(state.mine.power?.researchedIds).toEqual([
      "better-engine",
      "better-drill-bit",
      "steelworks",
    ]);
  });
});

describe("default identity — the SC-003 lock", () => {
  it("with flags [], power made, dig rate and a settle window equal the base values byte-for-byte", () => {
    const state = withFuel(withDrills(withGenerators(fresh(), 2), 3), d(20));
    expect(state.mine.power?.researchedIds).toEqual([]);
    expect(powerMadePerSec(state, miningContent).toString()).toBe("4");
    expect(drillDigPerSec(state, miningContent).toString()).toBe("9");

    const settled = settleWindow(state, 1_000);
    expect(settled.mine.inventory[coalChannel].toString()).toBe("27");
    expect(drillsRunning(settled, miningContent)).toBe(3);
  });
});