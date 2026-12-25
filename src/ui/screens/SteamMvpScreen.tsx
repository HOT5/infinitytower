import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent } from "react";
import { steamContent } from "../../content";
import { ZERO } from "../../lib/decimal";
import { store } from "../../state/store";
import {
  selectSteamView,
  steamInputJumpTarget,
  steamRecipeLabel,
  steamResourceName,
  steamSourceLabel,
  steamUnit,
  type SteamActionView,
  type SteamBlockerView,
  type SteamGoalView,
  type SteamJumpTarget,
  type SteamOfflineSummaryView,
  type SteamTabId,
  type SteamViewModel,
} from "../../state/steam-selectors";

type ScreenTab = SteamTabId | "overview";

const SCREEN_TABS: readonly { id: ScreenTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "forest", label: "Forest" },
  { id: "mine", label: "Mine" },
  { id: "workshop", label: "Workshop" },
  { id: "power", label: "Power" },
  { id: "tower", label: "Tower" },
];

const SOURCE_TABS: readonly SteamTabId[] = ["forest", "mine", "workshop", "power", "tower"];

const RECIPE_NOUNS: Readonly<Record<string, string>> = {
  "build-workbench": "Workbench",
  "craft-stone-pick": "Stone pick",
  "build-furnace": "Furnace",
  "make-charcoal": "Charcoal",
  "smelt-copper": "Copper ingot",
  "smelt-tin": "Tin ingot",
  "alloy-bronze": "Bronze ingot",
  "build-boiler": "Steam boiler",
  "build-processor": "Steam processor",
};

const OVERVIEW_GATHER_IDS: readonly string[] = [
  "gather-forest-wood",
  "gather-mine-stone",
  "gather-mine-copper",
  "gather-mine-tin",
  "gather-mine-coal",
  "gather-mine-iron",
];

const OVERVIEW_WORKSHOP_IDS: readonly string[] = ["recipe-build-workbench", "recipe-craft-stone-pick", "recipe-build-furnace"];

const OVERVIEW_PROCESSING_IDS: readonly string[] = [
  "recipe-make-charcoal",
  "recipe-smelt-copper",
  "recipe-smelt-tin",
  "recipe-alloy-bronze",
];

const REASON_TEXT: Readonly<Record<string, string>> = {
  locked: "Locked.",
  "missing-input": "Missing inputs.",
  busy: "Busy.",
  "already-installed": "Complete",
  disabled: "Paused.",
  "no-order": "No order.",
  "no-water": "No water.",
  "no-fuel": "No fuel.",
  "fuel-reserved": "Fuel reserved.",
  "insufficient-utility": "Insufficient Steam.",
  "invalid-command": "Unavailable.",
};

type SceneEffect = { tab: SteamTabId; at: number };

interface QuickEntry {
  key: string;
  label: string;
  value: string;
  unit: string;
}

const TILE = 12;

const SECTOR_POSITIONS: Readonly<Record<SteamTabId, readonly [number, number]>> = {
  forest: [24, 38],
  mine: [42, 29],
  workshop: [102, 101],
  power: [102, 29],
  tower: [150, 30],
};

const SECTOR_NAMES: Readonly<Record<SteamTabId, string>> = {
  forest: "Timber clearing",
  mine: "Quarry",
  workshop: "Workshop",
  power: "Boiler yard",
  tower: "Processor line",
};

const TREE_POINTS: readonly (readonly [number, number, boolean])[] = [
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

const ROAD_CELLS: ReadonlySet<number> = (() => {
  const cells = new Set<number>();
  const road = (x: number, y: number): void => {
    cells.add(y * 16 + x);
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
  for (const [x, y] of [
    [7, 8],
    [6, 8],
    [8, 8],
    [9, 8],
    [10, 8],
    [7, 7],
    [9, 7],
    [7, 9],
    [9, 9],
  ] as const) {
    road(x, y);
  }
  return cells;
})();

const sceneRandom = (x: number, y: number): number => ((x * 32531 + y * 214743 + x * y * 89) % 1619) / 1619;

const hasRoad = (x: number, y: number): boolean => x >= 0 && x < 16 && y >= 0 && y < 16 && ROAD_CELLS.has(y * 16 + x);

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function fillPoly(ctx: CanvasRenderingContext2D, color: string, ...coords: number[]): void {
  ctx.beginPath();
  ctx.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) ctx.lineTo(coords[i], coords[i + 1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawTrail(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, vertical = false): void {
  px(ctx, x, y, w, h, "#7f7150");
  if (vertical) px(ctx, x + 1, y, w - 2, h, "#b19b73");
  else px(ctx, x, y + 1, w, h - 2, "#b19b73");
}

function drawTree(ctx: CanvasRenderingContext2D, x: number, y: number, warm: boolean): void {
  px(ctx, x - 5, y + 7, 15, 4, "#314234");
  px(ctx, x - 1, y + 1, 3, 9, "#674b37");
  px(ctx, x - 1, y + 2, 1, 6, "#a77a4f");
  if (warm) {
    fillPoly(ctx, "#6f503a", x - 11, y - 3, x - 9, y - 10, x - 3, y - 14, x + 4, y - 15, x + 11, y - 9, x + 13, y - 1, x + 8, y + 5, x - 6, y + 5);
    fillPoly(ctx, "#a56b3d", x - 10, y - 4, x - 8, y - 10, x - 3, y - 13, x + 4, y - 14, x + 10, y - 8, x + 9, y - 2, x + 4, y + 2, x - 6, y + 1);
    fillPoly(ctx, "#c78945", x - 8, y - 7, x - 5, y - 12, x + 1, y - 14, x + 6, y - 11, x + 7, y - 7, x + 2, y - 5, x - 1, y - 2, x - 7, y - 3);
    px(ctx, x - 4, y - 10, 4, 2, "#e1ad5f");
    px(ctx, x + 4, y - 8, 3, 2, "#d39b55");
    px(ctx, x + 6, y + 7, 2, 1, "#a47446");
  } else {
    for (const [top, half] of [
      [-11, 9],
      [-15, 7],
      [-19, 5],
    ] as const) {
      fillPoly(ctx, "#273b35", x, y + top, x - half, y + top + 12, x - 2, y + top + 11, x + 1, y + top + 13, x + half, y + top + 11);
      fillPoly(ctx, "#496950", x, y + top, x - half + 2, y + top + 10, x, y + top + 9, x + 3, y + top + 10);
      fillPoly(ctx, "#64825c", x, y + top + 1, x - 3, y + top + 8, x, y + top + 7);
    }
  }
}

function drawFence(ctx: CanvasRenderingContext2D, x: number, y: number, sections: number): void {
  px(ctx, x, y + 3, sections * 6 + 2, 2, "#344234");
  px(ctx, x, y, sections * 6 + 1, 2, "#826445");
  px(ctx, x, y, sections * 6 + 1, 1, "#ad8b59");
  for (let i = 0; i <= sections; i += 1) {
    px(ctx, x + i * 6, y - 2, 2, 6, "#5b4938");
    px(ctx, x + i * 6, y - 2, 2, 1, "#bf9d65");
  }
}

type BuildingType = "mine" | "power" | "lab" | "foundation" | "camp";

function drawBuilding(ctx: CanvasRenderingContext2D, type: BuildingType, x: number, y: number, lit = false): void {
  const b = (X: number, Y: number, W: number, H: number, c: string): void => px(ctx, x + X, y + Y, W, H, c);
  const p = (c: string, ...coords: number[]): void => fillPoly(ctx, c, ...coords.map((v, i) => v + (i % 2 === 1 ? y : x)));
  if (type === "mine") {
    p("#2b3542", -19, 9, -14, -8, -7, -13, 7, -14, 16, -7, 19, 10);
    p("#536175", -15, -4, -7, -13, 7, -14, 11, -8, 2, -4, -5, -6);
    b(-11, -5, 22, 15, "#866043");
    b(-8, -3, 16, 13, "#161d27");
    b(-11, -5, 22, 2, "#c38d51");
    b(-7, 1, 2, 3, "#ffc666");
    b(5, 1, 2, 3, "#ffc666");
    for (let i = 10; i < 23; i += 4) b(-5, i, 10, 2, "#765139");
    b(-4, 10, 1, 13, "#a5a9a2");
    b(3, 10, 1, 13, "#a5a9a2");
  } else if (type === "power") {
    b(-17, 9, 37, 4, "#323a45");
    b(-15, -6, 25, 16, "#232a36");
    b(-14, -4, 23, 12, "#58616c");
    p("#75849a", -16, -5, -11, -13, 5, -13, 10, -5);
    p("#a0a9b5", -15, -5, -11, -13, -6, -13, -10, -5);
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
  } else if (type === "lab") {
    b(-15, 8, 30, 4, "#303e44");
    b(-13, -3, 26, 12, "#415765");
    b(-11, -2, 22, 10, "#667d8c");
    p("#486b87", -14, -3, -9, -11, -2, -15, 6, -14, 11, -10, 14, -3);
    p("#8eb6d0", -12, -4, -8, -10, -2, -14, 3, -13, 0, -4);
    p("#648fab", 1, -4, 4, -13, 8, -11, 12, -4);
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
  } else if (type === "foundation") {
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
  } else {
    b(-16, -1, 7, 4, "#5d4434");
    b(-16, -2, 7, 2, "#aa8054");
    b(9, -1, 7, 4, "#5d4434");
    b(9, -2, 7, 2, "#aa8054");
    b(-6, 6, 12, 3, "#5d4434");
    b(-6, 5, 12, 2, "#aa8054");
    b(-5, -1, 11, 4, "#494741");
    b(-4, 1, 9, 1, "#a49a85");
    b(-5, -1, 10, 3, "#5a5345");
    p("#e38b3b", -4, 0, -2, -4, 0, -3, 2, -8, 4, 0);
    b(0, -2, 2, 2, "#ffcb64");
  }
}

function buildTerrain(terrainCtx: CanvasRenderingContext2D, gridCtx: CanvasRenderingContext2D): void {
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const X = x * TILE;
      const Y = y * TILE;
      const r = sceneRandom(x, y);
      const edge = x < 2 || x > 13 || y === 0 || y === 15;
      const grasses = edge ? ["#374a3b", "#3a4d3e", "#3d5040"] : ["#526046", "#556349", "#576649"];
      px(terrainCtx, X, Y, TILE, TILE, grasses[Math.floor(r * grasses.length)]);
      if (r > 0.27) {
        px(terrainCtx, X + 3, Y + 7, 1, 2, "#6d7954");
        px(terrainCtx, X + 4, Y + 8, 2, 1, "#6d7954");
        if (r > 0.63) px(terrainCtx, X + 9, Y + 3, 1, 1, "#929265");
        if (edge && r > 0.74) {
          px(terrainCtx, X + 7, Y + 8, 2, 2, "#b49350");
          px(terrainCtx, X + 8, Y + 8, 1, 1, "#dbad65");
        }
      }
      px(gridCtx, X, Y, 12, 1, "#161c281a");
      px(gridCtx, X, Y, 1, 12, "#161c281a");
    }
  }
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      if (!hasRoad(x, y)) continue;
      const X = x * TILE;
      const Y = y * TILE;
      const r = sceneRandom(x, y);
      if (hasRoad(x - 1, y)) drawTrail(terrainCtx, X, Y + 2, 7, 8);
      if (hasRoad(x + 1, y)) drawTrail(terrainCtx, X + 5, Y + 2, 7, 8);
      if (hasRoad(x, y - 1)) drawTrail(terrainCtx, X + 2, Y, 8, 7, true);
      if (hasRoad(x, y + 1)) drawTrail(terrainCtx, X + 2, Y + 5, 8, 7, true);
      px(terrainCtx, X + 2, Y + 2, 8, 8, "#b19b73");
      if (r > 0.33) px(terrainCtx, X + 3 + Math.floor(r * 3), Y + 5, 2, 1, "#c7ae83");
      if (r > 0.71) px(terrainCtx, X + 4, Y + 8, 1, 1, "#8f7a58");
    }
  }
  for (const [x, y, warm] of TREE_POINTS) drawTree(terrainCtx, x, y, warm);
  drawFence(terrainCtx, 2, 48, 3);
  drawFence(terrainCtx, 171, 51, 3);
  drawFence(terrainCtx, 5, 134, 3);
  drawFence(terrainCtx, 166, 135, 3);
  drawFence(terrainCtx, 33, 187, 6);
  drawFence(terrainCtx, 108, 187, 6);
  fillPoly(terrainCtx, "#716c5c", 82, 94, 91, 89, 109, 89, 121, 96, 121, 108, 113, 113, 91, 113, 81, 106);
  fillPoly(terrainCtx, "#8b8068", 83, 94, 92, 90, 110, 90, 120, 96, 120, 105, 110, 110, 92, 110, 83, 105);
  for (const [x, y, w] of [
    [85, 97, 5],
    [91, 92, 8],
    [110, 94, 6],
    [113, 101, 5],
    [87, 105, 6],
    [100, 107, 9],
    [104, 96, 5],
  ] as const) {
    px(terrainCtx, x, y, w, 1, "#aa9a7c");
    px(terrainCtx, x + w - 1, y + 1, 1, 2, "#6b6456");
  }
}

interface OutpostMapProps {
  scene: SteamTabId;
  running: boolean;
  grid: boolean;
  pick: boolean;
  workbenchInstalled: boolean;
  furnaceInstalled: boolean;
  manualActive: boolean;
  boilerInstalled: boolean;
  processorInstalled: boolean;
  effectRef: { current: SceneEffect | null };
}

function OutpostMap(props: OutpostMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const layersRef = useRef<{ terrain: HTMLCanvasElement; grid: HTMLCanvasElement } | null>(null);
  const propsRef = useRef(props);
  propsRef.current = props;
  const fingerprintRef = useRef("");
  const reducedRef = useRef(false);
  const drawRef = useRef<(stamp: number) => void>(() => undefined);

  drawRef.current = (stamp: number): void => {
    const canvas = canvasRef.current;
    const layers = layersRef.current;
    if (canvas === null || layers === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const current = propsRef.current;
    const effect = current.effectRef.current;
    const age = effect !== null && effect.tab === current.scene ? stamp - effect.at : 800;
    const progress = Math.min(1, Math.max(0, age / 600));
    const frame = current.running && !reducedRef.current ? Math.floor(stamp / 140) % 12 : 0;
    const fingerprint = [
      current.scene,
      Math.round(progress * 24),
      frame,
      current.running,
      current.pick,
      current.workbenchInstalled,
      current.furnaceInstalled,
      current.manualActive,
      current.boilerInstalled,
      current.processorInstalled,
      current.grid,
    ].join("|");
    if (fingerprintRef.current === fingerprint) return;
    fingerprintRef.current = fingerprint;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layers.terrain, 0, 0);
    if (current.grid) ctx.drawImage(layers.grid, 0, 0);
    const [sx, sy] = SECTOR_POSITIONS[current.scene];
    const targetY = current.scene === "forest" ? sy : sy + 22;
    fillPoly(ctx, "#ffb84544", sx, targetY - 5, sx + 9, targetY, sx, targetY + 5, sx - 9, targetY);
    px(ctx, sx - 3, targetY, 6, 1, "#ffcc7b");
    drawBuilding(ctx, "mine", 42, 29, current.pick);
    drawBuilding(ctx, current.boilerInstalled ? "power" : "foundation", 102, 29, current.running);
    drawBuilding(ctx, current.processorInstalled ? "lab" : "foundation", 150, 30, current.running);
    drawBuilding(ctx, "camp", 102, 101);
    if (current.workbenchInstalled) drawBuilding(ctx, "foundation", 54, 144);
    if (current.furnaceInstalled) drawBuilding(ctx, "power", 133, 144, current.manualActive);
    if (current.running) {
      for (let i = 0; i < 4; i += 1) {
        const lift = (frame + i * 4) % 18;
        px(ctx, 113 + lift * 0.35, 8 - lift * 0.55, 2 + lift * 0.12, 2, "#d4ddd690");
      }
      px(ctx, 121 + frame * 2, 64, 3, 2, "#ffca73");
    }
    const treeHit = effect !== null && effect.tab === current.scene && progress < 1;
    if (treeHit) px(ctx, 17, 17, 5, 4, "#9f7753");
    ctx.save();
    ctx.translate(19, 22);
    if (treeHit) ctx.rotate(reducedRef.current ? 1.12 : Math.min(1, progress * 2.7) ** 2 * 1.25);
    drawTree(ctx, 0, -6, true);
    ctx.restore();
    if (progress < 1 && !reducedRef.current) {
      const color = current.scene === "power" ? "#9de2ed" : "#ffba6f";
      for (let i = 0; i < 6; i += 1) {
        px(ctx, sx + (i - 2) * progress * 6, targetY - 14 * progress + i * progress + 12 * progress * progress, 2, 2, color);
      }
    }
  };

  useEffect(() => {
    reducedRef.current =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
    const terrain = document.createElement("canvas");
    terrain.width = 192;
    terrain.height = 192;
    const grid = document.createElement("canvas");
    grid.width = 192;
    grid.height = 192;
    const terrainCtx = terrain.getContext("2d");
    const gridCtx = grid.getContext("2d");
    if (terrainCtx !== null && gridCtx !== null) {
      buildTerrain(terrainCtx, gridCtx);
      layersRef.current = { terrain, grid };
    }
  }, []);

  useEffect(() => {
    let raf = 0;
    const loop = (stamp: number): void => {
      const current = propsRef.current;
      const effect = current.effectRef.current;
      const active = (effect !== null && stamp - effect.at < 750) || current.running;
      if (!document.hidden && active) drawRef.current(stamp);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return <canvas ref={canvasRef} width={192} height={192} aria-hidden="true" />;
}function describeBlocker(
  blocker: SteamBlockerView,
  context?: { machineId?: string; view?: SteamViewModel },
): string {
  switch (blocker.reason) {
    case "locked": {
      const gateLabel = String(blocker.args.gateLabel ?? "");
      if (blocker.jump?.controlId === "recipe-build-workbench") return "Needs a workbench.";
      return `Requires ${gateLabel}.`;
    }
    case "missing-input":
      return `Missing ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "busy":
      return blocker.args.scope === "machine"
        ? "An order is active."
        : `Furnace busy, ${blocker.args.ticksRemaining ?? 0} s remaining.`;
    case "already-installed":
      return "Complete";
    case "disabled":
      return "Paused.";
    case "no-order": {
      const behavior =
        context?.machineId !== undefined
          ? steamContent.machines.find((m) => m.id === context.machineId)?.behavior
          : undefined;
      return behavior === "supply" ? "No demand." : "No order.";
    }
    case "no-water":
      return `No water. Need ${steamUnit(Number(blocker.args.amount ?? 0), "water")}.`;
    case "no-fuel":
      return `No fuel. Need ${steamUnit(Number(blocker.args.count ?? 0), String(blocker.args.resourceId ?? ""))}.`;
    case "fuel-reserved":
      return `Fuel reserved, need ${blocker.args.count ?? 0} more ${steamResourceName(
        String(blocker.args.resourceId ?? ""),
      ).toLowerCase()} or a lower reserve.`;
    case "insufficient-utility": {
      if (context?.view === undefined) return "Insufficient Steam.";
      const supply = steamContent.machines.find((m) => m.behavior === "supply");
      const cause = supply !== undefined ? context.view.machineViews[supply.id]?.displayBlocker : undefined;
      if (cause == null) return "Insufficient Steam.";
      if (cause.reason === "disabled") return "Insufficient Steam. Boiler paused.";
      return `Insufficient Steam. ${describeBlocker(cause, { machineId: supply?.id, view: context.view })}`;
    }
    default:
      return "Action unavailable.";
  }
}

function jumpLabel(target: SteamJumpTarget): string {
  const id = target.controlId;
  if (id === "manual-current") return "View active batch";
  if (id.startsWith("reserve-")) return "Adjust fuel reserve";
  if (id === "toggle-steam-boiler") return "Go to boiler control";
  if (id === "toggle-steam-processor") return "Go to processor control";
  if (id === "run-steam-processor") return "Go to Steam processor";
  if (id === "repeat-steam-processor") return "Go to Repeat";
  if (id.startsWith("gather-")) return steamSourceLabel(id.slice(7));
  if (id.startsWith("recipe-")) return steamRecipeLabel(id.slice(7));
  return "Go to control";
}

function offlineSummaryText(summary: SteamOfflineSummaryView): string {
  const ingotNumber = summary.ingotDelta.toNumber();
  const hasIngot = ingotNumber !== 0;
  const awaySuffix =
    summary.elapsedMs >= 1000 * (summary.simulatedTicks + 1)
      ? ` of ${Math.floor(summary.elapsedMs / 1000)} s away`
      : "";
  const totalSuffix =
    summary.totalBatches > summary.repeatBatches ? `, ${summary.totalBatches} total batches` : "";
  const ingotSuffix = hasIngot
    ? `, ${ingotNumber > 0 ? "+" : ""}${steamUnit(ingotNumber, "copper-ingot")}`
    : "";
  return `${summary.simulatedTicks} s simulated${awaySuffix}, ${summary.repeatBatches} repeat batches${totalSuffix}${ingotSuffix}${
    summary.won ? ", Steam Age complete." : "."
  }`;
}

function downloadText(filename: string, text: string): void {
  try {
    const blob = new Blob([text], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  } catch (err) {
    console.warn("[steam] export download failed:", err);
  }
}

export function SteamMvpScreen() {
  const runtime = useSyncExternalStore(store.subscribe, store.getSteam);
  const [tab, setTab] = useState<ScreenTab>("overview");
  const [pin, setPin] = useState<string>("q-wood");
  const [announcement, setAnnouncement] = useState("");
  const [offlineDismissed, setOfflineDismissed] = useState(false);
  const [gridOn, setGridOn] = useState(false);
  const [quickFlags, setQuickFlags] = useState<Readonly<Record<string, boolean>>>({});
  const pendingFocusRef = useRef<string | null>(null);
  const tabRefs = useRef(new Map<ScreenTab, HTMLButtonElement | null>());
  const stockDetailsRef = useRef<HTMLDetailsElement | null>(null);
  const prevFactsRef = useRef<Record<string, boolean> | null>(null);
  const prevCountersRef = useRef<Record<string, number> | null>(null);
  const prevPinRef = useRef<string | null>(null);
  const prevBlockerSigRef = useRef<string | null>(null);
  const overviewSceneRef = useRef<SteamTabId>("forest");
  const sceneEffectRef = useRef<SceneEffect | null>(null);
  const prevQuickRef = useRef<Record<string, string> | null>(null);

  const state = runtime.state;
  const hasState = state !== null;

  useEffect(() => {
    if (!hasState) return;
    let raf = 0;
    const tick = () => {
      store.dispatchSteam({ kind: "tick", nowMs: Date.now() });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [hasState]);

  const baseTab: SteamTabId = tab === "overview" ? "workshop" : tab;

  const view: SteamViewModel | null = useMemo(
    () =>
      state !== null
        ? {
            ...selectSteamView(state, steamContent, baseTab, pin),
            offlineSummary: runtime.offlineSummary,
            recovery: runtime.recovery,
          }
        : null,
    [state, runtime, baseTab, pin],
  );

  const overviewViews = useMemo(
    () => (state === null ? null : SOURCE_TABS.map((sourceTab) => selectSteamView(state, steamContent, sourceTab, pin))),
    [state, pin],
  );

  useEffect(() => {
    if (view === null) return;
    const goal = view.goals.find((g) => g.id === pin);
    if (goal !== undefined && !goal.complete) return;
    const next = view.goals.find((g) => !g.complete);
    if (next !== undefined) {
      setPin(next.id);
      return;
    }
    if (view.goals.length > 0) setPin(view.goals[view.goals.length - 1].id);
  }, [view, pin]);

  useEffect(() => {
    if (state === null || view === null) return;
    const messages: string[] = [];
    const prevFacts = prevFactsRef.current;
    const prevCounters = prevCountersRef.current;
    if (prevCounters !== null) {
      for (const goal of steamContent.goals) {
        goal.events.forEach((event, index) => {
          if (event.kind !== "recipe") return;
          const key = `${goal.id}#${index}`;
          const delta = (state.counters[key] ?? 0) - (prevCounters[key] ?? 0);
          if (delta > 0) {
            messages.push(`${steamRecipeLabel(event.recipeId)} complete${delta > 1 ? ` ×${delta}` : ""}`);
          }
        });
      }
    }
    if (prevFacts !== null) {
      for (const goal of steamContent.goals) {
        const isProof = goal.events.some((event) => event.kind === "proof");
        if (isProof && state.facts[goal.id] === true && prevFacts[goal.id] !== true) {
          messages.push("Steam Age complete");
        }
      }
    }
    if (prevPinRef.current !== null && prevPinRef.current !== pin) {
      const goal = view.goals.find((g) => g.id === pin);
      if (goal !== undefined) messages.push(`Next goal: ${goal.title}`);
    }
    const processorView = view.machineViews["steam-processor"];
    const sig =
      processorView !== undefined && processorView.runMode !== "off" && processorView.displayBlocker !== null
        ? describeBlocker(processorView.displayBlocker, { machineId: "steam-processor", view })
        : "";
    if (prevBlockerSigRef.current !== null && sig !== prevBlockerSigRef.current && sig !== "") {
      messages.push(sig);
    }
    prevFactsRef.current = state.facts;
    prevCountersRef.current = state.counters;
    prevPinRef.current = pin;
    prevBlockerSigRef.current = sig;
    if (messages.length > 0) setAnnouncement(messages.join(" · "));
  }, [state, view, pin]);

  useEffect(() => {
    const id = pendingFocusRef.current;
    if (id === null) return;
    pendingFocusRef.current = null;
    const el = document.getElementById(id);
    if (el === null) return;
    el.focus();
    el.scrollIntoView?.({ block: "nearest" });
  });

  const quickEntries = useMemo<readonly QuickEntry[]>(() => {
    if (state === null || view === null) return [];
    const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
    const isRunning = utilityRow !== null && utilityRow.allocated.gt(ZERO);
    const isBronze = state.facts["q-bronze"] === true;
    const isPick = state.facts["q-pick"] === true;
    const boilerDef = steamContent.machines.find((m) => m.id === "steam-boiler");
    const fuelAlternatives = boilerDef?.fuelAlternatives ?? [];
    const boilerView = view.machineViews["steam-boiler"];
    const fuel = boilerView !== undefined ? (boilerView.selectedFuel ?? fuelAlternatives[0]?.resourceId ?? "") : "";
    const water = (state.inventory["water"] ?? ZERO).toString();
    const wood = (state.inventory["wood"] ?? ZERO).toString();
    const ingots = (state.inventory["copper-ingot"] ?? ZERO).toString();
    const supply = utilityRow !== null ? utilityRow.supply.toString() : "0";
    const request = utilityRow !== null ? utilityRow.request.toString() : "0";
    const completed = steamContent.goals.filter((goal) => state.facts[goal.id] === true).length;
    if (isBronze) {
      return [
        {
          key: "copper",
          label: "Copper ore",
          value: (state.inventory["copper"] ?? ZERO).toString(),
          unit: isRunning ? "−0.2/s" : "per batch",
        },
        {
          key: fuel,
          label: steamResourceName(fuel),
          value: (state.inventory[fuel] ?? ZERO).toString(),
          unit: isRunning ? "−0.1/s" : "selected fuel",
        },
        { key: "water", label: "Water", value: water, unit: isRunning ? "−1/s" : "boiler" },
        { key: "copper-ingot", label: "Copper ingots", value: ingots, unit: isRunning ? "+0.4/s" : "output" },
        { key: "steam", label: "Steam", value: `${supply} / ${request}`, unit: "supply / demand" },
        {
          key: "proof",
          label: "Steam proof",
          value: `${view.proof.batches} / ${view.proof.batchesTarget}`,
          unit: `${view.proof.ticks} / ${view.proof.ticksTarget} s`,
        },
      ];
    }
    return [
      { key: "wood", label: "Wood", value: wood, unit: "+1 / gather" },
      { key: "stone", label: "Loose stone", value: (state.inventory["stone"] ?? ZERO).toString(), unit: "+1 / gather" },
      {
        key: "bench",
        label: "Workbench",
        value: state.machines["workbench"]?.installed === true ? "Built" : "—",
        unit: "2 wood",
      },
      { key: "pick", label: "Stone pick", value: isPick ? "Crafted" : "—", unit: "2 wood · 2 stone" },
      {
        key: "copper",
        label: "Copper ore",
        value: (state.inventory["copper"] ?? ZERO).toString(),
        unit: isPick ? "+1 / mine" : "Requires pick",
      },
      { key: "goals", label: "Quests", value: `${completed} / ${steamContent.goals.length}`, unit: "completed" },
    ];
  }, [state, view]);

  useEffect(() => {
    const prev = prevQuickRef.current;
    const next: Record<string, string> = {};
    for (const entry of quickEntries) next[entry.key] = entry.value;
    prevQuickRef.current = next;
    if (prev === null) return;
    const flags: Record<string, boolean> = {};
    for (const entry of quickEntries) {
      flags[entry.key] = prev[entry.key] !== undefined && prev[entry.key] !== entry.value;
    }
    setQuickFlags((old) => {
      const keys = new Set([...Object.keys(old), ...Object.keys(flags)]);
      for (const key of keys) {
        if ((old[key] ?? false) !== (flags[key] ?? false)) return flags;
      }
      return old;
    });
  }, [quickEntries]);

  if (runtime.recovery !== null) {
    return (
      <div className="steam-screen">
        <main className="steam-main">
          <div className="steam-work">
            <section className="steam-panel steam-notice" id="recovery" aria-labelledby="recovery-title">
              <div className="steam-heading">
                <h2 id="recovery-title">Save recovery</h2>
              </div>
              <p id="recovery-reason">
                {runtime.recovery.reason} The original payload is preserved. Restore a valid save or explicitly start a
                new profile.
              </p>
              <div className="steam-controls">
                <button
                  type="button"
                  className="steam-button"
                  id="export-original"
                  onClick={() => {
                    if (runtime.originalRaw !== null) downloadText("infinity-miner-steam-original.json", runtime.originalRaw);
                  }}
                >
                  Export original data
                </button>
                <button type="button" className="steam-button" id="new-profile" onClick={() => store.startNewSteamProfile()}>
                  Start a new profile
                </button>
              </div>
            </section>
          </div>
        </main>
      </div>
    );
  }

  if (view === null || state === null || overviewViews === null) return null;

  const selectTab = (id: ScreenTab, moveFocus: boolean): void => {
    setTab(id);
    if (moveFocus) tabRefs.current.get(id)?.focus();
  };

  const pick = state.facts["q-pick"] === true;
  const bronze = state.facts["q-bronze"] === true;
  const furnaceInstalled = state.machines["furnace"]?.installed === true;
  const workbenchInstalled = state.machines["workbench"]?.installed === true;
  const utilityRow = view.utilityRows.length > 0 ? view.utilityRows[0] : null;
  const running = utilityRow !== null && utilityRow.allocated.gt(ZERO);
  const supplyText = utilityRow !== null ? utilityRow.supply.toString() : "0";
  const requestText = utilityRow !== null ? utilityRow.request.toString() : "0";
  const allocatedText = utilityRow !== null ? utilityRow.allocated.toString() : "0";
  const woodText = (state.inventory["wood"] ?? ZERO).toString();
  const ingotText = (state.inventory["copper-ingot"] ?? ZERO).toString();
  const waterText = (state.inventory["water"] ?? ZERO).toString();

  const overviewHiddenIds = new Set<string>();
  if (!pick && state.legacy === undefined) {
    for (const id of ["gather-mine-copper", "gather-mine-tin", "gather-mine-coal", "recipe-build-furnace"]) {
      overviewHiddenIds.add(id);
    }
  }
  if (!bronze && state.legacy === undefined) overviewHiddenIds.add("gather-mine-iron");

  const overviewAction = (id: string): SteamActionView | undefined => {
    for (const overviewView of overviewViews) {
      const action = overviewView.actions.find((a) => a.id === id);
      if (action !== undefined) return action;
    }
    return undefined;
  };

  const gatherRows = OVERVIEW_GATHER_IDS.filter((id) => !overviewHiddenIds.has(id))
    .map((id) => overviewAction(id))
    .filter((a): a is SteamActionView => a !== undefined);
  const workshopRows = OVERVIEW_WORKSHOP_IDS.filter((id) => !overviewHiddenIds.has(id))
    .map((id) => overviewAction(id))
    .filter((a): a is SteamActionView => a !== undefined);
  const processingRows = OVERVIEW_PROCESSING_IDS.map((id) => overviewAction(id)).filter(
    (a): a is SteamActionView => a !== undefined,
  );

  const overviewRenderedIds = new Set<string>([
    ...gatherRows.map((a) => a.id),
    ...workshopRows.map((a) => a.id),
    ...(furnaceInstalled ? processingRows.map((a) => a.id) : []),
    "gather-spring-water",
    "recipe-build-boiler",
    "recipe-build-processor",
    "toggle-steam-boiler",
    "run-steam-processor",
    "repeat-steam-processor",
    "toggle-steam-processor",
    "stop-repeat-steam-processor",
  ]);

  const jumpIsHidden = (target: SteamJumpTarget): boolean => {
    if (tab === "overview") return overviewRenderedIds.has(target.controlId);
    if (target.tab !== tab) return false;
    return view.actions.some((a) => a.id === target.controlId && a.kind === "row");
  };

  const jumpTo = (target: SteamJumpTarget): void => {
    pendingFocusRef.current = target.controlId;
    if (target.tab !== tab) {
      setTab(target.tab);
      return;
    }
    document.getElementById(target.controlId)?.focus();
  };

  const noteScene = (scene: SteamTabId): void => {
    overviewSceneRef.current = scene;
    sceneEffectRef.current = { tab: tab === "overview" ? scene : tab, at: performance.now() };
  };

  const onActionClick = (action: SteamActionView): void => {
    if (action.state === "complete") return;
    if (action.blocker !== null) {
      const target = action.blocker.jump;
      const focusId =
        action.kind === "row" && target !== null && !jumpIsHidden(target)
          ? `jump-${action.id}`
          : `reason-${action.id}`;
      pendingFocusRef.current = focusId;
      document.getElementById(focusId)?.focus();
      return;
    }
    if (action.command === null) return;
    const command = action.command;
    if (command.kind === "gather") {
      const source = steamContent.sources.find((s) => s.id === command.sourceId);
      noteScene(source !== undefined ? (source.tab.toLowerCase() as SteamTabId) : "forest");
    } else if (command.kind === "startRecipe") {
      noteScene(
        command.recipeId === "build-boiler" ? "power" : command.recipeId === "build-processor" ? "tower" : "workshop",
      );
    } else if (command.kind === "toggleMachine") {
      noteScene(command.machineId === "steam-boiler" ? "power" : "tower");
    } else {
      noteScene("tower");
    }
    store.dispatchSteam({ ...command, nowMs: Date.now() });
  };

  const handleStockJump = (): void => {
    const el = stockDetailsRef.current;
    if (el === null) return;
    el.open = true;
    el.querySelector("summary")?.focus();
  };

  const handleGoalClick = (goal: SteamGoalView): void => {
    setPin(goal.id);
    if (goal.jump !== null) jumpTo(goal.jump);
  };

  const handleExport = (): void => {
    const code = store.exportSteam();
    if (code === null) return;
    downloadText("infinity-miner-steam-save.json", atob(code));
  };

  const handleExportOriginal = (): void => {
    if (runtime.originalRaw === null) return;
    downloadText("infinity-miner-steam-original.json", runtime.originalRaw);
  };

  const handleImportFile = (event: ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (file === undefined) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = store.importSteam(String(reader.result ?? ""));
      if (!result.ok) setAnnouncement(result.reason);
    };
    reader.readAsText(file);
  };

  const boiler = view.machineViews["steam-boiler"];
  const processor = view.machineViews["steam-processor"];
  const boilerInstalled = boiler.installed;
  const boilerDef = steamContent.machines.find((m) => m.id === "steam-boiler");
  const fuelAlternatives = boilerDef?.fuelAlternatives ?? [];
  const selectedFuel = boiler.selectedFuel ?? fuelAlternatives[0]?.resourceId ?? "";
  const boilerStatus = !boilerInstalled
    ? "Boiler unlocks after bronze."
    : boiler.displayBlocker !== null
      ? describeBlocker(boiler.displayBlocker, { machineId: "steam-boiler", view })
      : "Producing Steam.";
  const boilerShortage =
    boiler.enabled &&
    boiler.displayBlocker !== null &&
    boiler.displayBlocker.reason !== "no-order" &&
    boiler.displayBlocker.reason !== "disabled";
  const boilerJump = boiler.displayBlocker?.jump ?? null;
  const fuelReserveJump =
    boiler.displayBlocker?.reason === "fuel-reserved" && boiler.displayBlocker.args.resourceId !== undefined
      ? steamInputJumpTarget(steamContent, String(boiler.displayBlocker.args.resourceId))
      : null;

  const utilityName =
    utilityRow !== null ? utilityRow.utilityId.charAt(0).toUpperCase() + utilityRow.utilityId.slice(1) : "Steam";
  const fuelReserveText = `${boiler.reserve} ${steamResourceName(selectedFuel).toLowerCase()}`;
  const burnText =
    boiler.paidBurnTicks > 0 && selectedFuel !== ""
      ? `${boiler.paidBurnTicks} s · ${steamResourceName(selectedFuel)}`
      : `${boiler.paidBurnTicks} s`;

  const manual = state.manualBatch;
  const manualRecipe = manual !== null ? steamContent.recipes.find((r) => r.id === manual.recipeId) : undefined;
  const manualText =
    manual !== null && manualRecipe !== undefined
      ? `${steamRecipeLabel(manual.recipeId)} · ${manual.ticksRemaining} s remaining`
      : "Manual slot empty";
  const manualMeterMax = manualRecipe?.durationTicks ?? 1;
  const manualMeterValue =
    manual !== null && manualRecipe !== undefined ? manualRecipe.durationTicks - manual.ticksRemaining : 0;
  const manualLaneText =
    manual !== null && manualRecipe !== undefined
      ? `${steamRecipeLabel(manual.recipeId)} · ${manual.ticksRemaining} s`
      : furnaceInstalled
        ? "Furnace idle"
        : "";

  const batch = view.activeBatches.find((b) => b.machineId === "steam-processor") ?? null;
  const processorBlock = processor.displayBlocker;
  const processorElapsed = batch !== null ? batch.durationTicks - batch.ticksRemaining : 0;
  const processorStatus =
    batch !== null && processorBlock !== null
      ? `Paused at ${processorElapsed}/${batch.durationTicks} s. ${describeBlocker(processorBlock, {
          machineId: "steam-processor",
          view,
        })}`
      : processorBlock !== null
        ? describeBlocker(processorBlock, { machineId: "steam-processor", view })
        : "Processing copper.";
  const processorShortage = processor.runMode !== "off" && processorBlock !== null;
  const processorJump = processorBlock?.jump ?? null;
  const processorProgress = `${processorElapsed}/${batch?.durationTicks ?? 5} s${batch !== null ? " · Copper reserved" : ""}`;
  const rows = view.actions.filter((a) => a.kind === "row");
  const controls = view.actions.filter((a) => a.kind === "control");
  const runAction = controls.find((a) => a.id === "run-steam-processor");
  const repeatAction = controls.find((a) => a.id === "repeat-steam-processor");
  const toggleProcessorAction = controls.find((a) => a.id === "toggle-steam-processor");
  const stopAction = controls.find((a) => a.id === "stop-repeat-steam-processor");
  const toggleBoilerAction = controls.find((a) => a.id === "toggle-steam-boiler");

  const pinnedGoal = view.pinnedGoal;
  const pinWon = pinnedGoal !== null && pinnedGoal.isProof && pinnedGoal.complete;
  const pinJumpTarget: SteamJumpTarget | null = pinWon
    ? { tab: "tower", controlId: "run-steam-processor" }
    : (pinnedGoal?.jump ?? null);
  const pinJumpHidden = (tab === "forest" || tab === "overview") && pin === "q-wood";
  const pinJumpText = pinWon
    ? "Inspect Tower"
    : pinJumpTarget !== null
      ? `Go to ${jumpLabel(pinJumpTarget).replace(/^Go to /, "").toLowerCase()}`
      : "";
  const pinHelp = pinWon
    ? "LV remains a future milestone."
    : view.pinnedHelpBlocker !== null
      ? describeBlocker(view.pinnedHelpBlocker)
      : "";

  const eraText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : "Stone Age";
  const phaseText = view.proof.won ? "Steam Age complete" : bronze ? "Steam Age" : pick ? "Ore processing" : "Hand gathering";
  const steamRateText = running
    ? `${supplyText} supplied · ${allocatedText} allocated`
    : utilityRow !== null && utilityRow.request.gt(ZERO)
      ? "Awaiting Steam"
      : "No active demand";

  const outpostProblem = processor.runMode !== "off" ? processorBlock : null;
  const outpostStatus = view.proof.won
    ? "Steam Age complete"
    : running
      ? "Steam running"
      : processor.runMode !== "off"
        ? "Steam waiting"
        : pick
          ? "Stone pick ready"
          : "Hand gathering";
  const outpostFeedback =
    outpostProblem !== null
      ? describeBlocker(outpostProblem, { machineId: "steam-processor", view })
      : running && utilityRow !== null
        ? `${allocatedText} Steam allocated · ${utilityRow.unused.toString()} unused`
        : "";
  const outpostJump = outpostProblem?.jump ?? null;
  const sceneTab: SteamTabId = tab === "overview" ? overviewSceneRef.current : tab;

  const summary = view.offlineSummary;  const rowNoun = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) {
      const source = steamContent.sources.find((s) => `gather-${s.id}` === action.id);
      const gain = source !== undefined ? Object.keys(source.gain)[0] : undefined;
      return gain !== undefined ? steamResourceName(gain) : action.label;
    }
    return RECIPE_NOUNS[action.id.slice("recipe-".length)] ?? action.label;
  };

  const rowDetail = (action: SteamActionView): string => {
    if (action.id.startsWith("gather-")) return "Gather by hand";
    const recipe = steamContent.recipes.find((r) => `recipe-${r.id}` === action.id);
    if (recipe === undefined) return "";
    if (recipe.stationId === "hand") return "Hand installation";
    return recipe.stationId === "workbench" ? "Workbench" : "Furnace";
  };

  const renderRow = (action: SteamActionView, inOverview: boolean) => {
    const blocked = action.blocker !== null;
    const reasonText =
      action.blocker !== null && action.blocker.reason !== "already-installed"
        ? describeBlocker(action.blocker)
        : "";
    const target = action.blocker?.jump ?? null;
    const showJump = target !== null && !jumpIsHidden(target);
    const buttonLabel = action.state === "complete" ? `${action.label} — complete` : action.label;
    const isWoodGather = action.id === "gather-forest-wood";
    const hideHeld = inOverview && (action.id === "gather-forest-wood" || action.id === "gather-mine-stone");
    return (
      <div
        className={isWoodGather ? "steam-row steam-forest-gather" : "steam-row"}
        data-state={action.state}
        key={action.id}
      >
        <div className="steam-row-info">
          <b>{rowNoun(action)}</b>
          {!inOverview && <small>{rowDetail(action)}</small>}
        </div>
        <div className="steam-row-facts">
          <small>{action.inputsText}</small>
          {!hideHeld && <small>{action.outputsText}</small>}
        </div>
        <div className="steam-row-controls">
          <button
            type="button"
            id={action.id}
            className={isWoodGather ? "steam-button steam-button--primary" : "steam-button"}
            aria-label={buttonLabel}
            aria-describedby={`reason-${action.id}`}
            aria-disabled={blocked || action.state === "complete" ? true : undefined}
            onClick={() => onActionClick(action)}
          >
            {action.state === "complete" && action.completeLabel !== null ? action.completeLabel : action.verb}
          </button>
          <small id={`reason-${action.id}`} className="steam-reason" tabIndex={-1}>
            {reasonText}
          </small>
          {showJump && target !== null && (
            <button type="button" id={`jump-${action.id}`} className="steam-jump" onClick={() => jumpTo(target)}>
              {jumpLabel(target)}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderControl = (action: SteamActionView) => {
    const reasonText = action.blocker !== null ? describeBlocker(action.blocker) : "";
    return (
      <span className="steam-control-slot" key={action.id}>
        <button
          type="button"
          id={action.id}
          className="steam-button"
          aria-label={action.label}
          aria-describedby={`reason-${action.id}`}
          aria-disabled={action.blocker !== null ? true : undefined}
          onClick={() => onActionClick(action)}
        >
          {action.verb}
        </button>
        <small id={`reason-${action.id}`} className="steam-reason" tabIndex={-1}>
          {reasonText}
        </small>
      </span>
    );
  };

  const renderBoilerControls = () =>
    boilerInstalled ? (
      <div id="boiler-controls">
        <h3>Steam boiler</h3>
        <div className="steam-controls">
          {toggleBoilerAction !== undefined && renderControl(toggleBoilerAction)}
          <label>
            Boiler fuel
            <select
              id="fuel-steam-boiler"
              value={selectedFuel}
              onChange={(event) => {
                noteScene("power");
                store.dispatchSteam({
                  kind: "setFuel",
                  machineId: "steam-boiler",
                  resourceId: event.target.value,
                  nowMs: Date.now(),
                });
              }}
            >
              {fuelAlternatives.map((fuel) => (
                <option key={fuel.resourceId} value={fuel.resourceId}>
                  {steamResourceName(fuel.resourceId)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Fuel reserve
            <input
              id="reserve-steam-boiler"
              type="number"
              value={boiler.reserve}
              min={0}
              step={1}
              inputMode="numeric"
              onChange={(event) => {
                const amount = Number(event.target.value);
                if (!Number.isInteger(amount) || amount < 0) {
                  setAnnouncement("Enter a nonnegative whole number.");
                  return;
                }
                noteScene("power");
                store.dispatchSteam({ kind: "setReserve", machineId: "steam-boiler", amount, nowMs: Date.now() });
              }}
            />
          </label>
        </div>
      </div>
    ) : null;

  const renderBoilerStatusBlock = () => (
    <>
      <p
        id="boiler-status"
        className={boilerShortage ? "steam-status steam-shortage" : undefined}
      >
        {boilerStatus}
      </p>
      {boilerJump !== null && boilerJump.controlId !== "toggle-steam-boiler" && (
        <button type="button" id="boiler-jump" className="steam-jump" onClick={() => jumpTo(boilerJump)}>
          {jumpLabel(boilerJump)}
        </button>
      )}
      {fuelReserveJump !== null && (
        <button type="button" id="boiler-fuel-jump" className="steam-jump" onClick={() => jumpTo(fuelReserveJump)}>
          {jumpLabel(fuelReserveJump)}
        </button>
      )}
    </>
  );

  const renderUtilityKv = () => (
    <dl className="steam-kv" id="utility">
      <div>
        <dt>Supply</dt>
        <dd>{utilityRow !== null ? `${utilityRow.supply.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Requested</dt>
        <dd>{utilityRow !== null ? `${utilityRow.request.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Allocated</dt>
        <dd>{utilityRow !== null ? `${utilityRow.allocated.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Unused</dt>
        <dd>{utilityRow !== null ? `${utilityRow.unused.toString()} ${utilityName}/s` : ""}</dd>
      </div>
      <div>
        <dt>Water available</dt>
        <dd>{waterText}</dd>
      </div>
      <div>
        <dt>Fuel selected</dt>
        <dd>{steamResourceName(selectedFuel)}</dd>
      </div>
      <div>
        <dt>Fuel reserve</dt>
        <dd>{fuelReserveText}</dd>
      </div>
      <div>
        <dt>Prepaid burn left</dt>
        <dd>{burnText}</dd>
      </div>
    </dl>
  );

  const renderProcessorBody = (withHint: boolean) => (
    <>
      {withHint && (
        <p className="steam-muted">
          Steam-smelt copper uses 1 copper ore and 4 Steam per second for 5 productive seconds. Output is 2 copper
          ingots.
        </p>
      )}
      <div className="steam-controls" id="processor-controls">
        {runAction !== undefined && renderControl(runAction)}
        {repeatAction !== undefined && repeatAction.visible && renderControl(repeatAction)}
        {toggleProcessorAction !== undefined && toggleProcessorAction.visible && renderControl(toggleProcessorAction)}
        {stopAction !== undefined && stopAction.visible && renderControl(stopAction)}
      </div>
      <p id="processor-status" className={processorShortage ? "steam-status steam-shortage" : undefined}>
        {processorStatus}
      </p>
      {processorJump !== null && (
        <button type="button" id="processor-jump" className="steam-jump" onClick={() => jumpTo(processorJump)}>
          {jumpLabel(processorJump)}
        </button>
      )}
      <div className="steam-progress">
        <small>{processorProgress}</small>
        <progress aria-label="Steam batch progress" max={batch?.durationTicks ?? 5} value={processorElapsed} />
      </div>
      <div className="steam-progress">
        <small>
          {view.proof.ticks}/{view.proof.ticksTarget} productive s
        </small>
        <progress aria-label="Uninterrupted Steam proof in seconds" max={view.proof.ticksTarget} value={view.proof.ticks} />
        <small>
          {view.proof.batches}/{view.proof.batchesTarget} repeat batches
        </small>
      </div>
      {view.proof.won && (
        <div className="steam-notice" id="victory">
          <h3>Steam Age complete</h3>
          <p>
            Six consecutive repeat batches deposited 12 copper ingots in 30 productive seconds. Future LV machines will
            turn Steam into electrical power.
          </p>
        </div>
      )}
    </>
  );

  const renderLegacyBlock = () =>
    state.legacy !== undefined && view.legacyRates !== null ? (
      <section id="legacy-plant">
        <h3>Legacy Plant</h3>
        <p className="steam-muted">
          Saved coal-first priority · {state.legacy.labSharePercent}% lab share ·{" "}
          {state.legacy.enabled ? "Enabled" : "Paused"}.
        </p>
        <div className="steam-controls">
          <button type="button" className="steam-button" id="toggle-legacy-plant" onClick={() => store.toggleSteamLegacy()}>
            {state.legacy.enabled ? "Pause legacy plant" : "Enable legacy plant"}
          </button>
        </div>
        <dl className="steam-kv" id="legacy-rates">
          <div>
            <dt>Generators</dt>
            <dd>
              {state.legacy.generatorCount} owned · {view.legacyRates.power.toString()} power/s
            </dd>
          </div>
          <div>
            <dt>Labs</dt>
            <dd>
              {state.legacy.labCount} owned · {view.legacyRates.science.toString()} science/s
            </dd>
          </div>
          {view.legacyRates.fleets.map((fleet) => (
            <div key={fleet.oreId}>
              <dt>{steamResourceName(fleet.oreId)} drills</dt>
              <dd>
                {fleet.owned} owned · {fleet.rate.toString()}/s
              </dd>
            </div>
          ))}
        </dl>
      </section>
    ) : null;

  const renderPanel = (id: SteamTabId) => {
    if (id === "forest") {
      return (
        <section className="steam-panel" id="forest" role="tabpanel" aria-labelledby="tab-forest">
          <div className="steam-heading">
            <h2>Forest</h2>
            <small className="steam-coal">Hand gathering</small>
          </div>
          <p className="steam-muted">Gather wood by hand. Use it for your workbench, stone pick, and charcoal.</p>
          {rows.map((action) => renderRow(action, false))}
          <div className="steam-route">
            <span>
              <strong>Next at the workbench</strong>
              <small>2 wood builds the bench. The stone pick needs 2 more wood and 2 loose stone.</small>
            </span>
            <button type="button" className="steam-button" onClick={() => jumpTo({ tab: "mine", controlId: "gather-mine-stone" })}>
              Go to Mine
            </button>
          </div>
        </section>
      );
    }
    if (id === "mine") {
      return (
        <section className="steam-panel" id="mine" role="tabpanel" aria-labelledby="tab-mine">
          <div className="steam-heading">
            <h2>Mine</h2>
            <small id="tool-state">{pick ? "Stone pick · permanent" : "Bare hands"}</small>
          </div>
          <p className="steam-muted">
            Collect loose stone. A permanent stone pick opens copper, tin, and coal. Bronze opens iron.
          </p>
          {rows.map((action) => renderRow(action, false))}
        </section>
      );
    }
    if (id === "workshop") {
      return (
        <section className="steam-panel" id="workshop" role="tabpanel" aria-labelledby="tab-workshop">
          <div className="steam-heading">
            <h2>Workshop</h2>
          </div>
          <p className="steam-muted">Smelt copper and tin in a furnace, then alloy bronze for Steam equipment.</p>
          <dl className="steam-kv" id="equipment">
            <div>
              <dt>Workbench</dt>
              <dd>{workbenchInstalled ? "Installed" : "Unbuilt"}</dd>
            </div>
            <div>
              <dt>Stone pick</dt>
              <dd>{pick ? "Permanent" : "Uncrafted"}</dd>
            </div>
            <div>
              <dt>Furnace</dt>
              <dd>{furnaceInstalled ? "Installed" : "Unbuilt"}</dd>
            </div>
          </dl>
          <div className="steam-progress" id="manual-current" tabIndex={-1}>
            <small>{manualText}</small>
            <progress aria-label="Manual batch progress" max={manualMeterMax} value={manualMeterValue} />
          </div>
          {rows.map((action) => renderRow(action, false))}
        </section>
      );
    }
    if (id === "power") {
      return (
        <section className="steam-panel" id="power" role="tabpanel" aria-labelledby="tab-power">
          <div className="steam-heading">
            <h2>Power</h2>
          </div>
          {rows.map((action) => renderRow(action, false))}
          {renderBoilerControls()}
          {renderBoilerStatusBlock()}
          {renderUtilityKv()}
          {renderLegacyBlock()}
        </section>
      );
    }
    return (
      <section className="steam-panel" id="tower" role="tabpanel" aria-labelledby="tab-tower">
        <div className="steam-heading">
          <h2>Tower</h2>
        </div>
        {rows.map((action) => renderRow(action, false))}
        {renderProcessorBody(true)}
      </section>
    );
  };

  const powerRowList = ["gather-spring-water", "recipe-build-boiler"]
    .map((id) => overviewAction(id))
    .filter((a): a is SteamActionView => a !== undefined);
  const towerRowList = ["recipe-build-processor"]
    .map((id) => overviewAction(id))
    .filter((a): a is SteamActionView => a !== undefined);

  return (
    <div className="steam-screen">
      <header className="steam-header">
        <div className="steam-bar">
          <span className="steam-mark" aria-hidden="true">⚒</span>
          <h1 className="steam-brand">Infinity Miner</h1>
          <span className="steam-era">{eraText}</span>
          <div className="steam-wallet">
            <span className="steam-token steam-token--coal">
              <i aria-hidden="true">◆</i>
              <small>Wood</small>
              <b aria-label={`Wood ${woodText}`}>{woodText}</b>
            </span>
            <span className="steam-token steam-token--energy">
              <i aria-hidden="true">ϟ</i>
              <small>Steam</small>
              <b aria-label={`Steam per second ${supplyText}`}>{supplyText}</b>
            </span>
            <span className="steam-token steam-token--science">
              <i aria-hidden="true">◇</i>
              <small>Copper ingot</small>
              <b aria-label={`Copper ingots ${ingotText}`}>{ingotText}</b>
            </span>
          </div>
        </div>
        <nav
          className="steam-routes"
          role="tablist"
          aria-label="Worksites"
          onKeyDown={(event) => {
            const target = event.target as HTMLElement;
            const fromId = SCREEN_TABS.find((t) => target.id === `tab-${t.id}`)?.id ?? tab;
            const index = SCREEN_TABS.findIndex((t) => t.id === fromId);
            let next = -1;
            if (event.key === "ArrowRight") next = (index + 1) % SCREEN_TABS.length;
            else if (event.key === "ArrowLeft") next = (index - 1 + SCREEN_TABS.length) % SCREEN_TABS.length;
            else if (event.key === "Home") next = 0;
            else if (event.key === "End") next = SCREEN_TABS.length - 1;
            else return;
            event.preventDefault();
            selectTab(SCREEN_TABS[next].id, true);
          }}
        >
          {SCREEN_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-controls={t.id}
              aria-selected={tab === t.id}
              tabIndex={tab === t.id ? 0 : -1}
              ref={(el) => {
                tabRefs.current.set(t.id, el);
              }}
              onClick={() => selectTab(t.id, false)}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </header>
      <main className={tab === "overview" ? "steam-main steam-main--overview" : "steam-main"}>
        <aside className="steam-summary" aria-label="Live outpost, quest and stock">
          <section className="steam-panel steam-outpost" id="outpost" aria-labelledby="outpost-title">
            <div className="steam-heading">
              <h2 id="outpost-title">Outpost</h2>
              <small className="steam-coal">● {outpostStatus}</small>
            </div>
            <div className="steam-map">
              <OutpostMap
                scene={sceneTab}
                running={running}
                grid={gridOn}
                pick={pick}
                workbenchInstalled={workbenchInstalled}
                furnaceInstalled={furnaceInstalled}
                manualActive={manual !== null}
                boilerInstalled={boilerInstalled}
                processorInstalled={processor.installed}
                effectRef={sceneEffectRef}
              />
            </div>
            <div className="steam-map-tools">
              <small>{SECTOR_NAMES[sceneTab]}</small>
              <label>
                <input type="checkbox" checked={gridOn} onChange={(event) => setGridOn(event.target.checked)} /> Grid
              </label>
            </div>
            <dl className="steam-outpost-stats">
              <div>
                <dt>Water</dt>
                <dd>{waterText}</dd>
              </div>
              <div>
                <dt>Steam/s <span className="steam-muted">supply / demand</span></dt>
                <dd>{supplyText} / {requestText}</dd>
              </div>
              <div>
                <dt>Copper ingots</dt>
                <dd>{ingotText}</dd>
              </div>
            </dl>
            <p className="steam-outpost-feedback">{outpostFeedback}</p>
            {outpostJump !== null && (
              <button type="button" className="steam-jump" id="outpost-jump" onClick={() => jumpTo(outpostJump)}>
                Resolve shortage
              </button>
            )}
          </section>
          <div className="steam-side-ledger">
            <section className="steam-panel steam-quest" aria-labelledby="quest-title">
              <div className="steam-heading">
                <h2 id="quest-title">Quest Book</h2>
                <small className="steam-coal">
                  {view.goals.filter((g) => g.complete).length} / {view.goalCount} complete
                </small>
              </div>
              {pinnedGoal !== null && (
                <>
                  <strong className="steam-quest-name">{pinWon ? "Steam Age complete" : pinnedGoal.title}</strong>
                  <div className="steam-progress">
                    <small>
                      {pinnedGoal.current} / {pinnedGoal.target}
                      {pinnedGoal.isProof ? " repeat batches" : ""}
                    </small>
                    <progress aria-label="Pinned quest progress" max={Math.max(1, pinnedGoal.target)} value={pinnedGoal.current} />
                  </div>
                  <div className="steam-quest-links">
                    {!pinJumpHidden && pinJumpTarget !== null && (
                      <button type="button" className="steam-jump" id="pin-jump" onClick={() => jumpTo(pinJumpTarget)}>
                        {pinJumpText}
                      </button>
                    )}
                    <button type="button" className="steam-jump" id="stock-jump" onClick={handleStockJump}>
                      Stockpile
                    </button>
                  </div>
                  <p className="steam-muted steam-pin-help" id="pin-help">
                    {pinHelp}
                  </p>
                </>
              )}
            </section>
            <section className="steam-panel steam-stock-panel">
              <details ref={stockDetailsRef}>
                <summary>Stockpile</summary>
                <small className="steam-muted">Every resource · available, reserved and net rate</small>
                <ul className="steam-ledger">
                  {view.stockRows.map((row) => (
                    <li key={row.resourceId}>
                      <span>{row.name}</span>
                      <div>
                        <b>{row.available}</b>
                        {(row.reserved !== "" || row.net !== "") && (
                          <small>{[row.reserved, row.net].filter((part) => part !== "").join(" · ")}</small>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              </details>
            </section>
            <section className="steam-panel steam-goals-panel">
              <details>
                <summary>Quest goals</summary>
                <ul className="steam-quest-list">
                  {view.goals.map((goal) => (
                    <li className="steam-quest-row" key={goal.id}>
                      <span>
                        {goal.title} · {goal.current}/{goal.target}
                      </span>
                      <button
                        type="button"
                        className="steam-jump"
                        id={`goal-${goal.id}`}
                        aria-label={`${goal.complete ? "View" : "Pin"} ${goal.title}`}
                        onClick={() => handleGoalClick(goal)}
                      >
                        {goal.complete ? "View" : "Pin"}
                      </button>
                    </li>
                  ))}
                </ul>
              </details>
            </section>
            <section className="steam-panel steam-settings">
              <details>
                <summary>Save settings</summary>
                <div className="steam-controls">
                  <button type="button" className="steam-button" id="export-save" onClick={handleExport}>
                    Export save
                  </button>
                  {runtime.originalRaw !== null && (
                    <button type="button" className="steam-button" id="original-option" onClick={handleExportOriginal}>
                      Export original data
                    </button>
                  )}
                  <label htmlFor="import-save">Import save</label>
                  <input id="import-save" type="file" accept=".json,application/json" onChange={handleImportFile} />
                </div>
                {runtime.storageProblem !== null && <p className="steam-fallback">{runtime.storageProblem}</p>}
              </details>
            </section>
          </div>
        </aside>
        <div className="steam-work">
          <section className="steam-panel steam-quick-stock" aria-label="Live stock and milestones">
            <div className="steam-quick-stats">
              {quickEntries.map((entry) => (
                <div
                  className="steam-quick-stat"
                  data-stat={entry.key}
                  data-change={quickFlags[entry.key] === true ? "true" : undefined}
                  key={entry.key}
                >
                  <small>{entry.label}</small>
                  <b>{entry.value}</b>
                  <small>{entry.unit}</small>
                </div>
              ))}
            </div>
          </section>
          {tab === "overview" && (
            <section className="steam-overview" role="tabpanel" aria-labelledby="tab-overview" id="overview">
              <section className="steam-panel">
                <div className="steam-heading steam-overview-heading">
                  <h2>Production overview</h2>
                  <small id="overview-phase">{phaseText}</small>
                </div>
                <div className="steam-production-head" aria-hidden="true">
                  <span>Item</span>
                  <span>Output / cost</span>
                  <span>Action</span>
                </div>
                <div id="overview-gather">{gatherRows.map((action) => renderRow(action, true))}</div>
                <div className="steam-lane-label">
                  <strong>Workshop</strong>
                  <small>{manualLaneText}</small>
                </div>
                <div id="overview-workshop">{workshopRows.map((action) => renderRow(action, true))}</div>
                {furnaceInstalled && (
                  <div id="overview-processing">{processingRows.map((action) => renderRow(action, true))}</div>
                )}
              </section>
              {bronze && (
                <section className="steam-panel" id="overview-steam">
                  <div className="steam-heading steam-overview-heading">
                    <h2>Steam line</h2>
                    <small id="overview-steam-rate">{steamRateText}</small>
                  </div>
                  <div id="overview-power">
                    {powerRowList.map((action) => renderRow(action, true))}
                    {renderBoilerControls()}
                    {renderBoilerStatusBlock()}
                    {renderUtilityKv()}
                  </div>
                  <div className="steam-lane-label">
                    <strong>Processor</strong>
                    <small>1 copper ore → 2 copper ingots · 5 productive s</small>
                  </div>
                  <div id="overview-tower">
                    {towerRowList.map((action) => renderRow(action, true))}
                    {renderProcessorBody(false)}
                  </div>
                </section>
              )}
            </section>
          )}
          {summary !== null && !offlineDismissed && (
            <section className="steam-panel steam-notice" id="offline" aria-labelledby="offline-title">
              <div className="steam-heading">
                <h2 id="offline-title">While you were away</h2>
              </div>
              <p id="offline-summary">{offlineSummaryText(summary)}</p>
              {(summary.otherDeltas.length > 0 || summary.machineBlockers.length > 0) && (
                <ul id="offline-blockers">
                  {summary.otherDeltas.length > 0 && (
                    <li>
                      Other stock changes:{" "}
                      {summary.otherDeltas
                        .map(
                          (delta) =>
                            `${delta.qty.toNumber() > 0 ? "+" : ""}${steamUnit(delta.qty.toNumber(), delta.resourceId)}`,
                        )
                        .join(", ")}
                    </li>
                  )}
                  {summary.machineBlockers.map((blocker) => (
                    <li key={blocker.machineId}>
                      {blocker.machineId === "steam-boiler" ? "Boiler" : "Processor"}: {REASON_TEXT[blocker.reason] ?? "Unavailable."}
                    </li>
                  ))}
                </ul>
              )}
              <div className="steam-controls">
                <button type="button" className="steam-button" id="offline-dismiss" onClick={() => setOfflineDismissed(true)}>
                  Dismiss
                </button>
                <button
                  type="button"
                  className="steam-button"
                  id="offline-inspect"
                  onClick={() => jumpTo({ tab: "tower", controlId: "run-steam-processor" })}
                >
                  Inspect Tower
                </button>
              </div>
            </section>
          )}
          {tab !== "overview" && renderPanel(tab)}
          <p className="steam-feedback" role="status" aria-live="polite">
            {announcement}
          </p>
        </div>
      </main>
    </div>
  );
}