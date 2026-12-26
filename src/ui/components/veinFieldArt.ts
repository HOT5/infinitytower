import palettes from "./mine-ore-palettes.json";
import { veinContent } from "../../content/veins";
import { seededRng } from "./forestSceneArt";

interface CatalogRole {
  id: string;
  tone: string;
}

interface CatalogMixRoles {
  primary: CatalogRole;
  secondary: CatalogRole;
  inBetween: CatalogRole;
  sporadic: CatalogRole;
}

interface MixSprite {
  id: string;
  habit: string;
  roles: CatalogMixRoles;
}

interface CatalogSprite {
  type: string;
  id: string;
  habit: string | null;
  roles: CatalogMixRoles | null;
}

interface CatalogData {
  layout: {
    scene: {
      width: number;
      height: number;
      cell: number;
      variants: Record<string, { left: number; top: number; width: number; height: number }>;
    };
  };
  screen: {
    cellFocus: string;
    pickaxeColors: string[];
  };
  fallback: {
    missingMixRoleTone: string;
  };
  sprites: CatalogSprite[];
}

const catalog = palettes as unknown as CatalogData;

export const CANVAS_W = catalog.layout.scene.width;
export const CANVAS_H = catalog.layout.scene.height;
export const CELL = catalog.layout.scene.cell;
export const GRID = catalog.layout.scene.variants["120"];
export const FOCUS_COLOR = catalog.screen.cellFocus;

const MISSING_TONE = catalog.fallback.missingMixRoleTone;
const PICKAXE_COLORS = catalog.screen.pickaxeColors;

type Pt = readonly number[];
type Path = readonly Pt[];

const ROCK: readonly string[] = [
  "#222b34",
  "#303b45",
  "#3c4954",
  "#4a5963",
  "#596971",
  "#70828a",
  "#96a6a8",
];

const RIMS: readonly Path[] = [
  [
    [-12, 76],
    [19, 58],
    [36, 36],
    [72, 27],
    [116, 9],
    [161, 12],
    [187, 1],
    [224, 5],
    [265, 13],
    [294, 10],
    [337, 30],
    [371, 44],
    [412, 73],
  ],
  [
    [-12, 126],
    [25, 112],
    [52, 86],
    [78, 80],
    [107, 58],
    [145, 55],
    [170, 41],
    [200, 46],
    [227, 36],
    [263, 39],
    [280, 50],
    [307, 49],
    [328, 60],
    [358, 80],
    [381, 92],
    [412, 122],
  ],
  [
    [-12, 172],
    [21, 169],
    [52, 150],
    [80, 124],
    [107, 121],
    [135, 104],
    [166, 92],
    [196, 94],
    [222, 83],
    [255, 83],
    [282, 94],
    [316, 96],
    [338, 111],
    [366, 120],
    [412, 151],
  ],
  [
    [-12, 224],
    [31, 214],
    [62, 192],
    [95, 171],
    [130, 162],
    [156, 146],
    [196, 140],
    [222, 127],
    [263, 127],
    [291, 145],
    [319, 149],
    [346, 163],
    [377, 174],
    [412, 197],
  ],
  [
    [-12, 273],
    [30, 258],
    [61, 247],
    [94, 226],
    [146, 214],
    [177, 197],
    [221, 184],
    [250, 183],
    [281, 193],
    [322, 192],
    [361, 210],
    [412, 239],
  ],
];

const HOST_SHAPES: readonly Path[] = [
  [
    [3, 11],
    [7, 6],
    [12, 4],
    [17, 5],
    [21, 9],
    [22, 14],
    [18, 19],
    [13, 21],
    [7, 19],
    [3, 16],
  ],
  [
    [3, 13],
    [6, 9],
    [10, 8],
    [13, 4],
    [18, 6],
    [20, 10],
    [22, 13],
    [20, 18],
    [15, 20],
    [8, 20],
    [4, 17],
  ],
  [
    [3, 10],
    [8, 6],
    [15, 4],
    [20, 6],
    [22, 11],
    [20, 17],
    [16, 21],
    [9, 20],
    [5, 18],
    [3, 15],
  ],
  [
    [3, 12],
    [6, 7],
    [11, 7],
    [14, 4],
    [20, 7],
    [22, 11],
    [20, 16],
    [18, 20],
    [11, 21],
    [6, 18],
    [3, 17],
  ],
];

const GRAPHITE = "#292a2b";
const SHADE = "#494847";
const STONE = "#64625a";
const FACE = "#827c6b";
const DARK_GOLD = "#685131";
const BRASS = "#c99f57";
const GLINT = "#f9dda0";
const PATINA = "#54766f";
const CHARCOAL = "#393a39";

const HOST_TONES = ["#66655f", "#596267", "#6b6057", "#616659"];
const LIT_SPECKLES = ["#596268", "#646e73", "#758184"];
const LAMP: readonly [number, number] = [348, 84];

const PICKAXE: { silhouette: Path; handle: Path; head: Path } = {
  silhouette: [
    [8, 17],
    [8, 15],
    [13, 10],
    [11, 8],
    [12, 6],
    [15, 6],
    [19, 9],
    [20, 12],
    [18, 13],
    [15, 11],
    [10, 18],
    [8, 18],
  ],
  handle: [
    [9, 16],
    [14, 10],
  ],
  head: [
    [12, 7],
    [14, 7],
    [16, 8],
    [18, 10],
    [19, 12],
  ],
};

export function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function polygon(ctx: CanvasRenderingContext2D, points: Path, color: string): void {
  const low = Math.floor(Math.min(...points.map(([, y]) => y)));
  const high = Math.ceil(Math.max(...points.map(([, y]) => y)));
  for (let y = low; y < high; y += 1) {
    const scan = y + 0.5;
    const crossings = points
      .flatMap(([x1, y1], i) => {
        const [x2, y2] = points[(i + 1) % points.length];
        return y1 > scan !== y2 > scan ? [x1 + ((scan - y1) * (x2 - x1)) / (y2 - y1)] : [];
      })
      .sort((a, b) => a - b);
    for (let i = 0; i < crossings.length; i += 2) {
      const left = Math.ceil(crossings[i] - 0.5);
      box(ctx, left, y, Math.ceil(crossings[i + 1] - 0.5) - left, 1, color);
    }
  }
}

export function line(ctx: CanvasRenderingContext2D, points: Path, color: string): void {
  points.slice(1).forEach(([x, y], i) => {
    const [u, v] = points[i];
    const steps = Math.ceil(Math.max(Math.abs(x - u), Math.abs(y - v), 1));
    for (let n = 0; n <= steps; n += 1) {
      box(ctx, Math.round(u + ((x - u) * n) / steps), Math.round(v + ((y - v) * n) / steps), 1, 1, color);
    }
  });
}

export function seedFor(id: string): number {
  let hash = 2166136261;
  for (const ch of id) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export function shadeOf(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const channel = (shift: number): number => Math.max(0, Math.min(255, ((n >> shift) & 255) + amount));
  return "#" + [16, 8, 0].map((shift) => channel(shift).toString(16).padStart(2, "0")).join("");
}

function ribbon(ctx: CanvasRenderingContext2D, top: Path, bottom: Path, color: string): void {
  polygon(ctx, [...top, ...bottom.slice().reverse()], color);
}

function stoneFace(ctx: CanvasRenderingContext2D, path: Path, index: number): void {
  const foot: Path = path.map(([x, y], j) => [x, y + 11 + ((j * 7 + index * 3) % 11)]);
  polygon(ctx, [...path, [412, 250], [-12, 250]], ROCK[3 + (index % 2)]);
  ribbon(ctx, path, foot, ROCK[1]);
  path.slice(1).forEach(([x, y], j) => {
    const [u, v] = path[j];
    const [ex, ey] = foot[j + 1];
    const [sx, sy] = foot[j];
    polygon(ctx, [[u, v], [x, y], [ex, ey], [sx, sy]], ROCK[(j * 7 + index * 3) % 4]);
    polygon(ctx, [[u, v], [x, y], [Math.round((x + u) / 2), Math.round((ey + sy) / 2)]], ROCK[2 + ((j + index) % 3)]);
    if ((j + index) % 4 !== 0) {
      line(ctx, [[u, v], [x, y]], ROCK[5]);
      if ((j + index) % 3 === 0) {
        line(ctx, [[u + 2, v + 2], [Math.round((u + x) / 2), Math.round((v + y) / 2) + 2]], ROCK[6]);
      }
    }
    line(ctx, [[sx, sy - 2], [ex, ey - 2]], ROCK[1]);
  });
}

export function buildBackdrop(ctx: CanvasRenderingContext2D): void {
  const random = seededRng(3919);
  box(ctx, 0, 0, CANVAS_W, CANVAS_H, ROCK[2]);
  RIMS.forEach((rim, index) => stoneFace(ctx, rim, index));
  const wall = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
  for (let y = 27; y < 143; y += 1) {
    for (let x = Math.max(0, LAMP[0] - 77); x < Math.min(CANVAS_W, LAMP[0] + 78); x += 1) {
      const radius = Math.hypot((x - LAMP[0]) * 0.95, (y - LAMP[1]) * 1.15);
      const strength = Math.max(0, 4 - Math.floor(radius / 17));
      const i = (y * CANVAS_W + x) * 4;
      wall.data[i] += strength * 5;
      wall.data[i + 1] += strength * 2;
      wall.data[i + 2] -= strength * 2;
    }
  }
  ctx.putImageData(wall, 0, 0);
  for (let i = 0; i < 1640; i += 1) {
    const x = Math.floor(random() * CANVAS_W);
    const y = Math.floor(random() * CANVAS_H);
    const r = random();
    const lit = Math.hypot(x - LAMP[0], (y - LAMP[1]) * 0.8) < 53 * (0.65 + random() * 0.35);
    const width = 1 + Math.floor(random() * 5);
    const height = 1 + Math.floor(random() * 3);
    polygon(
      ctx,
      [
        [x, y],
        [x + width, y - 1],
        [x + width - 1, y + height],
        [x - 1, y + 1],
      ],
      lit && r > 0.51
        ? LIT_SPECKLES[Math.floor(r * 3)]
        : ROCK[r > 0.94 ? 6 : r > 0.61 ? 4 : r > 0.33 ? 3 : 2],
    );
  }
}

function host(ctx: CanvasRenderingContext2D, outline: Path, tone: string): void {
  polygon(ctx, outline, shadeOf(tone, -43));
  polygon(ctx, [[4, 12], [8, 7], [14, 5], [19, 8], [17, 12], [12, 16], [6, 16]], shadeOf(tone, -9));
  polygon(ctx, [[5, 12], [8, 7], [14, 5], [16, 6], [10, 10], [8, 13]], shadeOf(tone, 17));
  polygon(ctx, [[12, 16], [17, 12], [19, 8], [21, 12], [18, 18], [13, 20]], shadeOf(tone, -21));
}

function crystal(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tone: string): void {
  polygon(ctx, [[x, y], [x + w, y - 2], [x + w, y - h], [x + 2, y - h - 2], [x, y - h + 1]], shadeOf(tone, -30));
  polygon(ctx, [[x, y - h + 1], [x + 2, y - h - 2], [x + w, y - h], [x + w - 2, y - h + 2]], shadeOf(tone, 40));
  polygon(ctx, [[x, y - h + 1], [x + w - 2, y - h + 2], [x + w - 2, y - 1], [x, y]], tone);
  box(ctx, x + 1, y - h, 1, 1, shadeOf(tone, 60));
}

export function splitStonePaint(ctx: CanvasRenderingContext2D): void {
  polygon(ctx, [[3, 11], [8, 5], [16, 3], [20, 6], [22, 14], [18, 20], [8, 21], [3, 17]], GRAPHITE);
  polygon(ctx, [[3, 11], [8, 5], [16, 3], [20, 6], [16, 12], [8, 15]], STONE);
  polygon(ctx, [[8, 5], [16, 3], [19, 6], [13, 7], [9, 10], [5, 11]], FACE);
  polygon(ctx, [[16, 12], [20, 6], [22, 14], [18, 19], [15, 17]], SHADE);
  polygon(ctx, [[3, 12], [8, 15], [16, 12], [15, 17], [8, 20], [4, 17]], CHARCOAL);
  polygon(
    ctx,
    [
      [7, 20],
      [8, 16],
      [11, 14],
      [10, 11],
      [13, 9],
      [15, 4],
      [17, 4],
      [15, 10],
      [16, 11],
      [13, 14],
      [12, 17],
      [10, 18],
      [10, 20],
    ],
    DARK_GOLD,
  );
  line(ctx, [[9, 19], [10, 16], [13, 14], [12, 11], [15, 9], [16, 5]], BRASS);
  line(ctx, [[11, 15], [13, 14], [12, 11], [15, 9]], GLINT);
  line(ctx, [[18, 8], [19, 11], [18, 14]], PATINA);
  box(ctx, 6, 16, 2, 1, STONE);
}

function mixArt(ctx: CanvasRenderingContext2D, mix: MixSprite): void {
  const random = seededRng(seedFor("mix:" + mix.id));
  const tone = [
    mix.roles.primary.tone ?? MISSING_TONE,
    mix.roles.secondary.tone ?? MISSING_TONE,
    mix.roles.inBetween.tone ?? MISSING_TONE,
    mix.roles.sporadic.tone ?? MISSING_TONE,
  ];
  const outline = HOST_SHAPES[Math.floor(random() * HOST_SHAPES.length)];
  host(ctx, outline, HOST_TONES[Math.floor(random() * HOST_TONES.length)]);
  const bend = Math.floor(random() * 5) - 2;
  const dip = Math.floor(random() * 5) - 2;
  const reflected = random() < 0.5;
  const project = (points: Path): Path => points.map(([x, y]) => [reflected ? 24 - x : x, y]);
  const main: Path = [
    [5, 13],
    [8, 10 + dip],
    [12 + bend, 10],
    [15, 7 - dip],
    [19, 8],
  ];
  polygon(
    ctx,
    project([
      [5, 13],
      [8, 10 + dip],
      [12 + bend, 10],
      [15, 7 - dip],
      [19, 8],
      [17, 11],
      [13, 13],
      [8, 15],
    ]),
    tone[0],
  );
  line(ctx, project(main), shadeOf(tone[0], 35));
  polygon(
    ctx,
    project([
      [7, 16],
      [10, 13],
      [13 + bend, 13],
      [16, 11],
      [19, 10],
      [17, 15],
      [12, 18],
      [9, 18],
    ]),
    tone[1],
  );
  line(ctx, project([[7, 16], [12, 16], [15, 14], [18, 13]]), shadeOf(tone[1], 27));
  polygon(
    ctx,
    project([
      [8 + bend, 12],
      [11 + bend, 10],
      [14, 12 + dip],
      [12, 14 + dip],
      [9, 14],
    ]),
    tone[2],
  );
  line(ctx, project([[9 + bend, 12], [11 + bend, 11], [13, 12 + dip]]), shadeOf(tone[2], 38));
  project([
    [16, 15],
    [18, 12],
    [10, 8],
  ]).forEach(([x, y], i) => box(ctx, x, y, 1 + (i % 2), 1, shadeOf(tone[3], 15)));
  const primaryHabit = mix.habit;
  const [rawX, py] = project([[8 + bend, 11 + dip]])[0];
  const px = Math.max(6, Math.min(16, rawX));
  switch (primaryHabit) {
    case "crown":
      crystal(ctx, px - 2, py + 3, 4, 4 + Math.abs(dip), tone[0]);
      crystal(ctx, px + 2, py + 4, 4, 3, tone[0]);
      break;
    case "cubes":
      crystal(ctx, px - 2, py + 4, 5, 3, tone[0]);
      line(ctx, project([[14, 14], [17, 14], [17, 11]]), shadeOf(tone[1], 43));
      break;
    case "bands":
      line(ctx, project([[5, 15], [9, 14], [13, 13], [18, 10]]), shadeOf(tone[0], 42));
      line(ctx, project([[5, 16], [11, 16], [16, 13]]), shadeOf(tone[1], 31));
      break;
    case "pocket":
      polygon(
        ctx,
        project([
          [8, 11],
          [11, 9],
          [15, 10],
          [16, 13],
          [14, 15],
          [10, 15],
        ]),
        shadeOf(tone[0], -21),
      );
      polygon(
        ctx,
        project([
          [9, 12],
          [11, 10],
          [15, 11],
          [13, 14],
          [11, 14],
        ]),
        tone[0],
      );
      line(ctx, project([[10, 11], [12, 10], [14, 11]]), shadeOf(tone[2], 33));
      break;
    case "nugget":
      polygon(
        ctx,
        project([
          [6, 13],
          [9, 8],
          [13, 8 + dip],
          [15, 10],
          [12, 13],
          [8, 15],
        ]),
        shadeOf(tone[0], 15),
      );
      line(ctx, project([[8, 11], [10, 9], [12, 9 + dip]]), shadeOf(tone[0], 47));
      break;
  }
}

const mixById = new Map<string, MixSprite>();
const mixIdsInCatalog = new Set<string>();
const materialIdsInCatalog = new Set<string>();
for (const sprite of catalog.sprites) {
  if (sprite.type === "mix") {
    mixIdsInCatalog.add(sprite.id.toLowerCase());
    mixById.set(sprite.id.toLowerCase(), sprite as unknown as MixSprite);
  } else if (sprite.type === "material") {
    materialIdsInCatalog.add(sprite.id.toLowerCase());
  }
}

const artOffenders: string[] = [];
for (const mix of veinContent.mixes) {
  if (!mixIdsInCatalog.has(mix.id.toLowerCase())) {
    artOffenders.push(`mix "${mix.id}"`);
  }
  for (const roleKey of ["primary", "secondary", "inBetween", "sporadic"] as const) {
    const materialId = mix.roles[roleKey];
    if (!materialIdsInCatalog.has(materialId.toLowerCase())) {
      artOffenders.push(`material "${materialId}" for mix "${mix.id}" role ${roleKey}`);
    }
  }
}
for (const material of veinContent.materials) {
  if (!materialIdsInCatalog.has(material.id.toLowerCase())) {
    artOffenders.push(`material "${material.id}"`);
  }
}
if (artOffenders.length > 0) {
  throw new Error(`vein art catalog invalid: ${artOffenders.join("; ")}`);
}

function isSplitStone(mix: MixSprite): boolean {
  return mix.roles.primary.id.toLowerCase() === "chalcopyrite";
}

interface SpritePair {
  idle: HTMLCanvasElement;
  mined: HTMLCanvasElement;
}

const spriteCache = new Map<string, SpritePair>();

export function drawPickaxe(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.save();
  ctx.translate(x, y);
  polygon(ctx, PICKAXE.silhouette, PICKAXE_COLORS[0]);
  line(ctx, PICKAXE.handle, PICKAXE_COLORS[1]);
  line(ctx, PICKAXE.head, PICKAXE_COLORS[2]);
  box(ctx, 16, 8, 1, 1, PICKAXE_COLORS[3]);
  ctx.restore();
}

export function mixSpriteFor(mixId: string): SpritePair {
  const key = "mix:" + mixId;
  let pair = spriteCache.get(key);
  if (pair === undefined) {
    const idle = document.createElement("canvas");
    idle.width = CELL;
    idle.height = CELL;
    const ictx = idle.getContext("2d");
    const mix = mixById.get(mixId.toLowerCase());
    if (ictx !== null && mix !== undefined) {
      if (isSplitStone(mix)) {
        splitStonePaint(ictx);
      } else {
        mixArt(ictx, mix);
      }
    }
    const mined = document.createElement("canvas");
    mined.width = CELL;
    mined.height = CELL;
    const mctx = mined.getContext("2d");
    if (mctx !== null) {
      mctx.drawImage(idle, 0, 0);
      drawPickaxe(mctx, 0, 0);
    }
    pair = { idle, mined };
    spriteCache.set(key, pair);
  }
  return pair;
}