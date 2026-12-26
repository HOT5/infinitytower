export const SCENE_W = 400;
export const SCENE_H = 250;

export const SQUARE = 500;

export function paintExtended(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  left: number,
  top: number,
  paint: () => void,
): void {
  for (let row = -1; row < Math.ceil((SQUARE - top) / height); row += 1) {
    for (let col = -1; col < Math.ceil((SQUARE - left) / width); col += 1) {
      const flipX = Math.abs(col) % 2;
      const flipY = Math.abs(row) % 2;
      ctx.save();
      ctx.translate(left + (col + flipX) * width, top + (row + flipY) * height);
      ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
      ctx.beginPath();
      ctx.rect(0, 0, width, height);
      ctx.clip();
      paint();
      ctx.restore();
    }
  }
}

export function extendBackdrop(source: HTMLCanvasElement, left: number, top: number): HTMLCanvasElement {
  const extended = document.createElement("canvas");
  extended.width = SQUARE;
  extended.height = SQUARE;
  const ctx = extended.getContext("2d");
  if (ctx === null) return extended;
  ctx.imageSmoothingEnabled = false;
  paintExtended(ctx, source.width, source.height, left, top, () => ctx.drawImage(source, 0, 0));
  return extended;
}

export const BARK = ["#302a25", "#63503a", "#997554", "#c49765"] as const;
export const CEDAR_GREEN = ["#112926", "#1d3d34", "#2f6350", "#528c60", "#84ad68", "#c1cc7d"] as const;
export const GROUND = ["#293f35", "#38583e", "#466a47", "#5e804a", "#80a35a"] as const;

export interface CedarShape {
  x: number;
  y: number;
  r: number;
  h: number;
  angle: number;
  ux: number;
  uy: number;
  state: "ready" | "cut";
}

export interface PaintKit {
  box(x: number, y: number, w: number, h: number, color: string): void;
  poly(points: readonly (readonly number[])[], color: string): void;
  oval(x: number, y: number, rx: number, ry: number, color: string): void;
  segment(a: readonly [number, number], b: readonly [number, number], r: number, color: string): void;
}

export function seededRng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

const clamp = (v: number, l: number, h: number): number => Math.max(l, Math.min(v, h));

export function makePaint(g: CanvasRenderingContext2D): PaintKit {
  return {
    box(x, y, w, h, color) {
      g.fillStyle = color;
      g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
    },
    poly(points, color) {
      g.fillStyle = color;
      g.beginPath();
      points.forEach(([x, y], i) => (i === 0 ? g.moveTo(Math.round(x), Math.round(y)) : g.lineTo(Math.round(x), Math.round(y))));
      g.closePath();
      g.fill();
    },
    oval(x, y, rx, ry, color) {
      if (rx <= 0 || ry <= 0) return;
      for (let j = -Math.floor(ry); j <= ry; j += 1) {
        const span = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)));
        g.fillStyle = color;
        g.fillRect(Math.round(x - span), Math.round(y + j), span * 2 + 1, 1);
      }
    },
    segment(a, b, r, color) {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const u = (dy / len) * r;
      const v = (-dx / len) * r;
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(Math.round(a[0] + u), Math.round(a[1] + v));
      g.lineTo(Math.round(b[0] + u * 0.72), Math.round(b[1] + v * 0.72));
      g.lineTo(Math.round(b[0] - u * 0.72), Math.round(b[1] - v * 0.72));
      g.lineTo(Math.round(a[0] - u), Math.round(a[1] - v));
      g.closePath();
      g.fill();
    },
  };
}

export function cedarProject(t: CedarShape, u: number, v: number, z: number): [number, number] {
  const s = Math.sin(t.angle);
  const c = Math.cos(t.angle);
  const along = u * c + z * s;
  const up = z * c - u * s;
  return [t.x + t.ux * along - t.uy * v, t.y + 0.59 * (t.uy * along + t.ux * v) - up - 3];
}

export type CedarPart = "all" | "shadow" | "stump" | "wood" | "crown";

export function paintCedar(
  t: CedarShape,
  paint: PaintKit,
  { part = "all", feet = true }: { part?: CedarPart; feet?: boolean } = {},
): void {
  const { box, poly, oval, segment } = paint;
  const bark = BARK;
  const green = CEDAR_GREEN;
  const x = t.x;
  const y = t.y;
  const r = t.r;
  const h = t.h;
  const a = t.angle;
  const s = Math.sin(a);
  const c = Math.cos(a);
  const project = (u: number, v: number, z: number): [number, number] => {
    const along = u * c + z * s;
    const up = z * c - u * s;
    return [x + t.ux * along - t.uy * v, y + 0.59 * (t.uy * along + t.ux * v) - up - 3];
  };
  const bend = (z: number): number => Math.sin((z / h) * 3.9) * 4 - (z / h) * 3;
  const stem = (z: number): [number, number] => project(bend(z), -4 * Math.sin((z / h) * 3.4), z);
  const numeric = seededRng(21927);
  const sprigs: { u: number; v: number; z: number; l: number; j: number; depth: number }[] = [];
  for (let tier = 0; tier < 10; tier += 1) {
    const z = h * (0.39 + tier * 0.06);
    const radius = h * (0.219 - tier * 0.02);
    for (let branch = 0; branch < 4; branch += 1) {
      const az = branch * 1.5708 + tier * 2.39 + numeric() * 0.75;
      const length = radius * (0.68 + numeric() * 0.43);
      const u = Math.cos(az);
      const v = Math.sin(az);
      sprigs.push({ u, v, z, l: length, j: numeric(), depth: project(u * length, v * length, z)[1] });
    }
  }
  sprigs.sort((p, q) => p.depth - q.depth);
  if (part === "shadow") {
    const ground = (u: number, v: number, z: number): [number, number] => {
      const along = u * c + z * s;
      const up = Math.max(0, z * c - u * s);
      return [x + t.ux * along - t.uy * v + 0.26 * up, y + 0.59 * (t.uy * along + t.ux * v) + 0.12 * up];
    };
    const top = ground(0, 0, h);
    segment([x, y], top, r * 0.93, "#18262ba5");
    for (const limb of sprigs) {
      const q = ground(limb.u * limb.l, limb.v * limb.l, limb.z);
      oval(q[0], q[1], 1 + limb.l * 0.48, 1 + limb.l * 0.14, "#1522304c");
    }
    oval(x, y + 3, r * 1.85, r * 0.57, "#15262ab4");
    return;
  }
  if (feet && (part === "all" || part === "stump")) {
    oval(x, y + 3, r * 2.15, r * 0.65, "#20352f");
    for (const [dx, dy] of [
      [-17, 8],
      [-15, -4],
      [14, 7],
      [12, -5],
      [-5, 10],
    ] as const) {
      segment([x, y - 2], [x + (dx * r) / 7, y + (dy * r) / 7], 2.7, bark[0]);
      segment([x, y - 3], [x + (dx * r) / 8, y + (dy * r) / 8], 0.85, bark[2]);
    }
    if (t.state !== "ready") {
      poly(
        [
          [x - r, y - 6],
          [x + r, y - 7],
          [x + r * 0.86, y + 2],
          [x + r * 0.42, y + 4],
          [x - r * 0.66, y + 3],
        ],
        bark[1],
      );
      box(x - r * 0.77, y - 3, 2, 6, bark[2]);
      box(x + r * 0.51, y - 3, 2, 5, bark[0]);
      oval(x, y - 6, r, 3.8, "#e1ba7d");
      oval(x - 0.5, y - 6, r * 0.78, 2.7, "#ad754e");
      oval(x - 0.3, y - 6, r * 0.56, 1.9, "#e9c990");
      oval(x + 0.3, y - 6, r * 0.32, 1, "#b48655");
      box(x + 1, y - 6, 1, 1, "#fff0ae");
      box(x - r + 1, y - 7, 2, 1, "#fae3a9");
      segment([x + 1, y - 5], [x + r - 1, y - 4], 0.5, "#694735");
      poly(
        [
          [x - r, y - 5],
          [x - r - 2, y - 9],
          [x - r + 3, y - 7],
        ],
        "#d79a5e",
      );
    }
  }
  if (part === "stump") return;
  if (part === "all" || part === "wood") {
    for (let i = 0; i < 13; i += 1) {
      const f = i / 13;
      const next = (i + 1) / 13;
      const q = stem(h * f);
      const v = stem(h * next);
      const width = r * (1 - f * 0.87);
      segment(q, v, width, bark[0]);
      segment([q[0] - width * 0.22, q[1] - 1], [v[0] - width * 0.18, v[1] - 1], width * 0.76, bark[1]);
      segment([q[0] - width * 0.46, q[1] - 1], [v[0] - width * 0.42, v[1] - 1], width * 0.24, bark[2]);
    }
    for (const branch of sprigs) {
      const q = stem(branch.z);
      const v = project(branch.u * branch.l * 0.95, branch.v * branch.l * 0.95, branch.z + branch.l * 0.11);
      segment(q, v, Math.max(0.7, r * (1 - branch.z / h) * 0.51), bark[0]);
      segment([q[0] - 1, q[1] - 1], [v[0], v[1] - 1], 0.6, bark[2]);
    }
    for (let i = 0; i < 25; i += 1) {
      const z = numeric() * h * 0.61;
      const off = (numeric() - 0.42) * r * (1 - z / h);
      const q = stem(z);
      const v = stem(z + 2 + numeric() * 9);
      segment([q[0] + off, q[1] - 1], [v[0] + off, v[1] - 1], 0.5, i % 6 === 0 ? bark[3] : bark[0]);
    }
    if (t.state !== "ready") {
      const q = stem(0);
      oval(q[0], q[1] - 1, r * 0.82, 2.6, "#a9744c");
      oval(q[0] - 1, q[1] - 1, r * 0.53, 1.6, "#e3bf85");
    }
  }
  if (part !== "all" && part !== "crown") return;
  for (const { u, v, z, l, j } of sprigs) {
    const at = (f: number, k: number, lift = 0): [number, number] =>
      project(
        bend(z) * 0.4 + l * (u * f - v * k),
        l * (v * f + u * k),
        z + l * (0.24 * Math.sin(f * 2.8) - 0.1 * f + lift),
      );
    const leaf = (coords: readonly (readonly number[])[], col: number): void =>
      poly(coords.map((q) => at(q[0], q[1], q[2] ?? 0)), green[col]);
    leaf(
      [
        [0.12, 0], [0.47, -0.2], [0.29, -0.23], [0.76, -0.34], [0.61, -0.39], [1.06, -0.32], [0.93, -0.42],
        [1.25, -0.24], [1.18, -0.34], [1.49, -0.1], [1.6, 0.04], [1.27, 0.14], [1.43, 0.21], [1.04, 0.23],
        [1.16, 0.33], [0.68, 0.24], [0.76, 0.36], [0.46, 0.21], [0.21, 0.12],
      ],
      0,
    );
    leaf(
      [
        [0.19, 0], [0.54, -0.17], [0.75, -0.29], [1.04, -0.26], [1.21, -0.19], [1.51, 0.02], [1.19, 0.06],
        [1.09, 0.18], [0.79, 0.16], [0.73, 0.27], [0.45, 0.12],
      ],
      1,
    );
    leaf(
      [
        [0.29, -0.02, 0.04], [0.58, -0.16, 0.06], [0.77, -0.27, 0.03], [0.96, -0.24], [0.91, -0.16],
        [1.17, -0.18], [1.34, -0.03], [1.08, -0.06], [0.88, 0.03], [0.73, 0.15], [0.59, 0.08],
      ],
      2,
    );
    leaf(
      [
        [0.63, -0.161, 0.057], [0.79, -0.245, 0.04], [0.94, -0.223, 0.01], [0.81, -0.167], [1.02, -0.149],
        [1.1, -0.087], [0.88, -0.093], [0.71, -0.113],
      ],
      3,
    );
    for (const sign of [-1, 1]) {
      const f = 0.76 + j * 0.22;
      leaf(
        [
          [f - 0.26, 0], [f - 0.15, sign * 0.15, 0.03], [f - 0.07, sign * 0.38, 0.015], [f + 0.16, sign * 0.48],
          [f + 0.1, sign * 0.3], [f + 0.26, sign * 0.27], [f + 0.21, sign * 0.16], [f + 0.37, sign * 0.12],
          [f + 0.17, 0],
        ],
        1,
      );
      leaf(
        [
          [f - 0.18, sign * 0.083], [f - 0.04, sign * 0.3, 0.024], [f + 0.12, sign * 0.4], [f + 0.064, sign * 0.26],
          [f + 0.23, sign * 0.215], [f + 0.12, sign * 0.14],
        ],
        2,
      );
      if (l > 15) {
        leaf(
          [
            [f - 0.037, sign * 0.26, 0.02], [f + 0.1, sign * 0.37], [f + 0.058, sign * 0.26], [f + 0.14, sign * 0.2],
          ],
          3,
        );
      }
    }
    const q = at(0.65 + j * 0.33, -0.2, 0.04);
    const v1 = at(1.11 + j * 0.18, -0.11, 0.03);
    if (l > 6) {
      segment(q, v1, 0.55, green[j > 0.72 ? 5 : 4]);
      for (let i = 0; i < 4; i += 1) {
        const m = at(0.45 + i * 0.19, -0.12 + (i % 2) * 0.24, 0.04);
        box(m[0], m[1], 1 + (i % 2), 1, green[i === 0 ? 4 : 3]);
      }
    }
  }
  const tip = stem(h);
  const m = stem(h * 0.91);
  segment(m, tip, 2.5, green[1]);
  segment([m[0] - 1, m[1] - 2], [tip[0] - 1, tip[1] - 1], 1, green[4]);
}

const normalize = (ux: number, uy: number): [number, number] => {
  const len = Math.hypot(ux, uy);
  return [ux / len, uy / len];
};

const shape = (x: number, y: number, h: number, r: number, ux = 1, uy = 0): CedarShape => {
  const [nx, ny] = normalize(ux, uy);
  return { x, y, r, h, angle: 0, ux: nx, uy: ny, state: "ready" };
};

export const FALL_DIRS = [
  [1, 0],
  [-1, 0],
  [-0.72, 0.694],
] as const;

export const treeSeed = (shape: CedarShape): number => Math.floor(shape.x * 853 + shape.y * 43);

export const fallDir = (tree: CedarShape): readonly [number, number] => FALL_DIRS[treeSeed(tree) % 3];

export const HERO = shape(132, 171, 143, 8, 1, -0.08);

export const BACKDROP_TREES: readonly CedarShape[] = [
  shape(99, 53, 41, 3),
  shape(340, 45, 36, 3),
  shape(31, 57, 51, 3),
  shape(300, 70, 53, 4),
  shape(84, 98, 69, 4),
  shape(321, 105, 73, 4),
  shape(389, 119, 76, 5),
  shape(48, 127, 77, 5),
  shape(361, 146, 101, 6),
  shape(23, 191, 83, 5),
  shape(365, 236, 59, 4),
  shape(128, 66, 50, 4),
  shape(160, 66, 44, 3),
  shape(150, 108, 62, 4),
  shape(136, 146, 56, 4),
  shape(286, 132, 54, 4),
  shape(312, 152, 72, 5),
  shape(270, 190, 64, 4),
  shape(58, 84, 52, 4),
  shape(14, 96, 50, 3),
  shape(352, 88, 44, 3),
  shape(388, 60, 42, 3),
  shape(330, 200, 84, 5),
  shape(66, 216, 60, 4),
  shape(88, 240, 46, 3),
];

export interface FallState {
  phase: "ready" | "fall" | "bounce" | "down" | "grow";
  angle: number;
  velocity: number;
  age: number;
  creak: number;
  growth: number;
}

export const DOWN_REST_SECONDS = 0.8;
export const GROW_SECONDS = 1.1;

export function createFall(): FallState {
  return { phase: "ready", angle: 0, velocity: 0, age: 0, creak: 0, growth: 1 };
}

export function strikeFall(s: FallState): boolean {
  if (s.phase !== "ready") return false;
  s.phase = "fall";
  s.velocity = 0.2;
  s.age = 0;
  s.creak = 0;
  return true;
}

export function stepFall(s: FallState, dt: number): "creak" | "land" | "regrow" | "reset" | null {
  s.age += dt;
  if (s.phase === "fall") {
    s.velocity += (1.2 + 4.4 * Math.sin(s.angle)) * dt;
    s.angle += s.velocity * dt;
    if (s.angle > 0.38 + s.creak * 0.38 && s.creak < 3) {
      s.creak += 1;
      return "creak";
    }
    if (s.angle >= Math.PI / 2) {
      s.phase = "bounce";
      s.age = 0;
      s.angle = Math.PI / 2;
      return "land";
    }
  } else if (s.phase === "bounce") {
    s.angle = Math.PI / 2 - 0.121 * Math.exp(-s.age * 7.5) * Math.abs(Math.sin(s.age * 19));
    if (s.age > 0.62) {
      s.phase = "down";
      s.angle = Math.PI / 2;
      s.age = 0;
    }
  } else if (s.phase === "down" && s.age > DOWN_REST_SECONDS) {
    s.phase = "grow";
    s.angle = 0;
    s.growth = 0;
    s.age = 0;
    return "regrow";
  } else if (s.phase === "grow") {
    s.growth = Math.min(1, s.age / GROW_SECONDS);
    if (s.growth >= 1) {
      s.phase = "ready";
      s.angle = 0;
      s.velocity = 0;
      s.age = 0;
      s.creak = 0;
      s.growth = 1;
      return "reset";
    }
  }
  return null;
}

export interface Particle {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  id: number;
  type: number;
  color: string;
}

export function burst(
  list: Particle[],
  x: number,
  y: number,
  z: number,
  type: number,
  count: number,
  speed: number,
  time: number,
): void {
  const r = seededRng(Math.floor(time * 3719 + x * 287 + y * 433) + count);
  for (let i = 0; i < count; i += 1) {
    const angle = r() * Math.PI * 2;
    const k = (0.17 + r() * 0.83) * speed;
    list.push({
      x,
      y,
      z,
      vx: Math.cos(angle) * k,
      vy: Math.sin(angle) * k * 0.56,
      vz: 12 + r() * speed * 0.93,
      life: 0.27 + r() * 0.74,
      id: i,
      type,
      color: type === 0 ? BARK[2 + Math.floor(r() * 2)] : CEDAR_GREEN[2 + Math.floor(r() * 3)],
    });
  }
}

export function stepParticles(list: Particle[], dt: number): Particle[] {
  for (const p of list) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.vz -= dt * 136;
    if (p.z < 0) {
      p.z = 0;
      p.vz = Math.abs(p.vz) * 0.27;
      p.vx *= 0.78;
      p.vy *= 0.78;
    }
  }
  return list.filter((p) => p.life > 0);
}

export function drawParticles(paint: PaintKit, list: readonly Particle[], time: number): void {
  for (const p of list) {
    if (p.life < 0.2 && (Math.floor(time * 41) + p.id) % 3 === 0) continue;
    const y = p.y - p.z;
    if (p.type === 1) paint.box(p.x, y, 2 + (p.id % 2), 1, p.color);
    else paint.box(p.x, y, 2, p.id % 3 === 0 ? 2 : 1, p.color);
  }
}

export const riverY = (y: number): number => 207 + 15 * Math.sin((y - 37) / 40) + y * 0.075;

const onLand = (x: number, y: number): boolean => Math.abs(x - riverY(y)) > 52;

export type Glint = readonly [number, number, number, number];

export function buildGlints(): readonly Glint[] {
  const r = seededRng(4815);
  return Array.from({ length: 68 }, () => [r(), r(), r(), r()] as const);
}

export function buildTerrain(g: CanvasRenderingContext2D): void {
  const paint = makePaint(g);
  const r = seededRng(173);
  const p = GROUND;
  paint.box(0, 0, SCENE_W, SCENE_H, p[1]);
  for (let y = 0; y < SCENE_H; y += 2) {
    for (let x = 0; x < SCENE_W; x += 2) {
      const n = Math.sin(x / 27 + y / 43) * 0.45 + Math.cos(y / 18 - x / 61) * 0.27 + Math.sin((x + y) / 9) * 0.13;
      let c: string = p[clamp(Math.round(2 + n * 1.7 + r() * 0.65), 0, 4)];
      const d = x - riverY(y);
      const a = Math.abs(d);
      if (a < 40) {
        c = d < -32 || d > 34 ? "#347d7c" : Math.sin(y / 23 + x / 26) + n > 0.65 ? "#326b78" : "#285663";
      } else if (a < 54) {
        const bands = d < 0 ? ["#263b3b", "#37474a", "#556058", "#929075", "#a6a277"] : ["#1f373c", "#303e47", "#49535b", "#707a70", "#a3ac81"];
        c = bands[clamp(Math.floor((a - 40) / 3) + (r() > 0.83 ? 1 : 0), 0, 4)];
      } else if (Math.abs(y - (168 + 9 * Math.sin(x / 24))) < 9 && a > 55) {
        c = ["#9d8856", "#baa374", "#c1ab77"][Math.floor(r() * 3)];
      }
      paint.box(x, y, 2, 2, c);
    }
  }
  for (let i = 0; i < 850; i += 1) {
    const x = r() * SCENE_W;
    const y = r() * SCENE_H;
    if (!onLand(x, y)) continue;
    const c = p[r() < 0.4 ? 0 : 4];
    paint.box(x, y, 1 + r() * 3, 1, c);
    if (i % 5 === 0) {
      paint.box(x + 1, y - 2, 1, 2, c);
      paint.box(x - 1, y + 1, 2, 1, c);
    }
  }
  for (let i = 0; i < 62; i += 1) {
    const x = r() * SCENE_W;
    const y = r() * SCENE_H;
    const sz = 2 + r() * 6;
    if (!onLand(x, y)) continue;
    paint.oval(x + 1, y + 1, sz + 1, 2, "#17242788");
    paint.poly(
      [
        [x - sz, y],
        [x - sz * 0.55, y - sz * 0.65],
        [x + sz * 0.45, y - sz * 0.55],
        [x + sz, y],
        [x + sz * 0.4, y + 2],
        [x - sz * 0.55, y + 2],
      ],
      "#798472",
    );
    paint.box(x - sz * 0.5, y - sz * 0.35, sz * 0.7, 1, "#a7ac83");
  }
  for (let i = 0; i < 26; i += 1) {
    const y = i * 10 + 2;
    const side = i % 2 ? 1 : -1;
    const x = riverY(y) + side * (43 + 3 * Math.sin(i));
    paint.segment([x, y], [x + side * 7, y - 6], 1.2, "#222f36");
    paint.box(x - side * 4, y + 1, 5, 1, "#73bcaa");
  }
  for (const [bx, by] of [
    [121, 172],
    [279, 166],
  ] as const) {
    for (let i = 0; i < 5; i += 1) paint.box(bx + i * 5, by + (i % 2), 3, 2, "#e1c891");
  }
}

export function drawWater(g: CanvasRenderingContext2D, time: number, glints: readonly Glint[]): void {
  const paint = makePaint(g);
  const flow = g.getTransform().d < 0 ? -time : time;
  for (let y = 2; y < SCENE_H; y += 4) {
    const x = riverY(y);
    const ph = y * 0.075 - flow * 1.3;
    const a = 9 * Math.sin(ph);
    const b = 9 * Math.sin(ph + 0.55);
    paint.box(x - 18, y, 17 + b * 0.7, 1, "#417e87");
    if (Math.sin(ph + 0.8) > 0.2) paint.box(x + 6, y + 1, 13 + a * 0.5, 1, "#519695");
    if (y % 12 === 2) {
      paint.box(x - 36, y, 6, 1, "#8dc3af");
      paint.box(x + 32, y + 2, 3, 1, "#79b8a7");
    }
  }
  for (const [a, b, c, d] of glints) {
    const y = (((a * SCENE_H + flow * (13 + c * 11)) % SCENE_H) + SCENE_H) % SCENE_H;
    const x = riverY(y) + (b - 0.5) * 73;
    const col = c > 0.86 ? "#a7d6b3" : c > 0.56 ? "#5ea9a3" : "#418994";
    paint.box(x, y, 2 + d * 9, 1, col);
    if (d > 0.88) paint.box(x + 3, y + 2, 4, 1, col);
  }
}

export interface ForestAudio {
  unlock(): void;
  play(kind: "strike" | "creak" | "land", seed: number): void;
  dispose(): void;
}

export function createForestAudio(): ForestAudio {
  let audio: AudioContext | null = null;
  let master: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let voices: AudioScheduledSourceNode[] = [];

  const unlock = (): void => {
    try {
      if (audio === null) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctor === undefined) return;
        audio = new Ctor();
        master = audio.createGain();
        master.gain.value = 0.55;
        master.connect(audio.destination);
        noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
        const r = seededRng(332);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i += 1) data[i] = r() * 2 - 1;
      }
      if (audio.state === "suspended") audio.resume().catch(() => undefined);
    } catch {
      audio = null;
      master = null;
      noise = null;
    }
  };

  const voice = (kind: OscillatorType | "noise", pitch: number, end: number, len: number, volume: number, delay = 0): void => {
    if (audio === null || audio.state === "closed" || voices.length >= 22 || master === null) return;
    const t = audio.currentTime + delay;
    const gain = audio.createGain();
    let source: AudioBufferSourceNode | OscillatorNode;
    let filter: BiquadFilterNode | null = null;
    if (kind === "noise") {
      if (noise === null) return;
      source = audio.createBufferSource();
      source.buffer = noise;
      filter = audio.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 0.85;
      filter.frequency.setValueAtTime(pitch, t);
      filter.frequency.exponentialRampToValueAtTime(end, t + len);
      source.connect(filter);
      filter.connect(gain);
    } else {
      source = audio.createOscillator();
      source.type = kind;
      source.frequency.setValueAtTime(pitch, t);
      source.frequency.exponentialRampToValueAtTime(end, t + len);
      source.connect(gain);
    }
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len);
    gain.connect(master);
    voices.push(source);
    source.onended = () => {
      voices = voices.filter((v) => v !== source);
      source.disconnect();
      filter?.disconnect();
      gain.disconnect();
    };
    source.start(t);
    source.stop(t + len + 0.01);
  };

  const play = (kind: "strike" | "creak" | "land", seed: number): void => {
    const v = 0.88 + (seed % 21) / 100;
    if (kind === "strike") {
      voice("noise", 2200 * v, 640, 0.105, 0.32);
      voice("triangle", 189 * v, 81 * v, 0.13, 0.21);
    } else if (kind === "creak") {
      voice("noise", 440 * v, 185, 0.18, 0.18);
      voice("triangle", 83 * v, 58 * v, 0.14, 0.08);
    } else {
      voice("sine", 91 * v, 30, 0.32, 0.5);
      voice("noise", 940, 280, 0.43, 0.33);
      voice("noise", 1660, 380, 0.46, 0.17, 0.04);
    }
  };

  const dispose = (): void => {
    const pending = voices;
    voices = [];
    for (const source of pending) {
      try {
        source.stop();
      } catch {
        break;
      }
    }
  };

  return { unlock, play, dispose };
}