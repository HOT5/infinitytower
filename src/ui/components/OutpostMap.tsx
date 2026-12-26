import { useEffect, useRef } from "react";
import { MAP_H, MAP_W, buildTerrain, drawSteamFx, paintBuilding } from "./outpostMapArt";

export interface OutpostMapProps {
  installed: { workbench: boolean; furnace: boolean; boiler: boolean; processor: boolean };
  steamRunning: boolean;
}

export function OutpostMap({ installed, steamRunning }: OutpostMapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainRef = useRef<HTMLCanvasElement | null>(null);
  const reducedRef = useRef(false);
  const drawRef = useRef<(stamp: number) => void>(() => undefined);

  drawRef.current = (stamp: number): void => {
    const canvas = canvasRef.current;
    const terrain = terrainRef.current;
    if (canvas === null || terrain === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(terrain, 0, 0);
    paintBuilding(ctx, "mine", 42, 29, false);
    paintBuilding(ctx, installed.boiler ? "power" : "foundation", 102, 29, steamRunning);
    paintBuilding(ctx, installed.processor ? "lab" : "foundation", 150, 30, steamRunning);
    paintBuilding(ctx, "camp", 102, 101, false);
    if (installed.workbench) paintBuilding(ctx, "foundation", 54, 144, false);
    if (installed.furnace) paintBuilding(ctx, "power", 133, 144, steamRunning);
    if (steamRunning) drawSteamFx(ctx, Math.floor(stamp / 140) % 12);
  };

  useEffect(() => {
    reducedRef.current =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
    const terrain = document.createElement("canvas");
    terrain.width = MAP_W;
    terrain.height = MAP_H;
    const terrainCtx = terrain.getContext("2d");
    if (terrainCtx !== null) {
      buildTerrain(terrainCtx);
      terrainRef.current = terrain;
    }
  }, []);

  useEffect(() => {
    if (steamRunning && !reducedRef.current) return;
    drawRef.current(0);
  }, [installed.boiler, installed.processor, installed.workbench, installed.furnace, steamRunning]);

  useEffect(() => {
    if (!steamRunning || reducedRef.current) return;
    let raf = 0;
    const loop = (now: number): void => {
      if (!document.hidden) drawRef.current(now);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [steamRunning]);

  return <canvas ref={canvasRef} width={MAP_W} height={MAP_H} aria-hidden="true" />;
}