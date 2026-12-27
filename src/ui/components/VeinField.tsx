import { useEffect, useRef } from "react";
import type { VeinCell } from "../../engine/model";
import { buildBackdrop, oreCellArt, drawPickaxe, CELL, GRID, CANVAS_W, CANVAS_H, FOCUS_COLOR } from "./veinFieldArt";
import { extendBackdrop, SQUARE } from "./forestSceneArt";
import { onAtlasLoad } from "./veinAtlas";

const COLS = GRID.width;
const GRID_X = GRID.left * CELL;
const GRID_Y = GRID.top * CELL;
const SCENE_LEFT = 2 * CELL;
const SCENE_TOP = 5 * CELL;

function cellOrigin(index: number): { x: number; y: number } {
  return { x: GRID_X + (index % COLS) * CELL, y: GRID_Y + Math.floor(index / COLS) * CELL };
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
  backdrop: HTMLCanvasElement | null,
  cells: readonly VeinCell[],
  marker: { x: number; y: number; cellIndex: number },
  fit: number,
): void {
  if (backdrop !== null) ctx.drawImage(backdrop, 0, 0);
  ctx.save();
  if (fit < 1) {
    ctx.imageSmoothingEnabled = false;
    ctx.translate(SQUARE / 2, SQUARE / 2);
    ctx.scale(fit, fit);
    ctx.translate(-SQUARE / 2, -SQUARE / 2);
  }
  ctx.translate(SCENE_LEFT, SCENE_TOP);
  for (let index = 0; index < cells.length; index += 1) {
    const cell = cells[index];
    if (cell.identified) {
      const { x, y } = cellOrigin(index);
      oreCellArt(ctx, x, y, cell.mixId, index);
    }
  }
  const activeIndex = cells.length > 0 ? Math.min(marker.cellIndex, cells.length - 1) : 0;
  const active = cellOrigin(activeIndex);
  const activeCell = cells[activeIndex];
  if (activeCell !== undefined && activeCell.identified) {
    oreCellArt(ctx, active.x, active.y, activeCell.mixId, activeIndex);
    drawPickaxe(ctx, active.x, active.y);
  } else {
    drawPickaxe(ctx, active.x, active.y);
  }
  ctx.strokeStyle = FOCUS_COLOR;
  ctx.lineWidth = 1;
  ctx.strokeRect(active.x + 0.5, active.y + 0.5, CELL - 1, CELL - 1);
  drawCharacter(ctx, Math.round(marker.x), Math.round(marker.y));
  ctx.restore();
}

export function VeinField({ cells, characterCell }: { cells: readonly VeinCell[]; characterCell: number }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const backdropRef = useRef<HTMLCanvasElement | null>(null);
  const latestRef = useRef({ cells, characterCell });
  latestRef.current = { cells, characterCell };
  const prevPosRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef(0);

  const centerOf = (index: number): { x: number; y: number } => {
    const { x, y } = cellOrigin(index);
    return { x: x + CELL / 2, y: y + CELL / 2 };
  };

  const getBackdrop = (): HTMLCanvasElement | null => {
    if (backdropRef.current === null) {
      const baked = document.createElement("canvas");
      baked.width = CANVAS_W;
      baked.height = CANVAS_H;
      const bctx = baked.getContext("2d");
      if (bctx !== null) {
        buildBackdrop(bctx);
        backdropRef.current = extendBackdrop(baked, SCENE_LEFT, SCENE_TOP);
      }
    }
    return backdropRef.current;
  };

  const draw = (markerPos: { x: number; y: number; cellIndex: number }): void => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const rect = canvas.getBoundingClientRect();
    const deviceScale = Math.max(rect.width, rect.height) / SQUARE;
    const visibleHeight = deviceScale === 0 ? SQUARE : rect.height / deviceScale;
    const gridHeight = Math.ceil(latestRef.current.cells.length / COLS) * CELL;
    const fit =
      gridHeight + 2 > visibleHeight ? Math.max(0.1, (visibleHeight - 2) / gridHeight) : 1;
    drawScene(ctx, getBackdrop(), latestRef.current.cells, markerPos, fit);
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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      const index = latestRef.current.characterCell;
      const pos = prevPosRef.current ?? centerOf(index);
      draw({ ...pos, cellIndex: index });
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(
    () =>
      onAtlasLoad(() => {
        const index = latestRef.current.characterCell;
        const pos = prevPosRef.current ?? centerOf(index);
        draw({ ...pos, cellIndex: index });
      }),
    [],
  );

  return (
    <canvas
      ref={canvasRef}
      width={SQUARE}
      height={SQUARE}
      className="vein-field"
      role="img"
      aria-label={`Vein field, ${cells.filter((cell) => cell.identified).length} of ${cells.length} cells prospected`}
    />
  );
}