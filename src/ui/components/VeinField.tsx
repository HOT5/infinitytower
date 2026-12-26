import { useEffect, useRef } from "react";
import palettes from "./mine-ore-palettes.json";
import { VEIN_LAYER_ROLE_KEYS } from "../../content/veins";
import type { VeinCell } from "../../engine/model";

interface PaletteRole {
  id: string;
  tone: string;
  renderedColorCandidates: string[];
}

interface PaletteSprite {
  type: string;
  id: string;
  name: string;
  veinColors: string[] | null;
  highlightColors: string[] | null;
  roles: Record<string, PaletteRole | null> | null;
}

interface PaletteData {
  layout: {
    scene: {
      width: number;
      height: number;
      cell: number;
      variants: Record<string, { left: number; top: number; width: number; height: number }>;
    };
  };
  screen: {
    slatePixels: Record<string, number>;
    cellFocus: string;
    pickaxeColors: string[];
  };
  fallback: { missingMixRoleTone: string };
  sprites: PaletteSprite[];
}

const palette = palettes as unknown as PaletteData;

const CELL = palette.layout.scene.cell;
const GRID = palette.layout.scene.variants["120"];
const COLS = GRID.width;
const GRID_X = GRID.left * CELL;
const GRID_Y = GRID.top * CELL;
const CANVAS_W = palette.layout.scene.width;
const CANVAS_H = palette.layout.scene.height;

const SLATE_COLORS = Object.entries(palette.screen.slatePixels)
  .sort((a, b) => b[1] - a[1])
  .slice(0, 3)
  .map(([color]) => color);
const FOCUS_COLOR = palette.screen.cellFocus;
const [PICKAXE_SHADOW, PICKAXE_HANDLE, PICKAXE_METAL, PICKAXE_GLINT] = palette.screen.pickaxeColors;
const MISSING_TONE = palette.fallback.missingMixRoleTone;

const mixSpriteById = new Map(palette.sprites.filter((s) => s.type === "mix").map((s) => [s.id, s]));
const materialSpriteById = new Map(
  palette.sprites.filter((s) => s.type === "material").map((s) => [s.id.toLowerCase(), s]),
);

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function cellOrigin(index: number): { x: number; y: number } {
  return { x: GRID_X + (index % COLS) * CELL, y: GRID_Y + Math.floor(index / COLS) * CELL };
}

function drawRock(ctx: CanvasRenderingContext2D, x: number, y: number, seed: number): void {
  const rand = mulberry(seed);
  ctx.fillStyle = SLATE_COLORS[2];
  ctx.fillRect(x, y, CELL, CELL);
  for (let i = 0; i < 7; i += 1) {
    const size = 2 + Math.floor(rand() * 3);
    const px = x + Math.floor(rand() * (CELL - size));
    const py = y + Math.floor(rand() * (CELL - size));
    ctx.fillStyle = SLATE_COLORS[Math.floor(rand() * SLATE_COLORS.length)];
    ctx.fillRect(px, py, size, size);
  }
}

function oreColorsFor(cell: VeinCell): string[] {
  const roleKeys = VEIN_LAYER_ROLE_KEYS[cell.layerIndex];
  const roleKey = roleKeys.find((key) => key !== "sporadic") ?? "sporadic";
  const mix = mixSpriteById.get(cell.mixId);
  const role = mix?.roles?.[roleKey];
  if (role !== undefined && role !== null) {
    const material = materialSpriteById.get(role.id.toLowerCase());
    if (material !== null && material !== undefined) {
      const colors = [...(material.veinColors ?? []), ...(material.highlightColors ?? [])].filter(
        (color) => color !== "",
      );
      if (colors.length > 0) return colors;
    }
    if (role.renderedColorCandidates.length > 0) return role.renderedColorCandidates;
  }
  return [MISSING_TONE];
}

function drawOre(ctx: CanvasRenderingContext2D, x: number, y: number, colors: string[], seed: number): void {
  const rand = mulberry(seed);
  for (let i = 0; i < 6; i += 1) {
    const size = 3 + Math.floor(rand() * 4);
    const px = x + 1 + Math.floor(rand() * (CELL - size - 2));
    const py = y + 1 + Math.floor(rand() * (CELL - size - 2));
    ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
    ctx.fillRect(px, py, size, size);
  }
}

function drawPickaxeGlyph(ctx: CanvasRenderingContext2D, x: number, y: number): void {
  ctx.fillStyle = PICKAXE_SHADOW;
  ctx.fillRect(x + 13, y + 7, 3, 14);
  ctx.fillStyle = PICKAXE_HANDLE;
  ctx.fillRect(x + 13, y + 8, 2, 12);
  ctx.fillStyle = PICKAXE_METAL;
  ctx.fillRect(x + 8, y + 5, 11, 3);
  ctx.fillStyle = PICKAXE_SHADOW;
  ctx.fillRect(x + 8, y + 4, 11, 1);
  ctx.fillStyle = PICKAXE_GLINT;
  ctx.fillRect(x + 17, y + 5, 2, 1);
}

function drawCharacter(ctx: CanvasRenderingContext2D, cx: number, cy: number): void {
  ctx.fillStyle = "#17222C";
  ctx.fillRect(cx - 4, cy - 2, 8, 10);
  ctx.fillStyle = "#F6D280";
  ctx.fillRect(cx - 3, cy - 7, 6, 5);
  ctx.fillStyle = "#E6BB6A";
  ctx.fillRect(cx - 3, cy - 1, 6, 2);
}

function drawScene(
  ctx: CanvasRenderingContext2D,
  cells: readonly VeinCell[],
  marker: { x: number; y: number; cellIndex: number },
): void {
  ctx.fillStyle = SLATE_COLORS[0];
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  for (let index = 0; index < cells.length; index += 1) {
    const cell = cells[index];
    const { x, y } = cellOrigin(index);
    drawRock(ctx, x, y, hashString(`rock-${index}`));
    if (cell.identified) {
      drawOre(ctx, x, y, oreColorsFor(cell), hashString(`ore-${cell.mixId}-${cell.layerIndex}-${index}`));
    }
  }
  const current = cellOrigin(cells.length > 0 ? Math.min(marker.cellIndex, cells.length - 1) : 0);
  ctx.strokeStyle = FOCUS_COLOR;
  ctx.lineWidth = 2;
  ctx.strokeRect(current.x + 1, current.y + 1, CELL - 2, CELL - 2);
  drawPickaxeGlyph(ctx, current.x, current.y);
  drawCharacter(ctx, Math.round(marker.x), Math.round(marker.y));
}

export function VeinField({ cells, characterCell }: { cells: readonly VeinCell[]; characterCell: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const latestRef = useRef({ cells, characterCell });
  latestRef.current = { cells, characterCell };
  const prevPosRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef(0);

  const centerOf = (index: number): { x: number; y: number } => {
    const { x, y } = cellOrigin(index);
    return { x: x + CELL / 2, y: y + CELL / 2 };
  };

  const draw = (markerPos: { x: number; y: number; cellIndex: number }): void => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    drawScene(ctx, latestRef.current.cells, markerPos);
  };

  useEffect(() => {
    const target = centerOf(latestRef.current.characterCell);
    const prev = prevPosRef.current;
    const reduced =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prev === null || reduced || (prev.x === target.x && prev.y === target.y)) {
      prevPosRef.current = target;
      draw({ ...target, cellIndex: latestRef.current.characterCell });
      return;
    }
    const startedAt = performance.now();
    const step = (now: number): void => {
      const t = Math.min(1, (now - startedAt) / 240);
      const pos = {
        x: prev.x + (target.x - prev.x) * t,
        y: prev.y + (target.y - prev.y) * t,
        cellIndex: latestRef.current.characterCell,
      };
      draw(pos);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        prevPosRef.current = target;
      }
    };
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafRef.current);
  }, [characterCell]);

  useEffect(() => {
    const index = latestRef.current.characterCell;
    const pos = prevPosRef.current ?? centerOf(index);
    draw({ ...pos, cellIndex: index });
  }, [cells]);

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_W}
      height={CANVAS_H}
      className="vein-field"
      role="img"
      aria-label={`Vein field, ${cells.filter((cell) => cell.identified).length} of ${cells.length} cells discovered`}
    />
  );
}