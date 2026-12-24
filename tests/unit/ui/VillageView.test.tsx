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
    position = { set: () => undefined };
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
  class FakeApplication {
    static instances: FakeApplication[] = [];
    static holdInit = false;
    static failInit = false;
    static pendingInit: (() => void) | null = null;
    canvas: HTMLCanvasElement;
    stage = new FakeContainer();
    ticker = { add: () => undefined };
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
  return { Application: FakeApplication, Graphics: FakeGraphics, Rectangle: FakeRectangle };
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

  it("fallback reports current house counts after a purchase", async () => {
    (pixi.Application as unknown as { failInit: boolean }).failInit = true;
    render(<VillageView />);
    await screen.findByText("Village view unavailable.");
    swing(10);
    buyHouse();
    expect(screen.getByText(/0 of 1 houses lit/)).toBeTruthy();
  });
});
