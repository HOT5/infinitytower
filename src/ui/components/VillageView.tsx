import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { isGeneratorStarved, staffedGenerators, totalDrillsOwned, villageView, type VillageJob } from "../../engine/power";
import { drawTripCooldown, frameOffset, stepWalker, wanderPoints, workplaceDoor, type Walker, type WalkerDir, type WalkerJob } from "./walker";
import { LAYOUT, STAGE_DISPLAY, houseStage } from "./villageLayout";

type PixiGraphics = import("pixi.js").Graphics;
type SectorKey = "mine" | "power" | "lab";
type Crop = [file: string, x: number, y: number, w: number, h: number, nativeW: number, nativeH: number];

const SETTLEMENT = "/assets/village/settlement/";
const SETTLEMENT_FILES = [
  "slice-034.png", "slice-035.png", "slice-040.png", "slice-049.png", "slice-107.png", "slice-111.png",
  "slice-116.png", "slice-117.png", "slice-118.png", "slice-119.png", "slice-120.png", "slice-121.png",
  "slice-122.png", "slice-123.png", "slice-124.png", "slice-126.png", "slice-128.png",
  "mine-elevator.png", "mine-grid.png", "mine-frame-red.png", "mine-hazard-a.png", "mine-hazard-b.png",
  "tbs-power-plant.png", "tbs-cooling-tower.png",
  "lab-hazard-machine.png", "lab-console.png", "lab-vial-machine.png", "lab-panel.png",
];
const CROP_PLACEMENTS: Record<SectorKey, Crop[]> = {
  mine: [
    ["mine-elevator.png", 128, 12, 64, 65, 95, 97],
    ["mine-grid.png", 24, 60, 66, 63, 99, 95],
    ["mine-frame-red.png", 8, 116, 48, 49, 72, 73],
    ["mine-hazard-a.png", 60, 140, 21, 32, 31, 47],
    ["mine-hazard-b.png", 96, 152, 32, 24, 46, 35],
  ],
  power: [
    ["tbs-power-plant.png", 232, 20, 160, 113, 370, 262],
    ["tbs-cooling-tower.png", 392, 64, 56, 52, 158, 148],
  ],
  lab: [
    ["lab-hazard-machine.png", 456, 112, 64, 39, 106, 64],
    ["lab-console.png", 556, 124, 46, 31, 46, 31],
    ["lab-vial-machine.png", 576, 100, 48, 49, 92, 95],
    ["lab-panel.png", 430, 160, 96, 18, 128, 24],
  ],
};
const SECTOR_LABELS: Record<SectorKey, string> = {
  mine: "MINE — placeholder sprite",
  power: "ELECTRICITY — placeholder sprite",
  lab: "LAB — placeholder sprite",
};
const TREE_VARIANTS = ["slice-116.png", "slice-117.png", "slice-118.png", "slice-119.png"];
const ROCK_VARIANTS = ["slice-120.png", "slice-122.png", "slice-121.png", "slice-123.png", "slice-124.png", "slice-126.png"];

const dashRect = (g: PixiGraphics, x: number, y: number, w: number, h: number) => {
  const edge = (x1: number, y1: number, x2: number, y2: number) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const ux = (x2 - x1) / len;
    const uy = (y2 - y1) / len;
    for (let d = 0; d < len; d += 12) {
      const end = Math.min(d + 8, len);
      g.moveTo(x1 + ux * d, y1 + uy * d).lineTo(x1 + ux * end, y1 + uy * end);
    }
  };
  edge(x, y, x + w, y);
  edge(x + w, y, x + w, y + h);
  edge(x + w, y + h, x, y + h);
  edge(x, y + h, x, y);
};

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
          ...SETTLEMENT_FILES.map((f) => assetPath(`${SETTLEMENT}${f}`)),
          assetPath("/assets/village/houses/house-stage1.png"),
          assetPath("/assets/village/houses/house-stage2.png"),
          assetPath("/assets/village/buildings/campfire.png"),
          assetPath("/assets/village/buildings/steelworks-plot.png"),
        ];
        for (const job of ["idle", "stoker", "miner", "researcher"]) for (const dir of ["n", "s", "e", "w"]) paths.push(assetPath(`/assets/village/villagers/${job}-${dir}.png`));
        await Promise.all(paths.map(async (p) => {
          const tex = await pixi.Assets.load(p).catch(() => null);
          if (tex) {
            textures.set(p, tex);
            if (tex.source && p.includes("/settlement/")) tex.source.scaleMode = "nearest";
          }
        }));
        let points: import("./walker").WanderPoint[] = wanderPoints(0);
        const draw = () => {
          const current = villageView(store.getState(), content);
          points = wanderPoints(current.houses);
          const stage = app!.stage;
          while (stage.children.length > 0) stage.removeChild(stage.children[0]);
          const grassBase = textures.get(assetPath(`${SETTLEMENT}slice-034.png`));
          if (grassBase) {
            const grassVariant = textures.get(assetPath(`${SETTLEMENT}slice-035.png`)) ?? grassBase;
            for (let ty = 0; ty < 20; ty++) {
              for (let tx = 0; tx < 20; tx++) {
                const spr = new pixi.Sprite((tx * 7 + ty * 13) % 13 === 0 ? grassVariant : grassBase);
                spr.scale.set(2);
                spr.position.set(tx * LAYOUT.cell, ty * LAYOUT.cell);
                stage.addChild(spr);
              }
            }
          } else {
            const ground = new pixi.Graphics();
            ground.rect(0, 0, 640, 640).fill(0x1e232e);
            stage.addChild(ground);
          }
          const dirt = textures.get(assetPath(`${SETTLEMENT}slice-049.png`));
          if (dirt) {
            for (const run of [...LAYOUT.paths, LAYOUT.rest.plaza]) {
              const cols = Math.max(1, Math.floor(run.w / 16));
              const rows = Math.max(1, Math.floor(run.h / 16));
              const ox = run.x + (run.w - cols * 16) / 2;
              const oy = run.y + (run.h - rows * 16) / 2;
              for (let r = 0; r < rows; r++) {
                for (let c = 0; c < cols; c++) {
                  const spr = new pixi.Sprite(dirt);
                  spr.position.set(ox + c * 16, oy + r * 16);
                  stage.addChild(spr);
                }
              }
            }
          }
          const water = textures.get(assetPath(`${SETTLEMENT}slice-040.png`));
          if (water) {
            for (const [wx, wy] of LAYOUT.water) {
              const spr = new pixi.Sprite(water);
              spr.scale.set(2);
              spr.position.set(wx * LAYOUT.cell, wy * LAYOUT.cell);
              stage.addChild(spr);
            }
          }
          LAYOUT.trees.forEach(([tx, ty], i) => {
            const tex = textures.get(assetPath(`${SETTLEMENT}${TREE_VARIANTS[i]}`));
            if (!tex) return;
            const spr = new pixi.Sprite(tex);
            spr.position.set(tx * LAYOUT.cell, ty * LAYOUT.cell);
            stage.addChild(spr);
          });
          LAYOUT.rocks.forEach(([rx, ry], i) => {
            const tex = textures.get(assetPath(`${SETTLEMENT}${ROCK_VARIANTS[i]}`));
            if (!tex) return;
            const spr = new pixi.Sprite(tex);
            spr.scale.set(2);
            spr.position.set(rx * LAYOUT.cell, ry * LAYOUT.cell);
            stage.addChild(spr);
          });
          const fenceRun = textures.get(assetPath(`${SETTLEMENT}slice-107.png`));
          if (fenceRun) {
            for (const [fx, fy] of LAYOUT.fences.run) {
              const spr = new pixi.Sprite(fenceRun);
              spr.scale.set(2);
              spr.position.set(fx * LAYOUT.cell, fy * LAYOUT.cell);
              stage.addChild(spr);
            }
          }
          const fencePost = textures.get(assetPath(`${SETTLEMENT}slice-111.png`));
          if (fencePost) {
            for (const post of LAYOUT.fences.posts) {
              const spr = new pixi.Sprite(fencePost);
              spr.scale.set(2);
              spr.position.set(post.x, post.y);
              stage.addChild(spr);
            }
          }
          const assign = (job: VillageJob) => () => {
            const s = store.getState();
            const view = villageView(s, content);
            const idle = view.population - view.stokers - view.miners - view.researchers;
            const assigned = job === "stoker" ? view.stokers : job === "miner" ? view.miners : view.researchers;
            const machines = job === "stoker" ? s.mine.power.generatorCount : job === "miner" ? totalDrillsOwned(s, content) : s.mine.power.labCount;
            store.dispatch({ type: "assign", job, delta: idle > 0 && assigned < machines ? 1 : -1 });
          };
          const sectors: [SectorKey, VillageJob][] = [["mine", "miner"], ["power", "stoker"], ["lab", "researcher"]];
          for (const [key, job] of sectors) {
            const sector = LAYOUT.sectors[key];
            if (key === "lab") {
              const shell = new pixi.Graphics();
              dashRect(shell, 452, 20, 156, 76);
              shell.stroke({ width: 2, color: 0xffd54f });
              stage.addChild(shell);
              const shellLabel = new pixi.Text({ text: SECTOR_LABELS.lab, style: { fill: 0xffd54f, fontSize: 10 } });
              shellLabel.position.set(464, 52);
              stage.addChild(shellLabel);
            }
            let drawn = 0;
            for (const [file, x, y, w, h, nativeW, nativeH] of CROP_PLACEMENTS[key]) {
              const tex = textures.get(assetPath(`${SETTLEMENT}${file}`));
              if (!tex) continue;
              drawn++;
              const spr = new pixi.Sprite(tex);
              spr.scale.set(w / nativeW, h / nativeH);
              spr.position.set(x, y);
              stage.addChild(spr);
            }
            if (drawn === 0 && key !== "lab") {
              const g = new pixi.Graphics();
              dashRect(g, sector.rect.x, sector.rect.y, sector.rect.w, sector.rect.h);
              g.stroke({ width: 2, color: 0xffd54f });
              stage.addChild(g);
              const label = new pixi.Text({ text: SECTOR_LABELS[key], style: { fill: 0xffd54f, fontSize: 10 } });
              label.position.set(sector.rect.x + 8, sector.rect.y + 8);
              stage.addChild(label);
            }
            const hit = new pixi.Graphics();
            hit.eventMode = "static";
            hit.cursor = "pointer";
            hit.hitArea = new pixi.Rectangle(sector.rect.x, sector.rect.y, sector.rect.w, sector.rect.h);
            hit.on("pointerdown", assign(job));
            stage.addChild(hit);
          }
          const steelTex = textures.get(assetPath("/assets/village/buildings/steelworks-plot.png"));
          if (steelTex) {
            const spr = new pixi.Sprite(steelTex);
            spr.position.set(LAYOUT.steelworks.x, LAYOUT.steelworks.y);
            stage.addChild(spr);
          } else {
            const plot = new pixi.Graphics();
            plot.rect(LAYOUT.steelworks.x, LAYOUT.steelworks.y, LAYOUT.steelworks.w, LAYOUT.steelworks.h).stroke({ width: 2, color: 0xf2b135 });
            stage.addChild(plot);
          }
          const tableG = new pixi.Graphics();
          for (const t of LAYOUT.rest.tables) {
            tableG.rect(t.x + 10, t.y + 14, 44, 6).fill(0xa8703c);
            tableG.rect(t.x + 14, t.y + 20, 4, 12).fill(0x7a4a26);
            tableG.rect(t.x + 46, t.y + 20, 4, 12).fill(0x7a4a26);
            tableG.rect(t.x + 2, t.y + 24, 16, 4).fill(0x8a5a30);
            tableG.rect(t.x + 4, t.y + 28, 3, 8).fill(0x6b3f20);
            tableG.rect(t.x + 46, t.y + 24, 16, 4).fill(0x8a5a30);
            tableG.rect(t.x + 57, t.y + 28, 3, 8).fill(0x6b3f20);
          }
          stage.addChild(tableG);
          const tableLabel = new pixi.Text({ text: "tables — placeholder", style: { fill: 0xffd54f, fontSize: 10 } });
          tableLabel.position.set(237, 356);
          stage.addChild(tableLabel);
          const campTex = textures.get(assetPath("/assets/village/buildings/campfire.png"));
          if (campTex) {
            const spr = new pixi.Sprite(campTex);
            spr.position.set(LAYOUT.rest.campfire.x - 24, LAYOUT.rest.campfire.y - 24);
            stage.addChild(spr);
          } else {
            const camp = new pixi.Graphics();
            camp.circle(LAYOUT.rest.campfire.x, LAYOUT.rest.campfire.y, 14).fill(0xe8873a);
            stage.addChild(camp);
          }
          for (let i = 0; i < LAYOUT.plots.length; i++) {
            const plot = LAYOUT.plots[i];
            if (i >= current.houses) {
              const marker = new pixi.Graphics();
              marker.rect(plot.x, plot.y, plot.w, plot.h).fill({ color: 0x000000, alpha: 0.25 });
              dashRect(marker, plot.x, plot.y, plot.w, plot.h);
              marker.stroke({ width: 2, color: 0xffd54f });
              stage.addChild(marker);
              continue;
            }
            const stageIdx = houseStage(current.population, i, content.village.starterPopulation);
            const display = STAGE_DISPLAY[stageIdx];
            const hx = plot.x + (plot.w - display.w) / 2;
            const hy = plot.y + (plot.h - display.h) / 2;
            const lit = i < current.litHouses;
            const houseTex = stageIdx === 0
              ? textures.get(assetPath(`${SETTLEMENT}slice-128.png`))
              : textures.get(assetPath(`/assets/village/houses/house-stage${stageIdx}.png`));
            if (houseTex) {
              const spr = new pixi.Sprite(houseTex);
              if (stageIdx === 0) spr.scale.set(0.5);
              spr.position.set(hx, hy);
              stage.addChild(spr);
            } else {
              const g = new pixi.Graphics();
              g.rect(hx, hy, display.w, display.h).fill(lit ? 0x5a4a22 : 0x2a3040).stroke({ width: 2, color: 0x2a3040 });
              if (lit) g.rect(hx + (display.w - 16) / 2, hy + (display.h - 12) / 2, 16, 12).fill(0xf2b135);
              stage.addChild(g);
            }
            if (lit) {
              const glow = new pixi.Graphics();
              const cx = hx + display.w / 2;
              const cy = hy + display.h / 2;
              glow.circle(cx, cy, 14).fill({ color: 0xf2b135, alpha: 0.2 });
              glow.rect(cx - 3, cy - 3, 6, 6).fill({ color: 0xf2b135, alpha: 0.8 });
              stage.addChild(glow);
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
                x: LAYOUT.spawn.x,
                y: LAYOUT.spawn.y,
                tx: LAYOUT.spawn.x,
                ty: LAYOUT.spawn.y,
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
          if (running && smokes.length < 6) smokes.push({ x: LAYOUT.smokeOrigin.x, y: LAYOUT.smokeOrigin.y, r: 4 });
          for (const s of smokes) {
            s.y -= 1;
            s.r += 0.2;
          }
          for (let i = smokes.length - 1; i >= 0; i--) if (smokes[i].y < 0) smokes.splice(i, 1);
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