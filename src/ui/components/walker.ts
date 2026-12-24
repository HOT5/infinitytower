export type WalkerJob = "stoker" | "miner" | "researcher" | "idle";
export type WalkerDir = "n" | "s" | "e" | "w";

export interface Walker {
  job: WalkerJob;
  x: number;
  y: number;
  tx: number;
  ty: number;
  mode: "idle" | "walk";
  dir: WalkerDir | null;
  frame: number;
  frameAccum: number;
  pauseRemaining: number;
  speed: number;
  node: unknown;
}

export interface WanderPoint {
  x: number;
  y: number;
  tag: "anchor" | "campfire" | "house" | "ground";
  job?: WalkerJob;
}

export const WALK_SPEED_MIN = 50;
export const WALK_SPEED_MAX = 70;
export const PAUSE_MIN_MS = 1500;
export const PAUSE_MAX_MS = 4000;
export const FRAME_MS = 130;
export const ARRIVAL_RADIUS = 4;
export const MIN_TARGET_DISTANCE = 40;
export const OWN_ANCHOR_PREFERENCE = 0.7;

export function directionFromDelta(dx: number, dy: number): WalkerDir {
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? "e" : "w";
  return dy > 0 ? "s" : "n";
}

export function frameOffset(frame: number): { x: number; y: number } {
  return { x: frame * 16, y: 0 };
}

export function pickTarget(
  walker: Walker,
  points: WanderPoint[],
  rng: () => number = Math.random,
): WanderPoint {
  const eligible = points.filter(
    (p) =>
      !(p.x === walker.tx && p.y === walker.ty) &&
      Math.hypot(p.x - walker.x, p.y - walker.y) >= MIN_TARGET_DISTANCE,
  );
  const pool = eligible.length > 0 ? eligible : points.filter((p) => !(p.x === walker.tx && p.y === walker.ty));
  const reachable = points.filter((p) => !(p.x === walker.tx && p.y === walker.ty));
  const preferred =
    walker.job === "idle"
      ? reachable.filter((p) => p.tag === "campfire" || p.tag === "house")
      : reachable.filter((p) => p.tag === "anchor" && p.job === walker.job);
  const chosen = rng() < OWN_ANCHOR_PREFERENCE && preferred.length > 0 ? preferred : pool;
  return chosen[Math.floor(rng() * chosen.length)];
}

export function wanderPoints(houses: number): WanderPoint[] {
  const points: WanderPoint[] = [
    { x: 120, y: 130, tag: "anchor", job: "stoker" },
    { x: 110, y: 70, tag: "anchor", job: "miner" },
    { x: 520, y: 130, tag: "anchor", job: "researcher" },
    { x: 320, y: 560, tag: "campfire", job: "idle" },
  ];
  for (let i = 0; i < houses; i++) {
    points.push({ x: 60 + (i % 6) * 90 + 30, y: 440 + Math.floor(i / 6) * 80 + 22, tag: "house" });
  }
  const footprints: [number, number, number, number][] = [
    [80, 100, 80, 60],
    [60, 40, 90, 60],
    [480, 100, 80, 60],
    [270, 40, 100, 70],
    [296, 536, 48, 48],
  ];
  for (let i = 0; i < houses; i++) {
    footprints.push([60 + (i % 6) * 90, 440 + Math.floor(i / 6) * 80, 60, 44]);
  }
  for (let x = 40; x <= 600; x += 80) {
    for (let y = 40; y <= 600; y += 80) {
      if (footprints.some(([fx, fy, fw, fh]) => x >= fx && x <= fx + fw && y >= fy && y <= fy + fh)) continue;
      points.push({ x, y, tag: "ground" });
    }
  }
  return points;
}

export interface StepResult {
  walker: Walker;
  directionChanged: boolean;
  frameChanged: boolean;
}

export function stepWalker(
  walker: Walker,
  deltaMS: number,
  points: WanderPoint[],
  rng: () => number = Math.random,
): StepResult {
  if (walker.mode === "idle") {
    const remaining = walker.pauseRemaining - deltaMS;
    if (remaining > 0) return { walker: { ...walker, pauseRemaining: remaining }, directionChanged: false, frameChanged: false };
    const target = pickTarget(walker, points, rng);
    const next: Walker = {
      ...walker,
      mode: "walk",
      tx: target.x,
      ty: target.y,
      pauseRemaining: 0,
      frameAccum: 0,
      speed: WALK_SPEED_MIN + rng() * (WALK_SPEED_MAX - WALK_SPEED_MIN),
    };
    return { walker: next, directionChanged: false, frameChanged: false };
  }
  const dx = walker.tx - walker.x;
  const dy = walker.ty - walker.y;
  const dist = Math.hypot(dx, dy);
  const dir = directionFromDelta(dx, dy);
  const directionChanged = dir !== walker.dir;
  const step = (walker.speed * deltaMS) / 1000;
  if (dist <= step + ARRIVAL_RADIUS) {
    return {
      walker: {
        ...walker,
        x: walker.tx,
        y: walker.ty,
        mode: "idle",
        dir,
        frame: 0,
        frameAccum: 0,
        pauseRemaining: PAUSE_MIN_MS + rng() * (PAUSE_MAX_MS - PAUSE_MIN_MS),
      },
      directionChanged,
      frameChanged: true,
    };
  }
  let frame = walker.frame;
  let frameAccum = walker.frameAccum + deltaMS;
  let frameChanged = false;
  while (frameAccum >= FRAME_MS) {
    frameAccum -= FRAME_MS;
    frame = (frame + 1) % 4;
    frameChanged = true;
  }
  return {
    walker: {
      ...walker,
      x: walker.x + (dx / dist) * step,
      y: walker.y + (dy / dist) * step,
      dir,
      frame,
      frameAccum,
    },
    directionChanged,
    frameChanged,
  };
}
