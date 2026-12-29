import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import {
  RIVERBANK_ACTIONS,
  RIVERBANK_DURATION,
  RIVERBANK_STILL,
  paintClayPatch,
  paintDirtPatch,
  paintFlint,
  paintRiverbankImpact,
  paintRiverbankTool,
  type RiverbankAction,
  type SceneAnimKey,
} from "./forestRiverbankArt";
import {
  BACKDROP_TREES,
  HERO,
  SCENE_H,
  SCENE_W,
  SQUARE,
  burst,
  buildGlints,
  buildTerrain,
  cedarProject,
  createFall,
  createForestAudio,
  drawParticles,
  drawWater,
  extendBackdrop,
  fallDir,
  makePaint,
  paintCedar,
  paintExtended,
  stepFall,
  stepParticles,
  strikeFall,
  treeSeed,
  type CedarShape,
  type FallState,
  type ForestAudio,
  type Glint,
  type Particle,
} from "./forestSceneArt";

export interface ForestTree {
  shape: CedarShape;
  fall: FallState;
  seed: number;
}

export interface ForestSceneHandle {
  fell: () => void;
  pulse: (key: SceneAnimKey) => void;
}

const CROP_X = 68;
const CROP_W = 250;
const SCENE_LEFT = 36;
const SCENE_TOP = 116;

const inBand = (tree: ForestTree): boolean => tree.shape.x >= CROP_X && tree.shape.x <= CROP_X + CROP_W;

const byDepth = (a: ForestTree, b: ForestTree): number => a.shape.y - b.shape.y;

export const treeShape = (tree: ForestTree): CedarShape => {
  const phase = tree.fall.phase;
  const falling = phase === "fall" || phase === "bounce" || phase === "down";
  const [ux, uy] = falling ? fallDir(tree.shape) : [tree.shape.ux, tree.shape.uy];
  return {
    ...tree.shape,
    angle: tree.fall.angle,
    h: tree.shape.h * tree.fall.growth,
    state: phase === "ready" ? "ready" : "cut",
    ux,
    uy,
  };
};

export const ForestScene = forwardRef<ForestSceneHandle>(function ForestScene(_props, ref) {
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
  const riverbankRef = useRef<Partial<Record<RiverbankAction, number>>>({});
  const flintRef = useRef<number | undefined>(undefined);
  const flintCountRef = useRef(0);
  const reducedRef = useRef(false);
  const audioRef = useRef<ForestAudio | null>(null);
  const drawRef = useRef<() => void>(() => undefined);
  const fallsRef = useRef<string[]>([]);
  const fallingRef = useRef(-1);
  const kickRef = useRef<() => void>(() => undefined);

  const publishFalling = (): void => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const falling = treesRef.current.filter((tree) => tree.fall.phase !== "ready").length;
    if (falling === fallingRef.current) return;
    fallingRef.current = falling;
    canvas.setAttribute("data-forest-falling", String(falling));
  };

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
    ctx.drawImage(terrain, 0, 0);
    ctx.save();
    const shake = shakeRef.current;
    if (shake > 0 && !reducedRef.current) {
      ctx.translate(
        Math.round(Math.sin(timeRef.current * 104) * shake),
        Math.round(Math.cos(timeRef.current * 81) * shake * 0.55),
      );
    }
    ctx.drawImage(terrain, 0, 0);
    paintExtended(ctx, SCENE_W, SCENE_H, SCENE_LEFT, SCENE_TOP, () =>
      drawWater(ctx, reducedRef.current ? 0 : timeRef.current, glintsRef.current),
    );
    ctx.translate(SCENE_LEFT, SCENE_TOP);
    paintClayPatch(paint);
    paintDirtPatch(paint);
    const flintStart = flintRef.current;
    const flintAge = flintStart === undefined ? Infinity : timeRef.current - flintStart;
    const flintPose = flintAge < RIVERBANK_DURATION ? (reducedRef.current ? RIVERBANK_STILL : flintAge) : null;
    paintFlint(paint, flintPose);
    rebakeLayer();
    ctx.drawImage(layer, 0, 0);
    for (const tree of treesRef.current.filter((t) => t.fall.phase !== "ready").sort(byDepth)) {
      const shape = treeShape(tree);
      paintCedar(shape, paint, { part: "shadow" });
      paintCedar(shape, paint);
    }
    drawParticles(paint, particlesRef.current, timeRef.current);
    for (const action of RIVERBANK_ACTIONS) {
      const start = riverbankRef.current[action];
      const age = start === undefined ? Infinity : timeRef.current - start;
      const active = age < RIVERBANK_DURATION;
      const pose = active ? (reducedRef.current ? RIVERBANK_STILL : age) : null;
      if (pose !== null) paintRiverbankImpact(paint, action, pose);
      paintRiverbankTool(paint, action, pose);
    }
    ctx.restore();
  };

  useEffect(() => {
    const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const updateMotion = (): void => {
      reducedRef.current = motion?.matches ?? false;
      if (!reducedRef.current) kickRef.current();
    };
    updateMotion();
    motion?.addEventListener?.("change", updateMotion);
    const terrain = document.createElement("canvas");
    terrain.width = SCENE_W;
    terrain.height = SCENE_H;
    const terrainCtx = terrain.getContext("2d");
    if (terrainCtx !== null) {
      buildTerrain(terrainCtx);
      terrainRef.current = extendBackdrop(terrain, SCENE_LEFT, SCENE_TOP);
    }
    const layer = document.createElement("canvas");
    layer.width = SCENE_W;
    layer.height = SCENE_H;
    layerRef.current = layer;
    glintsRef.current = buildGlints();
    audioRef.current = createForestAudio();
    const canvas = canvasRef.current;
    if (canvas !== null) {
      const band = treesRef.current.filter(inBand);
      canvas.setAttribute("data-forest-trees", String(treesRef.current.length));
      canvas.setAttribute("data-forest-band", String(band.length));
      canvas.setAttribute(
        "data-forest-dirs",
        band
          .map((tree) => {
            const [ux, uy] = fallDir(tree.shape);
            return `${tree.shape.x}:${ux},${uy}`;
          })
          .join(";"),
      );
      canvas.setAttribute("data-forest-falls", "");
      canvas.setAttribute("data-forest-falling", "0");
      canvas.setAttribute("data-forest-flint", "0");
    }
    return () => {
      motion?.removeEventListener?.("change", updateMotion);
      audioRef.current?.dispose();
    };
  }, []);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let running = false;
    const windowActive = (start: number | undefined): boolean =>
      start !== undefined && timeRef.current - start < RIVERBANK_DURATION;
    const isIdle = (): boolean => {
      if (treesRef.current.some((tree) => tree.fall.phase !== "ready")) return false;
      if (particlesRef.current.length > 0) return false;
      if (shakeRef.current !== 0) return false;
      if (windowActive(flintRef.current)) return false;
      return RIVERBANK_ACTIONS.every((action) => !windowActive(riverbankRef.current[action]));
    };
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
      publishFalling();
      if (!document.hidden) drawRef.current();
      if (reducedRef.current && isIdle()) {
        cancelAnimationFrame(raf);
        running = false;
        return;
      }
      raf = requestAnimationFrame(loop);
    };
    const ensureRunning = (): void => {
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(loop);
    };
    kickRef.current = ensureRunning;
    ensureRunning();
    return () => cancelAnimationFrame(raf);
  }, []);

  useImperativeHandle(ref, () => ({
    pulse: (key) => {
      if (key === "flint") {
        flintRef.current = timeRef.current;
        flintCountRef.current += 1;
        canvasRef.current?.setAttribute("data-forest-flint", String(flintCountRef.current));
        kickRef.current();
        return;
      }
      riverbankRef.current[key] = timeRef.current;
      kickRef.current();
    },
    fell: () => {
      audioRef.current?.unlock();
      if (reducedRef.current) return;
      const standing = treesRef.current.filter((tree) => tree.fall.phase === "ready" && inBand(tree));
      if (standing.length === 0) return;
      const tree = standing[Math.floor(Math.random() * standing.length)];
      if (strikeFall(tree.fall)) {
        kickRef.current();
        audioRef.current?.play("strike", tree.seed);
        burst(particlesRef.current, tree.shape.x, tree.shape.y, 3, 0, 20, 47, timeRef.current);
        const [ux, uy] = fallDir(tree.shape);
        fallsRef.current = [...fallsRef.current.slice(-9), `${tree.shape.x}:${ux},${uy}`];
        canvasRef.current?.setAttribute("data-forest-falls", fallsRef.current.join(";"));
      }
    },
  }));

  return (
    <div className="forest-scene">
      <canvas id="forest-scene" ref={canvasRef} width={SQUARE} height={SQUARE} aria-hidden="true" />
    </div>
  );
});
