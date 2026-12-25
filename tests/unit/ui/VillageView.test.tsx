import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { VillageView } from "../../../src/ui/components/VillageView";
import { store } from "../../../src/state/store";
import { content } from "../../../src/content";

vi.mock("pixi.js", () => {
  class FakeGraphics {
    calls: unknown[][] = [];
    handlers: Record<string, () => void> = {};
    eventMode = "";
    cursor = "";
    hitArea: unknown = null;
    visible = true;
    position = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } };
    rect(...args: unknown[]) {
      this.calls.push(["rect", ...args]);
      return this;
    }
    circle(...args: unknown[]) {
      this.calls.push(["circle", ...args]);
      return this;
    }
    fill(...args: unknown[]) {
      this.calls.push(["fill", ...args]);
      return this;
    }
    stroke(...args: unknown[]) {
      this.calls.push(["stroke", ...args]);
      return this;
    }
    moveTo(...args: unknown[]) {
      this.calls.push(["moveTo", ...args]);
      return this;
    }
    lineTo(...args: unknown[]) {
      this.calls.push(["lineTo", ...args]);
      return this;
    }
    on(event: string, handler: () => void) {
      this.handlers[event] = handler;
      return this;
    }
  }
  class FakeContainer {
    children: FakeGraphics[] = [];
    addChild(child: FakeGraphics) {
      this.children.push(child);
      return child;
    }
    removeChild(child: FakeGraphics) {
      const index = this.children.indexOf(child);
      if (index >= 0) this.children.splice(index, 1);
      return child;
    }
  }
  class FakeTexture {
    source: unknown;
    frame: { x: number; y: number; width: number; height: number } | undefined;
    dynamic: boolean;
    updates = 0;
    constructor(opts: { source: unknown; frame: { x: number; y: number; width: number; height: number }; dynamic?: boolean }) {
      this.source = opts.source;
      if (opts.source != null) this.frame = opts.frame;
      this.dynamic = opts.dynamic ?? false;
    }
    update() {
      this.updates++;
    }
  }
  class FakeSprite {
    position = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } };
    scale = { set: () => undefined };
    texture: FakeTexture;
    visible = true;
    eventMode = "";
    hitArea: unknown = null;
    handlers: Record<string, () => void> = {};
    calls: unknown[][] = [];
    constructor(texture: FakeTexture) {
      this.texture = texture;
    }
    on(event: string, handler: () => void) {
      this.handlers[event] = handler;
      return this;
    }
  }
  class FakeText {
    text: string;
    style: unknown;
    calls: unknown[][] = [];
    position = { x: 0, y: 0, set(x: number, y: number) { this.x = x; this.y = y; } };
    constructor(opts: { text: string; style?: unknown }) {
      this.text = opts.text;
      this.style = opts.style;
    }
  }
  const sheetCache = new Map<string, { source: { id: string } }>();
  const FakeAssets = {
    villagerSheets: false,
    brokenSheets: false,
    fullAssets: false,
    async load(path: string) {
      if (path.includes("/villagers/")) {
        if (!FakeAssets.villagerSheets) return null;
        if (FakeAssets.brokenSheets) return {};
        if (!sheetCache.has(path)) sheetCache.set(path, { source: { id: path } });
        return sheetCache.get(path)!;
      }
      if (FakeAssets.fullAssets) return { source: { id: path } };
      return null;
    },
  };
  class FakeApplication {
    static instances: FakeApplication[] = [];
    static holdInit = false;
    static failInit = false;
    static pendingInit: (() => void) | null = null;
    canvas: HTMLCanvasElement;
    stage = new FakeContainer();
    ticker = {
      callbacks: [] as ((ticker: { deltaMS: number }) => void)[],
      stopped: false,
      add(cb: (ticker: { deltaMS: number }) => void) {
        this.callbacks.push(cb);
      },
      stop() {
        this.stopped = true;
      },
      start() {
        this.stopped = false;
      },
    };
    constructor() {
      this.canvas = document.createElement("canvas");
      FakeApplication.instances.push(this);
    }
    async init() {
      if (FakeApplication.failInit) throw new Error("pixi unavailable");
      if (FakeApplication.holdInit) {
        await new Promise<void>((resolve) => {
          FakeApplication.pendingInit = resolve;
        });
      }
    }
    destroy() {
      this.ticker.callbacks = [];
      FakeApplication.instances = FakeApplication.instances.filter((app) => app !== this);
    }
  }
  class FakeRectangle {
    constructor(
      public x: number,
      public y: number,
      public width: number,
      public height: number,
    ) {}
  }
  return { Application: FakeApplication, Graphics: FakeGraphics, Rectangle: FakeRectangle, Sprite: FakeSprite, Text: FakeText, Texture: FakeTexture, Assets: FakeAssets };
});

import * as pixi from "pixi.js";

interface FakeChild {
  calls: unknown[][];
  handlers: Record<string, () => void>;
}
interface FakeApp {
  stage: { children: FakeChild[] };
}

function lastApp(): FakeApp {
  const instances = (pixi.Application as unknown as { instances: FakeApp[] }).instances;
  return instances[instances.length - 1];
}

function hasCall(graphics: { calls: unknown[][] }, name: string, ...args: unknown[]) {
  return graphics.calls.some(
    (call) => call[0] === name && args.every((arg, index) => call[index + 1] === arg),
  );
}

function houseCount(app: FakeApp) {
  return app.stage.children.filter((child) =>
    child.calls.some(
      (call) =>
        call[0] === "rect" && call.length === 5 &&
        [[40, 48], [56, 68], [60, 80]].some(([w, h]) => call[3] === w && call[4] === h),
    ),
  ).length;
}

function villagerCount(app: FakeApp, color?: number) {
  return app.stage.children.filter(
    (child) => hasCall(child, "rect", 0, 0, 14, 14) && (color === undefined || hasCall(child, "fill", color)),
  ).length;
}

function litWindowCount(app: FakeApp) {
  return app.stage.children.filter((child) =>
    child.calls.some((call) => call[0] === "rect" && call[3] === 16 && call[4] === 12),
  ).length;
}

function markerCount(app: FakeApp) {
  return app.stage.children.filter((child) =>
    child.calls.some((call) => call[0] === "rect" && call[3] === 72 && call[4] === 84),
  ).length;
}

function glowCount(app: FakeApp) {
  return app.stage.children.filter((child) =>
    child.calls.some((call) => call[0] === "circle" && call[3] === 14) &&
    child.calls.some(
      (call) =>
        call[0] === "fill" && typeof call[1] === "object" && call[1] !== null &&
        (call[1] as { alpha?: number }).alpha === 0.2,
    ),
  ).length;
}

function textCount(app: FakeApp, text: string) {
  return (app.stage.children as unknown as { text?: string }[]).filter((c) => c.text === text).length;
}

function sectorHit(app: FakeApp, x: number, y: number) {
  return (app.stage.children as unknown as {
    handlers: Record<string, () => void>;
    hitArea: { x: number; y: number } | null;
  }[]).find((c) => c.hitArea != null && c.hitArea.x === x && c.hitArea.y === y);
}

function litHousesFromLabel() {
  const label = screen.getByRole("img").getAttribute("aria-label") ?? "";
  const match = label.match(/(\d+) of \d+ houses lit/);
  return match ? Number(match[1]) : -1;
}

async function mountView() {
  render(<VillageView />);
  await waitFor(() => expect(lastApp().stage.children.length).toBeGreaterThan(0));
}

function swing(times: number) {
  act(() => {
    for (let i = 0; i < times; i++) store.dispatch({ type: "swing" });
  });
}

function buyHouse() {
  act(() => {
    store.dispatch({ type: "buyHouse" });
  });
}

beforeEach(() => {
  localStorage.clear();
  store.dispatch({ type: "reset" });
  (pixi.Application as unknown as { instances: unknown[] }).instances = [];
  (pixi.Application as unknown as { holdInit: boolean }).holdInit = false;
  (pixi.Application as unknown as { failInit: boolean }).failInit = false;
  (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = false;
  (pixi.Assets as unknown as { brokenSheets: boolean }).brokenSheets = false;
  (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = false;
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("VillageView", () => {
  it("shows a bought house without remounting", async () => {
    await mountView();
    expect(houseCount(lastApp())).toBe(0);
    swing(10);
    buyHouse();
    expect(houseCount(lastApp())).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 houses lit");
  });

  it("shows a second house bought in succession", async () => {
    await mountView();
    swing(10);
    buyHouse();
    swing(40);
    buyHouse();
    expect(houseCount(lastApp())).toBe(2);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("2 houses lit");
  });

  it("renders twelve empty-plot markers and fills the next plot on purchase", async () => {
    await mountView();
    expect(markerCount(lastApp())).toBe(12);
    swing(10);
    buyHouse();
    expect(markerCount(lastApp())).toBe(11);
    expect(houseCount(lastApp())).toBe(1);
    advance(60);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("4 villagers");
  });

  it("swaps house sprites to growth stages at the population thresholds", async () => {
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    swing(10);
    buyHouse();
    advance(60);
    swing(40);
    buyHouse();
    swing(60);
    buyHouse();
    advance(120);
    expect(spriteCount(lastApp(), "house-stage1.png")).toBe(1);
    expect(spriteCount(lastApp(), "slice-128.png")).toBe(2);
    expect(spriteCount(lastApp(), "house-stage2.png")).toBe(0);
    expect(markerCount(lastApp())).toBe(9);
    const stageOne = (lastApp().stage.children as unknown as {
      texture?: { source: { id: string } };
      position: { x: number; y: number };
    }[]).find((c) => c.texture?.source.id.endsWith("house-stage1.png"));
    expect([stageOne?.position.x, stageOne?.position.y]).toEqual([52, 460]);
    swing(260);
    buyHouse();
    buyHouse();
    buyHouse();
    advance(600);
    expect(spriteCount(lastApp(), "house-stage2.png")).toBe(1);
    expect(spriteCount(lastApp(), "house-stage1.png")).toBe(5);
    expect(spriteCount(lastApp(), "slice-128.png")).toBe(0);
    expect(markerCount(lastApp())).toBe(6);
  });

  it("includes a house bought while Pixi is still loading in the first scene", async () => {
    (pixi.Application as unknown as { holdInit: boolean }).holdInit = true;
    render(<VillageView />);
    await waitFor(() =>
      expect((pixi.Application as unknown as { pendingInit: (() => void) | null }).pendingInit).not.toBeNull(),
    );
    swing(10);
    buyHouse();
    const resolve = (pixi.Application as unknown as { pendingInit: (() => void) | null }).pendingInit;
    await act(async () => {
      resolve!();
    });
    await waitFor(() => expect(lastApp().stage.children.length).toBeGreaterThan(0));
    expect(houseCount(lastApp())).toBe(1);
  });

  it("shows a stoker villager after assigning", async () => {
    await mountView();
    expect(villagerCount(lastApp(), 0xe8873a)).toBe(0);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
    });
    expect(villagerCount(lastApp(), 0xe8873a)).toBe(1);
    expect(store.getState().mine.power.stokerCount).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 stokers");
  });

  it("lights a house window when spare power becomes available", async () => {
    await mountView();
    swing(11);
    buyHouse();
    expect(litWindowCount(lastApp())).toBe(0);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
    });
    expect(litWindowCount(lastApp())).toBe(1);
  });

  it("draws a warm glow only for lit houses", async () => {
    await mountView();
    swing(11);
    buyHouse();
    expect(glowCount(lastApp())).toBe(0);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
    });
    expect(litHousesFromLabel()).toBeGreaterThanOrEqual(1);
    expect(glowCount(lastApp())).toBe(litHousesFromLabel());
  });

  it("draws the warm glow on a stage sprite at grown population", async () => {
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    swing(10);
    buyHouse();
    advance(60);
    swing(40);
    buyHouse();
    swing(60);
    buyHouse();
    advance(120);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
    });
    expect(litHousesFromLabel()).toBeGreaterThanOrEqual(1);
    expect(glowCount(lastApp())).toBe(litHousesFromLabel());
    expect(spriteCount(lastApp(), "house-stage1.png")).toBe(1);
  });

  it("updates the scene when a villager is assigned through a canvas building click", async () => {
    await mountView();
    const power = sectorHit(lastApp(), 232, 20);
    expect(power?.handlers.pointerdown).toBeTypeOf("function");
    act(() => {
      power!.handlers.pointerdown();
    });
    expect(store.getState().mine.power.stokerCount).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 stokers");
    expect(villagerCount(lastApp(), 0xe8873a)).toBe(1);
  });

  it("sector clicks assign stoker, miner and researcher with the same gating", async () => {
    await mountView();
    act(() => {
      store.dispatch({ type: "buyDrill", oreId: content.drills[0].digsOreId });
    });
    swing(30);
    buyHouse();
    advance(60);
    const power = sectorHit(lastApp(), 232, 20);
    act(() => {
      power!.handlers.pointerdown();
    });
    expect(store.getState().mine.power.stokerCount).toBe(1);
    const mine = sectorHit(lastApp(), 0, 12);
    act(() => {
      mine!.handlers.pointerdown();
    });
    expect(store.getState().mine.power.minerCount).toBe(1);
    swing(50);
    act(() => {
      store.dispatch({ type: "buyLab" });
    });
    const lab = sectorHit(lastApp(), 448, 20);
    act(() => {
      lab!.handlers.pointerdown();
    });
    expect(store.getState().mine.power.researcherCount).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 stokers, 1 miners, 1 researchers");
  });

  it("does not rebuild the scene for a store change that leaves the signature unchanged", async () => {
    await mountView();
    const app = lastApp();
    const childrenBefore = app.stage.children.length;
    swing(1);
    expect(app.stage.children.length).toBe(childrenBefore);
  });

  function tickerOf(app: unknown) {
    return (app as { ticker: { callbacks: ((t: { deltaMS: number }) => void)[]; stopped: boolean } }).ticker;
  }
  function drive(app: unknown, frames: number, deltaMS = 100) {
    const ticker = tickerOf(app);
    if (ticker.stopped) return;
    for (let i = 0; i < frames; i++) for (const cb of ticker.callbacks) cb({ deltaMS });
  }
  function spritesOf(app: FakeApp) {
    return (app.stage.children as unknown as { texture?: { source: { id: string }; frame: { x: number } }; position: { x: number; y: number } }[]).filter((c) => c.texture);
  }
  function spriteCount(app: FakeApp, suffix: string) {
    return spritesOf(app).filter((s) => s.texture!.source.id.endsWith(suffix)).length;
  }
  function advance(seconds: number) {
    act(() => {
      for (let i = 0; i < seconds / 30; i++) store.dispatch({ type: "tick", nowMs: store.getState().lastTick + 30000 });
    });
  }
  type Placeholder = { visible: boolean; position: { x: number; y: number }; calls: unknown[][] };
  function placeholder(app: FakeApp, color: number): Placeholder {
    const found = (app.stage.children as unknown as Placeholder[]).find(
      (c) => hasCall(c, "rect", 0, 0, 14, 14) && hasCall(c, "fill", color),
    );
    if (!found) throw new Error("placeholder not found");
    return found;
  }
  function driveUntilHidden(app: unknown, color: number, maxFrames = 4000): Placeholder {
    for (let i = 0; i < maxFrames; i++) {
      drive(app, 1);
      const node = placeholder(lastApp(), color);
      if (!node.visible) return node;
    }
    throw new Error("walker never entered");
  }
  function driveUntilVisible(app: unknown, color: number, maxFrames = 4000): Placeholder {
    for (let i = 0; i < maxFrames; i++) {
      drive(app, 1);
      const node = placeholder(lastApp(), color);
      if (node.visible) return node;
    }
    throw new Error("walker never exited");
  }

  it("villagers leave the spawn plaza and face their direction of travel", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    const before = spritesOf(lastApp()).map((s) => [s.position.x, s.position.y]);
    let after = spritesOf(lastApp());
    for (let i = 0; i < 4000 && !(
      after.some((s, j) => s.position.x !== before[j][0] || s.position.y !== before[j][1]) &&
      after.some((s) => !s.texture!.source.id.endsWith("-s.png")) &&
      after.some((s) => s.texture!.frame.x !== 0)
    ); i++) {
      drive(app, 1);
      after = spritesOf(lastApp());
    }
    expect(after.length).toBe(2);
    expect(after.some((s, i) => s.position.x !== before[i][0] || s.position.y !== before[i][1])).toBe(true);
    expect(after.some((s) => !s.texture!.source.id.endsWith("-s.png"))).toBe(true);
    expect(after.some((s) => s.texture!.frame.x !== 0)).toBe(true);
  });

  it("walker count follows houses through population", async () => {
    await mountView();
    expect(villagerCount(lastApp())).toBe(2);
    swing(10);
    buyHouse();
    expect(villagerCount(lastApp())).toBe(2);
    advance(60);
    expect(villagerCount(lastApp())).toBe(4);
    swing(40);
    buyHouse();
    swing(60);
    buyHouse();
    advance(120);
    expect(villagerCount(lastApp())).toBe(8);
  });

  it("preserves walker position across a redraw and spawns newcomers at the plaza", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    drive(app, 300);
    const moved = spritesOf(lastApp()).find((s) => s.position.x !== 320 || s.position.y !== 320);
    expect(moved).toBeTruthy();
    swing(10);
    buyHouse();
    advance(60);
    const after = spritesOf(lastApp());
    expect(after.length).toBe(4);
    expect(after.some((s) => s.position.x === 320 && s.position.y === 320)).toBe(true);
    expect(after.some((s) => s.position.x !== 320 || s.position.y !== 320)).toBe(true);
  });

  it("pauses walking while the tab is hidden and resumes without a jump", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    drive(app, 200);
    const before = spritesOf(lastApp()).map((s) => [s.position.x, s.position.y]);
    const childrenBefore = lastApp().stage.children.length;
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(true);
    drive(app, 100);
    expect(spritesOf(lastApp()).map((s) => [s.position.x, s.position.y])).toEqual(before);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(false);
    expect(spritesOf(lastApp()).map((s) => [s.position.x, s.position.y])).toEqual(before);
    expect(lastApp().stage.children.length).toBe(childrenBefore);
    drive(app, 10);
    expect(spritesOf(lastApp()).length).toBe(2);
  });

  it("unmounting destroys the app and remounting runs exactly one ticker", async () => {
    const view = render(<VillageView />);
    await waitFor(() => expect(lastApp().stage.children.length).toBeGreaterThan(0));
    const first = lastApp() as unknown;
    expect(tickerOf(first).callbacks.length).toBe(1);
    const [callback] = tickerOf(first).callbacks;
    view.unmount();
    expect((pixi.Application as unknown as { instances: unknown[] }).instances.length).toBe(0);
    expect(tickerOf(first).callbacks.length).toBe(0);
    expect(() => callback!({ deltaMS: 100 })).not.toThrow();
    await mountView();
    expect(tickerOf(lastApp()).callbacks.length).toBe(1);
  });

  it("requests every asset with the BASE_URL prefix and mounts without console errors", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const assets = pixi.Assets as unknown as { load: (path: string) => Promise<unknown> };
    const loadSpy = vi.spyOn(assets, "load");
    await mountView();
    const paths = loadSpy.mock.calls.map(([path]) => path);
    expect(paths.length).toBe(48);
    for (const path of paths) {
      expect(path.startsWith(import.meta.env.BASE_URL)).toBe(true);
    }
    expect(paths.some((path) => path.includes("assets/village/settlement/slice-034.png"))).toBe(true);
    expect(errorSpy).not.toHaveBeenCalled();
  });

  it("a settlement texture failure causes no unhandled rejection", async () => {
    const rejections: unknown[] = [];
    const onRejection = (reason: unknown) => rejections.push(reason);
    const nodeProcess = (globalThis as unknown as {
      process: {
        on: (event: string, listener: (reason: unknown) => void) => void;
        off: (event: string, listener: (reason: unknown) => void) => void;
      };
    }).process;
    nodeProcess.on("unhandledRejection", onRejection);
    const assets = pixi.Assets as unknown as { load: (path: string) => Promise<unknown> };
    vi.spyOn(assets, "load").mockImplementation(async (path: string) => {
      if (path.includes("assets/village/settlement/")) throw new Error("settlement texture missing");
      return null;
    });
    render(<VillageView />);
    await waitFor(() => expect(lastApp().stage.children.length).toBeGreaterThan(0));
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    nodeProcess.off("unhandledRejection", onRejection);
    expect(rejections).toEqual([]);
    expect(lastApp().stage.children.some((child) => hasCall(child, "rect", 0, 0, 640, 640))).toBe(true);
  });

  it("redraws the stage exactly once per signature change and never per frame", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    const app = lastApp() as unknown;
    const stage = lastApp().stage as unknown as {
      children: { texture?: { source: { id: string } }; position: { x: number; y: number } }[];
      removeChild: (child: unknown) => unknown;
    };
    let removes = 0;
    const originalRemove = stage.removeChild.bind(stage);
    stage.removeChild = (child: unknown) => {
      removes++;
      return originalRemove(child);
    };
    const isWalker = (child: { texture?: { source: { id: string } } }) =>
      child.texture != null && child.texture.source.id.includes("/villagers/");
    const scenery = () =>
      stage.children.filter((child) => !isWalker(child)).map((child) => [child.position.x, child.position.y]);
    vi.spyOn(Math, "random").mockReturnValue(0);
    const sceneryBefore = scenery();
    drive(app, 30);
    expect(scenery()).toEqual(sceneryBefore);
    expect(stage.children.filter(isWalker).some((child) => child.position.x !== 320 || child.position.y !== 320)).toBe(true);
    expect(removes).toBe(0);
    swing(10);
    expect(removes).toBe(0);
    const beforePurchase = stage.children.length;
    buyHouse();
    expect(removes).toBe(beforePurchase);
    const sceneryAfterPurchase = scenery();
    drive(app, 30);
    expect(scenery()).toEqual(sceneryAfterPurchase);
    expect(removes).toBe(beforePurchase);
    const beforeArrival = stage.children.length;
    advance(30);
    expect(removes).toBe(beforePurchase + beforeArrival);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("3 villagers");
  });

  it("rectangle placeholder still moves when villager sheets fail to load", async () => {
    await mountView();
    const app = lastApp() as unknown;
    const before = (lastApp().stage.children as unknown as { position: { x: number; y: number } }[]).map((c) => [c.position.x, c.position.y]);
    drive(app, 300);
    const after = (lastApp().stage.children as unknown as { position: { x: number; y: number } }[]).map((c) => [c.position.x, c.position.y]);
    expect(after).not.toEqual(before);
  });

  it("ticker survives villager sheets that load without a source and walkers still move", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    (pixi.Assets as unknown as { brokenSheets: boolean }).brokenSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    const before = (lastApp().stage.children as unknown as { position: { x: number; y: number } }[]).map((c) => [c.position.x, c.position.y]);
    drive(app, 300);
    const after = (lastApp().stage.children as unknown as { position: { x: number; y: number } }[]).map((c) => [c.position.x, c.position.y]);
    expect(after).not.toEqual(before);
  });

  it("fallback reports current house counts after a purchase", async () => {
    (pixi.Application as unknown as { failInit: boolean }).failInit = true;
    render(<VillageView />);
    await screen.findByText("Village view unavailable.");
    swing(10);
    buyHouse();
    expect(screen.getByText(/0 of 1 houses lit/)).toBeTruthy();
  });

  it("falls back per asset class when every texture is missing", async () => {
    await mountView();
    const app = lastApp();
    expect(app.stage.children.some((child) => hasCall(child, "rect", 0, 0, 640, 640))).toBe(true);
    expect(textCount(app, "MINE — placeholder sprite")).toBe(1);
    expect(textCount(app, "ELECTRICITY — placeholder sprite")).toBe(1);
    expect(textCount(app, "LAB — placeholder sprite")).toBe(1);
    expect(app.stage.children.some((child) => hasCall(child, "rect", 270, 190, 100, 60))).toBe(true);
    expect(app.stage.children.some((child) => hasCall(child, "circle", 416, 300, 14))).toBe(true);
    expect(app.stage.children.some((child) => hasCall(child, "rect", 206, 278, 44, 6))).toBe(true);
    expect(textCount(app, "tables — placeholder")).toBe(1);
    expect(spritesOf(app).length).toBe(0);
    expect(villagerCount(app)).toBe(2);
    swing(10);
    buyHouse();
    expect(houseCount(app)).toBe(1);
    expect(markerCount(app)).toBe(11);
    const power = sectorHit(app, 232, 20);
    act(() => {
      power!.handlers.pointerdown();
    });
    expect(store.getState().mine.power.stokerCount).toBe(1);
  });

  it("tiles the grass grid with the variant pattern", async () => {
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    expect(spriteCount(lastApp(), "slice-034.png")).toBe(360);
    expect(spriteCount(lastApp(), "slice-035.png")).toBe(40);
  });

  it("draws sector crops and keeps the lab shell label always", async () => {
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    const app = lastApp();
    for (const file of [
      "mine-elevator.png", "mine-grid.png", "mine-frame-red.png", "mine-hazard-a.png", "mine-hazard-b.png",
      "tbs-power-plant.png", "tbs-cooling-tower.png",
      "lab-hazard-machine.png", "lab-console.png", "lab-vial-machine.png", "lab-panel.png",
    ]) {
      expect(spriteCount(app, file)).toBe(1);
    }
    expect(textCount(app, "LAB — placeholder sprite")).toBe(1);
    expect(textCount(app, "MINE — placeholder sprite")).toBe(0);
    expect(textCount(app, "ELECTRICITY — placeholder sprite")).toBe(0);
    expect(textCount(app, "tables — placeholder")).toBe(1);
  });

  it("assigned stoker enters the power sector door, hides, then exits", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    const hidden = driveUntilHidden(app, 0xe8873a);
    expect([hidden.position.x, hidden.position.y]).toEqual([250, 140]);
    const exited = driveUntilVisible(app, 0xe8873a);
    expect([exited.position.x, exited.position.y]).toEqual([250, 140]);
  });

  it("miner and researcher enter their own doors", async () => {
    await mountView();
    act(() => {
      store.dispatch({ type: "buyDrill", oreId: content.drills[0].digsOreId });
      store.dispatch({ type: "assign", job: "miner", delta: 1 });
    });
    const app = lastApp() as unknown;
    const hiddenMiner = driveUntilHidden(app, 0xf2b135);
    expect([hiddenMiner.position.x, hiddenMiner.position.y]).toEqual([32, 168]);
    driveUntilVisible(app, 0xf2b135);
    expect(placeholder(lastApp(), 0x8b93a4).visible).toBe(true);
  });

  it("researcher enters the lab door", async () => {
    await mountView();
    swing(40);
    act(() => {
      store.dispatch({ type: "buyLab" });
      store.dispatch({ type: "assign", job: "researcher", delta: 1 });
    });
    const app = lastApp() as unknown;
    const hidden = driveUntilHidden(app, 0x6ea8fe);
    expect([hidden.position.x, hidden.position.y]).toEqual([540, 100]);
  });

  it("hidden villager still counts and production settles on tick", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    expect(store.getState().mine.power.stokerCount).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 stokers");
    advance(30);
    expect(store.getState().mine.power.stokerCount).toBe(1);
  });

  it("unassigning mid-trip exits the villager as idle", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: -1 }));
    expect(placeholder(lastApp(), 0x8b93a4).visible).toBe(true);
    expect(store.getState().mine.power.stokerCount).toBe(0);
  });

  it("redraw while inside keeps the villager hidden", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    swing(10);
    buyHouse();
    expect(placeholder(lastApp(), 0xe8873a).visible).toBe(false);
  });

  it("hidden tab freezes a work trip and resumes without a jump", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(true);
    drive(app, 200);
    expect(placeholder(lastApp(), 0xe8873a).visible).toBe(false);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(false);
    driveUntilVisible(app, 0xe8873a);
  });

  it("reassigning retargets the next trip to the new building", async () => {
    await mountView();
    act(() => store.dispatch({ type: "buyDrill", oreId: content.drills[0].digsOreId }));
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: -1 });
      store.dispatch({ type: "assign", job: "miner", delta: 1 });
    });
    const hidden = driveUntilHidden(app, 0xf2b135);
    expect([hidden.position.x, hidden.position.y]).toEqual([32, 168]);
  });

  it("idle villagers reach the campfire point in the rest zone", async () => {
    await mountView();
    const app = lastApp() as unknown;
    vi.spyOn(Math, "random").mockReturnValue(0);
    let reached = false;
    for (let i = 0; i < 120 && !reached; i++) {
      drive(app, 1);
      const node = placeholder(lastApp(), 0x8b93a4);
      if (node.position.x === 416 && node.position.y === 300) reached = true;
    }
    expect(reached).toBe(true);
  });

  it("three-job trips reach their doors, hide boundedly, and resume wandering", async () => {
    await mountView();
    act(() => {
      store.dispatch({ type: "buyDrill", oreId: content.drills[0].digsOreId });
    });
    swing(30);
    buyHouse();
    advance(60);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: 1 });
      store.dispatch({ type: "assign", job: "miner", delta: 1 });
    });
    const app = lastApp() as unknown;
    const stokerHidden = driveUntilHidden(app, 0xe8873a);
    expect([stokerHidden.position.x, stokerHidden.position.y]).toEqual([250, 140]);
    let hiddenFrames = 0;
    while (!placeholder(lastApp(), 0xe8873a).visible && hiddenFrames < 400) {
      drive(app, 1);
      hiddenFrames++;
    }
    expect(placeholder(lastApp(), 0xe8873a).visible).toBe(true);
    expect(hiddenFrames).toBeLessThanOrEqual(160);
    const minerHidden = driveUntilHidden(app, 0xf2b135);
    expect([minerHidden.position.x, minerHidden.position.y]).toEqual([32, 168]);
    swing(50);
    act(() => {
      store.dispatch({ type: "buyLab" });
      store.dispatch({ type: "assign", job: "researcher", delta: 1 });
    });
    const researcherHidden = driveUntilHidden(app, 0x6ea8fe);
    expect([researcherHidden.position.x, researcherHidden.position.y]).toEqual([540, 100]);
    const before = placeholder(lastApp(), 0xe8873a).position;
    const [beforeX, beforeY] = [before.x, before.y];
    let resumed = false;
    for (let i = 0; i < 400 && !resumed; i++) {
      drive(app, 1);
      const pos = placeholder(lastApp(), 0xe8873a).position;
      if (pos.x !== beforeX || pos.y !== beforeY) resumed = true;
    }
    expect(resumed).toBe(true);
  });

  it("house purchase redraws the settlement and keeps props, paths and walker nodes", async () => {
    (pixi.Assets as unknown as { fullAssets: boolean }).fullAssets = true;
    await mountView();
    const app = lastApp();
    const props = () => ({
      grass: spriteCount(app, "slice-034.png") + spriteCount(app, "slice-035.png"),
      dirt: spriteCount(app, "slice-049.png"),
      water: spriteCount(app, "slice-040.png"),
      rocks: spriteCount(app, "slice-120.png") + spriteCount(app, "slice-121.png") + spriteCount(app, "slice-122.png") +
        spriteCount(app, "slice-123.png") + spriteCount(app, "slice-124.png") + spriteCount(app, "slice-126.png"),
      fenceRun: spriteCount(app, "slice-107.png"),
      fencePost: spriteCount(app, "slice-111.png"),
      trees: spriteCount(app, "slice-116.png") + spriteCount(app, "slice-117.png") + spriteCount(app, "slice-118.png") +
        spriteCount(app, "slice-119.png"),
    });
    expect(props()).toEqual({ grass: 400, dirt: 249, water: 9, rocks: 6, fenceRun: 10, fencePost: 2, trees: 4 });
    swing(10);
    buyHouse();
    advance(60);
    expect(props()).toEqual({ grass: 400, dirt: 249, water: 9, rocks: 6, fenceRun: 10, fencePost: 2, trees: 4 });
    expect(villagerCount(app)).toBe(4);
    expect(markerCount(app)).toBe(11);
    expect(spriteCount(app, "slice-128.png")).toBe(1);
  });
});
