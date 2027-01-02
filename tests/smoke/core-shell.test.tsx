import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { App } from "../../src/ui/App";
import { bootCoreKernel } from "../../src/ui/core/useCoreKernel";

beforeEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(() => null);
});

describe("core shell smoke", () => {
  it("renders the fullscreen core shell in Forest order on the ?core route", () => {
    window.history.replaceState({}, "", "/?core=1");
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<App />);

    const section = container.querySelector(".core-settings");
    expect(section).not.toBeNull();
    const children = Array.from(section?.children ?? []);
    expect(children[0]?.classList.contains("screen-title")).toBe(true);
    expect(children[1]?.classList.contains("scene-surface")).toBe(true);
    expect(children[2]?.classList.contains("panel")).toBe(true);
    expect(error).not.toHaveBeenCalled();
  });

  it("boots a fresh core profile with no saved state", () => {
    window.history.replaceState({}, "", "/?core=1");
    render(<App />);
    expect(localStorage.getItem("it-core-profile")).toBeNull();
  });

  it("opens the inventory screen from the core shell in Forest order", () => {
    window.history.replaceState({}, "", "/?core=1");
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Inventory" }));

    const section = container.querySelector(".core-inventory");
    expect(section).not.toBeNull();
    const children = Array.from(section?.children ?? []);
    expect(children[0]?.classList.contains("screen-title")).toBe(true);
    expect(children[1]?.classList.contains("scene-surface")).toBe(true);
    expect(children[2]?.classList.contains("panel")).toBe(true);
    expect(container.querySelectorAll(".core-inventory .slot")).toHaveLength(36);
  });

  it("opens the mining screen from the core shell in Forest order and mines a dirt node", () => {
    window.history.replaceState({}, "", "/?core=1");
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Mining" }));

    const section = container.querySelector(".core-mining");
    expect(section).not.toBeNull();
    const children = Array.from(section?.children ?? []);
    expect(children[0]?.classList.contains("screen-title")).toBe(true);
    expect(children[1]?.classList.contains("scene-surface")).toBe(true);
    expect(children[2]?.classList.contains("panel")).toBe(true);

    const node = container.querySelector<HTMLElement>(".core-mining .node");
    expect(node).not.toBeNull();
    fireEvent.click(node as HTMLElement);
    const inventory = bootCoreKernel().getState().inventory;
    expect(inventory.some((stack) => stack.itemId === "vanilla:dirt" && stack.count === "1")).toBe(true);
  });

  it("keeps the steam shell as the default route", () => {
    window.history.replaceState({}, "", "/");
    const { container } = render(<App />);
    expect(container.querySelector(".steam-screen")).not.toBeNull();
    expect(container.querySelector(".core-screen")).toBeNull();
  });

  it("opens the crafting screen from the core shell in Forest order", () => {
    window.history.replaceState({}, "", "/?core=1");
    const { container } = render(<App />);
    fireEvent.click(screen.getByRole("button", { name: "Crafting" }));

    const section = container.querySelector(".core-crafting");
    expect(section).not.toBeNull();
    const children = Array.from(section?.children ?? []);
    expect(children[0]?.classList.contains("screen-title")).toBe(true);
    expect(children[1]?.classList.contains("scene-surface")).toBe(true);
    expect(children[2]?.classList.contains("panel")).toBe(true);
    expect(container.querySelectorAll(".core-crafting .recipe")).toHaveLength(4);
  });

  it("crafts the tool ladder through the crafting screen and mines stone with the crafted pickaxe", () => {
    window.history.replaceState({}, "", "/?core=1");
    const { container } = render(<App />);
    const kernel = bootCoreKernel();
    act(() => {
      kernel.dispatch({ type: "profile:reset", seed: 4242 });
      kernel.dispatch({ type: "inventory:add", itemId: "vanilla:log", count: 2 });
    });
    fireEvent.click(screen.getByRole("button", { name: "Crafting" }));

    fireEvent.click(screen.getByRole("button", { name: "Craft Planks" }));
    fireEvent.click(screen.getByRole("button", { name: "Craft Stick" }));
    fireEvent.click(screen.getByRole("button", { name: "Craft Planks" }));
    fireEvent.click(screen.getByRole("button", { name: "Craft Wooden Pickaxe" }));

    const crafted = kernel.getState().inventory;
    expect(crafted.some((stack) => stack.itemId === "vanilla:wooden-pickaxe" && stack.durability === "59")).toBe(true);
    expect(crafted.some((stack) => stack.itemId === "vanilla:planks" && stack.count === "3")).toBe(true);
    expect(crafted.some((stack) => stack.itemId === "vanilla:stick" && stack.count === "2")).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "Mining" }));
    const stoneNode = container.querySelectorAll(".core-mining .node")[1];
    expect(stoneNode).not.toBeNull();
    fireEvent.click(stoneNode as HTMLElement);
    fireEvent.click(stoneNode as HTMLElement);

    const mined = kernel.getState().inventory;
    expect(mined.some((stack) => stack.itemId === "vanilla:cobblestone" && stack.count === "1")).toBe(true);
    expect(mined.some((stack) => stack.itemId === "vanilla:wooden-pickaxe" && stack.durability === "58")).toBe(true);
  });
});