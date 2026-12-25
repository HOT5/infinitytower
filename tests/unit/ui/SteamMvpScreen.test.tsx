import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { steamContent } from "../../../src/content/steam";
import { advanceSteam, applySteamCommand } from "../../../src/engine/steam";
import type { SteamState } from "../../../src/engine/model";
import { STEAM_SAVE_KEY } from "../../../src/engine/save/schema";
import { saveSteamGame } from "../../../src/engine/save/storage";
import { selectSteamView } from "../../../src/state/steam-selectors";
import { store } from "../../../src/state/store";
import { SteamMvpScreen } from "../../../src/ui/screens/SteamMvpScreen";
import { lvMvSetup, runSteamWalkthrough } from "../steam/fixtures";

function seedSteam(state: SteamState, nowMs: number): void {
  saveSteamGame(state, nowMs);
  store.reinitSteam(nowMs);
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

describe("Steam MVP shell — focus and tab routing", () => {
  it("announces the blocker in place and keeps the reason attached to a disabled gather", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    const gather = screen.getByRole("button", { name: "Mine copper" });
    expect(gather).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(gather);
    expect(document.getElementById("feedback")?.textContent).toBe("Requires Craft a stone pick.");
    expect(document.getElementById("gather-mine-copper-reason")?.textContent).toBe("Requires Craft a stone pick.");
  });

  it("routes tabs with arrow keys and moves focus to the new tab", () => {
    render(<SteamMvpScreen />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "Forest" }), { key: "ArrowRight" });
    const mineTab = screen.getByRole("tab", { name: "Mine" });
    expect(mineTab).toHaveAttribute("aria-selected", "true");
    expect(document.activeElement?.id).toBe("tab-mine");
    expect(
      screen.getByText("Collect loose stone. A permanent stone pick opens copper, tin, and coal. Bronze opens iron."),
    ).toBeInTheDocument();
  });

  it("explains an unavailable ore and jumps to its unlock recipe", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    fireEvent.click(screen.getByRole("button", { name: "Mine copper" }));
    const jump = document.getElementById("gather-mine-copper")?.closest(".row")?.querySelector("button.jump");
    expect(jump).not.toBeNull();
    expect(jump).not.toHaveAttribute("hidden");
    fireEvent.click(jump!);
    expect(
      screen.getByText("Smelt copper and tin in a furnace, then alloy bronze for Steam equipment."),
    ).toBeInTheDocument();
    expect(document.activeElement?.id).toBe("recipe-craft-stone-pick");
  });
});

describe("Steam MVP shell — machine states", () => {
  it("explains missing boiler fuel on the power tab", () => {
    const state = lvMvSetup(steamContent, ["steam-boiler", "steam-processor"], { water: 5, copper: 1 });
    state.machines["steam-processor"] = { ...state.machines["steam-processor"], runMode: "repeat" };
    seedSteam(state, 0);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Power" }));
    expect(screen.getByText("No fuel. Need 1 charcoal.")).toBeInTheDocument();
  });

  it("shows furnace-busy reasons and manual slot progress", () => {
    const state = runSteamWalkthrough(steamContent, 24000);
    state.manualBatch = { recipeId: "make-charcoal", ticksRemaining: 2 };
    seedSteam(state, 24000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Workshop" }));
    expect(document.getElementById("recipe-smelt-copper-reason")?.textContent).toBe("Furnace busy, 2 s remaining.");
    expect(screen.getByText("Make charcoal · 2 s remaining")).toBeInTheDocument();
  });

  it("shows the paused processor with the boiler cause", () => {
    let state = runSteamWalkthrough(steamContent, 87000);
    state = advanceSteam(state, 89000, steamContent).state;
    const toggled = applySteamCommand(state, { kind: "toggleMachine", machineId: "steam-boiler", nowMs: 89000 }, steamContent);
    expect(toggled.blockReason).toBeNull();
    state = toggled.state;
    seedSteam(state, 89000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Tower" }));
    expect(screen.getByText("Paused at 2/5 s. Insufficient Steam. Boiler paused.")).toBeInTheDocument();
  });

  it("previews the victory and LV milestone after the win", () => {
    const state = runSteamWalkthrough(steamContent, 117000);
    seedSteam(state, 117000);
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Tower" }));
    const victory = document.getElementById("victory");
    expect(victory?.textContent).toContain("Steam Age complete");
    expect(victory?.textContent).toContain("Future LV machines will turn Steam into electrical power.");
    expect(screen.queryByRole("button", { name: /reset/i })).toBeNull();
  });
});

describe("Steam MVP shell — overview composition", () => {
  it("opens on the overview tab with production lanes and gates stages that await tools", () => {
    render(<SteamMvpScreen />);
    expect(screen.getByRole("tab", { name: "Overview" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Production overview")).toBeInTheDocument();
    expect(document.getElementById("overview-phase")?.textContent).toBe("Hand gathering");
    expect(document.getElementById("gather-forest-wood")).not.toBeNull();
    expect(document.getElementById("gather-mine-stone")).not.toBeNull();
    expect(document.getElementById("gather-mine-copper")?.closest(".row")).toHaveClass("awaiting-stage");
    expect(document.getElementById("gather-mine-iron")?.closest(".row")).toHaveClass("awaiting-stage");
    expect(document.getElementById("recipe-build-workbench")).not.toBeNull();
    expect(document.getElementById("recipe-build-furnace")?.closest(".row")).toHaveClass("awaiting-stage");
    expect(document.getElementById("overview-steam")).toHaveAttribute("hidden");
    expect(document.querySelector('[data-stat="wood"] b')?.textContent).toBe("0");
    expect(document.querySelector('[data-stat="goals"] b')?.textContent).toBe("0 / 12");
  });

  it("reveals the steam line and production quick stats once bronze unlocks it", () => {
    const state = runSteamWalkthrough(steamContent, 87000);
    seedSteam(state, 87000);
    render(<SteamMvpScreen />);
    expect(document.getElementById("overview-phase")?.textContent).toBe("Steam Age");
    expect(document.getElementById("overview-steam")).not.toBeNull();
    expect(document.getElementById("overview-steam-rate")?.textContent).toBe("6 supplied · 4 allocated");
    expect(document.getElementById("gather-spring-water")).not.toBeNull();
    expect(document.getElementById("recipe-build-processor")).not.toBeNull();
    expect(document.getElementById("recipe-smelt-copper")).not.toBeNull();
    expect(document.querySelector('[data-stat="steam"] b')?.textContent).toBe("6 / 4");
    expect(document.querySelector('[data-stat="proof"] b')?.textContent).toBe("0 / 6");
  });

  it("tracks the outpost sector to the worksite of the last accepted action", () => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("button", { name: "Gather wood" }));
    expect(screen.getByText("Timber clearing")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    expect(screen.getByText("Quarry")).toBeInTheDocument();
  });
});

describe("Steam MVP shell — recovery and storage", () => {
  it("offers recovery controls for a corrupt save and starts a clean profile", () => {
    localStorage.setItem(STEAM_SAVE_KEY, "{not json");
    store.reinitSteam(0);
    render(<SteamMvpScreen />);
    expect(screen.getByText("Save recovery")).toBeInTheDocument();
    const recovery = document.getElementById("recovery");
    expect(recovery).not.toBeNull();
    expect(within(recovery!).getByRole("button", { name: "Export original data" })).toBeInTheDocument();
    expect(within(recovery!).getByRole("button", { name: "Start a new profile" })).toBeInTheDocument();
    fireEvent.click(within(recovery!).getByRole("button", { name: "Start a new profile" }));
    expect(document.getElementById("recovery")).toHaveAttribute("hidden");
    fireEvent.click(screen.getByRole("button", { name: "Gather wood" }));
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
    expect(
      screen.getByText("New profile started. Original data is still available for export."),
    ).toBeInTheDocument();
  });

  it("reports a storage failure but keeps the session playable", () => {
    render(<SteamMvpScreen />);
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota exceeded");
    });
    fireEvent.click(screen.getByRole("button", { name: "Gather wood" }));
    expect(screen.getByText("Browser storage unavailable. Export to save this session.")).toBeInTheDocument();
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
  });
});

describe("Steam MVP shell — selector stages", () => {
  it("matches selector stages to the catalog walkthrough at 87 seconds", () => {
    const state = runSteamWalkthrough(steamContent, 87000);
    const view = selectSteamView(state, steamContent, "tower", "q-wood");
    const row = (resourceId: string) => view.stockRows.find((r) => r.resourceId === resourceId);
    expect(row("copper")?.available).toBe("6");
    expect(row("water")?.available).toBe("30");
    expect(row("charcoal")?.available).toBe("3");
    expect(row("copper-ingot")?.available).toBe("2");
    expect(view.utilityRows).toHaveLength(1);
    const utility = view.utilityRows[0];
    expect([
      utility.supply.toString(),
      utility.request.toString(),
      utility.allocated.toString(),
      utility.unused.toString(),
    ]).toEqual(["6", "4", "4", "2"]);
    expect(view.proof).toMatchObject({ ticks: 0, ticksTarget: 30, batches: 0, batchesTarget: 6, won: false });
    expect(view.machineViews["steam-boiler"]?.paidBurnTicks).toBe(5);
    expect(view.goals.find((g) => g.id === "q-first-steam")?.complete).toBe(true);
    expect(view.machineViews["steam-processor"]?.runMode).toBe("repeat");
  });

  it("summarizes the offline replay on return", () => {
    const state = runSteamWalkthrough(steamContent, 87000);
    saveSteamGame(state, 87000);
    store.reinitSteam(117000);
    render(<SteamMvpScreen />);
    const text = "30 s simulated, 6 repeat batches, +12 copper ingots, Steam Age complete.";
    expect(screen.getByText(text)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(document.getElementById("offline")).toHaveAttribute("hidden");
  });
});

describe("Steam MVP shell — forest scene", () => {
  const stubSceneRect = (): HTMLCanvasElement => {
    const canvas = document.getElementById("forest-scene");
    expect(canvas).not.toBeNull();
    const el = canvas as HTMLCanvasElement;
    vi.spyOn(el, "getBoundingClientRect").mockReturnValue({
      left: 0,
      top: 0,
      right: 400,
      bottom: 250,
      width: 400,
      height: 250,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    } as DOMRect);
    return el;
  };

  const openForest = (): void => {
    render(<SteamMvpScreen />);
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
  };

  it("shows the cedar scene only on the forest tab", () => {
    render(<SteamMvpScreen />);
    expect(document.getElementById("forest-scene")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Forest" }));
    expect(document.getElementById("forest-scene")).not.toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Mine" }));
    expect(document.getElementById("forest-scene")).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(document.getElementById("forest-scene")).toBeNull();
  });

  it("fells the cedar on a trunk click and grants exactly one wood per click", () => {
    openForest();
    const canvas = stubSceneRect();
    fireEvent.click(canvas, { clientX: 132, clientY: 120 });
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
    expect(document.getElementById("feedback")?.textContent).toContain("Gather wood accepted.");
    fireEvent.click(canvas, { clientX: 132, clientY: 65 });
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("2");
  });

  it("keeps the Gather wood button working beside the scene", () => {
    openForest();
    const canvas = stubSceneRect();
    fireEvent.click(canvas, { clientX: 132, clientY: 120 });
    fireEvent.click(document.getElementById("gather-forest-wood")!);
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("2");
  });

  it("ignores clicks away from the tree", () => {
    openForest();
    const canvas = stubSceneRect();
    fireEvent.click(canvas, { clientX: 390, clientY: 240 });
    expect(store.getSteam().state?.inventory["wood"]?.toString() ?? "0").toBe("0");
  });

  it("still gathers on a canopy click with reduced motion enabled", () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) =>
      ({
        matches: query.includes("reduced"),
        media: query,
        onchange: null,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList,
    );
    openForest();
    const canvas = stubSceneRect();
    fireEvent.click(canvas, { clientX: 132, clientY: 65 });
    expect(store.getSteam().state?.inventory["wood"]?.toString()).toBe("1");
  });
});