import {
  buildCoinGrid,
  CELL,
  GRID,
  mixTone,
  oreCellArt,
  polygon,
  seedFor,
  shadeOf,
} from "../../src/ui/components/veinFieldArt";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

function recordingContext(): { ctx: CanvasRenderingContext2D; rects: Rect[]; translates: number[][] } {
  const rects: Rect[] = [];
  const translates: number[][] = [];
  const ctx = {
    fillStyle: "",
    fillRect(x: number, y: number, w: number, h: number): void {
      rects.push({ x, y, w, h, color: ctx.fillStyle });
    },
    save(): void {},
    restore(): void {},
    translate(x: number, y: number): void {
      translates.push([x, y]);
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, rects, translates };
}

describe("veinFieldArt ported primitives", () => {
  it("seedFor reproduces the designer FNV-1a golden values", () => {
    expect(seedFor("mix:Copper")).toBe(1971625856);
    expect(seedFor("Coal")).toBe(1952841722);
  });

  it("shadeOf reproduces the designer channel-shift golden values", () => {
    expect(shadeOf("#C99F57", 35)).toBe("#ecc27a");
    expect(shadeOf("#50535B", -38)).toBe("#2a2d35");
    expect(shadeOf("#65645d", 17)).toBe("#76756e");
    expect(shadeOf("#c59967", -21)).toBe("#b08452");
  });

  it("polygon rasterizes the mockup host silhouette scanline-exactly", () => {
    const { ctx, rects } = recordingContext();
    polygon(ctx, [[2, 13], [5, 7], [13, 3], [20, 5], [23, 11], [21, 18], [15, 22], [6, 20]], "#68777b");
    expect(rects).toEqual([
      { x: 12, y: 3, w: 3, h: 1, color: "#68777b" },
      { x: 10, y: 4, w: 8, h: 1, color: "#68777b" },
      { x: 8, y: 5, w: 12, h: 1, color: "#68777b" },
      { x: 6, y: 6, w: 15, h: 1, color: "#68777b" },
      { x: 5, y: 7, w: 16, h: 1, color: "#68777b" },
      { x: 4, y: 8, w: 18, h: 1, color: "#68777b" },
      { x: 4, y: 9, w: 18, h: 1, color: "#68777b" },
      { x: 3, y: 10, w: 20, h: 1, color: "#68777b" },
      { x: 3, y: 11, w: 20, h: 1, color: "#68777b" },
      { x: 2, y: 12, w: 21, h: 1, color: "#68777b" },
      { x: 2, y: 13, w: 20, h: 1, color: "#68777b" },
      { x: 3, y: 14, w: 19, h: 1, color: "#68777b" },
      { x: 3, y: 15, w: 19, h: 1, color: "#68777b" },
      { x: 4, y: 16, w: 17, h: 1, color: "#68777b" },
      { x: 5, y: 17, w: 16, h: 1, color: "#68777b" },
      { x: 5, y: 18, w: 15, h: 1, color: "#68777b" },
      { x: 6, y: 19, w: 13, h: 1, color: "#68777b" },
      { x: 8, y: 20, w: 9, h: 1, color: "#68777b" },
      { x: 13, y: 21, w: 3, h: 1, color: "#68777b" },
    ]);
  });

  it("ores the coin cell with the catalog tone and the mockup index alternation", () => {
    expect(mixTone("Copper")).toBe("#C99F57");
    expect(mixTone("coal")).toBe("#50535B");
    expect(mixTone("Unknown mix")).toBe("#77756A");

    const even = recordingContext();
    oreCellArt(even.ctx, 0, 0, "Copper", 0);
    expect(even.rects.some((rect) => rect.color === "#C99F57")).toBe(true);
    expect(even.rects.some((rect) => rect.color === "#3d4c50")).toBe(true);

    const odd = recordingContext();
    oreCellArt(odd.ctx, 0, 0, "Copper", 1);
    expect(odd.rects.some((rect) => rect.color === "#b48a42")).toBe(true);
    expect(odd.rects.some((rect) => rect.color === "#2b3941")).toBe(true);
    expect(odd.rects.some((rect) => rect.color === "#C99F57")).toBe(false);
  });

  it("decorates the whole field with the uniform coin grid and never leaks mix data", () => {
    const { ctx, rects, translates } = recordingContext();
    buildCoinGrid(ctx);
    const total = GRID.width * GRID.height;
    expect(translates).toHaveLength(total);
    expect(translates[0]).toEqual([GRID.left * CELL, GRID.top * CELL]);
    expect(translates[1]).toEqual([GRID.left * CELL + CELL, GRID.top * CELL]);
    expect(translates[total - 1]).toEqual([
      (GRID.left + GRID.width - 1) * CELL,
      (GRID.top + GRID.height - 1) * CELL,
    ]);
    const veinRects = 21;
    const bright = rects.filter((rect) => rect.color === "#c59967").length;
    const dimmed = rects.filter((rect) => rect.color === "#b08452").length;
    expect(bright).toBe(Math.ceil(total / 5) * veinRects);
    expect(dimmed).toBe((total - Math.ceil(total / 5)) * veinRects);
    const colors = new Set(rects.map((rect) => rect.color));
    expect(colors.has("#3d4c50")).toBe(true);
    expect(colors.has("#2b3941")).toBe(true);
    for (const leak of ["#C99F57", "#50535B", "#A37149", "#C0BFC4"]) {
      expect(colors.has(leak)).toBe(false);
    }
  });
});