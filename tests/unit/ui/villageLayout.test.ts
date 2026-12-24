import { describe, expect, it } from "vitest";
import { LAYOUT, STAGE_DISPLAY, houseStage } from "../../../src/ui/components/villageLayout";
import { miningContent } from "../../../src/content/mining";

const content = miningContent;

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

function intersects(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

function contains(r: Rect, px: number, py: number): boolean {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function cellRect(c: number[]): Rect {
  return { x: c[0] * LAYOUT.cell, y: c[1] * LAYOUT.cell, w: LAYOUT.cell, h: LAYOUT.cell };
}

const sectorRects: Rect[] = [
  LAYOUT.sectors.mine.rect,
  LAYOUT.sectors.power.rect,
  LAYOUT.sectors.lab.rect,
];

const campfireRect: Rect = {
  x: LAYOUT.rest.campfire.x - 24,
  y: LAYOUT.rest.campfire.y - 24,
  w: 48,
  h: 48,
};

const propRects: Rect[] = [
  ...LAYOUT.trees.map(cellRect),
  ...LAYOUT.rocks.map(cellRect),
  ...LAYOUT.water.map(cellRect),
  ...LAYOUT.fences.run.map(cellRect),
  ...LAYOUT.fences.posts.map((p) => ({ x: p.x, y: p.y, w: LAYOUT.cell, h: LAYOUT.cell })),
];

const footprints: Rect[] = [
  ...sectorRects,
  LAYOUT.steelworks,
  campfireRect,
  ...LAYOUT.rest.tables,
  ...LAYOUT.plots,
];

function groundGridPoints(): { x: number; y: number }[] {
  const points: { x: number; y: number }[] = [];
  for (let x = 40; x <= 600; x += 80) {
    for (let y = 40; y <= 600; y += 80) {
      if (footprints.some((f) => contains(f, x, y))) continue;
      points.push({ x, y });
    }
  }
  return points;
}

describe("houseStage", () => {
  it("plot 0 upgrades at population 8 and 14", () => {
    expect(houseStage(7, 0)).toBe(0);
    expect(houseStage(8, 0)).toBe(1);
    expect(houseStage(13, 0)).toBe(1);
    expect(houseStage(14, 0)).toBe(2);
  });

  it("plot 11 upgrades at population 19 and 25", () => {
    expect(houseStage(18, 11)).toBe(0);
    expect(houseStage(19, 11)).toBe(1);
    expect(houseStage(24, 11)).toBe(1);
    expect(houseStage(25, 11)).toBe(2);
  });

  it("lets every plot reach stage 2 at max population", () => {
    const maxPopulation =
      content.village.starterPopulation + content.village.maxHouses * content.village.bedsPerHouse;
    expect(maxPopulation).toBe(26);
    for (let i = 0; i < content.village.maxHouses; i++) {
      expect(houseStage(maxPopulation, i)).toBe(2);
    }
  });

  it("clamps below 0 and above 2", () => {
    expect(houseStage(0, 0)).toBe(0);
    expect(houseStage(-10, 5)).toBe(0);
    expect(houseStage(1000, 0)).toBe(2);
  });

  it("is monotonic in population", () => {
    for (let p = 0; p < 30; p++) {
      for (let i = 0; i < content.village.maxHouses; i++) {
        expect(houseStage(p + 1, i)).toBeGreaterThanOrEqual(houseStage(p, i));
      }
    }
  });

  it("keeps every stage display size inside the plot cell", () => {
    for (const stage of STAGE_DISPLAY) {
      expect(stage.w).toBeLessThanOrEqual(72);
      expect(stage.h).toBeLessThanOrEqual(84);
    }
  });
});

describe("LAYOUT.plots", () => {
  it("has one plot per max house", () => {
    expect(LAYOUT.plots.length).toBe(content.village.maxHouses);
  });
});

describe("exclusion rules", () => {
  it("keeps every plot cell clear of path runs", () => {
    for (const plot of LAYOUT.plots) {
      for (const path of LAYOUT.paths) {
        expect(intersects(plot, path)).toBe(false);
      }
    }
  });

  it("keeps every plot cell clear of trees, rocks, fences, and water cells", () => {
    for (const plot of LAYOUT.plots) {
      for (const prop of propRects) {
        expect(intersects(plot, prop)).toBe(false);
      }
    }
  });

  it("places every door and anchor on open ground clear of structures", () => {
    for (const sector of Object.values(LAYOUT.sectors)) {
      for (const point of [sector.door, sector.anchor]) {
        expect(LAYOUT.paths.some((path) => contains(path, point.x, point.y))).toBe(true);
        expect(contains(LAYOUT.steelworks, point.x, point.y)).toBe(false);
        expect(contains(campfireRect, point.x, point.y)).toBe(false);
        for (const table of LAYOUT.rest.tables) {
          expect(contains(table, point.x, point.y)).toBe(false);
        }
        for (const plot of LAYOUT.plots) {
          expect(contains(plot, point.x, point.y)).toBe(false);
        }
      }
    }
  });

  it("keeps ground-grid wander points out of sector rects, steelworks, campfire, and occupied plots", () => {
    const forbidden: Rect[] = [...sectorRects, LAYOUT.steelworks, campfireRect, ...LAYOUT.plots];
    for (const point of groundGridPoints()) {
      for (const rect of forbidden) {
        expect(contains(rect, point.x, point.y)).toBe(false);
      }
    }
  });
});

describe("bounds", () => {
  it("keeps every rect within the 640x640 scene", () => {
    const rects: Rect[] = [
      ...sectorRects,
      LAYOUT.steelworks,
      LAYOUT.rest.plaza,
      ...LAYOUT.rest.tables,
      ...LAYOUT.plots,
      ...LAYOUT.paths,
      ...propRects,
    ];
    for (const rect of rects) {
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.y).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.w).toBeLessThanOrEqual(640);
      expect(rect.y + rect.h).toBeLessThanOrEqual(640);
    }
  });

  it("keeps every point within the 640x640 scene", () => {
    const points = [
      ...Object.values(LAYOUT.sectors).flatMap((s) => [s.door, s.anchor]),
      LAYOUT.rest.campfire,
      LAYOUT.spawn,
      LAYOUT.smokeOrigin,
    ];
    for (const point of points) {
      expect(point.x).toBeGreaterThanOrEqual(0);
      expect(point.y).toBeGreaterThanOrEqual(0);
      expect(point.x).toBeLessThanOrEqual(640);
      expect(point.y).toBeLessThanOrEqual(640);
    }
  });
});