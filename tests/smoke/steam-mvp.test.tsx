import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import steamStyles from "../../src/ui/styles.css?raw";
import { store } from "../../src/state/store";
import { SteamMvpScreen } from "../../src/ui/screens/SteamMvpScreen";
import type { SteamState } from "../../src/engine/model";
import { stock } from "../unit/steam/fixtures";

function steamState(): SteamState {
  const current = store.getSteam().state;
  if (current === null) throw new Error("steam state missing after mount");
  return current;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date", "performance", "requestAnimationFrame", "cancelAnimationFrame"] });
  vi.setSystemTime(0);
  localStorage.clear();
  store.reinitSteam(0);
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("Steam MVP smoke — full catalog walkthrough through ordinary UI actions", () => {
  it("mounts the store, gathers, alloys first bronze, runs the first steam batch, repeats, resumes offline and shows Steam Age complete", () => {
    const { container } = render(<SteamMvpScreen />);
    expect(steamState().cursorMs).toBe(0);
    expect(stock(steamState(), "wood")).toBe("0");
    expect(screen.getByText("Gather two wood")).toBeInTheDocument();
    expect(screen.getByText("0 / 2")).toBeInTheDocument();

    let tab = "Overview";
    const goTo = (next: string): void => {
      if (next === tab) return;
      fireEvent.click(screen.getByRole("tab", { name: next }));
      tab = next;
    };
    const click = (name: string, nowMs: number): void => {
      vi.setSystemTime(nowMs);
      fireEvent.click(screen.getByRole("button", { name }));
    };
    const advanceTo = (nowMs: number): void => {
      vi.setSystemTime(nowMs);
      act(() => {
        store.dispatchSteam({ kind: "tick", nowMs });
      });
    };

    for (let i = 0; i < 8; i += 1) click("Gather wood", i * 1000);
    expect(stock(steamState(), "wood")).toBe("8");
    expect(screen.getByText("Collect two loose stone")).toBeInTheDocument();

    goTo("Mine");
    for (let i = 0; i < 14; i += 1) click("Collect loose stone", 8000 + i * 1000);
    expect(stock(steamState(), "stone")).toBe("14");

    goTo("Workshop");
    click("Build workbench", 22000);
    click("Craft stone pick", 23000);
    click("Build furnace", 24000);
    click("Make charcoal", 25000);
    advanceTo(28000);
    click("Make charcoal", 28000);
    advanceTo(31000);
    click("Make charcoal", 31000);
    advanceTo(34000);
    click("Make charcoal", 34000);
    expect(stock(steamState(), "wood")).toBe("0");

    goTo("Mine");
    for (let i = 0; i < 10; i += 1) click("Mine copper", 41000 + i * 1000);
    click("Mine tin", 51000);
    expect(stock(steamState(), "copper")).toBe("10");
    expect(stock(steamState(), "tin")).toBe("1");

    goTo("Workshop");
    click("Smelt copper", 52000);
    advanceTo(56000);
    click("Smelt copper", 56000);
    advanceTo(60000);
    click("Smelt copper", 60000);
    advanceTo(64000);
    click("Smelt tin", 64000);
    advanceTo(68000);
    expect(stock(steamState(), "copper-ingot")).toBe("3");
    expect(stock(steamState(), "tin-ingot")).toBe("1");
    click("Alloy bronze", 68000);

    advanceTo(73000);
    expect(stock(steamState(), "bronze-ingot")).toBe("4");
    expect(screen.getByText("Alloy bronze · 1/1")).toBeInTheDocument();

    goTo("Power");
    vi.setSystemTime(73000);
    fireEvent.click(document.getElementById("recipe-build-boiler")!);
    expect(stock(steamState(), "bronze-ingot")).toBe("2");
    expect(stock(steamState(), "stone")).toBe("2");

    goTo("Tower");
    vi.setSystemTime(74000);
    fireEvent.click(document.getElementById("recipe-build-processor")!);
    expect(stock(steamState(), "bronze-ingot")).toBe("0");
    expect(stock(steamState(), "stone")).toBe("0");

    goTo("Power");
    for (let i = 0; i < 7; i += 1) click("Draw water", 75000 + i * 1000);
    expect(stock(steamState(), "water")).toBe("35");

    click("Enable boiler", 82000);
    goTo("Tower");
    click("Run one batch", 82000);

    advanceTo(87000);
    expect(stock(steamState(), "copper-ingot")).toBe("2");
    expect(stock(steamState(), "copper")).toBe("6");
    expect(stock(steamState(), "water")).toBe("30");
    expect(stock(steamState(), "charcoal")).toBe("3");
    expect(screen.getByText("Finish a Steam batch · 1/1")).toBeInTheDocument();

    click("Repeat batches", 87000);
    expect(steamState().machines["steam-processor"].runMode).toBe("repeat");

    act(() => {
      store.reinitSteam(117000);
    });
    expect(
      screen.getByText("30 s simulated, 6 repeat batches, +12 copper ingots, Steam Age complete."),
    ).toBeInTheDocument();
    expect(stock(steamState(), "copper-ingot")).toBe("14");
    expect(stock(steamState(), "copper")).toBe("0");
    expect(stock(steamState(), "water")).toBe("0");
    expect(stock(steamState(), "charcoal")).toBe("0");

    const victory = document.getElementById("victory");
    expect(victory?.textContent).toContain("Steam Age complete");
    expect(victory?.textContent).toContain("Future LV machines will turn Steam into electrical power.");
    expect(container.querySelector(".quest-name")?.textContent).toBe("Steam Age complete");
  });
});

describe("Steam MVP smoke — layout reflow contracts", () => {
  it("declares the 70/30 desktop grid and a single-column mobile stack with work-first overview ordering", () => {
    const { container } = render(<SteamMvpScreen />);
    expect(steamStyles).toContain("grid-template-columns: minmax(0, 7fr) minmax(0, 3fr)");
    expect(steamStyles).toContain("@media (max-width: 959px)");
    const stacked = steamStyles.slice(steamStyles.indexOf("@media (max-width: 959px)"));
    expect(stacked).toContain("grid-template-columns: minmax(0, 1fr)");
    expect(stacked).toContain(".steam-screen .quest { order: 0; }");
    expect(stacked).toContain(".steam-screen .work { order: 1; }");
    expect(stacked).toContain(".steam-screen .outpost { order: 2; }");
    expect(stacked).toContain("main:has(#overview:not([hidden])) > .work { order: 0; }");

    expect(container.querySelectorAll(".steam-screen")).toHaveLength(1);
    expect(container.querySelectorAll(".routes")).toHaveLength(1);
    expect(container.querySelectorAll(".quest")).toHaveLength(1);
    expect(container.querySelectorAll(".work")).toHaveLength(1);
    expect(container.querySelectorAll(".summary")).toHaveLength(1);
    const ids = [...container.querySelectorAll("[id]")].map((el) => el.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("Steam MVP smoke — keyboard focus routing", () => {
  it("routes keyboard-activated pin and source navigation onto their target controls", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    const goMine = screen.getByRole("button", { name: "Go to Mine" });
    goMine.focus();
    expect(document.activeElement).toBe(goMine);
    fireEvent.click(goMine);
    expect(screen.getByRole("tab", { name: "Mine" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("gather-mine-stone");

    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    vi.setSystemTime(0);
    fireEvent.click(screen.getByRole("button", { name: "Gather wood" }));
    vi.setSystemTime(1000);
    fireEvent.click(screen.getByRole("button", { name: "Gather wood" }));
    const pinJump = document.getElementById("pin-jump");
    expect(pinJump).not.toBeNull();
    expect(pinJump?.textContent).toBe("Go to collect loose stone");
    pinJump?.focus();
    expect(document.activeElement).toBe(pinJump);
    fireEvent.click(pinJump!);
    expect(screen.getByRole("tab", { name: "Mine" })).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("gather-mine-stone");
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