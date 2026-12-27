import { describe, expect, it } from "vitest";
import {
  BACKDROP_TREES,
  HERO,
  SCENE_H,
  SCENE_W,
  SQUARE,
  burst,
  buildGlints,
  buildTerrain,
  cedarProject,
  createFall,
  createForestAudio,
  drawParticles,
  drawWater,
  paintCedar,
  paintExtended,
  riverY,
  seededRng,
  stepFall,
  stepParticles,
  strikeFall,
  treeSeed,
  FALL_DIRS,
  fallDir,
  type PaintKit,
  type Particle,
} from "../../../src/ui/components/forestSceneArt";
import { paintFlint } from "../../../src/ui/components/forestRiverbankArt";
import { treeShape } from "../../../src/ui/components/ForestScene";

function stubKit(): { kit: PaintKit; calls: string[] } {
  const calls: string[] = [];
  const kit: PaintKit = {
    box: (x, y, w, h, c) => calls.push(`box ${Math.round(x)},${Math.round(y)},${Math.round(w)},${Math.round(h)},${c}`),
    poly: (points, c) => calls.push(`poly ${points.length} ${c}`),
    oval: (x, y, rx, ry, c) => calls.push(`oval ${Math.round(x)},${Math.round(y)},${rx.toFixed(2)},${ry.toFixed(2)},${c}`),
    segment: (a, b, r, c) => calls.push(`segment ${a[0].toFixed(1)},${a[1].toFixed(1)},${b[0].toFixed(1)},${b[1].toFixed(1)},${r.toFixed(2)},${c}`),
  };
  return { kit, calls };
}

function stubContext(): { ctx: CanvasRenderingContext2D; state: { rects: number; fills: number } } {
  const state = { rects: 0, fills: 0 };
  const ctx = {
    fillStyle: "",
    fillRect: () => {
      state.rects += 1;
    },
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    closePath: () => undefined,
    fill: () => {
      state.fills += 1;
    },
    getTransform: () => ({ d: 1 }),
  };
  return { ctx: ctx as unknown as CanvasRenderingContext2D, state };
}

describe("forest scene — cedar painter", () => {
  it("paints the hero cedar deterministically from code", () => {
    const first = stubKit();
    const second = stubKit();
    paintCedar(HERO, first.kit);
    paintCedar(HERO, second.kit);
    expect(first.calls.length).toBeGreaterThan(100);
    expect(second.calls).toEqual(first.calls);
  });

  it("paints the cut stump and the shadow separately", () => {
    const cut = stubKit();
    paintCedar({ ...HERO, state: "cut" }, cut.kit);
    expect(cut.calls.join("\n")).toContain("#e1ba7d");
    const shadow = stubKit();
    paintCedar(HERO, shadow.kit, { part: "shadow" });
    expect(shadow.calls.length).toBeGreaterThan(10);
    expect(shadow.calls.every((line) => line.startsWith("oval") || line.startsWith("segment"))).toBe(true);
  });

  it("paints every backdrop cedar without errors", () => {
    for (const tree of BACKDROP_TREES) {
      const { kit } = stubKit();
      paintCedar(tree, kit, { part: "shadow" });
      paintCedar(tree, kit);
    }
  });
});

describe("forest scene — terrain, water and glints", () => {
  it("builds the stream terrain with banks, reeds and rocks but no baked trees", () => {
    const { ctx, state } = stubContext();
    buildTerrain(ctx);
    expect(state.rects).toBeGreaterThan(20000);
    expect(state.fills).toBeGreaterThan(40);
  });

  it("animates the stream and its glints every frame", () => {
    const { ctx, state } = stubContext();
    const glints = buildGlints();
    expect(glints).toHaveLength(68);
    drawWater(ctx, 1.5, glints);
    expect(state.rects).toBeGreaterThan(50);
  });

  it("flows the streak pattern downstream in one direction", () => {
    const glints = buildGlints();
    const dashRows = (time: number, flipped: boolean): number[] => {
      const rows: number[] = [];
      const ctx = {
        fillStyle: "",
        fillRect(_x: number, y: number, _w: number, h: number): void {
          if (ctx.fillStyle === "#519695" && h === 1) rows.push(Math.round(y));
        },
        getTransform: () => ({ d: flipped ? -1 : 1 }),
      };
      drawWater(ctx as unknown as CanvasRenderingContext2D, time, glints);
      return rows;
    };
    const step = 0.3 / 1.3;
    const base = dashRows(0, false);
    const next = dashRows(step, false);
    expect(next.filter((r) => r >= 7 && r <= 247)).toEqual(base.filter((r) => r >= 3 && r <= 243).map((r) => r + 4));
    const flipBase = dashRows(0, true);
    const flipNext = dashRows(step, true);
    expect(flipNext.filter((r) => r >= 3 && r <= 243)).toEqual(flipBase.filter((r) => r >= 7 && r <= 247).map((r) => r - 4));
  });

  it("keeps the river path deterministic", () => {
    expect(riverY(0)).toBeCloseTo(207 + 15 * Math.sin(-37 / 40), 6);
    expect(riverY(171)).toBeCloseTo(207 + 15 * Math.sin(134 / 40) + 171 * 0.075, 6);
    const a = seededRng(21927);
    const b = seededRng(21927);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe("forest scene — cedar fall simulation", () => {
  it("runs one full fall: creaks, lands, bounces, rests, regrows in place, then stands ready", () => {
    const fall = createFall();
    expect(strikeFall(fall)).toBe(true);
    expect(strikeFall(fall)).toBe(false);
    const events: string[] = [];
    let maxAngle = 0;
    let sawGrow = false;
    for (let i = 0; i < 900 && fall.phase !== "ready"; i += 1) {
      const event = stepFall(fall, 1 / 60);
      if (event !== null) events.push(event);
      maxAngle = Math.max(maxAngle, fall.angle);
      if (fall.phase === "grow") sawGrow = true;
      expect(fall.angle).toBeLessThanOrEqual(Math.PI / 2 + 1e-9);
    }
    expect(events.filter((e) => e === "creak")).toHaveLength(3);
    expect(events.filter((e) => e === "land")).toHaveLength(1);
    expect(events).toContain("regrow");
    expect(sawGrow).toBe(true);
    expect(events).toContain("reset");
    expect(maxAngle).toBeCloseTo(Math.PI / 2, 3);
    expect(fall.phase).toBe("ready");
    expect(fall.angle).toBe(0);
    expect(fall.growth).toBe(1);
  });

  it("projects the falling crown around the cut base", () => {
    const standing = cedarProject(HERO, 0, 0, HERO.h);
    const felled = cedarProject({ ...HERO, angle: Math.PI / 2 }, 0, 0, HERO.h);
    expect(standing[1]).toBeCloseTo(HERO.y - HERO.h - 3, 6);
    expect(felled[0]).toBeGreaterThan(HERO.x + HERO.h * 0.9);
  });
});

describe("forest scene — particles and audio", () => {
  it("bursts bark and leaf chips that decay and bounce on the ground", () => {
    const list: Particle[] = [];
    burst(list, HERO.x, HERO.y, 3, 0, 20, 47, 0);
    expect(list).toHaveLength(20);
    const again: Particle[] = [];
    burst(again, HERO.x, HERO.y, 3, 0, 20, 47, 0);
    expect(again[0]).toEqual(list[0]);
    const after = stepParticles(list, 0.1);
    expect(after.length).toBeLessThanOrEqual(20);
    expect(stepParticles(after, 5)).toHaveLength(0);
  });

  it("renders particle chips through the paint kit", () => {
    const list: Particle[] = [];
    burst(list, 10, 10, 3, 1, 4, 40, 0);
    const { kit, calls } = stubKit();
    drawParticles(kit, list, 0);
    expect(calls.every((line) => line.startsWith("box"))).toBe(true);
  });

  it("stays silent and safe when Web Audio is unavailable", () => {
    const audio = createForestAudio();
    expect(() => {
      audio.unlock();
      audio.play("strike", 119949);
      audio.play("creak", 119949);
      audio.play("land", 119949);
      audio.dispose();
    }).not.toThrow();
  });
});

describe("forest scene — fall directions and roster density", () => {
  it("assigns each tree a stable fall direction drawn from its authored placement", () => {
    for (const tree of [HERO, ...BACKDROP_TREES]) {
      const before: [number, number] = [tree.ux, tree.uy];
      const first = fallDir(tree);
      const again = fallDir({ ...tree });
      expect(first).toEqual(again);
      expect(first).toEqual(FALL_DIRS[treeSeed(tree) % 3]);
      expect([tree.ux, tree.uy]).toEqual(before);
    }
  });

  it("covers all three fall directions among the harvestable band trees", () => {
    const band = [HERO, ...BACKDROP_TREES].filter((tree) => tree.x >= 68 && tree.x <= 318);
    const seen = new Set(band.map((tree) => fallDir(tree).join(",")));
    expect(band.length).toBeGreaterThanOrEqual(8);
    expect(seen.size).toBe(FALL_DIRS.length);
  });

  it("holds the standing pose on the shape's own vector and the falling poses on the assigned direction", () => {
    for (const tree of [HERO, ...BACKDROP_TREES]) {
      for (const phase of ["ready", "grow"] as const) {
        const fall = createFall();
        fall.phase = phase;
        const drawn = treeShape({ shape: tree, fall, seed: treeSeed(tree) });
        expect(drawn.ux).toBe(tree.ux);
        expect(drawn.uy).toBe(tree.uy);
      }
      for (const phase of ["fall", "bounce", "down"] as const) {
        const fall = createFall();
        fall.phase = phase;
        const drawn = treeShape({ shape: tree, fall, seed: treeSeed(tree) });
        const [ux, uy] = fallDir(tree);
        expect(drawn.ux).toBe(ux);
        expect(drawn.uy).toBe(uy);
      }
    }
  });

  it("grows the roster to at least 24 trees with at least 8 standing in the harvest band", () => {
    const roster = [HERO, ...BACKDROP_TREES];
    expect(roster.length).toBeGreaterThanOrEqual(24);
    expect(roster.filter((tree) => tree.x >= 68 && tree.x <= 318).length).toBeGreaterThanOrEqual(8);
  });
});

describe("forest scene — canvas geometry", () => {
  it("matches the Pixelorama sample frame", () => {
    expect(SCENE_W).toBe(400);
    expect(SCENE_H).toBe(250);
  });
});

describe("forest scene — square tiling geometry", () => {
  interface TilePlacement {
    x: number;
    y: number;
    sx: number;
    sy: number;
  }

  function tilingContext(): { ctx: CanvasRenderingContext2D; tiles: TilePlacement[]; mark: () => void } {
    const tiles: TilePlacement[] = [];
    const stack: { x: number; y: number; sx: number; sy: number }[] = [];
    let current = { x: 0, y: 0, sx: 1, sy: 1 };
    const mark = (): void => {
      tiles.push({ x: current.x, y: current.y, sx: current.sx, sy: current.sy });
    };
    const ctx = {
      save(): void {
        stack.push({ ...current });
      },
      restore(): void {
        const previous = stack.pop();
        if (previous !== undefined) current = previous;
      },
      translate(x: number, y: number): void {
        current = { ...current, x: current.x + x, y: current.y + y };
      },
      scale(x: number, y: number): void {
        current = { ...current, sx: current.sx * x, sy: current.sy * y };
      },
      beginPath(): void {},
      rect(): void {},
      clip(): void {},
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, tiles, mark };
  }

  const OFFSETS = [
    [36, 116],
    [50, 125],
  ] as const;

  it("places the col=0 row=0 tile unflipped exactly at the authored offset", () => {
    for (const [left, top] of OFFSETS) {
      const { ctx, tiles, mark } = tilingContext();
      paintExtended(ctx, SCENE_W, SCENE_H, left, top, mark);
      const anchored = tiles.filter((tile) => tile.x === left && tile.y === top && tile.sx === 1 && tile.sy === 1);
      expect(anchored).toHaveLength(1);
    }
  });

  it("covers the full square for both authored offsets", () => {
    for (const [left, top] of OFFSETS) {
      const { ctx, tiles, mark } = tilingContext();
      paintExtended(ctx, SCENE_W, SCENE_H, left, top, mark);
      expect(tiles).toHaveLength(9);
      const xSpans = tiles.map((tile) => (tile.sx < 0 ? [tile.x - SCENE_W, tile.x] : [tile.x, tile.x + SCENE_W]));
      const ySpans = tiles.map((tile) => (tile.sy < 0 ? [tile.y - SCENE_H, tile.y] : [tile.y, tile.y + SCENE_H]));
      for (let x = 0; x <= SQUARE; x += 1) {
        expect(xSpans.some(([lo, hi]) => x >= lo && x <= hi)).toBe(true);
      }
      for (let y = 0; y <= SQUARE; y += 1) {
        expect(ySpans.some(([lo, hi]) => y >= lo && y <= hi)).toBe(true);
      }
    }
  });
});

describe("forest scene — flint pickup art", () => {
  it("paints the resting shard cluster and the mid-animation pop deterministically", () => {
    const restFirst = stubKit();
    const restSecond = stubKit();
    paintFlint(restFirst.kit, null);
    paintFlint(restSecond.kit, null);
    expect(restFirst.calls.length).toBeGreaterThan(3);
    expect(restSecond.calls).toEqual(restFirst.calls);
    const midFirst = stubKit();
    const midSecond = stubKit();
    paintFlint(midFirst.kit, 0.3);
    paintFlint(midSecond.kit, 0.3);
    expect(midSecond.calls).toEqual(midFirst.calls);
    expect(midFirst.calls).not.toEqual(restFirst.calls);
  });
});