export const LAYOUT = {
  cell: 32,
  sectors: {
    mine: {
      rect: { x: 0, y: 12, w: 192, h: 164 },
      door: { x: 32, y: 168 },
      anchor: { x: 32, y: 180 },
    },
    power: {
      rect: { x: 232, y: 20, w: 216, h: 113 },
      door: { x: 250, y: 140 },
      anchor: { x: 250, y: 156 },
    },
    lab: {
      rect: { x: 448, y: 20, w: 176, h: 158 },
      door: { x: 540, y: 100 },
      anchor: { x: 540, y: 112 },
    },
  },
  steelworks: { x: 270, y: 190, w: 100, h: 60 },
  rest: {
    plaza: { x: 192, y: 256, w: 256, h: 128 },
    tables: [
      { x: 196, y: 264, w: 64, h: 48 },
      { x: 324, y: 264, w: 64, h: 48 },
      { x: 260, y: 300, w: 64, h: 48 },
    ],
    campfire: { x: 416, y: 300 },
  },
  plots: [
    { x: 44, y: 452, w: 72, h: 84 },
    { x: 140, y: 452, w: 72, h: 84 },
    { x: 236, y: 452, w: 72, h: 84 },
    { x: 332, y: 452, w: 72, h: 84 },
    { x: 428, y: 452, w: 72, h: 84 },
    { x: 524, y: 452, w: 72, h: 84 },
    { x: 44, y: 552, w: 72, h: 84 },
    { x: 140, y: 552, w: 72, h: 84 },
    { x: 236, y: 552, w: 72, h: 84 },
    { x: 332, y: 552, w: 72, h: 84 },
    { x: 428, y: 552, w: 72, h: 84 },
    { x: 524, y: 552, w: 72, h: 84 },
  ],
  paths: [
    { x: 22, y: 168, w: 20, h: 184 },
    { x: 240, y: 140, w: 20, h: 116 },
    { x: 530, y: 100, w: 20, h: 252 },
    { x: 22, y: 352, w: 528, h: 24 },
    { x: 118, y: 384, w: 404, h: 20 },
    { x: 118, y: 384, w: 20, h: 248 },
    { x: 502, y: 384, w: 20, h: 248 },
  ],
  trees: [
    [0, 14],
    [19, 14],
    [0, 16],
    [19, 16],
  ],
  rocks: [
    [0, 3],
    [1, 4],
    [3, 2],
    [4, 3],
    [2, 1],
    [5, 4],
  ],
  fences: {
    run: [
      [5, 13],
      [6, 13],
      [7, 13],
      [8, 13],
      [9, 13],
      [10, 13],
      [11, 13],
      [12, 13],
      [13, 13],
      [14, 13],
    ],
    posts: [
      { x: 144, y: 416 },
      { x: 464, y: 416 },
    ],
  },
  water: [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
    [1, 3],
  ],
  spawn: { x: 320, y: 320 },
  smokeOrigin: { x: 312, y: 24 },
};

export function houseStage(population: number, index: number, starterPopulation = 2): number {
  const stage = Math.floor((population - starterPopulation - index) / 6);
  return Math.min(2, Math.max(0, stage));
}

export const STAGE_DISPLAY = [
  { w: 40, h: 48 },
  { w: 56, h: 68 },
  { w: 60, h: 80 },
];