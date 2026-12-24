import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { isGeneratorStarved, staffedGenerators, villageView, type VillageJob } from "../../engine/power";
import { drawTripCooldown, frameOffset, stepWalker, wanderPoints, workplaceDoor, type Walker, type WalkerDir, type WalkerJob } from "./walker";

export function VillageView() {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const hostRef = useRef<HTMLDivElement>(null);
  const drawRef = useRef<(() => void) | null>(null);
  const [failed, setFailed] = useState(false);
  const village = villageView(state, content);
  const ariaLabel = `Village: ${village.population} villagers, ${village.stokers} stokers, ${village.miners} miners, ${village.researchers} researchers, ${village.litHouses} of ${village.houses} houses lit`;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let app: import("pixi.js").Application | null = null;
    let cleanupVisibility: (() => void) | null = null;
    const walkers: Walker[] = [];
    const smokes: { x: number; y: number; r: number }[] = [];
    void (async () => {
      try {
        const pixi = await import("pixi.js");
        if (cancelled) return;
        const next = new pixi.Application();
        await next.init({ width: 640, height: 640, background: 0x12151d });
        if (cancelled) {
          next.destroy();
          return;
        }
        app = next;
        host.appendChild(next.canvas);
        const textures = new Map<string, import("pixi.js").Texture>();
        const assetPath = (p: string) => `${import.meta.env.BASE_URL}${p}`;
        const paths: string[] = [
          assetPath("/assets/village/houses/house-a-lit.png"), assetPath("/assets/village/houses/house-a-unlit.png"),
          assetPath("/assets/village/houses/house-b-lit.png"), assetPath("/assets/village/houses/house-b-unlit.png"),
          assetPath("/assets/village/houses/house-c-lit.png"), assetPath("/assets/village/houses/house-c-unlit.png"),
          assetPath("/assets/village/buildings/engine-house.png"), assetPath("/assets/village/buildings/mine.png"),
          assetPath("/assets/village/buildings/lab.png"), assetPath("/assets/village/buildings/campfire.png"),
          assetPath("/assets/village/buildings/steelworks-plot.png"),
        ];
        for (const job of ["idle", "stoker", "miner", "researcher"]) for (const dir of ["n", "s", "e", "w"]) paths.push(assetPath(`/assets/village/villagers/${job}-${dir}.png`));
        await Promise.all(paths.map(async (p) => {
          try {
            const tex = await pixi.Assets.load(p);
            if (tex) textures.set(p, tex);
          } catch { /* rectangle fallback */ }
        }));
        let points: import("./walker").WanderPoint[] = wanderPoints(0);
        const draw = () => {
          const current = villageView(store.getState(), content);
          points = wanderPoints(current.houses);
          const stage = app!.stage;
          while (stage.children.length > 0) stage.removeChild(stage.children[0]);
          const ground = new pixi.Graphics();
          ground.rect(0, 0, 640, 640).fill(0x1e232e);
          stage.addChild(ground);
          const building = (x: number, y: number, w: number, h: number, color: number, label: string, job: VillageJob | null) => {
            const tex = textures.get(assetPath(`/assets/village/buildings/${label === "engine house" ? "engine-house" : label === "mine entrance" ? "mine" : "lab"}.png`));
            if (tex) {
              const spr = new pixi.Sprite(tex);
              spr.position.set(x, y);
              if (job) {
                spr.eventMode = "static";
                spr.hitArea = new pixi.Rectangle(x, y, w, h);
                spr.on("pointerdown", () => {
                  const s = store.getState();
                  const view = villageView(s, content);
                  const idle = view.population - view.stokers - view.miners - view.researchers;
                  const assigned = job === "stoker" ? view.stokers : job === "miner" ? view.miners : view.researchers;
                  const machines = job === "stoker" ? s.mine.power.generatorCount : job === "miner" ? s.mine.power.drillCount : s.mine.power.labCount;
                  store.dispatch({ type: "assign", job, delta: idle > 0 && assigned < machines ? 1 : -1 });
                });
              }
              stage.addChild(spr);
              return;
            }
            const g = new pixi.Graphics();
            g.rect(x, y, w, h).fill(color).stroke({ width: 2, color: 0x2a3040 });
            if (job) {
              g.eventMode = "static";
              g.hitArea = new pixi.Rectangle(x, y, w, h);
              g.on("pointerdown", () => {
                const s = store.getState();
                const view = villageView(s, content);
                const idle = view.population - view.stokers - view.miners - view.researchers;
                const assigned = job === "stoker" ? view.stokers : job === "miner" ? view.miners : view.researchers;
                const machines = job === "stoker" ? s.mine.power.generatorCount : job === "miner" ? s.mine.power.drillCount : s.mine.power.labCount;
                store.dispatch({ type: "assign", job, delta: idle > 0 && assigned < machines ? 1 : -1 });
              });
            }
            stage.addChild(g);
            void label;
          };
          building(80, 100, 80, 60, 0x3a2f1e, "engine house", "stoker");
          building(60, 40, 90, 60, 0x2a3040, "mine entrance", "miner");
          building(480, 100, 80, 60, 0x24365e, "lab", "researcher");
          const plotTex = textures.get(assetPath("/assets/village/buildings/steelworks-plot.png"));
          if (plotTex) {
            const spr = new pixi.Sprite(plotTex);
            spr.position.set(270, 40);
            stage.addChild(spr);
          } else {
            const plot = new pixi.Graphics();
            plot.rect(270, 40, 100, 70).stroke({ width: 2, color: 0xf2b135 });
            stage.addChild(plot);
          }
          const campTex = textures.get(assetPath("/assets/village/buildings/campfire.png"));
          if (campTex) {
            const spr = new pixi.Sprite(campTex);
            spr.position.set(296, 536);
            stage.addChild(spr);
          } else {
            const camp = new pixi.Graphics();
            camp.circle(320, 560, 14).fill(0xe8873a);
            stage.addChild(camp);
          }
          for (let i = 0; i < current.houses; i++) {
            const x = 60 + (i % 6) * 90;
            const y = 440 + Math.floor(i / 6) * 80;
            const variant = "abc"[i % 3];
            const tex = textures.get(assetPath(`/assets/village/houses/house-${variant}-${i < current.litHouses ? "lit" : "unlit"}.png`));
            if (tex) {
              const spr = new pixi.Sprite(tex);
              spr.position.set(x, y);
              stage.addChild(spr);
            } else {
              const g = new pixi.Graphics();
              g.rect(x, y, 60, 44).fill(i < current.litHouses ? 0x5a4a22 : 0x2a3040).stroke({ width: 2, color: 0x2a3040 });
              if (i < current.litHouses) g.rect(x + 22, y + 14, 16, 12).fill(0xf2b135);
              stage.addChild(g);
            }
          }
          const jobs: WalkerJob[] = [
            ...Array.from({ length: current.stokers }, () => "stoker" as const),
            ...Array.from({ length: current.miners }, () => "miner" as const),
            ...Array.from({ length: current.researchers }, () => "researcher" as const),
            ...Array.from({ length: current.idle }, () => "idle" as const),
          ];
          const kept: Walker[] = [];
          const pending: WalkerJob[] = [];
          for (const job of jobs) {
            const existing = walkers.find((w) => w.job === job && !kept.includes(w));
            if (existing) kept.push(existing);
            else pending.push(job);
          }
          for (const job of pending) {
            const leftover = walkers.find((w) => !kept.includes(w) && (w.mode === "to-door" || w.mode === "inside")) ?? walkers.find((w) => !kept.includes(w));
            if (leftover) {
              if (leftover.mode === "inside") {
                const door = workplaceDoor(leftover.job);
                if (door) {
                  leftover.x = door.x;
                  leftover.y = door.y;
                  leftover.tx = door.x;
                  leftover.ty = door.y;
                }
              }
              leftover.job = job;
              leftover.mode = "idle";
              leftover.frame = 0;
              leftover.frameAccum = 0;
              leftover.pauseRemaining = Math.random() * 1500;
              leftover.tripCooldownMs = drawTripCooldown();
              leftover.workRemaining = 0;
              kept.push(leftover);
            } else {
              kept.push({
                job,
                x: 320,
                y: 560,
                tx: 320,
                ty: 560,
                mode: "idle",
                dir: null,
                frame: 0,
                frameAccum: 0,
                pauseRemaining: Math.random() * 1500,
                tripCooldownMs: drawTripCooldown(),
                workRemaining: 0,
                speed: 60,
                node: null,
              });
            }
          }
          walkers.length = 0;
          walkers.push(...kept);
          for (const walker of walkers) {
            const dir: WalkerDir = walker.dir ?? "s";
            const sheet = textures.get(assetPath(`/assets/village/villagers/${walker.job}-${dir}.png`));
            if (sheet?.source) {
              const offset = frameOffset(walker.frame);
              const spr = new pixi.Sprite(new pixi.Texture({ source: sheet.source, frame: new pixi.Rectangle(offset.x, offset.y, 16, 16), dynamic: true }));
              spr.scale.set(2);
              spr.position.set(walker.x, walker.y);
              if (walker.mode === "inside") spr.visible = false;
              stage.addChild(spr);
              walker.node = spr;
            } else {
              const g = new pixi.Graphics();
              g.rect(0, 0, 14, 14).fill(walker.job === "idle" ? 0x8b93a4 : walker.job === "stoker" ? 0xe8873a : walker.job === "miner" ? 0xf2b135 : 0x6ea8fe);
              g.position.set(walker.x, walker.y);
              if (walker.mode === "inside") g.visible = false;
              stage.addChild(g);
              walker.node = g;
            }
          }
        };
        drawRef.current = draw;
        draw();
        next.ticker.add((ticker) => {
          if (cancelled || !app) return;
          const running = staffedGenerators(store.getState(), content) > 0 && !isGeneratorStarved(store.getState(), content);
          for (let i = 0; i < walkers.length; i++) {
            const result = stepWalker(walkers[i], ticker.deltaMS, points);
            const walker = result.walker;
            walkers[i] = walker;
            const node = walker.node as import("pixi.js").Sprite | import("pixi.js").Graphics | null;
            if (!node) continue;
            if (result.entered) node.visible = false;
            if (result.exited) node.visible = true;
            if (result.directionChanged && walker.dir) {
              const spr = node as import("pixi.js").Sprite;
              const sheet = textures.get(assetPath(`/assets/village/villagers/${walker.job}-${walker.dir}.png`));
              if (sheet?.source && "texture" in spr) {
                const offset = frameOffset(walker.frame);
                spr.texture = new pixi.Texture({ source: sheet.source, frame: new pixi.Rectangle(offset.x, offset.y, 16, 16), dynamic: true });
              }
            }
            if (result.frameChanged && "texture" in (node as import("pixi.js").Sprite)) {
              const spr = node as import("pixi.js").Sprite;
              if (spr.texture?.frame?.width === 16) {
                const offset = frameOffset(walker.frame);
                spr.texture.frame.x = offset.x;
                spr.texture.frame.y = offset.y;
                spr.texture.update();
              }
            }
            node.position.set(walker.x, walker.y);
          }
          if (running && smokes.length < 6) smokes.push({ x: 120, y: 100, r: 4 });
          for (const s of smokes) {
            s.y -= 1;
            s.r += 0.2;
          }
          for (let i = smokes.length - 1; i >= 0; i--) if (smokes[i].y < 40) smokes.splice(i, 1);
        });
        const onVisibilityChange = () => {
          if (document.hidden) next.ticker.stop();
          else next.ticker.start();
        };
        document.addEventListener("visibilitychange", onVisibilityChange);
        cleanupVisibility = () => document.removeEventListener("visibilitychange", onVisibilityChange);
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      cleanupVisibility?.();
      if (app) app.destroy();
    };
  }, []);

  const signature = [village.houses, village.litHouses, village.stokers, village.miners, village.researchers, village.idle, village.population].join("-");
  const seenRef = useRef("");
  useEffect(() => {
    if (seenRef.current !== signature) {
      seenRef.current = signature;
      drawRef.current?.();
    }
  });

  if (failed) {
    return (
      <div className="village-view village-view--fallback" role="img" aria-label={ariaLabel}>
        <p>Village view unavailable.</p>
        <p>{village.stokers} stokers, {village.miners} miners, {village.researchers} researchers, {village.idle} idle.</p>
        <p>{village.litHouses} of {village.houses} houses lit.</p>
      </div>
    );
  }
  return <div ref={hostRef} className="village-view" role="img" aria-label={ariaLabel} />;
}
