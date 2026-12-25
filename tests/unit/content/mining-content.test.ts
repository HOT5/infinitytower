import { describe, expect, it } from "vitest";
import { d } from "../../../src/lib/decimal";
import {
  miningContent,
  validateMiningContent,
  type MiningContent,
} from "../../../src/content/mining";

describe("miningContent", () => {
  it("ships valid new-slice content", () => {
    expect(validateMiningContent(miningContent)).toEqual([]);
  });

  it("ships the four ore channels with coal first", () => {
    expect(miningContent.oreTypes.map((o) => o.id)).toEqual(["coal", "iron", "copper", "gold"]);
  });

  it("prices every producer in coal and authors one fleet per ore", () => {
    expect(miningContent.generators[0].priceOreId).toBe("coal");
    expect(miningContent.generators[0].fuelOreId).toBe("coal");
    expect(miningContent.labs[0].priceOreId).toBe("coal");
    expect(miningContent.drills[0].priceOreId).toBe("coal");
    expect(miningContent.drills[0].digsOreId).toBe("coal");
    for (const drill of miningContent.drills) {
      expect(drill.priceOreId).toBe("coal");
      expect(miningContent.oreTypes.some((o) => o.id === drill.digsOreId)).toBe(true);
    }
    const dug = miningContent.drills.map((drill) => drill.digsOreId);
    expect(new Set(dug).size).toBe(dug.length);
  });

  it("starts with one generator and no drills or labs", () => {
    expect(miningContent.tuning.starterGenerators).toBe(1);
    expect(miningContent.tuning.starterDrills).toBe(0);
    expect(miningContent.tuning.starterLabs).toBe(0);
  });

  it("orders the coal research trio with steelworks gated on both rate upgrades", () => {
    const steelworks = miningContent.coalResearch.find((r) => r.id === "steelworks");
    expect(steelworks?.prereqIds).toEqual(["better-engine", "better-drill-bit"]);
    expect(steelworks?.effect.kind).toBe("eraGoal");
  });
});

describe("validateMiningContent", () => {
  it("flags an unknown tap ore", () => {
    const bad: MiningContent = {
      ...miningContent,
      tuning: { ...miningContent.tuning, tapYield: { oreId: "unobtainium", qty: d(1) } },
    };
    expect(validateMiningContent(bad).join(" ")).toContain("tapYield");
  });

  it("flags a non-positive generator rate", () => {
    const bad: MiningContent = {
      ...miningContent,
      generators: [{ ...miningContent.generators[0], powerPerSec: d(0) }],
    };
    expect(validateMiningContent(bad).join(" ")).toContain("powerPerSec");
  });

  it("flags price growth of 1 or less", () => {
    const bad: MiningContent = {
      ...miningContent,
      drills: [{ ...miningContent.drills[0], priceGrowth: 1 }],
    };
    expect(validateMiningContent(bad).join(" ")).toContain("priceGrowth");
  });

  it("flags a duplicate digsOreId across fleets", () => {
    const bad: MiningContent = {
      ...miningContent,
      drills: [
        ...miningContent.drills,
        { ...miningContent.drills[1], id: "iron-drill-2" },
      ],
    };
    expect(validateMiningContent(bad).join(" ")).toContain("duplicate digsOreId");
  });

  it("names the unknown digsOreId, not the drill id, in the ref problem message", () => {
    const bad: MiningContent = {
      ...miningContent,
      drills: [{ ...miningContent.drills[1], digsOreId: "unobtainium" }, ...miningContent.drills.slice(2)],
    };
    const problems = validateMiningContent(bad).join(" ");
    expect(problems).toContain(`digsOreId "unobtainium" not in oreTypes`);
    expect(problems).not.toContain(`digsOreId "${miningContent.drills[1].id}"`);
  });

  it("flags an unknown research prereq", () => {
    const bad: MiningContent = {
      ...miningContent,
      coalResearch: [{ ...miningContent.coalResearch[0], prereqIds: ["nope"] }, ...miningContent.coalResearch.slice(1)],
    };
    expect(validateMiningContent(bad).join(" ")).toContain("prereq");
  });

});

describe("village content validation", () => {
  it("flags invalid village values", () => {
    const bad = (patch: Partial<MiningContent["village"]>) =>
      validateMiningContent({ ...miningContent, village: { ...miningContent.village, ...patch } }).join(" ");
    expect(bad({ basePrice: d(0) })).toContain("basePrice");
    expect(bad({ priceGrowth: 1 })).toContain("priceGrowth");
    expect(bad({ bedsPerHouse: 0 })).toContain("bedsPerHouse");
    expect(bad({ arrivalIntervalSec: 0 })).toContain("arrivalIntervalSec");
    expect(bad({ housePowerDraw: d(0) })).toContain("housePowerDraw");
    expect(bad({ maxHouses: 0 })).toContain("maxHouses");
    expect(bad({ starterPopulation: 0 })).toContain("starterPopulation");
    expect(bad({ housePriceOreId: "unobtainium" })).toContain("housePriceOreId");
  });
});
