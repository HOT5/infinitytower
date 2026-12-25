import { describe, expect, it } from "vitest";
import {
  BACKDROP_TREES,
  HERO,
  SCENE_H,
  SCENE_W,
  burst,
  buildGlints,
  buildTerrain,
  cedarProject,
  createFall,
  createForestAudio,
  drawParticles,
  drawWater,
  hitCedar,
  paintCedar,
  riverY,
  seededRng,
  stepFall,
  stepParticles,
  strikeFall,
  type PaintKit,
  type Particle,
} from "../../../src/ui/components/forestSceneArt";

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
  it("builds the stream terrain with banks, reeds and baked trees", () => {
    const { ctx, state } = stubContext();
    buildTerrain(ctx);
    expect(state.rects).toBeGreaterThan(20000);
    expect(state.fills).toBeGreaterThan(100);
  });

  it("animates the stream and its glints every frame", () => {
    const { ctx, state } = stubContext();
    const glints = buildGlints();
    expect(glints).toHaveLength(68);
    drawWater(ctx, 1.5, glints);
    expect(state.rects).toBeGreaterThan(50);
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
  it("runs one full fall: creaks, lands, bounces, rests, then regrows", () => {
    const fall = createFall();
    expect(strikeFall(fall)).toBe(true);
    expect(strikeFall(fall)).toBe(false);
    const events: string[] = [];
    let maxAngle = 0;
    for (let i = 0; i < 900 && fall.phase !== "ready"; i += 1) {
      const event = stepFall(fall, 1 / 60);
      if (event !== null) events.push(event);
      maxAngle = Math.max(maxAngle, fall.angle);
      expect(fall.angle).toBeLessThanOrEqual(Math.PI / 2 + 1e-9);
    }
    expect(events.filter((e) => e === "creak")).toHaveLength(3);
    expect(events.filter((e) => e === "land")).toHaveLength(1);
    expect(events).toContain("reset");
    expect(maxAngle).toBeCloseTo(Math.PI / 2, 3);
    expect(fall.phase).toBe("ready");
    expect(fall.angle).toBe(0);
  });

  it("projects the falling crown around the cut base", () => {
    const standing = cedarProject(HERO, 0, 0, HERO.h);
    const felled = cedarProject({ ...HERO, angle: Math.PI / 2 }, 0, 0, HERO.h);
    expect(standing[1]).toBeCloseTo(HERO.y - HERO.h - 3, 6);
    expect(felled[0]).toBeGreaterThan(HERO.x + HERO.h * 0.9);
  });
});

describe("forest scene — trunk and canopy hit test", () => {
  it("hits the trunk and the canopy of the standing hero", () => {
    expect(hitCedar(132, 120, HERO)).toBe(true);
    expect(hitCedar(132, 65, HERO)).toBe(true);
    expect(hitCedar(167, 65, HERO)).toBe(true);
  });

  it("misses water, sky and far corners", () => {
    expect(hitCedar(390, 240, HERO)).toBe(false);
    expect(hitCedar(10, 10, HERO)).toBe(false);
    expect(hitCedar(Math.round(riverY(200)), 200, HERO)).toBe(false);
  });

  it("follows the felled tree", () => {
    const felled = { ...HERO, angle: Math.PI / 2, state: "cut" as const };
    expect(hitCedar(132 + HERO.h * 0.7, HERO.y, felled)).toBe(true);
    expect(hitCedar(132, 65, felled)).toBe(false);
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

describe("forest scene — canvas geometry", () => {
  it("matches the Pixelorama sample frame", () => {
    expect(SCENE_W).toBe(400);
    expect(SCENE_H).toBe(250);
  });
});