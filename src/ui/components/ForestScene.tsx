import { useEffect, useRef } from "react";
import type { SteamActionView } from "../../state/steam-selectors";
import {
  BACKDROP_TREES,
  HERO,
  SCENE_H,
  SCENE_W,
  burst,
  buildGlints,
  buildTerrain,
  cedarProject,
  createFall,
  createForestAudio,
  drawParticles,
  drawWater,
  makePaint,
  paintCedar,
  stepFall,
  stepParticles,
  strikeFall,
  type CedarShape,
  type FallState,
  type ForestAudio,
  type Glint,
  type Particle,
} from "./forestSceneArt";

interface ForestTree {
  shape: CedarShape;
  fall: FallState;
  seed: number;
}

interface ForestSceneProps {
  action: SteamActionView | null;
  onAction: (action: SteamActionView) => void;
}

const treeSeed = (shape: CedarShape): number => Math.floor(shape.x * 853 + shape.y * 43);

const byDepth = (a: ForestTree, b: ForestTree): number => a.shape.y - b.shape.y;

export function ForestScene({ action, onAction }: ForestSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainRef = useRef<HTMLCanvasElement | null>(null);
  const layerRef = useRef<HTMLCanvasElement | null>(null);
  const layerSigRef = useRef("");
  const glintsRef = useRef<readonly Glint[]>([]);
  const treesRef = useRef<readonly ForestTree[]>(
    [HERO, ...BACKDROP_TREES].map((shape) => ({ shape, fall: createFall(), seed: treeSeed(shape) })),
  );
  const particlesRef = useRef<Particle[]>([]);
  const shakeRef = useRef(0);
  const timeRef = useRef(0);
  const reducedRef = useRef(false);
  const audioRef = useRef<ForestAudio | null>(null);
  const actionRef = useRef(action);
  const onActionRef = useRef(onAction);
  const drawRef = useRef<() => void>(() => undefined);
  actionRef.current = action;
  onActionRef.current = onAction;

  const treeShape = (tree: ForestTree): CedarShape => ({
    ...tree.shape,
    angle: tree.fall.angle,
    h: tree.shape.h * tree.fall.growth,
    state: tree.fall.phase === "ready" ? "ready" : "cut",
  });

  const rebakeLayer = (): void => {
    const layer = layerRef.current;
    if (layer === null) return;
    const lctx = layer.getContext("2d");
    if (lctx === null) return;
    const sig = treesRef.current.map((tree) => (tree.fall.phase === "ready" ? "1" : "0")).join("");
    if (sig === layerSigRef.current) return;
    layerSigRef.current = sig;
    lctx.clearRect(0, 0, SCENE_W, SCENE_H);
    const paint = makePaint(lctx);
    for (const tree of treesRef.current.filter((t) => t.fall.phase === "ready").sort(byDepth)) {
      paintCedar(tree.shape, paint, { part: "shadow" });
      paintCedar(tree.shape, paint);
    }
  };

  drawRef.current = (): void => {
    const canvas = canvasRef.current;
    const terrain = terrainRef.current;
    const layer = layerRef.current;
    if (canvas === null || terrain === null || layer === null) return;
    const ctx = canvas.getContext("2d");
    if (ctx === null) return;
    const paint = makePaint(ctx);
    ctx.imageSmoothingEnabled = false;
    ctx.save();
    const shake = shakeRef.current;
    if (shake > 0 && !reducedRef.current) {
      ctx.translate(
        Math.round(Math.sin(timeRef.current * 104) * shake),
        Math.round(Math.cos(timeRef.current * 81) * shake * 0.55),
      );
    }
    ctx.drawImage(terrain, 0, 0);
    drawWater(ctx, timeRef.current, glintsRef.current);
    rebakeLayer();
    ctx.drawImage(layer, 0, 0);
    for (const tree of treesRef.current.filter((t) => t.fall.phase !== "ready").sort(byDepth)) {
      const shape = treeShape(tree);
      paintCedar(shape, paint, { part: "shadow" });
      paintCedar(shape, paint);
    }
    drawParticles(paint, particlesRef.current, timeRef.current);
    ctx.restore();
  };

  useEffect(() => {
    reducedRef.current =
      typeof window.matchMedia === "function" ? window.matchMedia("(prefers-reduced-motion: reduce)").matches : false;
    const terrain = document.createElement("canvas");
    terrain.width = SCENE_W;
    terrain.height = SCENE_H;
    const terrainCtx = terrain.getContext("2d");
    if (terrainCtx !== null) {
      buildTerrain(terrainCtx);
      terrainRef.current = terrain;
    }
    const layer = document.createElement("canvas");
    layer.width = SCENE_W;
    layer.height = SCENE_H;
    layerRef.current = layer;
    glintsRef.current = buildGlints();
    audioRef.current = createForestAudio();
    return () => {
      audioRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    const loop = (now: number): void => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000));
      last = now;
      timeRef.current += dt;
      shakeRef.current = Math.max(0, shakeRef.current - dt * 16);
      for (const tree of treesRef.current) {
        const event = stepFall(tree.fall, dt);
        if (event === null || reducedRef.current) continue;
        if (event === "creak") {
          audioRef.current?.play("creak", tree.seed);
          const at = cedarProject(treeShape(tree), 0, 0, tree.shape.h * 0.8);
          burst(particlesRef.current, at[0], at[1], 2, 1, 9, 38, timeRef.current);
        } else if (event === "land") {
          audioRef.current?.play("land", tree.seed);
          shakeRef.current = Math.max(shakeRef.current, 3);
          const end = cedarProject(treeShape(tree), 0, 0, tree.shape.h * 0.86);
          burst(particlesRef.current, end[0], end[1], 1, 1, 46, 87, timeRef.current);
          burst(particlesRef.current, tree.shape.x, tree.shape.y, 3, 0, 16, 56, timeRef.current);
        } else if (event === "regrow") {
          burst(particlesRef.current, tree.shape.x, tree.shape.y - 4, 2, 1, 10, 30, timeRef.current);
        }
      }
      particlesRef.current = stepParticles(particlesRef.current, dt);
      if (!document.hidden) drawRef.current();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClick = (): void => {
    const current = actionRef.current;
    if (current === null) return;
    audioRef.current?.unlock();
    if (current.blocker !== null) {
      onActionRef.current(current);
      return;
    }
    if (!reducedRef.current) {
      const standing = treesRef.current.filter((tree) => tree.fall.phase === "ready");
      if (standing.length > 0) {
        const tree = standing[Math.floor(Math.random() * standing.length)];
        if (strikeFall(tree.fall)) {
          audioRef.current?.play("strike", tree.seed);
          burst(particlesRef.current, tree.shape.x, tree.shape.y, 3, 0, 20, 47, timeRef.current);
        }
      }
    }
    onActionRef.current(current);
  };

  return <canvas id="forest-scene" ref={canvasRef} width={SCENE_W} height={SCENE_H} aria-hidden="true" onClick={handleClick} />;
}