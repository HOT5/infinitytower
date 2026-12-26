import { polygon, seedFor, shadeOf } from "../../src/ui/components/veinFieldArt";

interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
  color: string;
}

function recordingContext(): { ctx: CanvasRenderingContext2D; rects: Rect[] } {
  const rects: Rect[] = [];
  const ctx = {
    fillStyle: "",
    fillRect(x: number, y: number, w: number, h: number): void {
      rects.push({ x, y, w, h, color: ctx.fillStyle });
    },
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, rects };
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
  });

  it("polygon rasterizes the Split-stone silhouette scanline-exactly", () => {
    const { ctx, rects } = recordingContext();
    polygon(ctx, [[3, 11], [8, 5], [16, 3], [20, 6], [22, 14], [18, 20], [8, 21], [3, 17]], "#292a2b");
    expect(rects).toEqual([
      { x: 14, y: 3, w: 3, h: 1, color: "#292a2b" },
      { x: 10, y: 4, w: 8, h: 1, color: "#292a2b" },
      { x: 8, y: 5, w: 11, h: 1, color: "#292a2b" },
      { x: 7, y: 6, w: 13, h: 1, color: "#292a2b" },
      { x: 6, y: 7, w: 14, h: 1, color: "#292a2b" },
      { x: 5, y: 8, w: 16, h: 1, color: "#292a2b" },
      { x: 4, y: 9, w: 17, h: 1, color: "#292a2b" },
      { x: 3, y: 10, w: 18, h: 1, color: "#292a2b" },
      { x: 3, y: 11, w: 18, h: 1, color: "#292a2b" },
      { x: 3, y: 12, w: 19, h: 1, color: "#292a2b" },
      { x: 3, y: 13, w: 19, h: 1, color: "#292a2b" },
      { x: 3, y: 14, w: 19, h: 1, color: "#292a2b" },
      { x: 3, y: 15, w: 18, h: 1, color: "#292a2b" },
      { x: 3, y: 16, w: 17, h: 1, color: "#292a2b" },
      { x: 4, y: 17, w: 16, h: 1, color: "#292a2b" },
      { x: 5, y: 18, w: 14, h: 1, color: "#292a2b" },
      { x: 6, y: 19, w: 12, h: 1, color: "#292a2b" },
      { x: 7, y: 20, w: 6, h: 1, color: "#292a2b" },
    ]);
  });
});