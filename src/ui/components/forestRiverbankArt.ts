import { BARK, riverY, type PaintKit } from "./forestSceneArt";

export const RIVERBANK = {
  water: { x: Math.round(riverY(126) - 13), y: 126 },
  clay: { x: Math.round(riverY(219) - 58), y: 219 },
  gravel: { x: Math.round(riverY(219) + 60), y: 219 },
  dirt: { x: 32, y: 228 },
} as const;

export type RiverbankAction = keyof typeof RIVERBANK;
export type SceneAnimKey = RiverbankAction | "flint";
export const RIVERBANK_ACTIONS = ["water", "clay", "gravel", "dirt"] as const;
export const RIVERBANK_DURATION = 0.6;
export const RIVERBANK_STILL = 0.35;
export const FLINT_SPOT = { x: 90, y: 163 };

const FLINT_SHARDS: readonly [number, number, number, number][] = [
  [-6, 1, 5, 0.12],
  [0, -2, 6, 0],
  [5, 2, 4, 0.2],
];

export function paintClayPatch(paint: PaintKit): void {
  const { x, y } = RIVERBANK.clay;
  paint.poly([[x - 24, y + 3], [x - 19, y - 5], [x - 6, y - 11], [x + 14, y - 9],
    [x + 24, y - 3], [x + 22, y + 5], [x + 10, y + 10], [x - 13, y + 9]], BARK[1]);
  paint.poly([[x - 22, y + 1], [x - 16, y - 6], [x - 6, y - 9], [x + 13, y - 7],
    [x + 21, y - 2], [x + 12, y + 5], [x - 12, y + 6]], "#ad754e");
  paint.box(x - 15, y - 4, 12, 2, BARK[3]);
  paint.box(x - 7, y + 2, 15, 2, "#b48655");
  paint.box(x + 9, y - 4, 7, 2, BARK[3]);
  paint.box(x + 14, y + 6, 4, 2, "#694735");
}

export function paintDirtPatch(paint: PaintKit): void {
  const { x, y } = RIVERBANK.dirt;
  paint.poly([[x - 23, y + 3], [x - 19, y - 5], [x - 8, y - 10], [x + 7, y - 8],
    [x + 18, y - 5], [x + 23, y + 3], [x + 13, y + 9], [x - 9, y + 10]], BARK[0]);
  paint.poly([[x - 19, y + 1], [x - 15, y - 5], [x - 7, y - 8], [x + 8, y - 6],
    [x + 17, y - 3], [x + 13, y + 4], [x - 4, y + 7]], BARK[1]);
  for (const [dx, dy, size] of [[-15, -3, 4], [-10, 4, 3], [-5, -5, 5], [5, 2, 4], [12, -3, 3], [14, 6, 3]]) {
    paint.box(x + dx, y + dy, size, 2, BARK[2]);
    paint.box(x + dx + 1, y + dy + 2, size, 2, BARK[0]);
  }
}

export function paintRiverbankTool(paint: PaintKit, action: RiverbankAction, elapsed: number | null): void {
  const { x, y } = RIVERBANK[action];
  if (action === "water") {
    const dip = elapsed === null ? 0 : Math.round(13 * Math.max(0, 1 - Math.abs(elapsed - 0.22) / 0.22));
    const top = y - 15 + dip;
    paint.segment([x - 7, top + 5], [x - 4, top], 2, "#a3ac81");
    paint.segment([x - 4, top], [x + 5, top], 2, "#a3ac81");
    paint.segment([x + 5, top], [x + 8, top + 5], 2, "#a3ac81");
    paint.poly([[x - 10, top + 5], [x + 11, top + 5], [x + 7, top + 16], [x - 6, top + 16]], BARK[1]);
    paint.box(x - 6, top + 8, 4, 6, BARK[2]);
    paint.box(x - 7, top + 12, 16, 2, "#263b3b");
    paint.box(x - 8, top + 5, 17, 3, elapsed !== null && elapsed >= 0.22 ? "#8dc3af" : BARK[3]);
    return;
  }
  if (action === "gravel") {
    const lift = elapsed === null ? 0 : Math.round(14 * Math.sin(Math.PI * elapsed / RIVERBANK_DURATION));
    paint.oval(x, y + 3, 17, 7, "#556058");
    for (const [dx, dy, size] of [[-13, 1, 5], [-8, -4, 6], [-4, 4, 5], [2, -2, 7], [8, 3, 5], [13, -2, 4]]) {
      const base = y + dy - (dx === 2 ? lift : 0);
      paint.poly([[x + dx - 3, base + 2], [x + dx - 2, base - 2], [x + dx + 2, base - 3],
        [x + dx + size - 2, base + 1], [x + dx + 2, base + 3]], "#303e47");
      paint.box(x + dx - 1, base - 2, Math.max(2, size - 3), 2, "#a3ac81");
    }
    return;
  }
  const cut = elapsed === null ? 0 : Math.round(10 * Math.max(0, 1 - Math.abs(elapsed - 0.24) / 0.24));
  const bladeY = y - 9 + cut;
  const side = action === "dirt" ? -1 : 1;
  paint.segment([x - 11 * side, bladeY - 19], [x + 2 * side, bladeY - 2], 3, BARK[2]);
  paint.box(x - 11 * side - 3, bladeY - 21, 6, 3, BARK[1]);
  paint.poly([[x - 2 * side, bladeY], [x + 6 * side, bladeY - 5], [x + 10 * side, bladeY + 1],
    [x + 6 * side, bladeY + 6], [x + 2 * side, bladeY + 6]], "#a3ac81");
  paint.segment([x + 3 * side, bladeY + 5], [x + 8 * side, bladeY + 2], 1, "#e1c891");
}

export function paintRiverbankImpact(paint: PaintKit, action: RiverbankAction, elapsed: number): void {
  if (elapsed < 0.2 || action === "gravel") return;
  const { x, y } = RIVERBANK[action];
  const t = elapsed - 0.2;
  if (action === "water") {
    const spread = Math.round(t * 37);
    paint.box(x - 10 - spread, y + 3, 8 + spread, 2, "#8dc3af");
    paint.box(x + 4, y + 3, 8 + spread, 2, "#8dc3af");
    paint.box(x - 6 - spread / 2, y + 6 + Math.round(t * 12), 12 + spread, 1, "#519695");
  } else if (action === "clay") {
    paint.box(x - 6, y + 2, 13, 3, BARK[0]);
    for (const [dx, lift, size] of [[-26, 13, 3], [-15, 20, 2], [18, 19, 3], [29, 11, 2]]) {
      paint.box(x + 3 + dx * t * 2, y + 2 - lift * Math.sin(Math.PI * t / 0.4), size, size, BARK[3]);
    }
  } else {
    paint.box(x - 8, y + 1, 13, 4, "#172023");
    for (const [dx, lift, size] of [[-28, 17, 5], [-15, 23, 4], [21, 12, 4], [33, 17, 3]]) {
      const clodX = x + dx * t * 2;
      const clodY = y - lift * Math.sin(Math.PI * t / 0.4);
      paint.box(clodX, clodY, size, size, BARK[0]);
      paint.box(clodX + 1, clodY, size - 1, 1, BARK[2]);
    }
  }
}

export function paintFlint(paint: PaintKit, elapsed: number | null): void {
  const { x, y } = FLINT_SPOT;
  paint.oval(x, y + 3, 10, 3, "#17242788");
  for (const [dx, dy, size, delay] of FLINT_SHARDS) {
    const t = elapsed === null ? 0 : Math.max(0, elapsed - delay);
    const lift = elapsed === null ? 0 : Math.round(7 * Math.max(0, Math.sin((Math.PI * t) / 0.36)));
    const sy = y + dy - lift;
    paint.poly(
      [
        [x + dx - size, sy],
        [x + dx - size * 0.55, sy - size * 0.65],
        [x + dx + size * 0.45, sy - size * 0.55],
        [x + dx + size, sy],
        [x + dx + size * 0.4, sy + 2],
        [x + dx - size * 0.55, sy + 2],
      ],
      "#303e47",
    );
    paint.box(x + dx - size * 0.5, sy - size * 0.35, size * 0.7, 1, "#a7ac83");
  }
  if (elapsed !== null && elapsed > 0.05) {
    const t = elapsed - 0.05;
    for (const [dx, lift, size] of [[-13, 9, 2], [-3, 13, 2], [8, 11, 2]] as const) {
      const clodX = x + dx * t * 2.4;
      const clodY = y + 1 - lift * Math.max(0, Math.sin((Math.PI * t) / 0.5));
      const faded = Math.max(1, size - Math.round(t * 2));
      paint.box(clodX, clodY, faded, faded, "#556058");
    }
  }
}
