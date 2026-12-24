import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import { VillageView } from "../../../src/ui/components/VillageView";
import { store } from "../../../src/state/store";

vi.mock("pixi.js", () => {
  class FakeGraphics {
    calls: unknown[][] = [];
    handlers: Record<string, () => void> = {};
    eventMode = "";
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
    constructor(texture: FakeTexture) {
      this.texture = texture;
    }
    on(event: string, handler: () => void) {
      this.handlers[event] = handler;
      return this;
    }
  }
  const sheetCache = new Map<string, { source: { id: string } }>();
  const FakeAssets = {
    villagerSheets: false,
    brokenSheets: false,
    async load(path: string) {
      if (!FakeAssets.villagerSheets || !path.includes("/villagers/")) return null;
      if (FakeAssets.brokenSheets) return {};
      if (!sheetCache.has(path)) sheetCache.set(path, { source: { id: path } });
      return sheetCache.get(path)!;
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
  return { Application: FakeApplication, Graphics: FakeGraphics, Rectangle: FakeRectangle, Sprite: FakeSprite, Texture: FakeTexture, Assets: FakeAssets };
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
    child.calls.some((call) => call[0] === "rect" && call[3] === 60 && call[4] === 44),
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

  it("shows a villager at the engine house after assigning a stoker", async () => {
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

  it("updates the scene when a villager is assigned through a canvas building click", async () => {
    await mountView();
    const engineHouse = lastApp().stage.children[1];
    expect(engineHouse.handlers.pointerdown).toBeTypeOf("function");
    act(() => {
      engineHouse.handlers.pointerdown();
    });
    expect(store.getState().mine.power.stokerCount).toBe(1);
    expect(screen.getByRole("img").getAttribute("aria-label")).toContain("1 stokers");
    expect(villagerCount(lastApp(), 0xe8873a)).toBe(1);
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

  it("villagers leave the campfire and face their direction of travel", async () => {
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

  it("preserves walker position across a redraw and spawns newcomers at the campfire", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    drive(app, 300);
    const moved = spritesOf(lastApp()).find((s) => s.position.x !== 320 || s.position.y !== 560);
    expect(moved).toBeTruthy();
    swing(10);
    buyHouse();
    advance(60);
    const after = spritesOf(lastApp());
    expect(after.length).toBe(4);
    expect(after.some((s) => s.position.x === 320 && s.position.y === 560)).toBe(true);
    expect(after.some((s) => s.position.x !== 320 || s.position.y !== 560)).toBe(true);
  });

  it("pauses walking while the tab is hidden and resumes without a jump", async () => {
    (pixi.Assets as unknown as { villagerSheets: boolean }).villagerSheets = true;
    await mountView();
    const app = lastApp() as unknown;
    drive(app, 200);
    const before = spritesOf(lastApp()).map((s) => [s.position.x, s.position.y]);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => true });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(true);
    drive(app, 100);
    expect(spritesOf(lastApp()).map((s) => [s.position.x, s.position.y])).toEqual(before);
    Object.defineProperty(document, "hidden", { configurable: true, get: () => false });
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(tickerOf(app).stopped).toBe(false);
    drive(app, 10);
    expect(spritesOf(lastApp()).length).toBe(2);
  });

  it("unmounting destroys the app and remounting runs exactly one ticker", async () => {
    const view = render(<VillageView />);
    await waitFor(() => expect(lastApp().stage.children.length).toBeGreaterThan(0));
    const first = lastApp() as unknown;
    expect(tickerOf(first).callbacks.length).toBe(1);
    view.unmount();
    expect((pixi.Application as unknown as { instances: unknown[] }).instances.length).toBe(0);
    await mountView();
    expect(tickerOf(lastApp()).callbacks.length).toBe(1);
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

  it("assigned stoker enters the engine house door, hides, then exits", async () => {
    await mountView();
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    const hidden = driveUntilHidden(app, 0xe8873a);
    expect([hidden.position.x, hidden.position.y]).toEqual([120, 160]);
    const exited = driveUntilVisible(app, 0xe8873a);
    expect([exited.position.x, exited.position.y]).toEqual([120, 160]);
  });

  it("miner and researcher enter their own doors", async () => {
    await mountView();
    act(() => {
      store.dispatch({ type: "buyDrill" });
      store.dispatch({ type: "assign", job: "miner", delta: 1 });
    });
    const app = lastApp() as unknown;
    const hiddenMiner = driveUntilHidden(app, 0xf2b135);
    expect([hiddenMiner.position.x, hiddenMiner.position.y]).toEqual([105, 100]);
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
    expect([hidden.position.x, hidden.position.y]).toEqual([520, 160]);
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
    act(() => store.dispatch({ type: "buyDrill" }));
    act(() => store.dispatch({ type: "assign", job: "stoker", delta: 1 }));
    const app = lastApp() as unknown;
    driveUntilHidden(app, 0xe8873a);
    act(() => {
      store.dispatch({ type: "assign", job: "stoker", delta: -1 });
      store.dispatch({ type: "assign", job: "miner", delta: 1 });
    });
    const hidden = driveUntilHidden(app, 0xf2b135);
    expect([hidden.position.x, hidden.position.y]).toEqual([105, 100]);
  });
});
