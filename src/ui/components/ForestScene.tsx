import { useEffect, useRef, type MouseEvent } from "react";
import type { SteamActionView } from "../../state/steam-selectors";
import {
  HERO,
  HERO_SEED,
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
  hitCedar,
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

interface ForestSceneProps {
  action: SteamActionView | null;
  onAction: (action: SteamActionView) => void;
}

export function ForestScene({ action, onAction }: ForestSceneProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const terrainRef = useRef<HTMLCanvasElement | null>(null);
  const glintsRef = useRef<readonly Glint[]>([]);
  const fallRef = useRef<FallState>(createFall());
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

  const heroShape = (): CedarShape => ({
    ...HERO,
    angle: fallRef.current.angle,
    state: fallRef.current.phase === "ready" ? "ready" : "cut",
  });

  drawRef.current = (): void => {
    const canvas = canvasRef.current;
    const terrain = terrainRef.current;
    if (canvas === null || terrain === null) return;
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
    const hero = heroShape();
    paintCedar(hero, paint, { part: "shadow" });
    paintCedar(hero, paint);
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
      const fall = fallRef.current;
      const event = stepFall(fall, dt);
      const hero = heroShape();
      if (event === "creak" && !reducedRef.current) {
        audioRef.current?.play("creak", HERO_SEED);
        const at = cedarProject(hero, 0, 0, hero.h * 0.8);
        burst(particlesRef.current, at[0], at[1], 2, 1, 9, 38, timeRef.current);
      } else if (event === "land") {
        audioRef.current?.play("land", HERO_SEED);
        if (!reducedRef.current) {
          shakeRef.current = 3;
          const end = cedarProject(hero, 0, 0, hero.h * 0.86);
          burst(particlesRef.current, end[0], end[1], 1, 1, 46, 87, timeRef.current);
          burst(particlesRef.current, hero.x, hero.y, 3, 0, 16, 56, timeRef.current);
        }
      }
      particlesRef.current = stepParticles(particlesRef.current, dt);
      if (!document.hidden) drawRef.current();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleClick = (event: MouseEvent<HTMLCanvasElement>): void => {
    const canvas = canvasRef.current;
    const current = actionRef.current;
    if (canvas === null || current === null) return;
    audioRef.current?.unlock();
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = Math.floor(((event.clientX - rect.left) * SCENE_W) / rect.width);
    const py = Math.floor(((event.clientY - rect.top) * SCENE_H) / rect.height);
    const hero = heroShape();
    if (!hitCedar(px, py, hero)) return;
    if (current.blocker !== null) {
      onActionRef.current(current);
      return;
    }
    if (!reducedRef.current && strikeFall(fallRef.current)) {
      audioRef.current?.play("strike", HERO_SEED);
      burst(particlesRef.current, hero.x, hero.y, 3, 0, 20, 47, timeRef.current);
    }
    onActionRef.current(current);
  };

  return (
    <canvas id="forest-scene" ref={canvasRef} width={SCENE_W} height={SCENE_H} aria-hidden="true" onClick={handleClick} />
  );
}