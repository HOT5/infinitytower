export const MAP_W = 192;
export const MAP_H = 192;

const TILE = 12;

export type OutpostBuilding = "mine" | "power" | "lab" | "foundation" | "camp";

type Pt = readonly [number, number];

const tileRandom = (x: number, y: number): number => ((x * 32531 + y * 214743 + x * y * 89) % 1619) / 1619;

function px(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  g.fillStyle = color;
  g.fillRect(Math.round(x), Math.round(y), w, h);
}

function fillPoly(g: CanvasRenderingContext2D, color: string, points: readonly Pt[]): void {
  g.beginPath();
  points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

function buildRoads(): ReadonlySet<number> {
  const roads = new Set<number>();
  const road = (x: number, y: number): void => {
    roads.add(y * 16 + x);
  };
  for (let x = 2; x <= 13; x += 1) {
    road(x, 5);
    road(x, 10);
    road(x, 13);
  }
  for (let y = 5; y <= 13; y += 1) {
    road(2, y);
    road(8, y);
    road(13, y);
  }
  for (let y = 3; y <= 5; y += 1) {
    road(3, y);
    road(8, y);
    road(12, y);
  }
  const apron: readonly Pt[] = [
    [7, 8],
    [6, 8],
    [8, 8],
    [9, 8],
    [10, 8],
    [7, 7],
    [9, 7],
    [7, 9],
    [9, 9],
  ];
  for (const [x, y] of apron) road(x, y);
  return roads;
}

const ROADS = buildRoads();

const hasRoad = (x: number, y: number): boolean => x >= 0 && x < 16 && y >= 0 && y < 16 && ROADS.has(y * 16 + x);

function trail(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, vertical = false): void {
  px(g, x, y, w, h, "#7f7150");
  if (vertical) px(g, x + 1, y, w - 2, h, "#b19b73");
  else px(g, x, y + 1, w, h - 2, "#b19b73");
}

const TREES: readonly (readonly [number, number, boolean])[] = [
  [7, 24, false],
  [61, 18, false],
  [66, 38, false],
  [113, 14, false],
  [169, 17, true],
  [183, 32, false],
  [10, 75, true],
  [8, 109, false],
  [179, 79, false],
  [180, 111, true],
  [9, 159, false],
  [181, 164, false],
  [157, 185, false],
  [22, 177, true],
];

function tree(g: CanvasRenderingContext2D, x: number, y: number, warm: boolean): void {
  px(g, x - 5, y + 7, 15, 4, "#314234");
  px(g, x - 1, y + 1, 3, 9, "#674b37");
  px(g, x - 1, y + 2, 1, 6, "#a77a4f");
  if (warm) {
    fillPoly(g, "#6f503a", [
      [x - 11, y - 3],
      [x - 9, y - 10],
      [x - 3, y - 14],
      [x + 4, y - 15],
      [x + 11, y - 9],
      [x + 13, y - 1],
      [x + 8, y + 5],
      [x - 6, y + 5],
    ]);
    fillPoly(g, "#a56b3d", [
      [x - 10, y - 4],
      [x - 8, y - 10],
      [x - 3, y - 13],
      [x + 4, y - 14],
      [x + 10, y - 8],
      [x + 9, y - 2],
      [x + 4, y + 2],
      [x - 6, y + 1],
    ]);
    fillPoly(g, "#c78945", [
      [x - 8, y - 7],
      [x - 5, y - 12],
      [x + 1, y - 14],
      [x + 6, y - 11],
      [x + 7, y - 7],
      [x + 2, y - 5],
      [x - 1, y - 2],
      [x - 7, y - 3],
    ]);
    px(g, x - 4, y - 10, 4, 2, "#e1ad5f");
    px(g, x + 4, y - 8, 3, 2, "#d39b55");
    px(g, x + 6, y + 7, 2, 1, "#a47446");
    return;
  }
  const tiers: readonly (readonly [number, number])[] = [
    [-11, 9],
    [-15, 7],
    [-19, 5],
  ];
  for (const [top, half] of tiers) {
    fillPoly(g, "#273b35", [
      [x, y + top],
      [x - half, y + top + 12],
      [x - 2, y + top + 11],
      [x + 1, y + top + 13],
      [x + half, y + top + 11],
    ]);
    fillPoly(g, "#496950", [
      [x, y + top],
      [x - half + 2, y + top + 10],
      [x, y + top + 9],
      [x + 3, y + top + 10],
    ]);
    fillPoly(g, "#64825c", [
      [x, y + top + 1],
      [x - 3, y + top + 8],
      [x, y + top + 7],
    ]);
  }
}

function fence(g: CanvasRenderingContext2D, x: number, y: number, sections: number): void {
  px(g, x, y + 3, sections * 6 + 2, 2, "#344234");
  px(g, x, y, sections * 6 + 1, 2, "#826445");
  px(g, x, y, sections * 6 + 1, 1, "#ad8b59");
  for (let i = 0; i <= sections; i += 1) {
    px(g, x + i * 6, y - 2, 2, 6, "#5b4938");
    px(g, x + i * 6, y - 2, 2, 1, "#bf9d65");
  }
}

export function buildTerrain(g: CanvasRenderingContext2D): void {
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const X = x * TILE;
      const Y = y * TILE;
      const r = tileRandom(x, y);
      const edge = x < 2 || x > 13 || y === 0 || y === 15;
      const grasses = edge ? ["#374a3b", "#3a4d3e", "#3d5040"] : ["#526046", "#556349", "#576649"];
      px(g, X, Y, TILE, TILE, grasses[Math.floor(r * grasses.length)]);
      if (r > 0.27) {
        px(g, X + 3, Y + 7, 1, 2, "#6d7954");
        px(g, X + 4, Y + 8, 2, 1, "#6d7954");
        if (r > 0.63) px(g, X + 9, Y + 3, 1, 1, "#929265");
        if (edge && r > 0.74) {
          px(g, X + 7, Y + 8, 2, 2, "#b49350");
          px(g, X + 8, Y + 8, 1, 1, "#dbad65");
        }
      }
    }
  }
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      if (!hasRoad(x, y)) continue;
      const X = x * TILE;
      const Y = y * TILE;
      const r = tileRandom(x, y);
      if (hasRoad(x - 1, y)) trail(g, X, Y + 2, 7, 8);
      if (hasRoad(x + 1, y)) trail(g, X + 5, Y + 2, 7, 8);
      if (hasRoad(x, y - 1)) trail(g, X + 2, Y, 8, 7, true);
      if (hasRoad(x, y + 1)) trail(g, X + 2, Y + 5, 8, 7, true);
      px(g, X + 2, Y + 2, 8, 8, "#b19b73");
      if (r > 0.33) px(g, X + 3 + Math.floor(r * 3), Y + 5, 2, 1, "#c7ae83");
      if (r > 0.71) px(g, X + 4, Y + 8, 1, 1, "#8f7a58");
    }
  }
  for (const [x, y, warm] of TREES) tree(g, x, y, warm);
  fence(g, 2, 48, 3);
  fence(g, 171, 51, 3);
  fence(g, 5, 134, 3);
  fence(g, 166, 135, 3);
  fence(g, 33, 187, 6);
  fence(g, 108, 187, 6);
  fillPoly(g, "#716c5c", [
    [82, 94],
    [91, 89],
    [109, 89],
    [121, 96],
    [121, 108],
    [113, 113],
    [91, 113],
    [81, 106],
  ]);
  fillPoly(g, "#8b8068", [
    [83, 94],
    [92, 90],
    [110, 90],
    [120, 96],
    [120, 105],
    [110, 110],
    [92, 110],
    [83, 105],
  ]);
  const strokes: readonly (readonly [number, number, number])[] = [
    [85, 97, 5],
    [91, 92, 8],
    [110, 94, 6],
    [113, 101, 5],
    [87, 105, 6],
    [100, 107, 9],
    [104, 96, 5],
  ];
  for (const [x, y, w] of strokes) {
    px(g, x, y, w, 1, "#aa9a7c");
    px(g, x + w - 1, y + 1, 1, 2, "#6b6456");
  }
}

export function paintBuilding(
  g: CanvasRenderingContext2D,
  type: OutpostBuilding,
  x: number,
  y: number,
  lit: boolean,
): void {
  const b = (X: number, Y: number, W: number, H: number, c: string): void => px(g, x + X, y + Y, W, H, c);
  const p = (c: string, ...points: readonly Pt[]): void =>
    fillPoly(
      g,
      c,
      points.map(([dx, dy]) => [x + dx, y + dy] as const),
    );
  if (type === "mine") {
    p("#2b3542", [-19, 9], [-14, -8], [-7, -13], [7, -14], [16, -7], [19, 10]);
    p("#536175", [-15, -4], [-7, -13], [7, -14], [11, -8], [2, -4], [-5, -6]);
    b(-11, -5, 22, 15, "#866043");
    b(-8, -3, 16, 13, "#161d27");
    b(-11, -5, 22, 2, "#c38d51");
    b(-7, 1, 2, 3, "#ffc666");
    b(5, 1, 2, 3, "#ffc666");
    for (let i = 10; i < 23; i += 4) b(-5, i, 10, 2, "#765139");
    b(-4, 10, 1, 13, "#a5a9a2");
    b(3, 10, 1, 13, "#a5a9a2");
    return;
  }
  if (type === "power") {
    b(-17, 9, 37, 4, "#323a45");
    b(-15, -6, 25, 16, "#232a36");
    b(-14, -4, 23, 12, "#58616c");
    p("#75849a", [-16, -5], [-11, -13], [5, -13], [10, -5]);
    p("#a0a9b5", [-15, -5], [-11, -13], [-6, -13], [-10, -5]);
    b(-16, -5, 27, 2, "#303a4d");
    b(-11, -1, 12, 10, "#292d35");
    b(-9, 0, 8, 7, "#704940");
    b(-8, 1, 6, 5, lit ? "#ff9b47" : "#3e3639");
    b(-6, 3, 3, 3, lit ? "#ffd577" : "#574240");
    b(8, -18, 6, 26, "#69473c");
    b(8, -17, 2, 25, "#a16b52");
    b(7, -20, 8, 3, "#b8846b");
    b(8, -12, 6, 1, "#563c39");
    b(8, -7, 6, 1, "#563c39");
    b(15, 0, 5, 9, "#354152");
    b(15, 0, 4, 2, "#7c93a4");
    b(15, 4, 2, 4, "#596c7f");
    b(4, 3, 3, 4, "#d7aa69");
    b(-13, 10, 31, 1, "#74808a");
    return;
  }
  if (type === "lab") {
    b(-15, 8, 30, 4, "#303e44");
    b(-13, -3, 26, 12, "#415765");
    b(-11, -2, 22, 10, "#667d8c");
    p("#486b87", [-14, -3], [-9, -11], [-2, -15], [6, -14], [11, -10], [14, -3]);
    p("#8eb6d0", [-12, -4], [-8, -10], [-2, -14], [3, -13], [0, -4]);
    p("#648fab", [1, -4], [4, -13], [8, -11], [12, -4]);
    b(-14, -4, 28, 2, "#344e64");
    b(-9, 1, 5, 4, "#2e4657");
    b(-8, 2, 3, 2, lit ? "#b3efed" : "#699daa");
    b(5, 1, 5, 4, "#2e4657");
    b(6, 2, 3, 2, lit ? "#b3efed" : "#699daa");
    b(-2, 1, 5, 8, "#2b424d");
    b(-1, 3, 2, 5, "#4e7685");
    b(-3, 9, 7, 2, "#869599");
    b(9, -15, 1, 8, "#8e9ba8");
    b(8, -16, 3, 1, "#b5d5de");
    return;
  }
  if (type === "foundation") {
    b(-14, -6, 28, 15, "#343c39");
    b(-13, -7, 26, 14, "#5d655b");
    for (let i = 0; i < 4; i += 1) b(-10 + i * 6, -5, 4, 10, "#6d7566");
    b(-12, 5, 24, 1, "#909482");
    b(-3, 8, 7, 2, "#8b7e67");
    b(-10, 1, 7, 5, "#7a593f");
    b(-10, 1, 7, 1, "#c18a57");
    b(-7, 1, 1, 5, "#c18a57");
    b(4, -4, 6, 6, "#7a593f");
    b(4, -4, 6, 1, "#c18a57");
    b(5, -3, 1, 4, "#a7784d");
    b(-15, -8, 3, 7, "#543f32");
    b(-15, -8, 3, 2, "#e1ac55");
    b(12, 1, 3, 7, "#543f32");
    b(12, 1, 3, 2, "#e1ac55");
    b(-10, -8, 8, 2, "#a9834c");
    b(-9, -8, 2, 2, "#3b3730");
    b(-5, -8, 2, 2, "#3b3730");
    return;
  }
  b(-16, -1, 7, 4, "#5d4434");
  b(-16, -2, 7, 2, "#aa8054");
  b(9, -1, 7, 4, "#5d4434");
  b(9, -2, 7, 2, "#aa8054");
  b(-6, 6, 12, 3, "#5d4434");
  b(-6, 5, 12, 2, "#aa8054");
  b(-5, -1, 11, 4, "#494741");
  b(-4, 1, 9, 1, "#a49a85");
  b(-5, -1, 10, 3, "#5a5345");
  p("#e38b3b", [-4, 0], [-2, -4], [0, -3], [2, -8], [4, 0]);
  b(0, -2, 2, 2, "#ffcb64");
}

export function drawSteamFx(g: CanvasRenderingContext2D, frame: number): void {
  for (let i = 0; i < 4; i += 1) {
    const lift = (frame + i * 4) % 18;
    px(g, 113 + lift * 0.35, 8 - lift * 0.55, 2 + lift * 0.12, 2, "#d4ddd690");
  }
  px(g, 121 + frame * 2, 64, 3, 2, "#ffca73");
}