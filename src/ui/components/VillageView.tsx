import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { content } from "../../content";
import { store } from "../../state/store";
import { isGeneratorStarved, staffedGenerators, villageView, type VillageJob } from "../../engine/power";

interface Villager {
  x: number;
  y: number;
  tx: number;
  ty: number;
  job: VillageJob | "idle";
}

const ANCHORS: Record<VillageJob | "idle", { x: number; y: number }> = {
  stoker: { x: 120, y: 130 },
  miner: { x: 110, y: 70 },
  researcher: { x: 520, y: 130 },
  idle: { x: 320, y: 560 },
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
    const villagers: Villager[] = [];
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
        const draw = () => {
          const current = villageView(store.getState(), content);
          const stage = app!.stage;
          while (stage.children.length > 0) stage.removeChild(stage.children[0]);
          const ground = new pixi.Graphics();
          ground.rect(0, 0, 640, 640).fill(0x1e232e);
          stage.addChild(ground);
          const building = (x: number, y: number, w: number, h: number, color: number, label: string, job: VillageJob | null) => {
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
          const plot = new pixi.Graphics();
          plot.rect(270, 40, 100, 70).stroke({ width: 2, color: 0xf2b135 });
          stage.addChild(plot);
          const camp = new pixi.Graphics();
          camp.circle(320, 560, 14).fill(0xe8873a);
          stage.addChild(camp);
          for (let i = 0; i < current.houses; i++) {
            const x = 60 + (i % 6) * 90;
            const y = 440 + Math.floor(i / 6) * 80;
            const g = new pixi.Graphics();
            g.rect(x, y, 60, 44).fill(i < current.litHouses ? 0x5a4a22 : 0x2a3040).stroke({ width: 2, color: 0x2a3040 });
            if (i < current.litHouses) g.rect(x + 22, y + 14, 16, 12).fill(0xf2b135);
            stage.addChild(g);
          }
          villagers.length = 0;
          const jobs: (VillageJob | "idle")[] = [
            ...Array.from({ length: current.stokers }, () => "stoker" as const),
            ...Array.from({ length: current.miners }, () => "miner" as const),
            ...Array.from({ length: current.researchers }, () => "researcher" as const),
            ...Array.from({ length: current.idle }, () => "idle" as const),
          ];
          for (const job of jobs) {
            const a = ANCHORS[job];
            const g = new pixi.Graphics();
            g.rect(0, 0, 14, 14).fill(job === "idle" ? 0x8b93a4 : job === "stoker" ? 0xe8873a : job === "miner" ? 0xf2b135 : 0x6ea8fe);
            stage.addChild(g);
            villagers.push({ x: a.x, y: a.y, tx: a.x, ty: a.y, job });
          }
        };
        drawRef.current = draw;
        draw();
        next.ticker.add(() => {
          if (cancelled || !app) return;
          const running = staffedGenerators(store.getState(), content) > 0 && !isGeneratorStarved(store.getState(), content);
          for (const v of villagers) {
            v.x += (v.tx - v.x) * 0.06;
            v.y += (v.ty - v.y) * 0.06;
            const child = app!.stage.children[app!.stage.children.length - villagers.length + villagers.indexOf(v)] as import("pixi.js").Graphics | undefined;
            if (child) {
              child.position.set(v.x + Math.sin(Date.now() / 400 + v.x) * 1.5, v.y);
            }
          }
          if (running && smokes.length < 6) smokes.push({ x: 120, y: 100, r: 4 });
          for (const s of smokes) {
            s.y -= 1;
            s.r += 0.2;
          }
          for (let i = smokes.length - 1; i >= 0; i--) if (smokes[i].y < 40) smokes.splice(i, 1);
        });
      } catch {
        if (!cancelled) setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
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
