import { describe, expect, it } from "vitest";
import {
  directionFromDelta,
  frameOffset,
  pickTarget,
  stepWalker,
  wanderPoints,
  workplaceDoor,
  type Walker,
} from "../../../src/ui/components/walker";

function walker(overrides: Partial<Walker> = {}): Walker {
  return {
    job: "stoker",
    x: 100,
    y: 100,
    tx: 100,
    ty: 100,
    mode: "idle",
    dir: null,
    frame: 0,
    frameAccum: 0,
    pauseRemaining: 0,
    tripCooldownMs: 20000,
    workRemaining: 0,
    speed: 60,
    node: null,
    ...overrides,
  };
}

describe("directionFromDelta", () => {
  it("returns cardinal directions", () => {
    expect(directionFromDelta(10, 0)).toBe("e");
    expect(directionFromDelta(-10, 0)).toBe("w");
    expect(directionFromDelta(0, 10)).toBe("s");
    expect(directionFromDelta(0, -10)).toBe("n");
  });
  it("picks the dominant axis and horizontal wins ties", () => {
    expect(directionFromDelta(10, 9)).toBe("e");
    expect(directionFromDelta(9, 10)).toBe("s");
    expect(directionFromDelta(10, 10)).toBe("e");
    expect(directionFromDelta(-10, 10)).toBe("w");
  });
});

describe("frameOffset", () => {
  it("maps frames 0-3 onto a horizontal strip", () => {
    expect(frameOffset(0)).toEqual({ x: 0, y: 0 });
    expect(frameOffset(1)).toEqual({ x: 16, y: 0 });
    expect(frameOffset(2)).toEqual({ x: 32, y: 0 });
    expect(frameOffset(3)).toEqual({ x: 48, y: 0 });
  });
});

describe("stepWalker", () => {
  it("moves at speed * deltaMS / 1000 toward the target", () => {
    const result = stepWalker(walker({ mode: "walk", tx: 200, ty: 100 }), 1000, []);
    expect(result.walker.x).toBeCloseTo(160);
    expect(result.walker.y).toBeCloseTo(100);
    expect(result.walker.dir).toBe("e");
  });
  it("arrives within 4px, snaps, idles and starts a fresh pause", () => {
    const result = stepWalker(walker({ mode: "walk", tx: 105, ty: 100 }), 1000, [], () => 0.5);
    expect(result.walker.mode).toBe("idle");
    expect(result.walker.x).toBe(105);
    expect(result.walker.pauseRemaining).toBeGreaterThanOrEqual(1500);
    expect(result.walker.pauseRemaining).toBeLessThanOrEqual(4000);
  });
  it("advances frames every 130ms of walking and cycles 0-3", () => {
    let current = walker({ mode: "walk", tx: 600, ty: 100 });
    for (let i = 0; i < 4; i++) current = stepWalker(current, 130, []).walker;
    expect(current.frame).toBe(0);
    expect(stepWalker(current, 130, []).walker.frame).toBe(1);
  });
  it("counts down a pause then picks a target and walks", () => {
    const paused = stepWalker(walker({ pauseRemaining: 500 }), 200, wanderPoints(0));
    expect(paused.walker.mode).toBe("idle");
    expect(paused.walker.pauseRemaining).toBe(300);
    const started = stepWalker(walker(), 100, wanderPoints(0), () => 0.1);
    expect(started.walker.mode).toBe("walk");
    expect(started.walker.speed).toBeGreaterThanOrEqual(50);
    expect(started.walker.speed).toBeLessThanOrEqual(70);
  });
  it("does not advance frames while idle", () => {
    const result = stepWalker(walker({ pauseRemaining: 5000, frame: 2 }), 500, []);
    expect(result.walker.frame).toBe(2);
    expect(result.frameChanged).toBe(false);
  });
});

describe("pickTarget", () => {
  it("prefers the own job anchor when the preference roll succeeds", () => {
    const target = pickTarget(walker(), wanderPoints(0), () => 0.1);
    expect(target).toEqual({ x: 120, y: 130, tag: "anchor", job: "stoker" });
  });
  it("never picks the current target and keeps 40px minimum distance", () => {
    const current = walker({ x: 120, y: 130, tx: 120, ty: 130 });
    const target = pickTarget(current, wanderPoints(0), () => 0.9);
    expect(!(target.x === 120 && target.y === 130)).toBe(true);
    expect(Math.hypot(target.x - current.x, target.y - current.y)).toBeGreaterThanOrEqual(40);
  });
  it("idle villagers prefer campfire and house row", () => {
    const target = pickTarget(walker({ job: "idle", x: 100, y: 100 }), wanderPoints(1), () => 0.1);
    expect(["campfire", "house"]).toContain(target.tag);
  });
});

describe("work trips", () => {
  it("workplaceDoor returns south-edge doors and no door for idle", () => {
    expect(workplaceDoor("stoker")).toEqual({ x: 120, y: 160 });
    expect(workplaceDoor("miner")).toEqual({ x: 105, y: 100 });
    expect(workplaceDoor("researcher")).toEqual({ x: 520, y: 160 });
    expect(workplaceDoor("idle")).toBeNull();
  });
  it("assigned walker with expired cooldown heads to the door", () => {
    const result = stepWalker(walker({ tripCooldownMs: 0, pauseRemaining: 0 }), 100, wanderPoints(0), () => 0.5);
    expect(result.walker.mode).toBe("to-door");
    expect([result.walker.tx, result.walker.ty]).toEqual([120, 160]);
  });
  it("assigned walker still cooling down picks a wander target", () => {
    const result = stepWalker(walker({ tripCooldownMs: 5000, pauseRemaining: 0 }), 100, wanderPoints(0), () => 0.5);
    expect(result.walker.mode).toBe("walk");
  });
  it("idle walkers never head to a door", () => {
    const result = stepWalker(walker({ job: "idle", tripCooldownMs: 0, pauseRemaining: 0 }), 100, wanderPoints(0), () => 0.5);
    expect(result.walker.mode).toBe("walk");
  });
  it("to-door arrival enters with a bounded work period", () => {
    const result = stepWalker(walker({ mode: "to-door", tx: 120, ty: 160, x: 118, y: 160 }), 1000, [], () => 0.5);
    expect(result.walker.mode).toBe("inside");
    expect(result.entered).toBe(true);
    expect(result.walker.workRemaining).toBeGreaterThanOrEqual(8000);
    expect(result.walker.workRemaining).toBeLessThanOrEqual(15000);
  });
  it("inside counts down, freezes, then exits at the door", () => {
    const inside = walker({ mode: "inside", x: 120, y: 160, tx: 120, ty: 160, frame: 2, workRemaining: 1000 });
    const ticked = stepWalker(inside, 400, [], () => 0.5);
    expect(ticked.walker.workRemaining).toBe(600);
    expect(ticked.walker.x).toBe(120);
    expect(ticked.walker.frame).toBe(2);
    expect(ticked.exited).toBe(false);
    const exited = stepWalker(ticked.walker, 600, [], () => 0.5);
    expect(exited.walker.mode).toBe("idle");
    expect(exited.exited).toBe(true);
    expect([exited.walker.x, exited.walker.y]).toEqual([120, 160]);
    expect(exited.walker.tripCooldownMs).toBeGreaterThanOrEqual(8000);
    expect(exited.walker.tripCooldownMs).toBeLessThanOrEqual(20000);
  });
  it("work period stays bounded at rng extremes", () => {
    for (const value of [0, 0.999]) {
      const result = stepWalker(walker({ mode: "to-door", tx: 120, ty: 160, x: 120, y: 160 }), 1000, [], () => value);
      expect(result.walker.workRemaining).toBeGreaterThanOrEqual(8000);
      expect(result.walker.workRemaining).toBeLessThanOrEqual(15000);
    }
  });
  it("staggers trips by per-walker cooldown", () => {
    const first = stepWalker(walker({ tripCooldownMs: 0, pauseRemaining: 0 }), 100, wanderPoints(0), () => 0.5);
    const second = stepWalker(walker({ tripCooldownMs: 10000, pauseRemaining: 0 }), 100, wanderPoints(0), () => 0.5);
    expect(first.walker.mode).toBe("to-door");
    expect(second.walker.mode).toBe("walk");
  });
  it("demotion shape: a trip walker reset to idle resumes as idle", () => {
    const inside = walker({ mode: "inside", x: 120, y: 160, tx: 120, ty: 160, workRemaining: 9000 });
    const result = stepWalker({ ...inside, job: "idle" }, 100, [], () => 0.5);
    expect(result.walker.mode).toBe("idle");
    expect(result.exited).toBe(true);
    const toDoor = walker({ mode: "to-door", tx: 120, ty: 160 });
    expect(stepWalker({ ...toDoor, job: "idle" }, 100, [], () => 0.5).walker.mode).toBe("idle");
  });
});
