import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import steamStyles from "../../src/ui/styles.css?raw";
import { store } from "../../src/state/store";
import { SteamMvpScreen } from "../../src/ui/screens/SteamMvpScreen";

function steamInventoryTotal(): number {
  let total = 0;
  for (const qty of Object.values(store.getSteam().state?.inventory ?? {})) {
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
  it("builds and opens the table, then filters its recipes by keyboard", () => {
    render(<SteamMvpScreen />);
    for (let i=0; i<2; i++) fireEvent.click(document.getElementById("vein-gather-wood")!);
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    fireEvent.click(document.getElementById("recipe-build-workbench")!);
    fireEvent.click(screen.getByTitle("Crafting Table"));
    fireEvent.keyDown(document, { key: "/" });
    const search = screen.getByRole("searchbox");
    expect(search).toHaveFocus();
    fireEvent.change(search, { target: { value: "mortar" } });
    expect(document.getElementById("recipe-craft-mortar")).toBeVisible();
    expect(document.getElementById("craft-pickaxe-1")).toBeNull();
    fireEvent.click(screen.getByText("Materials", { selector: ".recipe-filters button" }));
    expect(document.querySelector(".book-card")).toBeNull();
    fireEvent.click(screen.getByText("Clear filters"));
    expect(search).toHaveValue("");
    fireEvent.click(screen.getByText("Coal Dust", { selector: ".book-list button" }));
    expect(document.querySelector(".book-card")).toHaveTextContent("Have 0 / Need 1");
    expect(document.querySelector(".book-card")).not.toHaveTextContent("short");
    expect(document.querySelector(".book-card")).toHaveTextContent("Tool required");
    expect(document.getElementById("recipe-crush-coal")).toHaveAttribute("aria-disabled", "true");
  });

  it("digs gravel and wood, crafts flint and the flint pickaxe, prospects and identifies a vein, extracts from the row, and persists through reload", () => {
    render(<SteamMvpScreen />);
    expect(document.querySelector(".steam-screen")).not.toBeNull();
    const goTo = (next: string): void => {
      fireEvent.click(screen.getByRole("tab", { name: next }));
    };

    goTo("Forest");
    for (let i = 0; i < 15; i += 1) {
      fireEvent.click(document.getElementById("forest-gravel")!);
    }
    for (let i = 0; i < 4; i += 1) {
      fireEvent.click(document.getElementById("vein-gather-wood")!);
    }
    expect(store.getSteam().state?.inventory["gravel"]?.toString()).toBe("15");
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("4");

    goTo("Production");
    fireEvent.click(document.getElementById("recipe-build-workbench")!);
    fireEvent.click(screen.getByTitle("Crafting Table"));
    fireEvent.click(screen.getByText("Flint", { selector: ".book-list button" }));
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(document.getElementById("recipe-craft-flint")!);
    }
    expect(store.getSteam().state?.inventory["flint"]?.toString()).toBe("5");
    expect(store.getSteam().state?.inventory["gravel"]?.toString()).toBe("0");

    fireEvent.click(screen.getByText("Flint Pickaxe", { selector: ".book-list button" }));
    expect(document.getElementById("craft-pickaxe-1")).not.toHaveAttribute("aria-disabled", "true");
    fireEvent.click(document.getElementById("craft-pickaxe-1")!);
    expect(store.getVein().state.pickaxesOwned).toEqual([1]);
    expect(document.getElementById("craft-pickaxe-1")?.textContent).toBe("Crafted");
    expect(store.getSteam().state?.inventory["flint"]?.toString()).toBe("0");

    goTo("Gathering");
    goTo("Mine");
    expect(document.getElementById("vein-counter")?.textContent).toBe("Prospected veins: 0 of 120");
    fireEvent.click(document.getElementById("discover-vein")!);
    let rounds = 0;
    const identifiedCount = (): number =>
      store.getVein().state.cells.filter((cell) => cell.identified).length;
    while (identifiedCount() === 0 && rounds < 200) {
      fireEvent.click(document.getElementById("discover-vein")!);
      rounds += 1;
    }
    expect(identifiedCount(), `identified after ${rounds} rounds`).toBe(1);
    expect(document.getElementById("vein-counter")?.textContent).toBe("Prospected veins: 1 of 120");

    const rowIndex = store.getVein().state.cells.findIndex((cell) => cell.identified);
    const rowButton = document.getElementById(`mine-vein-${rowIndex}`);
    expect(rowButton).not.toBeNull();
    const before = steamInventoryTotal();
    fireEvent.click(rowButton!);
    expect(steamInventoryTotal()).toBe(before + 1);

    act(() => {
      store.reinitVein(0);
    });
    expect(store.getVein().state.pickaxesOwned).toEqual([1]);
    expect(store.getVein().state.cells[rowIndex].identified).toBe(true);
    expect(steamInventoryTotal()).toBe(before + 1);
    expect(document.getElementById("vein-counter")?.textContent).toBe("Prospected veins: 1 of 120");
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
    for (const tab of ["Forest", "Mine", "Production", "Power", "Tower", "Inventory"]) {
      fireEvent.click(screen.getByRole("tab", { name: tab }));
      const section = document.getElementById(tab === "Production" ? "workshop" : tab.toLowerCase());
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
    expect(steamStyles).toContain("#vein-list[tabindex] { overflow-y: auto; overflow-anchor: none;");
    expect(steamStyles).not.toContain("#vein-list { max-height:");
    expect(steamStyles).not.toContain("scroll-behavior: smooth");
    expect(steamStyles).not.toContain("#vein-list { animation");
    expect(steamStyles).not.toContain("#vein-list { transition");
  });
});

describe("Steam MVP smoke — quest book overlay", () => {
  it("opens from the top bar button, lists all 35 quests, and Escape closes with focus restored", () => {
    render(<SteamMvpScreen />);
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Open quest book" }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog.querySelectorAll(".quest")).toHaveLength(35);
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement?.id).toBe("open-quest-book");
  });
});

describe("Steam MVP smoke — keyboard focus routing", () => {
  it("allows keyboard focus on Build Stations and the flint pickaxe row", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Production" }));
    expect(screen.getByRole("tab", { name: "Production" })).toHaveAttribute("aria-selected", "true");
    const build = screen.getByTitle("Build Stations");
    build.focus();
    expect(build).toHaveFocus();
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
