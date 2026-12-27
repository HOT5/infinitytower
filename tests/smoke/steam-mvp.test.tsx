import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import steamStyles from "../../src/ui/styles.css?raw";
import { store } from "../../src/state/store";
import { SteamMvpScreen } from "../../src/ui/screens/SteamMvpScreen";
import { veinContent } from "../../src/content/veins";
import { cellMinable } from "../../src/engine/vein";

function veinStockTotal(): number {
  let total = 0;
  for (const qty of Object.values(store.getVein().state.stock)) {
    total += Number(qty.toString());
  }
  return total;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
  vi.setSystemTime(0);
  localStorage.clear();
  store.reinitSteam(0);
  store.reinitVein(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Steam MVP smoke — one-sitting mining loop through ordinary UI actions (SC-001)", () => {
  it("opens on Crafting, supports keyboard recipe tabs, and returns to Crafting through the Workshop tab", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Workshop" }));
    const crafting = screen.getByRole("tab", { name: "Crafting" });
    const smelting = screen.getByRole("tab", { name: "Smelting" });

    expect(crafting).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("craft-pickaxe-1")).toBeVisible();
    expect(document.getElementById("smelt-copper")).toBeNull();

    fireEvent.keyDown(crafting, { key: "ArrowRight" });
    expect(smelting).toHaveFocus();
    expect(smelting).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("smelt-copper")).toBeVisible();
    expect(document.getElementById("craft-pickaxe-1")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    fireEvent.click(screen.getByRole("tab", { name: "Workshop" }));
    fireEvent.click(crafting);
    expect(crafting).toHaveAttribute("aria-selected", "true");
    expect(document.getElementById("craft-pickaxe-1")).toBeVisible();
  });

  it("gathers flint and wood, crafts the flint pickaxe, prospects and identifies a vein, extracts from the row, and persists through reload", () => {
    render(<SteamMvpScreen />);
    expect(document.querySelector(".steam-screen")).not.toBeNull();
    const goTo = (next: string): void => {
      fireEvent.click(screen.getByRole("tab", { name: next }));
    };

    goTo("Forest");
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(document.getElementById("vein-gather-flint")!);
    }
    for (let i = 0; i < 2; i += 1) {
      fireEvent.click(document.getElementById("vein-gather-wood")!);
    }
    expect(store.getVein().state.stock["flint"]?.toString()).toBe("5");
    expect(store.getVein().state.stock["wood"]?.toString()).toBe("2");

    goTo("Workshop");
    expect(document.getElementById("craft-pickaxe-1")).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(document.getElementById("craft-pickaxe-1")!);
    expect(store.getVein().state.pickaxesOwned).toEqual([1]);
    expect(document.getElementById("craft-pickaxe-1")?.textContent).toBe("Crafted");
    expect(store.getVein().state.stock["flint"]?.toString()).toBe("0");

    goTo("Mine");
    expect(document.getElementById("vein-counter")?.textContent).toBe("prospected veins: 0 of max (120)");
    fireEvent.click(document.getElementById("discover-vein")!);
    let rounds = 0;
    const identifiedCount = (): number =>
      store.getVein().state.cells.filter((cell) => cell.identified).length;
    while (identifiedCount() === 0 && rounds < 200) {
      const current = store.getVein().state;
      const cell = current.cells[current.characterCell];
      if (!cellMinable(cell, 1, veinContent)) {
        fireEvent.click(document.getElementById("discover-vein")!);
      } else {
        fireEvent.click(document.getElementById("mine-block")!);
      }
      rounds += 1;
    }
    expect(identifiedCount(), `identified after ${rounds} rounds`).toBe(1);
    expect(document.getElementById("vein-counter")?.textContent).toBe("prospected veins: 1 of max (120)");

    const rowIndex = store.getVein().state.cells.findIndex((cell) => cell.identified);
    const rowButton = document.getElementById(`mine-vein-${rowIndex}`);
    expect(rowButton).not.toBeNull();
    const before = veinStockTotal();
    fireEvent.click(rowButton!);
    expect(veinStockTotal()).toBe(before + 1);

    act(() => {
      store.reinitVein(0);
    });
    expect(store.getVein().state.pickaxesOwned).toEqual([1]);
    expect(store.getVein().state.cells[rowIndex].identified).toBe(true);
    expect(veinStockTotal()).toBe(before + 1);
    expect(document.getElementById("vein-counter")?.textContent).toBe("prospected veins: 1 of max (120)");
  });
});

describe("Steam MVP smoke — layout reflow contracts", () => {
  it("stacks every worksite single-column with the scene strip sized uniformly", () => {
    const { container } = render(<SteamMvpScreen />);
    expect(steamStyles).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(steamStyles).not.toContain("65fr");
    expect(steamStyles).toContain("height: clamp(128px, 38vw, 345px)");
    const main = container.querySelector("main");
    expect(main?.children).toHaveLength(1);
    expect(main?.children[0]?.className).toContain("work");

    expect(container.querySelectorAll(".steam-screen")).toHaveLength(1);
    expect(container.querySelectorAll(".routes")).toHaveLength(1);
    expect(container.querySelectorAll(".quest")).toHaveLength(0);
    expect(container.querySelectorAll(".work")).toHaveLength(1);
    expect(container.querySelectorAll(".summary")).toHaveLength(0);
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("places the scene surface above the content inside every tab panel", () => {
    render(<SteamMvpScreen />);
    for (const tab of ["Forest", "Mine", "Workshop", "Power", "Tower", "Inventory"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      const section = document.getElementById(tab.toLowerCase());
      expect(section).not.toBeNull();
      const surface = section!.querySelector(".scene-surface");
      expect(surface, `${tab} scene surface`).not.toBeNull();
      expect(surface!.querySelector("canvas")).not.toBeNull();
      const kids = [...section!.children];
      expect(kids.indexOf(surface!) < kids.length - 1, `${tab} scene above content`).toBe(true);
      expect(section!.querySelector(".panel, .compact-actions")).not.toBeNull();
    }
  });
});

describe("Steam MVP smoke — mine ore list bound", () => {
  it("declares the bounded scroll rules for the vein list with no smooth scrolling or motion", () => {
    const base =
      ".steam-screen #vein-list { max-height: 233px; overflow-y: auto; scrollbar-width: thin; }";
    expect(steamStyles).toContain(base);
    const override = ".steam-screen #vein-list { max-height: 188px; }";
    expect(steamStyles).toContain(override);
    const overrideIndex = steamStyles.indexOf(override);
    expect(overrideIndex).toBeGreaterThan(steamStyles.indexOf(base));
    expect(steamStyles.slice(steamStyles.indexOf(base), overrideIndex)).toContain(
      "@media (min-width: 660px)",
    );
    expect(steamStyles).not.toContain("scroll-behavior: smooth");
    expect(steamStyles).not.toContain("#vein-list { animation");
    expect(steamStyles).not.toContain("#vein-list { transition");
  });
});

describe("Steam MVP smoke — quest book overlay", () => {
  it("opens from the top bar button, lists all 12 quests, and Escape closes with focus restored", () => {
    render(<SteamMvpScreen />);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open quest book" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.querySelectorAll(".quest")).toHaveLength(12);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement?.id).toBe("open-quest-book");
  });
});

describe("Steam MVP smoke — keyboard focus routing", () => {
  it("routes keyboard-activated Workshop category navigation onto the flint pickaxe row", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Workshop" }));
    expect(screen.getByRole("tab", { name: "Workshop" })).toHaveAttribute("aria-selected", "true");
    const crafting = screen.getByRole("tab", { name: "Crafting" });
    const smelting = screen.getByRole("tab", { name: "Smelting" });
    crafting.focus();
    expect(document.activeElement).toBe(crafting);
    fireEvent.keyDown(crafting, { key: "ArrowRight" });
    expect(smelting).toHaveFocus();
    fireEvent.keyDown(smelting, { key: "Home" });
    expect(crafting).toHaveAttribute("aria-selected", "true");
    const row = document.getElementById("craft-pickaxe-1");
    expect(row).not.toBeNull();
    row?.focus();
    expect(document.activeElement).toBe(row);
  });
});

describe("Steam MVP smoke — reduced motion", () => {
  it("clamps every animation and transition under prefers-reduced-motion with no inline steam motion", () => {
    const { container } = render(<SteamMvpScreen />);
    expect(steamStyles).toContain("@media (prefers-reduced-motion: reduce)");
    expect(steamStyles).toContain("animation-duration: 0.001ms");
    expect(steamStyles).toContain("transition-duration: 0.001ms");
    const inlineMotion = [...container.querySelectorAll<HTMLElement>("[style]")].filter(
      (el) => el.style.animation !== "" || el.style.transition !== "",
    );
    expect(inlineMotion).toHaveLength(0);
  });
});
