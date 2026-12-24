import { LAYOUT } from "./villageLayout";

export type WalkerJob = "stoker" | "miner" | "researcher" | "idle";
export type WalkerDir = "n" | "s" | "e" | "w";

export interface Walker {
  job: WalkerJob;
  x: number;
  y: number;
  tx: number;
  ty: number;
  mode: "idle" | "walk" | "to-door" | "inside";
  dir: WalkerDir | null;
  frame: number;
  frameAccum: number;
  pauseRemaining: number;
  tripCooldownMs: number;
  workRemaining: number;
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
export const WORK_MIN_MS = 8000;
export const WORK_MAX_MS = 15000;
export const TRIP_COOLDOWN_MIN_MS = 8000;
export const TRIP_COOLDOWN_MAX_MS = 20000;

export function drawWorkPeriod(rng: () => number = Math.random): number {
  return WORK_MIN_MS + rng() * (WORK_MAX_MS - WORK_MIN_MS);
}

export function drawTripCooldown(rng: () => number = Math.random): number {
  return TRIP_COOLDOWN_MIN_MS + rng() * (TRIP_COOLDOWN_MAX_MS - TRIP_COOLDOWN_MIN_MS);
}

export function workplaceDoor(job: WalkerJob): { x: number; y: number } | null {
  switch (job) {
    case "stoker":
      return LAYOUT.sectors.power.door;
    case "miner":
      return LAYOUT.sectors.mine.door;
    case "researcher":
      return LAYOUT.sectors.lab.door;
    default:
      return null;
  }
}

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
    { x: LAYOUT.sectors.power.anchor.x, y: LAYOUT.sectors.power.anchor.y, tag: "anchor", job: "stoker" },
    { x: LAYOUT.sectors.mine.anchor.x, y: LAYOUT.sectors.mine.anchor.y, tag: "anchor", job: "miner" },
    { x: LAYOUT.sectors.lab.anchor.x, y: LAYOUT.sectors.lab.anchor.y, tag: "anchor", job: "researcher" },
    { x: LAYOUT.rest.campfire.x, y: LAYOUT.rest.campfire.y, tag: "campfire", job: "idle" },
  ];
  for (let i = 0; i < houses; i++) {
    const plot = LAYOUT.plots[i];
    points.push({ x: plot.x + plot.w / 2, y: plot.y + plot.h / 2, tag: "house" });
  }
  const footprints: { x: number; y: number; w: number; h: number }[] = [
    LAYOUT.sectors.mine.rect,
    LAYOUT.sectors.power.rect,
    LAYOUT.sectors.lab.rect,
    LAYOUT.steelworks,
    { x: LAYOUT.rest.campfire.x - 24, y: LAYOUT.rest.campfire.y - 24, w: 48, h: 48 },
    ...LAYOUT.rest.tables,
  ];
  for (let i = 0; i < houses; i++) {
    footprints.push({ ...LAYOUT.plots[i] });
  }
  for (let x = 40; x <= 600; x += 80) {
    for (let y = 40; y <= 600; y += 80) {
      if (footprints.some((f) => x >= f.x && x <= f.x + f.w && y >= f.y && y <= f.y + f.h)) continue;
      points.push({ x, y, tag: "ground" });
    }
  }
  return points;
}

export interface StepResult {
  walker: Walker;
  directionChanged: boolean;
  frameChanged: boolean;
  entered: boolean;
  exited: boolean;
}

export function stepWalker(
  walker: Walker,
  deltaMS: number,
  points: WanderPoint[],
  rng: () => number = Math.random,
): StepResult {
  if (walker.job === "idle" && (walker.mode === "to-door" || walker.mode === "inside")) {
    const wasInside = walker.mode === "inside";
    return {
      walker: {
        ...walker,
        mode: "idle",
        frame: 0,
        frameAccum: 0,
        pauseRemaining: PAUSE_MIN_MS + rng() * (PAUSE_MAX_MS - PAUSE_MIN_MS),
        tripCooldownMs: drawTripCooldown(rng),
        workRemaining: 0,
      },
      directionChanged: false,
      frameChanged: false,
      entered: false,
      exited: wasInside,
    };
  }
  if (walker.mode === "inside") {
    const remaining = walker.workRemaining - deltaMS;
    if (remaining > 0) {
      return { walker: { ...walker, workRemaining: remaining }, directionChanged: false, frameChanged: false, entered: false, exited: false };
    }
    return {
      walker: {
        ...walker,
        mode: "idle",
        frame: 0,
        frameAccum: 0,
        pauseRemaining: PAUSE_MIN_MS + rng() * (PAUSE_MAX_MS - PAUSE_MIN_MS),
        tripCooldownMs: drawTripCooldown(rng),
        workRemaining: 0,
      },
      directionChanged: false,
      frameChanged: false,
      entered: false,
      exited: true,
    };
  }
  if (walker.mode === "idle") {
    const remaining = walker.pauseRemaining - deltaMS;
    const cooldown = Math.max(0, walker.tripCooldownMs - deltaMS);
    if (remaining > 0) {
      return { walker: { ...walker, pauseRemaining: remaining, tripCooldownMs: cooldown }, directionChanged: false, frameChanged: false, entered: false, exited: false };
    }
    const door = walker.job !== "idle" && cooldown <= 0 ? workplaceDoor(walker.job) : null;
    if (door) {
      return {
        walker: {
          ...walker,
          mode: "to-door",
          tx: door.x,
          ty: door.y,
          pauseRemaining: 0,
          tripCooldownMs: 0,
          frameAccum: 0,
          speed: WALK_SPEED_MIN + rng() * (WALK_SPEED_MAX - WALK_SPEED_MIN),
        },
        directionChanged: false,
        frameChanged: false,
        entered: false,
        exited: false,
      };
    }
    const target = pickTarget(walker, points, rng);
    const next: Walker = {
      ...walker,
      mode: "walk",
      tx: target.x,
      ty: target.y,
      pauseRemaining: 0,
      tripCooldownMs: cooldown,
      frameAccum: 0,
      speed: WALK_SPEED_MIN + rng() * (WALK_SPEED_MAX - WALK_SPEED_MIN),
    };
    return { walker: next, directionChanged: false, frameChanged: false, entered: false, exited: false };
  }
  const dx = walker.tx - walker.x;
  const dy = walker.ty - walker.y;
  const dist = Math.hypot(dx, dy);
  const dir = directionFromDelta(dx, dy);
  const directionChanged = dir !== walker.dir;
  const step = (walker.speed * deltaMS) / 1000;
  if (dist <= step + ARRIVAL_RADIUS) {
    if (walker.mode === "to-door") {
      return {
        walker: {
          ...walker,
          x: walker.tx,
          y: walker.ty,
          mode: "inside",
          dir,
          frame: 0,
          frameAccum: 0,
          workRemaining: drawWorkPeriod(rng),
        },
        directionChanged,
        frameChanged: true,
        entered: true,
        exited: false,
      };
    }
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
        tripCooldownMs: Math.max(0, walker.tripCooldownMs - deltaMS),
        workRemaining: 0,
      },
      directionChanged,
      frameChanged: true,
      entered: false,
      exited: false,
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
      tripCooldownMs: walker.mode === "walk" ? Math.max(0, walker.tripCooldownMs - deltaMS) : walker.tripCooldownMs,
    },
    directionChanged,
    frameChanged,
    entered: false,
    exited: false,
  };
}
