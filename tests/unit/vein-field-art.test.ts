import {
  mixTone,
  oreCellArt,
  polygon,
  seedFor,
  shadeOf,
} from "../../src/ui/components/veinFieldArt";
import { atlasImage } from "../../src/ui/components/veinAtlas";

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
  });

  it("takes the drawCoin fallback branch while the atlas is absent", () => {
    expect(atlasImage()).toBeNull();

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
});